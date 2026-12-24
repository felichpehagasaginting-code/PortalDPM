import { getDb, schema } from '@/db';

export interface AuditEntryInput {
  actorId: string | null;
  role: string;
  action: string;
  tableName: string;
  rowId?: string | null;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(entry: AuditEntryInput): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.insert(schema.auditLogs).values({
    id: crypto.randomUUID(),
    actorId: entry.actorId,
    role: entry.role,
    action: entry.action,
    tableName: entry.tableName,
    rowId: entry.rowId ?? null,
    metadataJson: JSON.stringify(entry.metadata ?? {}),
    at: new Date().toISOString(),
  });
}
