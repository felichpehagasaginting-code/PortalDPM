import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'aspirasi' });
  if ('error' in auth) return auth.error;

  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const fd = await request.formData();
    const title = String(fd.get('title') ?? '').trim();
    const topic = String(fd.get('topic') ?? '').trim();
    const recommendationSummary = String(fd.get('recommendationSummary') ?? '').trim();
    const directorateStatus = String(fd.get('directorateStatus') ?? 'diajukan');
    const directorateNote = String(fd.get('directorateNote') ?? '').trim() || null;
    const file = fd.get('pdf');

    if (!title || !topic || !recommendationSummary) {
      return NextResponse.json(
        { error: 'Judul, topik, dan ringkasan rekomendasi Policy Brief wajib diisi.' },
        { status: 400 },
      );
    }

    let pdfUrl: string | null = null;
    if (file instanceof File && file.size > 0) {
      if (file.type !== 'application/pdf') {
        return NextResponse.json({ error: 'Dokumen harus berformat PDF.' }, { status: 400 });
      }
      const p = `policy-briefs/${Date.now()}-${crypto.randomUUID()}.pdf`;
      const { error: upErr } = await auth.adminDb.storage
        .from('reports')
        .upload(p, Buffer.from(await file.arrayBuffer()), {
          contentType: 'application/pdf',
          upsert: false,
        });
      if (upErr) {
        return NextResponse.json({ error: 'Gagal mengunggah PDF Policy Brief.' }, { status: 500 });
      }
      pdfUrl = auth.adminDb.storage.from('reports').getPublicUrl(p).data.publicUrl;
    }

    const { data, error } = await auth.adminDb
      .from('policy_briefs')
      .insert({
        title,
        topic,
        recommendation_summary: recommendationSummary,
        directorate_status: directorateStatus,
        directorate_note: directorateNote,
        pdf_url: pdfUrl,
      })
      .select('*')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Gagal menyimpan Policy Brief.' }, { status: 500 });
    }

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'create_policy_brief',
      tableName: 'policy_briefs',
      rowId: data.id,
      metadata: { title, topic },
    });

    return NextResponse.json({ item: data }, { status: 201 });
  }

  const body = (await request.json()) as {
    kind: 'skma';
    waveNumber: number;
    title: string;
    targetPct: number;
    currentPct: number;
    surveyUrl?: string;
    isActive?: boolean;
    notes?: string;
  };

  if (!body.title?.trim()) {
    return NextResponse.json({ error: 'Judul survei SKMA wajib diisi.' }, { status: 400 });
  }

  const { data, error } = await auth.adminDb
    .from('skma_waves')
    .insert({
      wave_number: Number(body.waveNumber || 1),
      title: body.title.trim(),
      target_pct: Number(body.targetPct ?? 60),
      current_pct: Number(body.currentPct ?? 0),
      survey_url: body.surveyUrl?.trim() || null,
      is_active: Boolean(body.isActive),
      notes: body.notes?.trim() || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal menyimpan gelombang SKMA.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_skma_wave',
    tableName: 'skma_waves',
    rowId: data.id,
    metadata: { title: data.title, wave_number: data.wave_number },
  });

  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'aspirasi' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    kind: 'skma' | 'brief';
    id: string;
    currentPct?: number;
    isActive?: boolean;
    directorateStatus?: string;
    directorateNote?: string;
  };

  if (body.kind === 'skma') {
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.currentPct === 'number') updates.current_pct = body.currentPct;
    if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;

    const { data, error } = await auth.adminDb
      .from('skma_waves')
      .update(updates)
      .eq('id', body.id)
      .select('*')
      .single();
    if (error || !data) {
      return NextResponse.json({ error: 'Gagal memperbarui SKMA.' }, { status: 500 });
    }
    return NextResponse.json({ item: data });
  }

  const updates: Record<string, unknown> = {};
  if (body.directorateStatus) updates.directorate_status = body.directorateStatus;
  if (typeof body.directorateNote === 'string') {
    updates.directorate_note = body.directorateNote.trim() || null;
  }

  const { data, error } = await auth.adminDb
    .from('policy_briefs')
    .update(updates)
    .eq('id', body.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui status Policy Brief.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_policy_brief',
    tableName: 'policy_briefs',
    rowId: body.id,
    metadata: updates,
  });

  return NextResponse.json({ item: data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'aspirasi' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const kind = searchParams.get('kind') ?? 'brief';
  if (!id) {
    return NextResponse.json({ error: 'ID wajib diisi.' }, { status: 400 });
  }

  const table = kind === 'skma' ? 'skma_waves' : 'policy_briefs';
  const { error } = await auth.adminDb.from(table).delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus item riset.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
