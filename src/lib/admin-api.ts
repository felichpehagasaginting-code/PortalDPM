import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { canAccessScope, getCurrentAdmin } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';
import type { AdminScope } from '@/types/database';

export async function requireApiAdmin(options?: {
  scope?: AdminScope;
  superadminOnly?: boolean;
}) {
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
