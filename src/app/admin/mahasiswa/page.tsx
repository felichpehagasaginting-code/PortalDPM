import { AdminNav } from '@/components/admin/AdminNav';
import { AdminMahasiswaClient } from '@/components/admin/AdminMahasiswaClient';
import { requireAdmin } from '@/lib/auth';
import { getPortalMeta } from '@/lib/data';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { AdminProfile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminMahasiswaPage() {
  const session = await requireAdmin({ roles: ['superadmin'] });
  const [meta, adminDb] = await Promise.all([getPortalMeta(), createAdminSupabaseClient()]);

  let studentCount = 0;
  let admins: AdminProfile[] = [];

  if (adminDb) {
    const [studRes, admRes] = await Promise.all([
      adminDb
        .from('active_students')
        .select('nim_hash', { count: 'exact', head: true })
        .eq('is_active', true),
      adminDb.from('admin_profiles').select('*').order('created_at', { ascending: true }),
    ]);
    studentCount = studRes.count ?? 0;
    admins = (admRes.data ?? []) as AdminProfile[];
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola NIM Aktif & Peran Admin</h1>
        <AdminMahasiswaClient
          initialStrictWhitelist={meta.strict_nim_whitelist}
          initialStudentCount={studentCount}
          initialAdmins={admins}
        />
      </main>
    </div>
  );
}
