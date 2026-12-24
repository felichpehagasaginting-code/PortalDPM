import { asc, eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminMahasiswaClient } from '@/components/admin/AdminMahasiswaClient';
import { mapAdminProfileRow, requireAdmin } from '@/lib/auth';
import { getPortalMeta } from '@/lib/data';
import type { AdminProfile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminMahasiswaPage() {
  const session = await requireAdmin({ roles: ['superadmin'] });
  const [meta, db] = await Promise.all([getPortalMeta(), getDb()]);

  let studentCount = 0;
  let admins: AdminProfile[] = [];

  if (db) {
    const [studRows, admRows] = await Promise.all([
      db
        .select({ nimHash: schema.activeStudents.nimHash })
        .from(schema.activeStudents)
        .where(eq(schema.activeStudents.isActive, true)),
      db.select().from(schema.adminProfiles).orderBy(asc(schema.adminProfiles.createdAt)),
    ]);
    studentCount = studRows.length;
    admins = admRows.map(mapAdminProfileRow);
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
