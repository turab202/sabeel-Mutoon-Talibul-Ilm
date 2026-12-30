import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { generateUniqueSlug } from '@/lib/registration-forms';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const created = await db.transaction(async (tx) => {
      const [source] = await tx
        .select()
        .from(schema.registrationForms)
        .where(eq(schema.registrationForms.id, id))
        .limit(1);
      if (!source) return null;

      const slug = await generateUniqueSlug(tx, `${source.title} copy`);
      const [copy] = await tx
        .insert(schema.registrationForms)
        .values({
          slug,
          title: `${source.title} (Copy)`,
          description: source.description,
          instructions: source.instructions,
          formType: source.formType,
          status: 'draft',
          opensAt: source.opensAt,
          closesAt: source.closesAt,
          configuration: source.configuration,
          createdBy: user.sub,
        })
        .returning();

      const linkedBatches = await tx
        .select({ batchId: schema.registrationFormBatches.batchId })
        .from(schema.registrationFormBatches)
        .where(eq(schema.registrationFormBatches.formId, source.id));
      if (linkedBatches.length > 0) {
        await tx.insert(schema.registrationFormBatches).values(
          linkedBatches.map((link) => ({ formId: copy.id, batchId: link.batchId })),
        );
      }
      return copy;
    });

    if (!created) throw new ApiError(404, 'Registration form not found');
    return ok(created, 201);
  } catch (error) {
    return err(error);
  }
}
