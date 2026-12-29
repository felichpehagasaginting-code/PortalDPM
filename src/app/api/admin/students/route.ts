import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { hashNim, normalizeNim } from '@/lib/crypto';
import { nimSchema } from '@/lib/validation';

export interface StudentCohortSummary {
  angkatan: string;
  prodi: string;
  activeCount: number;
  inactiveCount: number;
}

export async function GET(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const checkNimRaw = searchParams.get('checkNim')?.trim();

  if (checkNimRaw) {
    const parsed = nimSchema.safeParse(normalizeNim(checkNimRaw));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Format NIM wajib 9 digit angka.' },
        { status: 400 },
      );
    }

    const nimHash = hashNim(parsed.data);
    const match = await auth.db
      .select({
        prodi: schema.activeStudents.prodi,
        angkatan: schema.activeStudents.angkatan,
        isActive: schema.activeStudents.isActive,
      })
      .from(schema.activeStudents)
      .where(eq(schema.activeStudents.nimHash, nimHash))
      .limit(1);

    if (match.length === 0) {
      return NextResponse.json({ registered: false, isActive: false });
    }
    return NextResponse.json({
      registered: true,
      isActive: Boolean(match[0].isActive),
      prodi: match[0].prodi ?? 'Belum diatur',
      angkatan: match[0].angkatan ?? 'Belum diatur',
    });
  }

  const rows = await auth.db
    .select({
      prodi: schema.activeStudents.prodi,
      angkatan: schema.activeStudents.angkatan,
      isActive: schema.activeStudents.isActive,
    })
    .from(schema.activeStudents);

  const grouped = new Map<string, StudentCohortSummary>();
  let totalActive = 0;

  for (const row of rows) {
    const angkatan = row.angkatan?.trim() || 'Tanpa angkatan';
    const prodi = row.prodi?.trim() || 'Tanpa prodi';
    const key = `${angkatan}::${prodi}`;
    const current = grouped.get(key) ?? { angkatan, prodi, activeCount: 0, inactiveCount: 0 };
    if (row.isActive) {
      current.activeCount += 1;
      totalActive += 1;
    } else {
      current.inactiveCount += 1;
    }
    grouped.set(key, current);
  }

  const groups = Array.from(grouped.values()).sort(
    (a, b) => b.angkatan.localeCompare(a.angkatan) || a.prodi.localeCompare(b.prodi),
  );

  return NextResponse.json({ totalActive, groups });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    rawList?: string;
    prodi?: string;
    angkatan?: string;
  };

  const tokens = (body.rawList ?? '')
    .split(/[\s,;]+/)
    .map((s) => normalizeNim(s))
    .filter(Boolean);

  if (tokens.length === 0) {
    return NextResponse.json({ error: 'Masukkan minimal satu 9-digit NIM.' }, { status: 400 });
  }

  const invalid = tokens.filter((t) => !nimSchema.safeParse(t).success);
  if (invalid.length > 0) {
    return NextResponse.json(
      {
        error: `Terdapat format NIM tidak valid (${invalid.slice(0, 3).join(', ')}). Wajib 9 digit angka.`,
      },
      { status: 400 },
    );
  }

  const uniqueNims = Array.from(new Set(tokens));
  const nowIso = new Date().toISOString();
  const prodi = body.prodi?.trim() || null;
  const angkatan = body.angkatan?.trim() || null;

  for (const nim of uniqueNims) {
    const nimHash = hashNim(nim);
    await auth.db
      .insert(schema.activeStudents)
      .values({
        nimHash,
        prodi,
        angkatan,
        isActive: true,
        createdAt: nowIso,
      })
      .onConflictDoUpdate({
        target: schema.activeStudents.nimHash,
        set: { prodi, angkatan, isActive: true },
      });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'import_active_students',
    tableName: 'active_students',
    metadata: { count: uniqueNims.length, prodi, angkatan },
  });

  return NextResponse.json({ imported: uniqueNims.length }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    angkatan?: string;
    prodi?: string;
    isActive?: boolean;
  };

  const angkatan = body.angkatan?.trim();
  const prodi = body.prodi?.trim();
  if (!angkatan || typeof body.isActive !== 'boolean') {
    return NextResponse.json(
      { error: 'Angkatan dan status aktif wajib diisi.' },
      { status: 400 },
    );
  }

  const condition = prodi
    ? and(eq(schema.activeStudents.angkatan, angkatan), eq(schema.activeStudents.prodi, prodi))
    : eq(schema.activeStudents.angkatan, angkatan);

  const matching = await auth.db
    .select({ nimHash: schema.activeStudents.nimHash })
    .from(schema.activeStudents)
    .where(condition);

  if (matching.length === 0) {
    return NextResponse.json(
      { error: 'Tidak ada data NIM pada angkatan/prodi tersebut.' },
      { status: 404 },
    );
  }

  await auth.db
    .update(schema.activeStudents)
    .set({ isActive: body.isActive })
    .where(condition);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'toggle_students_cohort',
    tableName: 'active_students',
    metadata: {
      angkatan,
      prodi: prodi ?? 'semua',
      is_active: body.isActive,
      affected: matching.length,
    },
  });

  return NextResponse.json({ ok: true, affected: matching.length });
}
