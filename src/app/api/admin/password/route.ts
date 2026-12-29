import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { revokeUserSessions } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Kata sandi saat ini wajib diisi.'),
  newPassword: z
    .string()
    .min(8, 'Kata sandi baru minimal 8 karakter.')
    .max(128, 'Kata sandi terlalu panjang.'),
});

export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if ('error' in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Periksa kembali isian kata sandi.' },
      { status: 400 },
    );
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return NextResponse.json(
      { error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.' },
      { status: 400 },
    );
  }

  const userRows = await auth.db
    .select({ id: schema.adminUsers.id, passwordHash: schema.adminUsers.passwordHash })
    .from(schema.adminUsers)
    .where(eq(schema.adminUsers.id, auth.session.userId))
    .limit(1);

  if (userRows.length === 0) {
    return NextResponse.json({ error: 'Akun admin tidak ditemukan.' }, { status: 404 });
  }

  const validCurrent = await verifyPassword(parsed.data.currentPassword, userRows[0].passwordHash);
  if (!validCurrent) {
    return NextResponse.json({ error: 'Kata sandi saat ini salah.' }, { status: 400 });
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await auth.db
    .update(schema.adminUsers)
    .set({ passwordHash: nextHash })
    .where(eq(schema.adminUsers.id, auth.session.userId));

  // Revoke all other sessions across other devices while keeping this active session valid
  await revokeUserSessions(auth.db, auth.session.userId, auth.session.sessionTokenHash);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'change_own_password',
    tableName: 'admin_users',
    rowId: auth.session.userId,
  });

  return NextResponse.json({ ok: true });
}
