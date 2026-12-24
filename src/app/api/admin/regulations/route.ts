import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { mapMinute, mapRegulation } from '@/lib/mappers';
import { isMinuteOnTime } from '@/lib/validation';
import { httpsDocumentUrlSchema } from '@/lib/validation-url';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'jdih' });
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const kind = String(formData.get('kind') ?? 'regulation');
  const rawPdfUrl = String(formData.get('pdfUrl') ?? '').trim();
  const pdfParsed = httpsDocumentUrlSchema.safeParse(rawPdfUrl);

  if (!pdfParsed.success) {
    return NextResponse.json(
      {
        error:
          pdfParsed.error.issues[0]?.message ??
          'Tempel tautan PDF https:// (mis. link berbagi Google Drive DPM).',
      },
      { status: 400 },
    );
  }
  const nowIso = new Date().toISOString();

  if (kind === 'minute') {
    const type = String(formData.get('type') ?? 'paripurna');
    const title = String(formData.get('title') ?? '').trim();
    const meetingDate = String(formData.get('meetingDate') ?? '').trim();

    if (!title || !meetingDate) {
      return NextResponse.json(
        { error: 'Judul, tanggal sidang, dan tautan PDF wajib diisi.' },
        { status: 400 },
      );
    }

    const id = crypto.randomUUID();
    const row = {
      id,
      type,
      title,
      meetingDate,
      publishedAt: nowIso,
      pdfUrl: pdfParsed.data,
      isOnTime: isMinuteOnTime(meetingDate, nowIso),
      createdAt: nowIso,
    };

    await auth.db.insert(schema.minutes).values(row);

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'create_minute',
      tableName: 'minutes',
      rowId: id,
      metadata: { title, meeting_date: meetingDate },
    });

    return NextResponse.json({ item: mapMinute(row) }, { status: 201 });
  }

  const level = Number(formData.get('level') ?? 4);
  const docNumber = String(formData.get('docNumber') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim();
  const status = String(formData.get('status') ?? 'berlaku');
  const enactedAt = String(formData.get('enactedAt') ?? '').trim();
  const supersedesId = String(formData.get('supersedesId') ?? '').trim() || null;

  if (!docNumber || !title || !enactedAt) {
    return NextResponse.json(
      { error: 'Nomor dokumen, judul, tanggal pengesahan, dan tautan PDF wajib diisi.' },
      { status: 400 },
    );
  }

  const id = crypto.randomUUID();
  const row = {
    id,
    level: level >= 1 && level <= 5 ? level : 4,
    docNumber,
    title,
    summary,
    status,
    enactedAt,
    publishedAt: nowIso,
    pdfUrl: pdfParsed.data,
    supersedesRegulationId: supersedesId,
    createdBy: auth.session.userId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await auth.db.insert(schema.regulations).values(row);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_regulation',
    tableName: 'regulations',
    rowId: id,
    metadata: { doc_number: docNumber, title, level: row.level },
  });

  return NextResponse.json({ item: mapRegulation(row) }, { status: 201 });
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
    pdfUrl?: string;
    supersedesRegulationId?: string | null;
  };

  if (!body.id) {
    return NextResponse.json({ error: 'ID regulasi wajib diisi.' }, { status: 400 });
  }

  const existingRows = await auth.db
    .select()
    .from(schema.regulations)
    .where(eq(schema.regulations.id, body.id))
    .limit(1);
  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'Regulasi tidak ditemukan.' }, { status: 404 });
  }
  const existing = existingRows[0];

  let pdfUrl = existing.pdfUrl;
  if (body.pdfUrl !== undefined) {
    const p = httpsDocumentUrlSchema.safeParse(body.pdfUrl);
    if (!p.success) {
      return NextResponse.json({ error: p.error.issues[0]?.message }, { status: 400 });
    }
    pdfUrl = p.data;
  }

  await auth.db
    .update(schema.regulations)
    .set({
      status: body.status ?? existing.status,
      title: body.title?.trim() || existing.title,
      summary: typeof body.summary === 'string' ? body.summary.trim() : existing.summary,
      docNumber: body.docNumber?.trim() || existing.docNumber,
      level: body.level && body.level >= 1 && body.level <= 5 ? body.level : existing.level,
      enactedAt: body.enactedAt || existing.enactedAt,
      pdfUrl,
      supersedesRegulationId:
        body.supersedesRegulationId !== undefined
          ? body.supersedesRegulationId
          : existing.supersedesRegulationId,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(schema.regulations.id, body.id));

  const updated = await auth.db
    .select()
    .from(schema.regulations)
    .where(eq(schema.regulations.id, body.id))
    .limit(1);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_regulation',
    tableName: 'regulations',
    rowId: body.id,
    metadata: { status: updated[0].status, doc_number: updated[0].docNumber },
  });

  return NextResponse.json({ item: mapRegulation(updated[0]) });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'jdih' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const kind = searchParams.get('kind') ?? 'regulation';
  if (!id) {
    return NextResponse.json({ error: 'ID wajib diisi.' }, { status: 400 });
  }

  if (kind === 'minute') {
    await auth.db.delete(schema.minutes).where(eq(schema.minutes.id, id));
  } else {
    await auth.db.delete(schema.regulations).where(eq(schema.regulations.id, id));
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: kind === 'minute' ? 'delete_minute' : 'delete_regulation',
    tableName: kind === 'minute' ? 'minutes' : 'regulations',
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
