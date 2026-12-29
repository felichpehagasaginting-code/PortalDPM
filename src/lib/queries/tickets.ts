import { eq } from 'drizzle-orm';
import { getD1Binding, type AppDatabase, schema } from '@/db';
import type {
  AspirationCategory,
  AspirationStatus,
  AspirationTrackingResult,
} from '@/types/database';

const TICKET_SUFFIX_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomTicketSuffix(length = 3): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += TICKET_SUFFIX_ALPHABET[bytes[i] % TICKET_SUFFIX_ALPHABET.length];
  }
  return out;
}

/**
 * Atomically allocates the next ASP-YYYY-XXXX-RRR ticket code in Cloudflare D1.
 * The 3-char random suffix prevents sequential enumeration of public ticket trackers.
 */
export async function allocateTicketCode(year = new Date().getFullYear()): Promise<string> {
  const suffix = randomTicketSuffix(3);
  const d1 = await getD1Binding();
  if (!d1) {
    const fallback = Math.floor(1000 + Math.random() * 9000);
    return `ASP-${year}-${fallback}-${suffix}`;
  }

  const row = await d1
    .prepare(
      `INSERT INTO ticket_counters (year, last_seq)
       VALUES (?1, 1)
       ON CONFLICT(year) DO UPDATE SET last_seq = last_seq + 1
       RETURNING last_seq`,
    )
    .bind(year)
    .first<{ last_seq: number }>();

  const seq = Number(row?.last_seq ?? 1);
  return `ASP-${year}-${String(seq).padStart(4, '0')}-${suffix}`;
}

export async function trackAspirationByCode(
  db: AppDatabase,
  ticketCode: string,
): Promise<AspirationTrackingResult | null> {
  const rows = await db
    .select({
      ticketCode: schema.aspirations.ticketCode,
      category: schema.aspirations.category,
      status: schema.aspirations.status,
      slaDeadlineAt: schema.aspirations.slaDeadlineAt,
      verifiedAt: schema.aspirations.verifiedAt,
      inProgressAt: schema.aspirations.inProgressAt,
      resolvedAt: schema.aspirations.resolvedAt,
      firstResponseAt: schema.aspirations.firstResponseAt,
      resolutionNote: schema.aspirations.resolutionNote,
      createdAt: schema.aspirations.createdAt,
    })
    .from(schema.aspirations)
    .where(eq(schema.aspirations.ticketCode, ticketCode))
    .limit(1);

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ticket_code: row.ticketCode,
    category: row.category as AspirationCategory,
    status: row.status as AspirationStatus,
    sla_deadline_at: row.slaDeadlineAt,
    verified_at: row.verifiedAt ?? null,
    in_progress_at: row.inProgressAt ?? null,
    resolved_at: row.resolvedAt ?? null,
    first_response_at: row.firstResponseAt ?? null,
    resolution_note: row.resolutionNote ?? null,
    created_at: row.createdAt,
  };
}

export async function getSelegtifSummary(db: AppDatabase): Promise<{
  totalRegistered: number;
  totalGraduated: number;
}> {
  const rows = await db
    .select({ status: schema.selegtifRegistrations.status })
    .from(schema.selegtifRegistrations);
  let totalGraduated = 0;
  for (const r of rows) {
    if (r.status === 'lulus') totalGraduated += 1;
  }
  return {
    totalRegistered: rows.length,
    totalGraduated,
  };
}

export async function getConsultationCounts(db: AppDatabase): Promise<Record<string, number>> {
  const rows = await db
    .select({ billId: schema.consultations.billId })
    .from(schema.consultations);
  const counts: Record<string, number> = {};
  for (const r of rows) {
    counts[r.billId] = (counts[r.billId] ?? 0) + 1;
  }
  return counts;
}
