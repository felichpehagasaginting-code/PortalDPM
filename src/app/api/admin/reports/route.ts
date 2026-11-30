import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';
import { canAccessScope, getCurrentAdmin } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';
import { removeStorageObjectByUrl } from '@/lib/storage-cleanup';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

async function requireReportAdmin() {
  const session = await getCurrentAdmin();
  if (!session) {
    return { error: NextResponse.json({ error: 'Sesi admin tidak valid.' }, { status: 401 }) };
  }
  if (!canAccessScope(session.profile, 'kpi') && !canAccessScope(session.profile, 'keuangan')) {
    return { error: NextResponse.json({ error: 'Akses modul laporan ditolak.' }, { status: 403 }) };
  }
  const adminDb = createAdminSupabaseClient();
  if (!adminDb) {
    return { error: NextResponse.json({ error: 'Database tidak tersedia.' }, { status: 503 }) };
  }
  return { session, adminDb };
}

export async function POST(request: Request) {
  const auth = await requireReportAdmin();
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const kind = String(formData.get('kind') ?? 'audit_triwulan');
  const title = String(formData.get('title') ?? '').trim();
  const periodLabel = String(formData.get('periodLabel') ?? '').trim();
  const publishedAt = String(formData.get('publishedAt') ?? new Date().toISOString().slice(0, 10));
  const file = formData.get('pdf');

  if (!title || !periodLabel || !(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: 'Judul, periode laporan, dan file PDF wajib diisi.' },
      { status: 400 },
    );
  }
  if (file.type !== 'application/pdf') {
    return NextResponse.json({ error: 'Laporan harus berformat PDF.' }, { status: 400 });
  }

  const path = `${kind}/${Date.now()}-${crypto.randomUUID()}.pdf`;
  const { error: upErr } = await auth.adminDb.storage
    .from('reports')
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: 'application/pdf',
      upsert: false,
    });

  if (upErr) {
    return NextResponse.json({ error: 'Gagal mengunggah PDF laporan.' }, { status: 500 });
  }

  const pdfUrl = auth.adminDb.storage.from('reports').getPublicUrl(path).data.publicUrl;
  const { data, error } = await auth.adminDb
    .from('financial_reports')
    .insert({
      kind,
      title,
      period_label: periodLabel,
      published_at: publishedAt,
      pdf_url: pdfUrl,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal menyimpan data laporan.' }, { status: 500 });
  }

  await writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_financial_report',
    tableName: 'financial_reports',
    rowId: data.id,
    metadata: { kind, title, period_label: periodLabel },
  });

  return NextResponse.json({ item: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kpi' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID laporan wajib diisi.' }, { status: 400 });
  }

  const { data: existing } = await auth.adminDb
    .from('financial_reports')
    .select('pdf_url')
    .eq('id', id)
    .maybeSingle();

  const { error } = await auth.adminDb.from('financial_reports').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus laporan.' }, { status: 500 });
  }

  await removeStorageObjectByUrl(auth.adminDb, 'reports', existing?.pdf_url);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'delete_financial_report',
    tableName: 'financial_reports',
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
