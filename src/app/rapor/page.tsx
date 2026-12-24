import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { RaporView } from '@/components/rapor/RaporView';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GlossaryTerm } from '@/components/ui/GlossaryTerm';
import { desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getPortalMeta } from '@/lib/data';
import { mapFinancialReport, mapKpiScore } from '@/lib/mappers';
import type { FinancialReport, KpiScore } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rapor KPI Ormawa',
  description:
    'Rapor penilaian kinerja program kerja BEM dan 5 HIMA berdasarkan bobot GBHPK, anggaran, partisipasi, dan administrasi.',
};

export default async function RaporPage() {
  const [meta, db] = await Promise.all([getPortalMeta(), getDb()]);

  let scores: KpiScore[] = [];
  let reports: FinancialReport[] = [];

  if (db) {
    const [kpiRows, repRows] = await Promise.all([
      db.select().from(schema.kpiScores).orderBy(desc(schema.kpiScores.createdAt)),
      db.select().from(schema.financialReports).orderBy(desc(schema.financialReports.publishedAt)),
    ]);
    scores = kpiRows.map(mapKpiScore);
    reports = repRows.map(mapFinancialReport);
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Rapor KPI' }]} />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            Komisi II — Pengawasan &amp; Audit Organisasi Kemahasiswaan
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Rapor KPI ormawa</h1>
          <p className="mt-4 max-w-[62ch] text-[var(--redam)]">
            Penilaian kuantitatif empat bobot (
            <GlossaryTerm definition="Garis Besar Haluan Program Kerja: acuan kesesuaian program kerja ormawa, berbobot 25%.">
              GBHPK
            </GlossaryTerm>{' '}
            25%, Anggaran 30%, Partisipasi 25%, Administrasi 20%). Ketuk baris program kerja untuk
            melihat rincian tiap komponen.
          </p>

          <RaporView scores={scores} reports={reports} />
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
