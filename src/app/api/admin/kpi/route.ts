import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { mapKpiScore } from '@/lib/mappers';
import { calculateKpiTotal } from '@/lib/validation';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kpi' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    ormawa: string;
    program: string;
    quarter: number;
    scoreGbhpk: number;
    scoreBudget: number;
    scoreParticipation: number;
    scoreAdmin: number;
    note?: string;
  };

  if (!body.ormawa?.trim() || !body.program?.trim()) {
    return NextResponse.json(
      { error: 'Nama ormawa dan program kerja wajib diisi.' },
      { status: 400 },
    );
  }

  const gbhpk = Number(body.scoreGbhpk);
  const budget = Number(body.scoreBudget);
  const participation = Number(body.scoreParticipation);
  const admin = Number(body.scoreAdmin);
  const { total, flag } = calculateKpiTotal({ gbhpk, budget, participation, admin });

  const id = crypto.randomUUID();
  const row = {
    id,
    ormawa: body.ormawa.trim(),
    program: body.program.trim(),
    quarter: Number(body.quarter || 1),
    scoreGbhpk: gbhpk,
    scoreBudget: budget,
    scoreParticipation: participation,
    scoreAdmin: admin,
    total,
    flag,
    note: body.note?.trim() || null,
    createdAt: new Date().toISOString(),
  };

  await auth.db.insert(schema.kpiScores).values(row);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_kpi_score',
    tableName: 'kpi_scores',
    rowId: id,
    metadata: { ormawa: row.ormawa, program: row.program, total },
  });

  return NextResponse.json({ item: mapKpiScore(row) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kpi' });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    id: string;
    ormawa?: string;
    program?: string;
    quarter?: number;
    scoreGbhpk?: number;
    scoreBudget?: number;
    scoreParticipation?: number;
    scoreAdmin?: number;
    note?: string | null;
  };

  if (!body.id) {
    return NextResponse.json({ error: 'ID skor KPI wajib diisi.' }, { status: 400 });
  }

  const existingRows = await auth.db
    .select()
    .from(schema.kpiScores)
    .where(eq(schema.kpiScores.id, body.id))
    .limit(1);

  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'Skor KPI tidak ditemukan.' }, { status: 404 });
  }
  const existing = existingRows[0];

  const gbhpk = typeof body.scoreGbhpk === 'number' ? body.scoreGbhpk : existing.scoreGbhpk;
  const budget = typeof body.scoreBudget === 'number' ? body.scoreBudget : existing.scoreBudget;
  const participation =
    typeof body.scoreParticipation === 'number'
      ? body.scoreParticipation
      : existing.scoreParticipation;
  const admin = typeof body.scoreAdmin === 'number' ? body.scoreAdmin : existing.scoreAdmin;
  const { total, flag } = calculateKpiTotal({ gbhpk, budget, participation, admin });

  await auth.db
    .update(schema.kpiScores)
    .set({
      ormawa: body.ormawa?.trim() || existing.ormawa,
      program: body.program?.trim() || existing.program,
      quarter: body.quarter ? Number(body.quarter) : existing.quarter,
      scoreGbhpk: gbhpk,
      scoreBudget: budget,
      scoreParticipation: participation,
      scoreAdmin: admin,
      total,
      flag,
      note: body.note !== undefined ? body.note?.trim() || null : existing.note,
    })
    .where(eq(schema.kpiScores.id, body.id));

  const updated = await auth.db
    .select()
    .from(schema.kpiScores)
    .where(eq(schema.kpiScores.id, body.id))
    .limit(1);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_kpi_score',
    tableName: 'kpi_scores',
    rowId: body.id,
    metadata: { total, flag },
  });

  return NextResponse.json({ item: mapKpiScore(updated[0]) });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kpi' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID skor KPI wajib diisi.' }, { status: 400 });
  }

  await auth.db.delete(schema.kpiScores).where(eq(schema.kpiScores.id, id));
  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'delete_kpi_score',
    tableName: 'kpi_scores',
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
