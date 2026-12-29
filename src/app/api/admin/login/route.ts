import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, schema } from '@/db';
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  generateSessionToken,
  sha256Hex,
  verifyPassword,
} from '@/lib/password';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifyTurnstileToken } from '@/lib/turnstile';

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter.'),
  turnstileToken: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = await checkRateLimit('admin_login', ip, 10, 900);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data login tidak valid.' },
      { status: 400 },
    );
  }

  const tsCheck = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!tsCheck.ok) {
    return NextResponse.json({ error: tsCheck.error ?? 'Verifikasi keamanan gagal.' }, { status: 400 });
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { error: 'Database Cloudflare D1 belum terhubung di environment ini.' },
      { status: 503 },
    );
  }

  const emailNormalized = parsed.data.email.toLowerCase();
  const rows = await db
    .select({
      user: schema.adminUsers,
      profile: schema.adminProfiles,
    })
    .from(schema.adminUsers)
    .innerJoin(schema.adminProfiles, eq(schema.adminProfiles.userId, schema.adminUsers.id))
    .where(eq(schema.adminUsers.email, emailNormalized))
    .limit(1);

  if (rows.length === 0 || !rows[0].profile.isActive) {
    return NextResponse.json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
  }

  const ok = await verifyPassword(parsed.data.password, rows[0].user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
  }

  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();

  await db.insert(schema.adminSessions).values({
    id: crypto.randomUUID(),
    userId: rows[0].user.id,
    tokenHash,
    expiresAt,
    createdAt: now.toISOString(),
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
