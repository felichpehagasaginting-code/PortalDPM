import { asc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminMahasiswaClient } from '@/components/admin/AdminMahasiswaClient';
import type { StudentCohortSummary } from '@/app/api/admin/students/route';
import { mapAdminProfileRow, requireAdmin } from '@/lib/auth';
import { getPortalMeta } from '@/lib/data';
import type { AdminProfile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminMahasiswaPage() {
  const session = await requireAdmin({ roles: ['superadmin'] });
  const [meta, db] = await Promise.all([getPortalMeta(), getDb()]);

  let studentCount = 0;
  let cohorts: StudentCohortSummary[] = [];
  let admins: AdminProfile[] = [];

  if (db) {
    const [studRows, admRows] = await Promise.all([
      db
        .select({
          prodi: schema.activeStudents.prodi,
          angkatan: schema.activeStudents.angkatan,
          isActive: schema.activeStudents.isActive,
        })
        .from(schema.activeStudents),
      db.select().from(schema.adminProfiles).orderBy(asc(schema.adminProfiles.createdAt)),
    ]);

    const map = new Map<string, StudentCohortSummary>();
    for (const row of studRows) {
      const angkatan = row.angkatan?.trim() || 'Tanpa angkatan';
      const prodi = row.prodi?.trim() || 'Tanpa prodi';
      const key = `${angkatan}::${prodi}`;
      const cur = map.get(key) ?? { angkatan, prodi, activeCount: 0, inactiveCount: 0 };
      if (row.isActive) {
        cur.activeCount += 1;
        studentCount += 1;
      } else {
        cur.inactiveCount += 1;
      }
      map.set(key, cur);
    }

    cohorts = Array.from(map.values()).sort(
      (a, b) => b.angkatan.localeCompare(a.angkatan) || a.prodi.localeCompare(b.prodi),
    );
    admins = admRows.map(mapAdminProfileRow);
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola NIM Aktif &amp; Peran Admin</h1>
        <AdminMahasiswaClient
          initialStrictWhitelist={meta.strict_nim_whitelist}
          initialStudentCount={studentCount}
          initialCohorts={cohorts}
          initialAdmins={admins}
          currentUserId={session.userId}
        />
      </main>
    </div>
  );
}
