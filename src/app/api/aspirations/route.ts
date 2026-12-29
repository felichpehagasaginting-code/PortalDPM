import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { writeAuditLog } from '@/lib/audit';
import { encryptVaultValue } from '@/lib/crypto';
import { logServerError } from '@/lib/logger';
import { validateActiveStudentNim } from '@/lib/nim-validator';
import {
  buildNewAspirationEmail,
  scheduleBackgroundTask,
  sendAdminNotificationEmail,
} from '@/lib/notify';
import { allocateTicketCode } from '@/lib/queries/tickets';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isTurnstileEnforced, verifyTurnstileToken } from '@/lib/turnstile';
import { aspirationCreateSchema } from '@/lib/validation';
import { validateAttachmentForD1 } from '@/lib/validation-url';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipCap = isTurnstileEnforced() ? 30 : 5;
  const limit = await checkRateLimit('aspirations', ip, ipCap, 3600);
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

  const turnstileToken = String(formData.get('turnstileToken') ?? '');
  const tsCheck = await verifyTurnstileToken(turnstileToken, ip);
  if (!tsCheck.ok) {
    return NextResponse.json({ error: tsCheck.error ?? 'Verifikasi keamanan gagal.' }, { status: 400 });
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

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { error: 'Layanan aspirasi belum terhubung ke database Cloudflare D1.' },
      { status: 503 },
    );
  }

  const nimCheck = await validateActiveStudentNim(parsed.data.nim);
  if (!nimCheck.valid || !nimCheck.nimHash || !nimCheck.normalizedNim) {
    return NextResponse.json(
      {
        error: nimCheck.error ?? 'NIM tidak ditemukan. Periksa 9 digit NIM di kartu mahasiswamu.',
      },
      { status: 400 },
    );
  }

  const nimLimit = await checkRateLimit('aspirations_nim', nimCheck.nimHash, 3, 3600);
  if (!nimLimit.allowed) {
    return NextResponse.json(
      {
        error: 'Batas pengiriman aspirasi untuk NIM ini tercapai untuk jam ini. Coba lagi nanti.',
      },
      { status: 429 },
    );
  }

  let attachmentMeta: { mimeType: string; bytes: Buffer; sizeBytes: number } | null = null;
  const file = formData.get('attachment');
  if (file instanceof File && file.size > 0) {
    const check = validateAttachmentForD1(file.type, file.size);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    attachmentMeta = { mimeType: file.type, bytes, sizeBytes: bytes.length };
  }

  const id = crypto.randomUUID();
  const ticketCode = await allocateTicketCode();
  const now = new Date();
  const nowIso = now.toISOString();
  const slaDeadlineAt = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
  const attachmentUrl = attachmentMeta
    ? `/api/admin/aspirations/attachment?id=${encodeURIComponent(id)}`
    : null;

  try {
    await db.insert(schema.aspirations).values({
      id,
      ticketCode,
      category: parsed.data.category,
      description: parsed.data.description,
      attachmentUrl,
      isAnonymous: parsed.data.isAnonymous,
      nimHash: nimCheck.nimHash,
      status: 'diterima',
      slaDeadlineAt,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const nimEncrypted = encryptVaultValue(nimCheck.normalizedNim);
    const contactEncrypted = parsed.data.contact ? encryptVaultValue(parsed.data.contact) : null;

    await db.insert(schema.reporterVault).values({
      aspirationId: id,
      nimEncrypted,
      contactEncrypted,
      createdAt: nowIso,
    });

    if (attachmentMeta) {
      await db.insert(schema.aspirationAttachments).values({
        aspirationId: id,
        mimeType: attachmentMeta.mimeType,
        sizeBytes: attachmentMeta.sizeBytes,
        bytes: attachmentMeta.bytes,
        createdAt: nowIso,
      });
    }
  } catch (err) {
    logServerError('api/aspirations:insert', err, { category: parsed.data.category });
    await db.delete(schema.aspirations).where(eq(schema.aspirations.id, id));
    return NextResponse.json(
      { error: 'Gagal menyimpan aspirasi secara aman. Pengiriman dibatalkan.' },
      { status: 500 },
    );
  }

  await writeAuditLog({
    actorId: null,
    role: 'student',
    action: 'create_aspiration',
    tableName: 'aspirations',
    rowId: id,
    metadata: {
      ticket_code: ticketCode,
      category: parsed.data.category,
      is_anonymous: parsed.data.isAnonymous,
      has_attachment: Boolean(attachmentMeta),
    },
  });

  await scheduleBackgroundTask(
    sendAdminNotificationEmail(
      buildNewAspirationEmail({
        ticketCode,
        category: parsed.data.category,
        isAnonymous: parsed.data.isAnonymous,
        slaDeadlineAt,
      }),
    ),
  );

  return NextResponse.json(
    {
      ticketCode,
      slaDeadlineAt,
    },
    { status: 201 },
  );
}
