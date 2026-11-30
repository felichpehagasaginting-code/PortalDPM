import { NextResponse } from 'next/server';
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
      { error: `Terdapat format NIM tidak valid (${invalid.slice(0, 3).join(', ')}). Wajib 9 digit angka.` },
      { status: 400 },
    );
  }

  const rows = Array.from(new Set(tokens)).map((nim) => ({
    nim_hash: hashNim(nim),
    prodi: body.prodi?.trim() || null,
    angkatan: body.angkatan?.trim() || null,
    is_active: true,
  }));

  const { error } = await auth.adminDb
    .from('active_students')
    .upsert(rows, { onConflict: 'nim_hash' });

  if (error) {
    return NextResponse.json({ error: 'Gagal menyimpan daftar NIM aktif.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'import_active_students',
    tableName: 'active_students',
    metadata: { count: rows.length, prodi: body.prodi ?? null, angkatan: body.angkatan ?? null },
  });

  return NextResponse.json({ imported: rows.length }, { status: 201 });
}
