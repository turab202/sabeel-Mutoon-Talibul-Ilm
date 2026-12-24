import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') ?? 'enrolling';

    const batches = await db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.status, status));

    return ok(batches);
  } catch (error) {
    return err(error);
  }
}
