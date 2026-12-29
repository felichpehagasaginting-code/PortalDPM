import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { writeAuditLog } from '@/lib/audit';
import { encryptVaultValue } from '@/lib/crypto';
import { validateActiveStudentNim } from '@/lib/nim-validator';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isTurnstileEnforced, verifyTurnstileToken } from '@/lib/turnstile';
import { selegtifRegisterSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipCap = isTurnstileEnforced() ? 30 : 5;
  const limit = await checkRateLimit('selegtif', ip, ipCap, 3600);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan pendaftaran dari perangkat ini. Coba lagi nanti.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const turnstileToken =
    typeof body === 'object' && body !== null && 'turnstileToken' in body
      ? String((body as { turnstileToken?: unknown }).turnstileToken ?? '')
      : '';
  const tsCheck = await verifyTurnstileToken(turnstileToken, ip);
  if (!tsCheck.ok) {
    return NextResponse.json({ error: tsCheck.error ?? 'Verifikasi keamanan gagal.' }, { status: 400 });
  }

  const parsed = selegtifRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Periksa kembali data pendaftaran.' },
      { status: 400 },
    );
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { error: 'Layanan pendaftaran belum terhubung ke database Cloudflare D1.' },
      { status: 503 },
    );
  }

  const nimCheck = await validateActiveStudentNim(parsed.data.nim);
  if (!nimCheck.valid || !nimCheck.nimHash) {
    return NextResponse.json(
      { error: nimCheck.error ?? 'NIM tidak ditemukan. Periksa 9 digit NIM di kartu mahasiswamu.' },
      { status: 400 },
    );
  }

  const existing = await db
    .select({ id: schema.selegtifRegistrations.id })
    .from(schema.selegtifRegistrations)
    .where(eq(schema.selegtifRegistrations.nimHash, nimCheck.nimHash))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      { error: 'NIM ini sudah terdaftar pada program SELEGTIF CWE.' },
      { status: 409 },
    );
  }

  const id = crypto.randomUUID();
  const fullNameEncrypted = encryptVaultValue(parsed.data.fullName);

  await db.insert(schema.selegtifRegistrations).values({
    id,
    nimHash: nimCheck.nimHash,
    fullNameEncrypted,
    prodi: parsed.data.prodi,
    angkatan: parsed.data.angkatan,
    motivation: parsed.data.motivation,
    status: 'terdaftar',
    createdAt: new Date().toISOString(),
  });

  await writeAuditLog({
    actorId: null,
    role: 'student',
    action: 'register_selegtif',
    tableName: 'selegtif_registrations',
    rowId: id,
    metadata: { prodi: parsed.data.prodi, angkatan: parsed.data.angkatan },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
