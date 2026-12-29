import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { writeAuditLog } from '@/lib/audit';
import { validateActiveStudentNim } from '@/lib/nim-validator';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isTurnstileEnforced, verifyTurnstileToken } from '@/lib/turnstile';
import { consultationCreateSchema, isConsultationOpen } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipCap = isTurnstileEnforced() ? 30 : 6;
  const limit = await checkRateLimit('consultations', ip, ipCap, 3600);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Batas pengiriman masukan pasal tercapai untuk jam ini. Coba lagi beberapa saat lagi.',
      },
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

  const parsed = consultationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Periksa kembali isian formulir.' },
      { status: 400 },
    );
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { error: 'Layanan uji publik belum terhubung ke database Cloudflare D1.' },
      { status: 503 },
    );
  }

  const billRows = await db
    .select()
    .from(schema.bills)
    .where(eq(schema.bills.id, parsed.data.billId))
    .limit(1);

  if (billRows.length === 0) {
    return NextResponse.json({ error: 'Rancangan undang-undang tidak ditemukan.' }, { status: 404 });
  }
  const bill = billRows[0];

  if (!isConsultationOpen(bill.stage, bill.consultStart, bill.consultEnd)) {
    return NextResponse.json(
      { error: 'Masa uji publik 7 hari untuk rancangan ini sudah ditutup.' },
      { status: 400 },
    );
  }

  const nimCheck = await validateActiveStudentNim(parsed.data.nim);
  if (!nimCheck.valid || !nimCheck.nimHash) {
    return NextResponse.json(
      { error: nimCheck.error ?? 'NIM tidak ditemukan. Periksa 9 digit NIM di kartu mahasiswamu.' },
      { status: 400 },
    );
  }

  const nimLimit = await checkRateLimit('consultations_nim', nimCheck.nimHash, 6, 3600);
  if (!nimLimit.allowed) {
    return NextResponse.json(
      { error: 'Batas pengiriman masukan pasal untuk NIM ini tercapai. Coba lagi nanti.' },
      { status: 429 },
    );
  }

  const normalizedArticle = parsed.data.articleRef.trim();
  const existingRows = await db
    .select({ articleRef: schema.consultations.articleRef })
    .from(schema.consultations)
    .where(
      and(
        eq(schema.consultations.billId, bill.id),
        eq(schema.consultations.nimHash, nimCheck.nimHash),
      ),
    );

  const isDup = existingRows.some(
    (r) => r.articleRef.trim().toLowerCase() === normalizedArticle.toLowerCase(),
  );
  if (isDup) {
    return NextResponse.json(
      { error: `Kamu sudah mengirim masukan untuk ${normalizedArticle} pada RUU ini.` },
      { status: 409 },
    );
  }

  const id = crypto.randomUUID();
  await db.insert(schema.consultations).values({
    id,
    billId: bill.id,
    nimHash: nimCheck.nimHash,
    prodi: parsed.data.prodi,
    articleRef: normalizedArticle,
    feedback: parsed.data.feedback,
    createdAt: new Date().toISOString(),
  });

  await writeAuditLog({
    actorId: null,
    role: 'student',
    action: 'submit_consultation',
    tableName: 'consultations',
    rowId: id,
    metadata: { bill_id: bill.id, prodi: parsed.data.prodi, article_ref: normalizedArticle },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
