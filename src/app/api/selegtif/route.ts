import { NextResponse } from 'next/server';
import { writeAuditLog } from '@/lib/audit';
import { encryptVaultValue } from '@/lib/crypto';
import { validateActiveStudentNim } from '@/lib/nim-validator';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { selegtifRegisterSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = await checkRateLimit('selegtif', ip, 5, 3600);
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

  const parsed = selegtifRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Periksa kembali data pendaftaran.' },
      { status: 400 },
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Layanan pendaftaran belum terhubung ke database.' },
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

  const { data: existing } = await admin
    .from('selegtif_registrations')
    .select('id')
    .eq('nim_hash', nimCheck.nimHash)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: 'NIM ini sudah terdaftar pada program SELEGTIF CWE.' },
      { status: 409 },
    );
  }

  const fullNameEncrypted = encryptVaultValue(parsed.data.fullName);
  const { data: inserted, error } = await admin
    .from('selegtif_registrations')
    .insert({
      nim_hash: nimCheck.nimHash,
      full_name_encrypted: fullNameEncrypted,
      prodi: parsed.data.prodi,
      angkatan: parsed.data.angkatan,
      motivation: parsed.data.motivation,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return NextResponse.json(
      { error: 'Gagal menyimpan pendaftaran SELEGTIF CWE. Coba ulangi.' },
      { status: 500 },
    );
  }

  await writeAuditLog({
    actorId: null,
    role: 'student',
    action: 'register_selegtif',
    tableName: 'selegtif_registrations',
    rowId: inserted.id,
    metadata: { prodi: parsed.data.prodi, angkatan: parsed.data.angkatan },
  });

  return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
}
