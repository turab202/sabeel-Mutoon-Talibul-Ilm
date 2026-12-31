import { desc, eq, isNotNull, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import {
  batchesExist,
  generateUniqueSlug,
  REGISTRATION_FORM_TYPES,
  toTimestamp,
} from '@/lib/registration-forms';
import {
  validateRegistrationConfiguration,
  type OnboardingFormConfiguration,
  type RegistrationFormConfiguration,
} from '@/lib/registration-config';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');

    const forms = await db
      .select()
      .from(schema.registrationForms)
      .orderBy(desc(schema.registrationForms.createdAt));

    const links = await db
      .select({
        formId: schema.registrationFormBatches.formId,
        batchId: schema.batches.id,
        code: schema.batches.code,
        name: schema.batches.name,
        status: schema.batches.status,
      })
      .from(schema.registrationFormBatches)
      .innerJoin(schema.batches, eq(schema.registrationFormBatches.batchId, schema.batches.id));

    const counts = await db
      .select({
        formId: schema.registrationApplications.formId,
        submissionCount: sql<number>`count(*)::int`,
      })
      .from(schema.registrationApplications)
      .where(isNotNull(schema.registrationApplications.formId))
      .groupBy(schema.registrationApplications.formId);

    return ok(
      forms.map((form) => ({
        ...form,
        batches: links
          .filter((link) => link.formId === form.id)
          .map((link) => ({ id: link.batchId, code: link.code, name: link.name, status: link.status })),
        submissionCount: counts.find((row) => row.formId === form.id)?.submissionCount ?? 0,
      })),
    );
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { title, formType, description, instructions, opensAt, closesAt, batchIds, configuration, onboardingConfiguration } = body ?? {};

    if (!title || typeof title !== 'string') throw new ApiError(400, 'Title is required');
    if (!REGISTRATION_FORM_TYPES.includes(formType)) {
      throw new ApiError(400, 'formType must be existing_student_onboarding or new_admission');
    }

    const ids = Array.isArray(batchIds)
      ? batchIds.filter((id: unknown): id is string => typeof id === 'string')
      : [];
    let validatedConfiguration: RegistrationFormConfiguration;
    try {
      validatedConfiguration = validateRegistrationConfiguration(configuration);
    } catch (error) {
      throw new ApiError(
        400,
        error instanceof Error ? error.message : 'Invalid registration configuration',
      );
    }

    const created = await db.transaction(async (tx) => {
      if (!(await batchesExist(tx, ids))) {
        throw new ApiError(400, 'One or more selected batches do not exist');
      }
      const slug = await generateUniqueSlug(tx, title);
      const [form] = await tx
        .insert(schema.registrationForms)
        .values({
          slug,
          title,
          formType,
          description: description ?? null,
          instructions: instructions ?? null,
          opensAt: toTimestamp(opensAt),
          closesAt: toTimestamp(closesAt),
          configuration: validatedConfiguration,
          onboardingConfiguration: (onboardingConfiguration ?? null) as OnboardingFormConfiguration | null,
          createdBy: user.sub,
        })
        .returning();
      if (ids.length > 0) {
        await tx
          .insert(schema.registrationFormBatches)
          .values(ids.map((batchId: string) => ({ formId: form.id, batchId })));
      }
      return form;
    });

    return ok(created, 201);
  } catch (error) {
    return err(error);
  }
}
