import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

/**
 * Privacy isolation is structural: the WHERE clause pins studentId to the JWT
 * subject, so a student can never read another student's result rows.
 */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');

    const rows = await db
      .select()
      .from(schema.studentResultRecords)
      .where(
        and(
          eq(schema.studentResultRecords.studentId, user.sub),
          eq(schema.studentResultRecords.status, 'published'),
        ),
      )
      .orderBy(desc(schema.studentResultRecords.publishedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
