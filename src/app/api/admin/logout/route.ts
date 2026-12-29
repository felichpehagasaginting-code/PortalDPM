import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { isSameOriginRequest } from '@/lib/admin-api';
import { SESSION_COOKIE_NAME, sha256Hex } from '@/lib/password';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request.headers)) {
    return NextResponse.json({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 });
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const db = await getDb();
    if (db) {
      const tokenHash = await sha256Hex(rawToken);
      await db
        .delete(schema.adminSessions)
        .where(eq(schema.adminSessions.tokenHash, tokenHash));
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
