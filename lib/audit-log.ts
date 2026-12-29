import { db, schema } from '@/lib/db';

export async function writeAuditLog({
  actorId,
  actorRole,
  action,
  resourceType,
  resourceId,
  payload,
}: {
  actorId: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  payload?: Record<string, unknown>;
}) {
  await db.insert(schema.auditLogs).values({
    actorId,
    actorRole,
    action,
    resourceType,
    resourceId: resourceId ?? null,
    payload: payload ?? null,
  });
}
