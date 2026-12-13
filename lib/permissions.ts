import { and, eq, isNull, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

/**
 * Returns true if the user holds an active grant for the given permission.
 * A global grant (batch_id IS NULL) covers any batch. A batch-specific grant
 * covers only that batch. Revoked grants (revoked_at IS NOT NULL) are ignored.
 */
export async function hasPermission(
  userId: string,
  permission: string,
  batchId?: string,
): Promise<boolean> {
  const [grant] = await db
    .select({ id: schema.adminPermissions.id })
    .from(schema.adminPermissions)
    .where(
      and(
        eq(schema.adminPermissions.userId, userId),
        eq(schema.adminPermissions.permission, permission),
        isNull(schema.adminPermissions.revokedAt),
        or(
          isNull(schema.adminPermissions.batchId),
          eq(schema.adminPermissions.batchId, batchId ?? ''),
        ),
      ),
    )
    .limit(1);
  return grant != null;
}
