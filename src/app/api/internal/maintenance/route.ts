import { and, isNull, lte } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { logServerError } from '@/lib/logger';
import { buildSlaReminderEmail, sendAdminNotificationEmail } from '@/lib/notify';
import type { AspirationCategory } from '@/types/database';

function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

export async function POST(request: Request) {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret || expectedSecret.length < 16) {
    return NextResponse.json(
      { error: 'CRON_SECRET belum dikonfigurasi di environment ini.' },
      { status: 503 },
    );
  }

  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  const bearerPrefix = 'Bearer ';
  const provided = authHeader.startsWith(bearerPrefix)
    ? authHeader.slice(bearerPrefix.length).trim()
    : '';

  if (!provided || !timingSafeEqualString(provided, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { error: 'Database Cloudflare D1 belum terhubung.' },
      { status: 503 },
    );
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const urgentThresholdIso = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();

  try {
    const [expiredSessions, expiredRates, urgentRows] = await Promise.all([
      db
        .select({ id: schema.adminSessions.id })
        .from(schema.adminSessions)
        .where(lte(schema.adminSessions.expiresAt, nowIso)),
      db
        .select({ key: schema.rateLimits.key })
        .from(schema.rateLimits)
        .where(lte(schema.rateLimits.resetAt, nowIso)),
      db
        .select({
          ticketCode: schema.aspirations.ticketCode,
          category: schema.aspirations.category,
          slaDeadlineAt: schema.aspirations.slaDeadlineAt,
        })
        .from(schema.aspirations)
        .where(
          and(
            isNull(schema.aspirations.firstResponseAt),
            lte(schema.aspirations.slaDeadlineAt, urgentThresholdIso),
          ),
        ),
    ]);

    if (expiredSessions.length > 0) {
      await db.delete(schema.adminSessions).where(lte(schema.adminSessions.expiresAt, nowIso));
    }
    if (expiredRates.length > 0) {
      await db.delete(schema.rateLimits).where(lte(schema.rateLimits.resetAt, nowIso));
    }

    let reminderSent = false;
    if (urgentRows.length > 0) {
      const digest = urgentRows.map((row) => ({
        ticketCode: row.ticketCode,
        category: row.category as AspirationCategory,
        hoursRemaining:
          (new Date(row.slaDeadlineAt).getTime() - now.getTime()) / (1000 * 60 * 60),
      }));
      reminderSent = await sendAdminNotificationEmail(buildSlaReminderEmail(digest));
    }

    return NextResponse.json(
      {
        ok: true,
        prunedSessions: expiredSessions.length,
        prunedRateLimits: expiredRates.length,
        urgentTickets: urgentRows.length,
        reminderSent,
        at: nowIso,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    logServerError('api/internal/maintenance', err);
    return NextResponse.json({ error: 'Gagal menjalankan tugas pemeliharaan.' }, { status: 500 });
  }
}
