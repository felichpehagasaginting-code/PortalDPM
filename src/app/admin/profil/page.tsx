import { AdminNav } from '@/components/admin/AdminNav';
import { AdminProfilClient } from '@/components/admin/AdminProfilClient';
import { canAccessScope, requireAdmin } from '@/lib/auth';
import { getPortalMeta } from '@/lib/data';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { FinancialReport, KpiScore } from '@/types/database';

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

  const [meta, adminDb] = await Promise.all([getPortalMeta(), createAdminSupabaseClient()]);
  let kpis: KpiScore[] = [];
  let reports: FinancialReport[] = [];

  if (adminDb) {
    const [kpiRes, repRes] = await Promise.all([
      adminDb.from('kpi_scores').select('*').order('created_at', { ascending: false }),
      adminDb.from('financial_reports').select('*').order('published_at', { ascending: false }),
    ]);
    kpis = (kpiRes.data ?? []) as KpiScore[];
    reports = (repRes.data ?? []) as FinancialReport[];
  }

  return (
    <div className="min-h-[100svh] bg-[var(--kertas)] text-[var(--tinta)]">
      <AdminNav profile={session.profile} email={session.email} />
      <main id="isi" tabIndex={-1} className="wrap py-12">
        <h1 className="mb-8 text-[clamp(2rem,4vw,3rem)]">Kelola Profil, Foto DPM, KPI & Keuangan</h1>
        <AdminProfilClient
          initialMeta={meta}
          initialKpis={kpis}
          initialReports={reports}
          isSuperadmin={isSuper}
        />
      </main>
    </div>
  );
}
