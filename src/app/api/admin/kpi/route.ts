import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';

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
    return NextResponse.json({ error: 'Nama ormawa dan program kerja wajib diisi.' }, { status: 400 });
  }

  const { data, error } = await auth.adminDb
    .from('kpi_scores')
    .insert({
      ormawa: body.ormawa.trim(),
      program: body.program.trim(),
      quarter: Number(body.quarter || 1),
      score_gbhpk: Number(body.scoreGbhpk),
      score_budget: Number(body.scoreBudget),
      score_participation: Number(body.scoreParticipation),
      score_admin: Number(body.scoreAdmin),
      note: body.note?.trim() || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal menyimpan skor KPI.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_kpi_score',
    tableName: 'kpi_scores',
    rowId: data.id,
    metadata: { ormawa: data.ormawa, program: data.program, total: data.total },
  });

  return NextResponse.json({ item: data }, { status: 201 });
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

  const updates: Record<string, unknown> = {};
  if (body.ormawa?.trim()) updates.ormawa = body.ormawa.trim();
  if (body.program?.trim()) updates.program = body.program.trim();
  if (body.quarter) updates.quarter = Number(body.quarter);
  if (typeof body.scoreGbhpk === 'number') updates.score_gbhpk = body.scoreGbhpk;
  if (typeof body.scoreBudget === 'number') updates.score_budget = body.scoreBudget;
  if (typeof body.scoreParticipation === 'number') {
    updates.score_participation = body.scoreParticipation;
  }
  if (typeof body.scoreAdmin === 'number') updates.score_admin = body.scoreAdmin;
  if (body.note !== undefined) updates.note = body.note?.trim() || null;

  const { data, error } = await auth.adminDb
    .from('kpi_scores')
    .update(updates)
    .eq('id', body.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui skor KPI.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_kpi_score',
    tableName: 'kpi_scores',
    rowId: body.id,
    metadata: { ormawa: data.ormawa, program: data.program, total: data.total },
  });

  return NextResponse.json({ item: data });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin({ scope: 'kpi' });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID skor KPI wajib diisi.' }, { status: 400 });
  }

  const { error } = await auth.adminDb.from('kpi_scores').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus skor KPI.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'delete_kpi_score',
    tableName: 'kpi_scores',
    rowId: id,
  });

  return NextResponse.json({ ok: true });
}
