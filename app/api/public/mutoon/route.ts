import { asc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err } from '@/lib/api-helpers';

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(schema.mutoonBooks)
      .orderBy(asc(schema.mutoonBooks.createdAt));
    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
