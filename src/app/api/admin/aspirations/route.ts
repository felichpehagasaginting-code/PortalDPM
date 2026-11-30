import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';
import { decryptVaultValue } from '@/lib/crypto';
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

  const { data: existing, error: fetchErr } = await auth.adminDb
    .from('aspirations')
    .select('*')
    .eq('id', body.id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: 'Tiket tidak ditemukan.' }, { status: 404 });
  }

  const nowIso = new Date().toISOString();
  const nextStatus = body.status ?? (existing.status as AspirationStatus);
  const updates: Record<string, unknown> = {
    status: nextStatus,
    updated_at: nowIso,
  };

  if (typeof body.resolutionNote === 'string') {
    updates.resolution_note = body.resolutionNote.trim();
  }
  if (!existing.first_response_at && nextStatus !== 'diterima') {
    updates.first_response_at = nowIso;
  }
  if (nextStatus === 'diverifikasi' && !existing.verified_at) {
    updates.verified_at = nowIso;
  }
  if (nextStatus === 'diproses' && !existing.in_progress_at) {
    updates.in_progress_at = nowIso;
  }
  if (nextStatus === 'selesai' && !existing.resolved_at) {
    updates.resolved_at = nowIso;
  }

  const { data: updated, error: updErr } = await auth.adminDb
    .from('aspirations')
    .update(updates)
    .eq('id', body.id)
    .select('*')
    .single();

  if (updErr || !updated) {
    return NextResponse.json({ error: 'Gagal memperbarui status tiket.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: body.status ? 'update_aspiration_status' : 'update_aspiration_note',
    tableName: 'aspirations',
    rowId: body.id,
    metadata: {
      ticket_code: existing.ticket_code,
      from_status: existing.status,
      to_status: nextStatus,
    },
  });

  return NextResponse.json({ item: updated });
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
      { error: 'Isi alasan pembukaan brankas identitas minimal 10 karakter untuk dicatat di audit log.' },
      { status: 400 },
    );
  }

  const { data: vault, error } = await auth.adminDb
    .from('reporter_vault')
    .select('*')
    .eq('aspiration_id', body.aspirationId)
    .maybeSingle();

  if (error || !vault) {
    return NextResponse.json(
      { error: 'Data identitas terenkripsi tidak ditemukan.' },
      { status: 404 },
    );
  }

  const nim = decryptVaultValue(vault.nim_encrypted);
  const contact = vault.contact_encrypted ? decryptVaultValue(vault.contact_encrypted) : null;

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
