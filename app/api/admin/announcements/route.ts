import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

const AUDIENCES = ['all', 'batch', 'teachers'];
const PRIORITIES = ['standard', 'important'];

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const audienceFilter = searchParams.get('audience');
    const batchIdFilter = searchParams.get('batchId');
    const archivedParam = searchParams.get('archived');

    const rows = await db
      .select()
      .from(schema.announcements)
      .where(
        and(
          audienceFilter ? eq(schema.announcements.audience, audienceFilter) : undefined,
          batchIdFilter ? eq(schema.announcements.batchId, batchIdFilter) : undefined,
          archivedParam === 'false' ? eq(schema.announcements.archived, false) : undefined,
        ),
      )
      .orderBy(desc(schema.announcements.publishedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const body = await request.json();
    const { title, body: announcementBody, category, audience, batchId, priority,
      publishedAt, expiresAt, attachmentTitle, attachmentUrl } = body ?? {};

    if (!title || !announcementBody || !audience || !priority || !publishedAt) {
      throw new ApiError(400, 'Missing required fields');
    }
    if (!AUDIENCES.includes(audience)) throw new ApiError(400, 'Invalid audience');
    if (!PRIORITIES.includes(priority)) throw new ApiError(400, 'Invalid priority');
    if (audience === 'batch' && !batchId) {
      throw new ApiError(400, 'batchId is required for batch announcements');
    }

    const [author] = await db
      .select({ fullName: schema.users.fullName })
      .from(schema.users)
      .where(eq(schema.users.id, user.sub))
      .limit(1);
    if (!author) throw new ApiError(500, 'Author user record not found');

    const [row] = await db
      .insert(schema.announcements)
      .values({
        title, body: announcementBody,
        category: category ?? null,
        audience, batchId: batchId ?? null, priority, publishedAt,
        expiresAt: expiresAt ?? null,
        attachmentTitle: attachmentTitle ?? null,
        attachmentUrl: attachmentUrl ?? null,
        authorId: user.sub, authorName: author.fullName,
      })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
