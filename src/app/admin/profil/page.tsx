import { desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminProfilClient } from '@/components/admin/AdminProfilClient';
import { canAccessScope, requireAdmin } from '@/lib/auth';
import { getLeadershipPrivateMeta, getPortalMeta } from '@/lib/data';
import { mapFinancialReport, mapKpiScore } from '@/lib/mappers';
import type { FinancialReport, KpiScore, LeadershipPrivateMeta } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminProfilPage() {
  const session = await requireAdmin();
  const isSuper = session.profile.role === 'superadmin';
  const canKpi = canAccessScope(session.profile, 'kpi') || canAccessScope(session.profile, 'keuangan');

  if (!isSuper && !canKpi) {
    return (
      <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
        <AdminNav profile={session.profile} email={session.email} />
        <main className="wrap py-12">
          <p>Akun kamu tidak memiliki izin untuk halaman ini.</p>
        </main>
      </div>
    );
  }

  const [meta, db, privateMeta] = await Promise.all([
    getPortalMeta(),
    getDb(),
    isSuper ? getLeadershipPrivateMeta() : Promise.resolve<LeadershipPrivateMeta | null>(null),
  ]);
  let kpis: KpiScore[] = [];
  let reports: FinancialReport[] = [];

  if (db) {
    const [kpiRows, repRows] = await Promise.all([
      db.select().from(schema.kpiScores).orderBy(desc(schema.kpiScores.createdAt)),
      db.select().from(schema.financialReports).orderBy(desc(schema.financialReports.publishedAt)),
    ]);
    kpis = kpiRows.map(mapKpiScore);
    reports = repRows.map(mapFinancialReport);
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Profil, Foto DPM, KPI & Keuangan</h1>
        <AdminProfilClient
          initialMeta={meta}
          initialPrivateMeta={privateMeta}
          initialKpis={kpis}
          initialReports={reports}
          isSuperadmin={isSuper}
        />
      </main>
    </div>
  );
}
