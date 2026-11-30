import { NextResponse } from 'next/server';
import { writeAuditLog } from '@/lib/audit';
import { encryptVaultValue } from '@/lib/crypto';
import { validateActiveStudentNim } from '@/lib/nim-validator';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { aspirationCreateSchema } from '@/lib/validation';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = await checkRateLimit('aspirations', ip, 5, 3600);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Batas pengiriman aspirasi dari perangkat ini tercapai untuk jam ini. Coba lagi nanti.',
      },
      { status: 429 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Format pengiriman tidak valid.' }, { status: 400 });
  }

  const rawPayload = {
    nim: String(formData.get('nim') ?? ''),
    category: String(formData.get('category') ?? ''),
    description: String(formData.get('description') ?? ''),
    isAnonymous: String(formData.get('isAnonymous') ?? 'true') !== 'false',
    contact: String(formData.get('contact') ?? ''),
  };

  const parsed = aspirationCreateSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Periksa kembali isian aspirasi kamu.' },
      { status: 400 },
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Layanan aspirasi belum terhubung ke database.' },
      { status: 503 },
    );
  }

  const nimCheck = await validateActiveStudentNim(parsed.data.nim);
  if (!nimCheck.valid || !nimCheck.nimHash || !nimCheck.normalizedNim) {
    return NextResponse.json(
      { error: nimCheck.error ?? 'NIM tidak ditemukan. Periksa 9 digit NIM di kartu mahasiswamu.' },
      { status: 400 },
    );
  }

  let attachmentPath: string | null = null;
  const file = formData.get('attachment');
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran lampiran foto maksimal 5 MB.' },
        { status: 400 },
      );
    }
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      return NextResponse.json(
        { error: 'Format lampiran harus berupa gambar JPG, PNG, atau WebP.' },
        { status: 400 },
      );
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await admin.storage
      .from('aspirations')
      .upload(path, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: 'Gagal mengunggah lampiran foto. Coba kirim ulang tanpa foto atau kompres lagi.' },
        { status: 500 },
      );
    }
    attachmentPath = path;
  }

  const { data: inserted, error: insertErr } = await admin
    .from('aspirations')
    .insert({
      category: parsed.data.category,
      description: parsed.data.description,
      attachment_url: attachmentPath,
      is_anonymous: parsed.data.isAnonymous,
      nim_hash: nimCheck.nimHash,
    })
    .select('id, ticket_code, sla_deadline_at')
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: 'Gagal menyimpan aspirasi. Coba ulangi beberapa saat lagi.' },
      { status: 500 },
    );
  }

  const nimEncrypted = encryptVaultValue(nimCheck.normalizedNim);
  const contactEncrypted = parsed.data.contact
    ? encryptVaultValue(parsed.data.contact)
    : null;

  const { error: vaultErr } = await admin.from('reporter_vault').insert({
    aspiration_id: inserted.id,
    nim_encrypted: nimEncrypted,
    contact_encrypted: contactEncrypted,
  });

  if (vaultErr) {
    await admin.from('aspirations').delete().eq('id', inserted.id);
    return NextResponse.json(
      { error: 'Gagal mengamankan identitas pelapor. Pengiriman dibatalkan.' },
      { status: 500 },
    );
  }

  await writeAuditLog({
    actorId: null,
    role: 'student',
    action: 'create_aspiration',
    tableName: 'aspirations',
    rowId: inserted.id,
    metadata: {
      ticket_code: inserted.ticket_code,
      category: parsed.data.category,
      is_anonymous: parsed.data.isAnonymous,
    },
  });

  return NextResponse.json(
    {
      ticketCode: inserted.ticket_code,
      slaDeadlineAt: inserted.sla_deadline_at,
    },
    { status: 201 },
  );
}
