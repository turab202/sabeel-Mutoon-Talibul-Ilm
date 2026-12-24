import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') ?? 'enrolling';

    if (status !== 'enrolling') {
      throw new ApiError(400, 'Invalid status: only "enrolling" is permitted on this endpoint');
    }

    const batches = await db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.status, status));

    return ok(batches);
  } catch (error) {
    return err(error);
  }
}
