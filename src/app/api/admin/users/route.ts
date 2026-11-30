import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/admin-api';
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

  if (!email || !displayName) {
    return NextResponse.json(
      { error: 'Email dan nama tampilan admin wajib diisi.' },
      { status: 400 },
    );
  }
  if (password && password.length < 8) {
    return NextResponse.json(
      { error: 'Kata sandi awal minimal 8 karakter (atau kosongkan untuk kirim undangan email).' },
      { status: 400 },
    );
  }

  let userId: string | undefined;
  if (password) {
    const { data: created, error: createErr } = await auth.adminDb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message ?? 'Gagal membuat akun pengguna di Supabase Auth.' },
        { status: 400 },
      );
    }
    userId = created.user.id;
  } else {
    const { data: invited, error: inviteErr } = await auth.adminDb.auth.admin.inviteUserByEmail(
      email,
    );
    if (inviteErr || !invited.user) {
      return NextResponse.json(
        { error: inviteErr?.message ?? 'Gagal mengirim undangan email ke pengguna.' },
        { status: 400 },
      );
    }
    userId = invited.user.id;
  }

  const { data: profile, error: profErr } = await auth.adminDb
    .from('admin_profiles')
    .upsert(
      {
        user_id: userId,
        display_name: displayName,
        role,
        scopes: role === 'editor' ? scopes : role === 'superadmin' ? ['jdih', 'legislasi', 'kpi', 'aspirasi', 'keuangan', 'kader'] : [],
        is_active: true,
      },
      { onConflict: 'user_id' },
    )
    .select('*')
    .single();

  if (profErr || !profile) {
    return NextResponse.json(
      { error: 'Akun Auth dibuat tetapi gagal menyimpan profil admin.' },
      { status: 500 },
    );
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: password ? 'create_admin_user' : 'invite_admin_user',
    tableName: 'admin_profiles',
    rowId: userId,
    metadata: { email, displayName, role, scopes },
  });

  return NextResponse.json({ profile }, { status: 201 });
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
  };

  if (!body.userId) {
    return NextResponse.json({ error: 'userId wajib diisi.' }, { status: 400 });
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.displayName) updates.display_name = body.displayName.trim();
  if (body.role) updates.role = body.role;
  if (Array.isArray(body.scopes)) updates.scopes = body.scopes;
  if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;

  const { data, error } = await auth.adminDb
    .from('admin_profiles')
    .update(updates)
    .eq('user_id', body.userId)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui peran admin.' }, { status: 500 });
  }

  await auth.writeAuditLog({
    actorId: auth.session.userId,
    role: auth.session.profile.role,
    action: 'update_admin_profile',
    tableName: 'admin_profiles',
    rowId: body.userId,
    metadata: updates,
  });

  return NextResponse.json({ profile: data });
}
