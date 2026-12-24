import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { decryptVaultValue } from '@/lib/crypto';
import { mapAspiration } from '@/lib/mappers';
import type { AspirationStatus } from '@/types/database';

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'aspirasi' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    id: string;
    status?: AspirationStatus;
    resolutionNote?: string;
  };

  if (!body.id || (!body.status && typeof body.resolutionNote !== 'string')) {
    return NextResponse.json(
      { error: 'ID dan status atau catatan tindak lanjut wajib diisi.' },
      { status: 400 },
    );
  }

  const existingRows = await auth.db
    .select()
    .from(schema.aspirations)
    .where(eq(schema.aspirations.id, body.id))
    .limit(1);

  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'Tiket tidak ditemukan.' }, { status: 404 });
  }
  const existing = existingRows[0];

  const nowIso = new Date().toISOString();
  const nextStatus = body.status ?? (existing.status as AspirationStatus);

  await auth.db
    .update(schema.aspirations)
    .set({
      status: nextStatus,
      updatedAt: nowIso,
      resolutionNote:
        typeof body.resolutionNote === 'string'
          ? body.resolutionNote.trim()
          : existing.resolutionNote,
      firstResponseAt:
        !existing.firstResponseAt && nextStatus !== 'diterima' ? nowIso : existing.firstResponseAt,
      verifiedAt:
        nextStatus === 'diverifikasi' && !existing.verifiedAt ? nowIso : existing.verifiedAt,
      inProgressAt:
        nextStatus === 'diproses' && !existing.inProgressAt ? nowIso : existing.inProgressAt,
      resolvedAt: nextStatus === 'selesai' && !existing.resolvedAt ? nowIso : existing.resolvedAt,
    })
    .where(eq(schema.aspirations.id, body.id));

  const updatedRows = await auth.db
    .select()
    .from(schema.aspirations)
    .where(eq(schema.aspirations.id, body.id))
    .limit(1);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: body.status ? 'update_aspiration_status' : 'update_aspiration_note',
    tableName: 'aspirations',
    rowId: body.id,
    metadata: {
      ticket_code: existing.ticketCode,
      from_status: existing.status,
      to_status: nextStatus,
    },
  });

  return NextResponse.json({ item: mapAspiration(updatedRows[0]) });
}

/**
 * Explicit identity reveal from `reporter_vault`, strictly gated to Dewan Inti
 * (superadmin) and Komisi III (aspirasi scope), with mandatory reason logged to audit_logs.
 */
export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'aspirasi' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as { aspirationId?: string; reason?: string };
  if (!body.aspirationId || !body.reason || body.reason.trim().length < 10) {
    return NextResponse.json(
      {
        error:
          'Isi alasan pembukaan brankas identitas minimal 10 karakter untuk dicatat di audit log.',
      },
      { status: 400 },
    );
  }

  const vaultRows = await auth.db
    .select()
    .from(schema.reporterVault)
    .where(eq(schema.reporterVault.aspirationId, body.aspirationId))
    .limit(1);

  if (vaultRows.length === 0) {
    return NextResponse.json(
      { error: 'Data identitas terenkripsi tidak ditemukan.' },
      { status: 404 },
    );
  }
  const vault = vaultRows[0];

  const nim = decryptVaultValue(vault.nimEncrypted);
  const contact = vault.contactEncrypted ? decryptVaultValue(vault.contactEncrypted) : null;

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'reveal_reporter_vault',
    tableName: 'reporter_vault',
    rowId: body.aspirationId,
    metadata: { reason: body.reason.trim() },
  });

  return NextResponse.json({ nim, contact });
}
