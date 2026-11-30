import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'legislasi' });
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const title = String(formData.get('title') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim();
  const stage = Number(formData.get('stage') ?? 1);
  const sortOrder = Number(formData.get('sortOrder') ?? 10);

  if (!title) {
    return NextResponse.json({ error: 'Judul RUU wajib diisi.' }, { status: 400 });
  }

  const slugBase = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  let academicPaperUrl: string | null = null;
  let draftUrl: string | null = null;

  const academicFile = formData.get('academicPaper');
  if (academicFile instanceof File && academicFile.size > 0) {
    if (academicFile.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Naskah Akademik harus berformat PDF.' }, { status: 400 });
    }
    const p = `${slug}/naskah-akademik.pdf`;
    await auth.adminDb.storage
      .from('bills')
      .upload(p, Buffer.from(await academicFile.arrayBuffer()), {
        contentType: 'application/pdf',
        upsert: true,
      });
    academicPaperUrl = auth.adminDb.storage.from('bills').getPublicUrl(p).data.publicUrl;
  }

  const draftFile = formData.get('draftPdf');
  if (draftFile instanceof File && draftFile.size > 0) {
    if (draftFile.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Draf RUU harus berformat PDF.' }, { status: 400 });
    }
    const p = `${slug}/draf-ruu.pdf`;
    await auth.adminDb.storage
      .from('bills')
      .upload(p, Buffer.from(await draftFile.arrayBuffer()), {
        contentType: 'application/pdf',
        upsert: true,
      });
    draftUrl = auth.adminDb.storage.from('bills').getPublicUrl(p).data.publicUrl;
  }

  const now = new Date();
  const consultStart = stage === 3 ? now.toISOString() : null;
  const consultEnd =
    stage === 3 ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() : null;
  const enactedAt = stage === 5 ? now.toISOString().slice(0, 10) : null;

  const { data, error } = await auth.adminDb
    .from('bills')
    .insert({
      slug,
      title,
      summary,
      stage,
      academic_paper_url: academicPaperUrl,
      draft_url: draftUrl,
      consult_start: consultStart,
      consult_end: consultEnd,
      enacted_at: enactedAt,
      sort_order: sortOrder,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal menambahkan RUU.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_bill',
    tableName: 'bills',
    rowId: data.id,
    metadata: { title, stage },
  });

  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'legislasi' });
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const id = String(formData.get('id') ?? '');
  if (!id) {
    return NextResponse.json({ error: 'ID RUU wajib diisi.' }, { status: 400 });
  }

  const stage = Number(formData.get('stage'));
  const title = formData.get('title') ? String(formData.get('title')).trim() : undefined;
  const summary = formData.get('summary') ? String(formData.get('summary')).trim() : undefined;
  const openSevenDays = String(formData.get('openSevenDays') ?? 'false') === 'true';
  const resultingRegId = formData.has('resultingRegulationId')
    ? String(formData.get('resultingRegulationId') ?? '').trim() || null
    : undefined;

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (title) updates.title = title;
  if (typeof summary === 'string') updates.summary = summary;
  if (resultingRegId !== undefined) updates.resulting_regulation_id = resultingRegId;
  if (stage >= 1 && stage <= 5) {
    updates.stage = stage;
    if (stage === 5) {
      updates.enacted_at = new Date().toISOString().slice(0, 10);
    }
  }
  if (openSevenDays) {
    const now = new Date();
    updates.stage = 3;
    updates.consult_start = now.toISOString();
    updates.consult_end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  }

  const academicFile = formData.get('academicPaper');
  if (academicFile instanceof File && academicFile.size > 0 && academicFile.type === 'application/pdf') {
    const p = `${id}/naskah-akademik-${Date.now()}.pdf`;
    await auth.adminDb.storage
      .from('bills')
      .upload(p, Buffer.from(await academicFile.arrayBuffer()), {
        contentType: 'application/pdf',
        upsert: true,
      });
    updates.academic_paper_url = auth.adminDb.storage.from('bills').getPublicUrl(p).data.publicUrl;
  }

  const draftFile = formData.get('draftPdf');
  if (draftFile instanceof File && draftFile.size > 0 && draftFile.type === 'application/pdf') {
    const p = `${id}/draf-ruu-${Date.now()}.pdf`;
    await auth.adminDb.storage
      .from('bills')
      .upload(p, Buffer.from(await draftFile.arrayBuffer()), {
        contentType: 'application/pdf',
        upsert: true,
      });
    updates.draft_url = auth.adminDb.storage.from('bills').getPublicUrl(p).data.publicUrl;
  }

  const { data, error } = await auth.adminDb
    .from('bills')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui RUU.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_bill',
    tableName: 'bills',
    rowId: id,
    metadata: updates,
  });

  return NextResponse.json({ item: data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'legislasi' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID RUU wajib diisi.' }, { status: 400 });
  }

  const { error } = await auth.adminDb.from('bills').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus RUU.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'delete_bill',
    tableName: 'bills',
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
