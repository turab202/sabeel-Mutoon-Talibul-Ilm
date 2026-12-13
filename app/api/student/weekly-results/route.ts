import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

/** Published weekly results for the requesting student only (JWT-pinned). */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');

    const rows = await db
      .select()
      .from(schema.weeklyResultRecords)
      .where(
        and(
          eq(schema.weeklyResultRecords.studentId, user.sub),
          eq(schema.weeklyResultRecords.status, 'published'),
        ),
      )
      .orderBy(desc(schema.weeklyResultRecords.weekNumber));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
