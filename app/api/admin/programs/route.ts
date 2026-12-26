import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

/** GET /api/admin/programs — returns all program rows. Used by the batch create form. */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const programs = await db.select().from(schema.programs);
    return ok(programs);
  } catch (error) {
    return err(error);
  }
}
