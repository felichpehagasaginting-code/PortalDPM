import { NextResponse } from 'next/server';
import { getD1Binding } from '@/db';
import { logServerError } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();
  const d1 = await getD1Binding();

  if (!d1) {
    return NextResponse.json(
      { ok: true, db: 'unbound', timestamp },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    await d1.prepare('SELECT 1 AS alive').first();
    return NextResponse.json(
      { ok: true, db: 'up', timestamp },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    logServerError('api/health', err);
    return NextResponse.json(
      { ok: false, db: 'down', timestamp },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
