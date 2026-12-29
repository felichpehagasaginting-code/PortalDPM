import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { schema } from '@/db';
import { requireApiAdmin } from '@/lib/admin-api';
import { mapAdminProfileRow, revokeUserSessions } from '@/lib/auth';
import { hashPassword } from '@/lib/password';
import type { AdminRole, AdminScope } from '@/types/database';

export async function POST(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    email?: string;
    password?: string;
    displayName?: string;
    role?: AdminRole;
    scopes?: AdminScope[];
  };

  const email = body.email?.trim().toLowerCase();
  const displayName = body.displayName?.trim();
  const role = body.role ?? 'editor';
  const scopes = Array.isArray(body.scopes) ? body.scopes : [];
  const password = body.password?.trim();

  if (!email || !displayName || !password || password.length < 8) {
    return NextResponse.json(
      { error: 'Email, nama tampilan, dan kata sandi awal (min. 8 karakter) wajib diisi.' },
      { status: 400 },
    );
  }

  const existing = await auth.db
    .select({ id: schema.adminUsers.id })
    .from(schema.adminUsers)
    .where(eq(schema.adminUsers.email, email))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json({ error: 'Email admin sudah terdaftar.' }, { status: 409 });
  }

  const userId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const passwordHash = await hashPassword(password);

  await auth.db.insert(schema.adminUsers).values({
    id: userId,
    email,
    passwordHash,
    createdAt: nowIso,
  });

  const finalScopes: AdminScope[] =
    role === 'editor'
      ? scopes
      : role === 'superadmin'
        ? ['jdih', 'legislasi', 'kpi', 'aspirasi', 'keuangan', 'kader']
        : [];

  const profileRow = {
    userId,
    displayName,
    role,
    scopesJson: JSON.stringify(finalScopes),
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await auth.db.insert(schema.adminProfiles).values(profileRow);

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'create_admin_user',
    tableName: 'admin_profiles',
    rowId: userId,
    metadata: { email, displayName, role, scopes: finalScopes },
  });

  return NextResponse.json({ profile: mapAdminProfileRow(profileRow) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAdmin({ superadminOnly: true });
  if ('error' in auth) return auth.error;

  const body = (await request.json()) as {
    userId: string;
    displayName?: string;
    role?: AdminRole;
    scopes?: AdminScope[];
    isActive?: boolean;
    resetPassword?: string;
  };

  if (!body.userId) {
    return NextResponse.json({ error: 'userId wajib diisi.' }, { status: 400 });
  }

  const existingRows = await auth.db
    .select()
    .from(schema.adminProfiles)
    .where(eq(schema.adminProfiles.userId, body.userId))
    .limit(1);

  if (existingRows.length === 0) {
    return NextResponse.json({ error: 'Profil admin tidak ditemukan.' }, { status: 404 });
  }
  const existing = existingRows[0];

  const nextRole = body.role ?? (existing.role as AdminRole);
  const nextActive = typeof body.isActive === 'boolean' ? body.isActive : Boolean(existing.isActive);
  const wouldLoseSuperadmin =
    existing.role === 'superadmin' &&
    Boolean(existing.isActive) &&
    (nextRole !== 'superadmin' || !nextActive);

  if (wouldLoseSuperadmin) {
    const activeSuperadmins = await auth.db
      .select({ userId: schema.adminProfiles.userId })
      .from(schema.adminProfiles)
      .where(
        and(
          eq(schema.adminProfiles.role, 'superadmin'),
          eq(schema.adminProfiles.isActive, true),
        ),
      );
    if (activeSuperadmins.length <= 1) {
      return NextResponse.json(
        {
          error:
            'Tidak dapat menonaktifkan atau menurunkan satu-satunya superadmin aktif. Tambahkan admin cadangan terlebih dahulu.',
        },
        { status: 400 },
      );
    }
  }

  const resetPassword = body.resetPassword?.trim();
  if (typeof body.resetPassword === 'string') {
    if (!resetPassword || resetPassword.length < 8) {
      return NextResponse.json(
        { error: 'Kata sandi reset minimal 8 karakter.' },
        { status: 400 },
      );
    }
    const newHash = await hashPassword(resetPassword);
    await auth.db
      .update(schema.adminUsers)
      .set({ passwordHash: newHash })
      .where(eq(schema.adminUsers.id, body.userId));
    await revokeUserSessions(auth.db, body.userId);

    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'reset_admin_password',
      tableName: 'admin_users',
      rowId: body.userId,
    });
  }

  await auth.db
    .update(schema.adminProfiles)
    .set({
      displayName: body.displayName?.trim() || existing.displayName,
      role: nextRole,
      scopesJson: Array.isArray(body.scopes)
        ? JSON.stringify(body.scopes)
        : existing.scopesJson,
      isActive: nextActive,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(schema.adminProfiles.userId, body.userId));

  if (!nextActive) {
    await revokeUserSessions(auth.db, body.userId);
  }

  const updated = await auth.db
    .select()
    .from(schema.adminProfiles)
    .where(eq(schema.adminProfiles.userId, body.userId))
    .limit(1);

  if (typeof body.resetPassword !== 'string') {
    await auth.writeAuditLog({
      actorId: auth.session.userId,
      role: auth.session.profile.role,
      action: 'update_admin_user',
      tableName: 'admin_profiles',
      rowId: body.userId,
      metadata: { role: updated[0].role, is_active: updated[0].isActive },
    });
  }

  return NextResponse.json({ profile: mapAdminProfileRow(updated[0]) });
}
