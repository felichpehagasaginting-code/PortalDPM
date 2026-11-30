import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { AdminProfile, AdminRole, AdminScope } from '@/types/database';

export async function getCurrentAdmin(): Promise<{
  userId: string;
  email: string;
  profile: AdminProfile;
} | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('admin_profiles')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single<AdminProfile>();

  if (!profile) return null;

  return {
    userId: user.id,
    email: user.email ?? '',
    profile,
  };
}

export function canAccessScope(profile: AdminProfile, scope: AdminScope): boolean {
  if (!profile.is_active) return false;
  if (profile.role === 'superadmin') return true;
  return profile.role === 'editor' && profile.scopes.includes(scope);
}

export function canViewAudit(profile: AdminProfile): boolean {
  if (!profile.is_active) return false;
  return profile.role === 'superadmin' || profile.role === 'bk_viewer';
}

export async function requireAdmin(options?: {
  scope?: AdminScope;
  roles?: AdminRole[];
}) {
  const session = await getCurrentAdmin();
  if (!session) {
    redirect('/admin/login');
  }

  if (options?.roles && !options.roles.includes(session.profile.role)) {
    redirect('/admin?error=akses_ditolak');
  }

  if (options?.scope && !canAccessScope(session.profile, options.scope)) {
    redirect('/admin?error=akses_ditolak');
  }

  return session;
}
