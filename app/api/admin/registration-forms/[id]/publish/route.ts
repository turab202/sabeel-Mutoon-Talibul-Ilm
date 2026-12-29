import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [form] = await db
      .select({ id: schema.registrationForms.id })
      .from(schema.registrationForms)
      .where(eq(schema.registrationForms.id, id))
      .limit(1);
    if (!form) throw new ApiError(404, 'Registration form not found');

    const linkedBatches = await db
      .select({ batchId: schema.registrationFormBatches.batchId })
      .from(schema.registrationFormBatches)
      .where(eq(schema.registrationFormBatches.formId, id));
    if (linkedBatches.length === 0) {
      throw new ApiError(400, 'Add at least one eligible batch before publishing this form');
    }

    const [updated] = await db
      .update(schema.registrationForms)
      .set({ status: 'published', updatedAt: new Date() })
      .where(eq(schema.registrationForms.id, id))
      .returning();
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
