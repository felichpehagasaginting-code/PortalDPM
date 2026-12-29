import { and, eq, gt, ne } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { type AppDatabase, getDb, schema } from '@/db';
import { SESSION_COOKIE_NAME, sha256Hex } from '@/lib/password';
import type { AdminProfile, AdminRole, AdminScope } from '@/types/database';

function parseScopes(raw: string): AdminScope[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AdminScope[]) : [];
  } catch {
    return [];
  }
}

export function mapAdminProfileRow(row: typeof schema.adminProfiles.$inferSelect): AdminProfile {
  return {
    user_id: row.userId,
    display_name: row.displayName,
    role: row.role as AdminRole,
    scopes: parseScopes(row.scopesJson),
    is_active: Boolean(row.isActive),
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export async function getCurrentAdmin(): Promise<{
  userId: string;
  email: string;
  profile: AdminProfile;
  sessionTokenHash: string;
} | null> {
  const db = await getDb();
  if (!db) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 16) return null;

  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const rows = await db
    .select({
      userId: schema.adminUsers.id,
      email: schema.adminUsers.email,
      profile: schema.adminProfiles,
    })
    .from(schema.adminSessions)
    .innerJoin(schema.adminUsers, eq(schema.adminSessions.userId, schema.adminUsers.id))
    .innerJoin(schema.adminProfiles, eq(schema.adminProfiles.userId, schema.adminUsers.id))
    .where(
      and(
        eq(schema.adminSessions.tokenHash, tokenHash),
        gt(schema.adminSessions.expiresAt, nowIso),
        eq(schema.adminProfiles.isActive, true),
      ),
    )
    .limit(1);

  if (rows.length === 0) return null;

  return {
    userId: rows[0].userId,
    email: rows[0].email,
    profile: mapAdminProfileRow(rows[0].profile),
    sessionTokenHash: tokenHash,
  };
}

export async function revokeUserSessions(
  db: AppDatabase,
  userId: string,
  exceptTokenHash?: string,
): Promise<void> {
  if (exceptTokenHash) {
    await db
      .delete(schema.adminSessions)
      .where(
        and(
          eq(schema.adminSessions.userId, userId),
          ne(schema.adminSessions.tokenHash, exceptTokenHash),
        ),
      );
    return;
  }
  await db.delete(schema.adminSessions).where(eq(schema.adminSessions.userId, userId));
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
