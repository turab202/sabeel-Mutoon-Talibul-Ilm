import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

const STATUSES = ['submitted', 'under_review', 'interview_scheduled', 'accepted', 'waitlisted', 'declined'];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { status, reviewerNotes } = body ?? {};

    if (!STATUSES.includes(status)) {
      throw new ApiError(400, 'status must be one of: ' + STATUSES.join(', '));
    }

    const [updated] = await db
      .update(schema.registrationApplications)
      .set({
        status,
        reviewerNotes: reviewerNotes ?? null,
        reviewedBy: user.sub,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.registrationApplications.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Registration application not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
