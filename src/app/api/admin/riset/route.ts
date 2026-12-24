import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { mapPolicyBrief, mapSkmaWave } from '@/lib/mappers';
import { optionalHttpsDocumentUrlSchema } from '@/lib/validation-url';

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
    const rawPdfUrl = String(fd.get('pdfUrl') ?? '').trim();

    if (!title || !topic || !recommendationSummary) {
      return NextResponse.json(
        { error: 'Judul, topik, dan ringkasan rekomendasi Policy Brief wajib diisi.' },
        { status: 400 },
      );
    }

    const pdfParsed = optionalHttpsDocumentUrlSchema.safeParse(rawPdfUrl);
    if (!pdfParsed.success) {
      return NextResponse.json(
        { error: pdfParsed.error.issues[0]?.message ?? 'Tautan PDF tidak valid.' },
        { status: 400 },
      );
    }

    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const row = {
      id,
      title,
      topic,
      recommendationSummary,
      directorateStatus,
      directorateNote,
      pdfUrl: pdfParsed.data,
      publishedAt: nowIso.slice(0, 10),
      createdAt: nowIso,
    };

    await auth.db.insert(schema.policyBriefs).values(row);

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'create_policy_brief',
      tableName: 'policy_briefs',
      rowId: id,
      metadata: { title, topic },
    });

    return NextResponse.json({ item: mapPolicyBrief(row) }, { status: 201 });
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

  const id = crypto.randomUUID();
  const row = {
    id,
    waveNumber: Number(body.waveNumber || 1),
    title: body.title.trim(),
    targetPct: Number(body.targetPct ?? 60),
    currentPct: Number(body.currentPct ?? 0),
    surveyUrl: body.surveyUrl?.trim() || null,
    isActive: Boolean(body.isActive),
    notes: body.notes?.trim() || null,
    updatedAt: new Date().toISOString(),
  };

  await auth.db.insert(schema.skmaWaves).values(row);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_skma_wave',
    tableName: 'skma_waves',
    rowId: id,
    metadata: { title: row.title, wave_number: row.waveNumber },
  });

  return NextResponse.json({ item: mapSkmaWave(row) }, { status: 201 });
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

  if (!body.id) {
    return NextResponse.json({ error: 'ID wajib diisi.' }, { status: 400 });
  }

  const nowIso = new Date().toISOString();
  if (body.kind === 'skma') {
    const existingRows = await auth.db
      .select()
      .from(schema.skmaWaves)
      .where(eq(schema.skmaWaves.id, body.id))
      .limit(1);
    if (existingRows.length === 0) {
      return NextResponse.json({ error: 'Gelombang SKMA tidak ditemukan.' }, { status: 404 });
    }
    const existing = existingRows[0];

    await auth.db
      .update(schema.skmaWaves)
      .set({
        currentPct:
          typeof body.currentPct === 'number' ? body.currentPct : existing.currentPct,
        isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
        updatedAt: nowIso,
      })
      .where(eq(schema.skmaWaves.id, body.id));

    const updated = await auth.db
      .select()
      .from(schema.skmaWaves)
      .where(eq(schema.skmaWaves.id, body.id))
      .limit(1);

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'update_skma_wave',
      tableName: 'skma_waves',
      rowId: body.id,
      metadata: {
        current_pct: updated[0].currentPct,
        is_active: updated[0].isActive,
      },
    });

    return NextResponse.json({ item: mapSkmaWave(updated[0]) });
  }

  const existingRows = await auth.db
    .select()
    .from(schema.policyBriefs)
    .where(eq(schema.policyBriefs.id, body.id))
    .limit(1);
  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'Policy Brief tidak ditemukan.' }, { status: 404 });
  }
  const existing = existingRows[0];

  await auth.db
    .update(schema.policyBriefs)
    .set({
      directorateStatus: body.directorateStatus ?? existing.directorateStatus,
      directorateNote:
        typeof body.directorateNote === 'string'
          ? body.directorateNote.trim() || null
          : existing.directorateNote,
    })
    .where(eq(schema.policyBriefs.id, body.id));

  const updated = await auth.db
    .select()
    .from(schema.policyBriefs)
    .where(eq(schema.policyBriefs.id, body.id))
    .limit(1);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_policy_brief',
    tableName: 'policy_briefs',
    rowId: body.id,
    metadata: { directorate_status: updated[0].directorateStatus },
  });

  return NextResponse.json({ item: mapPolicyBrief(updated[0]) });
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

  if (kind === 'skma') {
    await auth.db.delete(schema.skmaWaves).where(eq(schema.skmaWaves.id, id));
  } else {
    await auth.db.delete(schema.policyBriefs).where(eq(schema.policyBriefs.id, id));
  }

  return NextResponse.json({ ok: true });
}
