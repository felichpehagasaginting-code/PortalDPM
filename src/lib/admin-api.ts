import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { canAccessScope, getCurrentAdmin } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';
import type { AdminScope } from '@/types/database';

function extractHost(urlValue: string): string | null {
  try {
    return new URL(urlValue).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Verifies same-origin browser metadata (Sec-Fetch-Site, Origin, Referer) against Host.
 * Exported as a pure helper so security unit tests can cover cross-origin rejections.
 */
export function isSameOriginRequest(reqHeaders: Headers): boolean {
  const fetchSite = reqHeaders.get('sec-fetch-site')?.trim().toLowerCase();
  if (fetchSite === 'cross-site') {
    return false;
  }

  const expectedHost = (
    reqHeaders.get('x-forwarded-host') ??
    reqHeaders.get('host') ??
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  const origin = reqHeaders.get('origin')?.trim();
  if (origin) {
    if (!expectedHost) return false;
    const originHost = extractHost(origin);
    if (!originHost || originHost !== expectedHost) {
      return false;
    }
  }

  const referer = reqHeaders.get('referer')?.trim();
  if (!origin && referer && expectedHost) {
    const refererHost = extractHost(referer);
    if (!refererHost || refererHost !== expectedHost) {
      return false;
    }
  }

  return true;
}

export async function requireApiAdmin(options?: {
  scope?: AdminScope;
  superadminOnly?: boolean;
}) {
  const reqHeaders = await headers();
  if (!isSameOriginRequest(reqHeaders)) {
    return {
      error: NextResponse.json(
        { error: 'Permintaan lintas origin ditolak.' },
        { status: 403 },
      ),
    };
  }

  const session = await getCurrentAdmin();
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Sesi admin tidak valid.' }, { status: 401 }),
    };
  }
  if (options?.superadminOnly && session.profile.role !== 'superadmin') {
    return {
      error: NextResponse.json(
        { error: 'Hanya Ketua Umum / superadmin yang berwenang.' },
        { status: 403 },
      ),
    };
  }
  if (options?.scope && !canAccessScope(session.profile, options.scope)) {
    return {
      error: NextResponse.json({ error: 'Kamu tidak punya akses untuk modul ini.' }, { status: 403 }),
    };
  }
  const db = await getDb();
  if (!db) {
    return {
      error: NextResponse.json({ error: 'Database Cloudflare D1 belum terhubung.' }, { status: 503 }),
    };
  }
  return { session, db, writeAuditLog };
}
