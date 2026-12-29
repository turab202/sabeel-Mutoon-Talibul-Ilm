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

    const [updated] = await db
      .update(schema.registrationForms)
      .set({ status: 'closed', updatedAt: new Date() })
      .where(eq(schema.registrationForms.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Registration form not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
