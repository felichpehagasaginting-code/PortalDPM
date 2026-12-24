import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { mapBill } from '@/lib/mappers';
import { optionalHttpsDocumentUrlSchema } from '@/lib/validation-url';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'legislasi' });
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const title = String(formData.get('title') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim();
  const stage = Number(formData.get('stage') ?? 1);
  const sortOrder = Number(formData.get('sortOrder') ?? 10);
  const academicRaw = String(formData.get('academicPaperUrl') ?? '').trim();
  const draftRaw = String(formData.get('draftUrl') ?? '').trim();

  if (!title) {
    return NextResponse.json({ error: 'Judul RUU wajib diisi.' }, { status: 400 });
  }

  const academicParsed = optionalHttpsDocumentUrlSchema.safeParse(academicRaw);
  if (!academicParsed.success) {
    return NextResponse.json(
      { error: academicParsed.error.issues[0]?.message ?? 'Tautan Naskah Akademik tidak valid.' },
      { status: 400 },
    );
  }
  const draftParsed = optionalHttpsDocumentUrlSchema.safeParse(draftRaw);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: draftParsed.error.issues[0]?.message ?? 'Tautan Draf RUU tidak valid.' },
      { status: 400 },
    );
  }

  const slugBase = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const slug = `${slugBase}-${Date.now().toString(36)}`;
  const now = new Date();
  const id = crypto.randomUUID();

  const row = {
    id,
    slug,
    title,
    summary,
    stage: stage >= 1 && stage <= 5 ? stage : 1,
    academicPaperUrl: academicParsed.data,
    draftUrl: draftParsed.data,
    consultStart: stage === 3 ? now.toISOString() : null,
    consultEnd:
      stage === 3 ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() : null,
    enactedAt: stage === 5 ? now.toISOString().slice(0, 10) : null,
    resultingRegulationId: null,
    sortOrder,
    updatedAt: now.toISOString(),
  };

  await auth.db.insert(schema.bills).values(row);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_bill',
    tableName: 'bills',
    rowId: id,
    metadata: { title, stage: row.stage },
  });

  return NextResponse.json({ item: mapBill(row) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'legislasi' });
  if ('error' in auth) return auth.error;

  const formData = await request.formData();
  const id = String(formData.get('id') ?? '').trim();
  if (!id) {
    return NextResponse.json({ error: 'ID RUU wajib diisi.' }, { status: 400 });
  }

  const existingRows = await auth.db
    .select()
    .from(schema.bills)
    .where(eq(schema.bills.id, id))
    .limit(1);
  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'RUU tidak ditemukan.' }, { status: 404 });
  }
  const existing = existingRows[0];

  const stage = Number(formData.get('stage'));
  const title = formData.get('title') ? String(formData.get('title')).trim() : existing.title;
  const summary = formData.has('summary')
    ? String(formData.get('summary') ?? '').trim()
    : existing.summary;
  const openSevenDays = String(formData.get('openSevenDays') ?? 'false') === 'true';
  const resultingRegulationId = formData.has('resultingRegulationId')
    ? String(formData.get('resultingRegulationId') ?? '').trim() || null
    : existing.resultingRegulationId;

  let academicPaperUrl = existing.academicPaperUrl;
  if (formData.has('academicPaperUrl')) {
    const p = optionalHttpsDocumentUrlSchema.safeParse(
      String(formData.get('academicPaperUrl') ?? '').trim(),
    );
    if (!p.success) {
      return NextResponse.json(
        { error: p.error.issues[0]?.message ?? 'Tautan Naskah Akademik tidak valid.' },
        { status: 400 },
      );
    }
    academicPaperUrl = p.data;
  }

  let draftUrl = existing.draftUrl;
  if (formData.has('draftUrl')) {
    const p = optionalHttpsDocumentUrlSchema.safeParse(
      String(formData.get('draftUrl') ?? '').trim(),
    );
    if (!p.success) {
      return NextResponse.json(
        { error: p.error.issues[0]?.message ?? 'Tautan Draf RUU tidak valid.' },
        { status: 400 },
      );
    }
    draftUrl = p.data;
  }

  const now = new Date();
  const nextStage = openSevenDays
    ? 3
    : stage >= 1 && stage <= 5
      ? stage
      : existing.stage;

  await auth.db
    .update(schema.bills)
    .set({
      title,
      summary,
      stage: nextStage,
      resultingRegulationId,
      academicPaperUrl,
      draftUrl,
      consultStart: openSevenDays ? now.toISOString() : existing.consultStart,
      consultEnd: openSevenDays
        ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : existing.consultEnd,
      enactedAt: nextStage === 5 ? now.toISOString().slice(0, 10) : existing.enactedAt,
      updatedAt: now.toISOString(),
    })
    .where(eq(schema.bills.id, id));

  const updated = await auth.db
    .select()
    .from(schema.bills)
    .where(eq(schema.bills.id, id))
    .limit(1);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: openSevenDays ? 'open_public_consultation' : 'update_bill',
    tableName: 'bills',
    rowId: id,
    metadata: { stage: nextStage, open_seven_days: openSevenDays },
  });

  return NextResponse.json({ item: mapBill(updated[0]) });
}
