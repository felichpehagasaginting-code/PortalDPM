import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, schema } from '@/db';
import { isSameOriginRequest } from '@/lib/admin-api';
import { writeAuditLog } from '@/lib/audit';
import { canAccessScope, getCurrentAdmin } from '@/lib/auth';
import { mapFinancialReport } from '@/lib/mappers';
import { httpsDocumentUrlSchema } from '@/lib/validation-url';

async function requireReportAdmin() {
  if (!isSameOriginRequest(await headers())) {
    return { error: NextResponse.json({ error: 'Permintaan lintas origin ditolak.' }, { status: 403 }) };
  }
  const session = await getCurrentAdmin();
  if (!session) {
    return { error: NextResponse.json({ error: 'Sesi admin tidak valid.' }, { status: 401 }) };
  }
  if (!canAccessScope(session.profile, 'kpi') && !canAccessScope(session.profile, 'keuangan')) {
    return { error: NextResponse.json({ error: 'Akses modul laporan ditolak.' }, { status: 403 }) };
  }
  const db = await getDb();
  if (!db) {
    return { error: NextResponse.json({ error: 'Database Cloudflare D1 belum terhubung.' }, { status: 503 }) };
  }
  return { session, db };
}

export async function POST(request: Request) {
  const auth = await requireReportAdmin();
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const kind = String(formData.get('kind') ?? 'audit_triwulan');
  const title = String(formData.get('title') ?? '').trim();
  const periodLabel = String(formData.get('periodLabel') ?? '').trim();
  const publishedAt = String(formData.get('publishedAt') ?? new Date().toISOString().slice(0, 10));
  const rawPdfUrl = String(formData.get('pdfUrl') ?? '').trim();

  if (!title || !periodLabel) {
    return NextResponse.json(
      { error: 'Judul, periode laporan, dan tautan PDF wajib diisi.' },
      { status: 400 },
    );
  }

  const pdfParsed = httpsDocumentUrlSchema.safeParse(rawPdfUrl);
  if (!pdfParsed.success) {
    return NextResponse.json(
      { error: pdfParsed.error.issues[0]?.message ?? 'Tautan PDF https:// tidak valid.' },
      { status: 400 },
    );
  }

  const id = crypto.randomUUID();
  const row = {
    id,
    kind,
    title,
    periodLabel,
    publishedAt,
    pdfUrl: pdfParsed.data,
    createdAt: new Date().toISOString(),
  };

  await auth.db.insert(schema.financialReports).values(row);

  await writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_financial_report',
    tableName: 'financial_reports',
    rowId: id,
    metadata: { kind, title, period_label: periodLabel },
  });

  return NextResponse.json({ item: mapFinancialReport(row) }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireReportAdmin();
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID laporan wajib diisi.' }, { status: 400 });
  }

  await auth.db.delete(schema.financialReports).where(eq(schema.financialReports.id, id));

  await writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'delete_financial_report',
    tableName: 'financial_reports',
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
