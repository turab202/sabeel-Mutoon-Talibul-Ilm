import { eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import {
  batchesExist,
  listFormBatches,
  REGISTRATION_FORM_TYPES,
  toTimestamp,
} from '@/lib/registration-forms';
import {
  validateRegistrationConfiguration,
  type OnboardingFormConfiguration,
  type RegistrationFormConfiguration,
} from '@/lib/registration-config';

async function requireAdmin(request: Request) {
  const user = await getAuthUser(request);
  requireRole(user, 'admin');
  if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
  return user;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const [form] = await db
      .select()
      .from(schema.registrationForms)
      .where(eq(schema.registrationForms.id, id))
      .limit(1);
    if (!form) throw new ApiError(404, 'Registration form not found');

    const batches = await listFormBatches(db, form.id);

    const [countRow] = await db
      .select({ submissionCount: sql<number>`count(*)::int` })
      .from(schema.registrationApplications)
      .where(eq(schema.registrationApplications.formId, form.id));

    return ok({ ...form, batches, submissionCount: countRow?.submissionCount ?? 0 });
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const [form] = await db
      .select({ id: schema.registrationForms.id, submissionCount: sql<number>`(select count(*)::int from ${schema.registrationApplications} where form_id = ${schema.registrationForms.id})` })
      .from(schema.registrationForms)
      .where(eq(schema.registrationForms.id, id))
      .limit(1);

    if (!form) throw new ApiError(404, 'Registration form not found');
    if (form.submissionCount > 0) throw new ApiError(409, 'Cannot delete a form that has submissions. Close it instead.');

    await db.delete(schema.registrationForms).where(eq(schema.registrationForms.id, id));
    return ok({ deleted: true });
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;

    const body = await request.json();
    const { title, formType, description, instructions, opensAt, closesAt, batchIds, configuration, onboardingConfiguration } = body ?? {};

    if (title !== undefined && (typeof title !== 'string' || !title)) {
      throw new ApiError(400, 'Title cannot be empty');
    }
    if (formType !== undefined && !REGISTRATION_FORM_TYPES.includes(formType)) {
      throw new ApiError(400, 'formType must be existing_student_onboarding or new_admission');
    }

    const ids =
      batchIds === undefined
        ? undefined
        : Array.isArray(batchIds)
          ? batchIds.filter((batchId: unknown): batchId is string => typeof batchId === 'string')
          : [];
    let validatedConfiguration: RegistrationFormConfiguration | undefined;
    if (configuration !== undefined) {
      try {
        validatedConfiguration = validateRegistrationConfiguration(configuration);
      } catch (error) {
        throw new ApiError(
          400,
          error instanceof Error ? error.message : 'Invalid registration configuration',
        );
      }
    }

    const updated = await db.transaction(async (tx) => {
      if (ids !== undefined && !(await batchesExist(tx, ids))) {
        throw new ApiError(400, 'One or more selected batches do not exist');
      }

      const [form] = await tx
        .update(schema.registrationForms)
        .set({
          ...(title !== undefined && { title }),
          ...(formType !== undefined && { formType }),
          ...(description !== undefined && { description: description ?? null }),
          ...(instructions !== undefined && { instructions: instructions ?? null }),
          ...(opensAt !== undefined && { opensAt: toTimestamp(opensAt) }),
          ...(closesAt !== undefined && { closesAt: toTimestamp(closesAt) }),
          ...(configuration !== undefined && {
            configuration: validatedConfiguration,
          }),
          ...(onboardingConfiguration !== undefined && {
            onboardingConfiguration: (onboardingConfiguration ?? null) as OnboardingFormConfiguration | null,
          }),
          updatedAt: new Date(),
        })
        .where(eq(schema.registrationForms.id, id))
        .returning();

      if (!form) return null;

      if (ids !== undefined) {
        await tx
          .delete(schema.registrationFormBatches)
          .where(eq(schema.registrationFormBatches.formId, id));
        if (ids.length > 0) {
          await tx
            .insert(schema.registrationFormBatches)
            .values(ids.map((batchId: string) => ({ formId: form.id, batchId })));
        }
      }
      return form;
    });

    if (!updated) throw new ApiError(404, 'Registration form not found');

    const batches = await listFormBatches(db, updated.id);
    return ok({ ...updated, batches });
  } catch (error) {
    return err(error);
  }
}
