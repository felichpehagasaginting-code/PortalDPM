import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export interface AuditEntryInput {
  actorId: string | null;
  role: string;
  action: string;
  tableName: string;
  rowId?: string | null;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(entry: AuditEntryInput): Promise<void> {
  const admin = createAdminSupabaseClient();
  if (!admin) return;

  await admin.from('audit_logs').insert({
    actor_id: entry.actorId,
    role: entry.role,
    action: entry.action,
    table_name: entry.tableName,
    row_id: entry.rowId ?? null,
    metadata: entry.metadata ?? {},
  });
}
