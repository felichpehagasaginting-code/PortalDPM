import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { hashNim, normalizeNim } from '@/lib/crypto';
import { nimSchema } from '@/lib/validation';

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
