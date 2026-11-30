import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';
import { removeStorageObjectByUrl } from '@/lib/storage-cleanup';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'jdih' });
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const kind = String(formData.get('kind') ?? 'regulation');

  if (kind === 'minute') {
    const type = String(formData.get('type') ?? 'paripurna');
    const title = String(formData.get('title') ?? '').trim();
    const meetingDate = String(formData.get('meetingDate') ?? '');
    const file = formData.get('pdf');

    if (!title || !meetingDate || !(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: 'Judul, tanggal sidang, dan file PDF wajib diisi.' },
        { status: 400 },
      );
    }
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Dokumen harus berformat PDF.' }, { status: 400 });
    }

    const path = `${new Date().getUTCFullYear()}/${crypto.randomUUID()}.pdf`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await auth.adminDb.storage
      .from('minutes')
      .upload(path, buffer, { contentType: 'application/pdf', upsert: false });

    if (uploadErr) {
      return NextResponse.json({ error: 'Gagal mengunggah PDF risalah.' }, { status: 500 });
    }

    const { data: pub } = auth.adminDb.storage.from('minutes').getPublicUrl(path);
    const { data: row, error: insErr } = await auth.adminDb
      .from('minutes')
      .insert({
        type,
        title,
        meeting_date: meetingDate,
        pdf_url: pub.publicUrl,
      })
      .select('*')
      .single();

    if (insErr || !row) {
      return NextResponse.json({ error: 'Gagal menyimpan data risalah.' }, { status: 500 });
    }

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'create_minute',
      tableName: 'minutes',
      rowId: row.id,
      metadata: { title, meeting_date: meetingDate },
    });

    return NextResponse.json({ item: row }, { status: 201 });
  }

  // Regulation upload
  const level = Number(formData.get('level') ?? 4);
  const docNumber = String(formData.get('docNumber') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim();
  const status = String(formData.get('status') ?? 'berlaku');
  const enactedAt = String(formData.get('enactedAt') ?? '');
  const supersedesId = String(formData.get('supersedesId') ?? '').trim() || null;
  const file = formData.get('pdf');

  if (!docNumber || !title || !enactedAt || !(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: 'Nomor dokumen, judul, tanggal pengesahan, dan file PDF wajib diisi.' },
      { status: 400 },
    );
  }
  if (file.type !== 'application/pdf') {
    return NextResponse.json({ error: 'Dokumen harus berformat PDF.' }, { status: 400 });
  }

  const path = `${new Date().getUTCFullYear()}/${crypto.randomUUID()}.pdf`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadErr } = await auth.adminDb.storage
    .from('regulations')
    .upload(path, buffer, { contentType: 'application/pdf', upsert: false });

  if (uploadErr) {
    return NextResponse.json({ error: 'Gagal mengunggah file PDF regulasi.' }, { status: 500 });
  }

  const { data: pub } = auth.adminDb.storage.from('regulations').getPublicUrl(path);
  const { data: row, error: insErr } = await auth.adminDb
    .from('regulations')
    .insert({
      level,
      doc_number: docNumber,
      title,
      summary,
      status,
      enacted_at: enactedAt,
      pdf_url: pub.publicUrl,
      supersedes_regulation_id: supersedesId,
      created_by: auth.session.userId,
    })
    .select('*')
    .single();

  if (insErr || !row) {
    return NextResponse.json({ error: 'Gagal menyimpan regulasi.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_regulation',
    tableName: 'regulations',
    rowId: row.id,
    metadata: { doc_number: docNumber, title, level },
  });

  return NextResponse.json({ item: row }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'jdih' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    id: string;
    status?: string;
    title?: string;
    summary?: string;
    docNumber?: string;
    level?: number;
    enactedAt?: string;
    supersedesRegulationId?: string | null;
  };

  if (!body.id) {
    return NextResponse.json({ error: 'ID regulasi wajib diisi.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status) updates.status = body.status;
  if (body.title) updates.title = body.title.trim();
  if (typeof body.summary === 'string') updates.summary = body.summary.trim();
  if (body.docNumber) updates.doc_number = body.docNumber.trim();
  if (body.level) updates.level = body.level;
  if (body.enactedAt) updates.enacted_at = body.enactedAt;
  if (body.supersedesRegulationId !== undefined) {
    updates.supersedes_regulation_id = body.supersedesRegulationId || null;
  }

  const { data, error } = await auth.adminDb
    .from('regulations')
    .update(updates)
    .eq('id', body.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui regulasi.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_regulation',
    tableName: 'regulations',
    rowId: body.id,
    metadata: updates,
  });

  return NextResponse.json({ item: data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'jdih' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const kind = searchParams.get('kind') ?? 'regulation';
  if (!id) {
    return NextResponse.json({ error: 'ID dokumen wajib diisi.' }, { status: 400 });
  }

  const table = kind === 'minute' ? 'minutes' : 'regulations';
  const bucket = kind === 'minute' ? 'minutes' : 'regulations';
  const { data: existing } = await auth.adminDb
    .from(table)
    .select('pdf_url')
    .eq('id', id)
    .maybeSingle();

  const { error } = await auth.adminDb.from(table).delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus dokumen.' }, { status: 500 });
  }

  await removeStorageObjectByUrl(auth.adminDb, bucket, existing?.pdf_url);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: `delete_${kind}`,
    tableName: table,
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
