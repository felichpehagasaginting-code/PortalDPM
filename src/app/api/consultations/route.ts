import { NextResponse } from 'next/server';
import { writeAuditLog } from '@/lib/audit';
import { validateActiveStudentNim } from '@/lib/nim-validator';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { consultationCreateSchema, isConsultationOpen } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = await checkRateLimit('consultations', ip, 6, 3600);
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

  const parsed = consultationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Periksa kembali isian formulir.' },
      { status: 400 },
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Layanan uji publik belum terhubung ke database.' },
      { status: 503 },
    );
  }

  const { data: bill, error: billErr } = await admin
    .from('bills')
    .select('id, title, stage, consult_start, consult_end')
    .eq('id', parsed.data.billId)
    .maybeSingle();

  if (billErr || !bill) {
    return NextResponse.json({ error: 'Rancangan undang-undang tidak ditemukan.' }, { status: 404 });
  }

  if (!isConsultationOpen(bill.stage, bill.consult_start, bill.consult_end)) {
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

  const normalizedArticle = parsed.data.articleRef.trim();
  const { data: duplicate } = await admin
    .from('consultations')
    .select('id')
    .eq('bill_id', bill.id)
    .eq('nim_hash', nimCheck.nimHash)
    .ilike('article_ref', normalizedArticle)
    .maybeSingle();

  if (duplicate) {
    return NextResponse.json(
      {
        error: `Kamu sudah mengirim masukan untuk ${normalizedArticle} pada RUU ini.`,
      },
      { status: 409 },
    );
  }

  const { data: inserted, error: insertErr } = await admin
    .from('consultations')
    .insert({
      bill_id: bill.id,
      nim_hash: nimCheck.nimHash,
      prodi: parsed.data.prodi,
      article_ref: normalizedArticle,
      feedback: parsed.data.feedback,
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: 'Gagal menyimpan masukan pasal. Coba ulangi beberapa saat lagi.' },
      { status: 500 },
    );
  }

  await writeAuditLog({
    actorId: null,
    role: 'student',
    action: 'submit_consultation',
    tableName: 'consultations',
    rowId: inserted.id,
    metadata: { bill_id: bill.id, prodi: parsed.data.prodi, article_ref: parsed.data.articleRef },
  });

  return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
}
