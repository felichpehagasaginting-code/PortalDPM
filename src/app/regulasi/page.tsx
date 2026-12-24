import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BotanicalSprig } from '@/components/botanical/BotanicalSprig';
import { RegulasiSubnav } from '@/components/regulasi/RegulasiSubnav';
import { JdihBrowser } from '@/components/regulasi/JdihBrowser';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GlossaryTerm } from '@/components/ui/GlossaryTerm';
import { desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getPortalMeta } from '@/lib/data';
import { mapRegulation } from '@/lib/mappers';
import type { Regulation } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Regulasi (JDIH)',
  description:
    'Jaringan Dokumentasi dan Informasi Hukum DPM Poltek CWE: AD/ART, TAP DPM, UU Mahasiswa, Per-DPM, dan Keputusan Ketua Umum.',
};

export default async function RegulasiPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; level?: string; status?: string; tahun?: string }>;
}) {
  const [{ q, level, status, tahun }, meta, db] = await Promise.all([
    searchParams,
    getPortalMeta(),
    getDb(),
  ]);
  let regulations: Regulation[] = [];

  if (db) {
    const rows = await db
      .select()
      .from(schema.regulations)
      .orderBy(desc(schema.regulations.enactedAt));
    regulations = rows.map(mapRegulation);
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Regulasi' }]} />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
                <GlossaryTerm definition="Jaringan Dokumentasi dan Informasi Hukum: repositori resmi produk hukum DPM yang terbuka untuk publik.">
                  JDIH
                </GlossaryTerm>{' '}
                — Jaringan Dokumentasi dan Informasi Hukum
              </p>
              <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Regulasi mahasiswa</h1>
            </div>
            <BotanicalSprig size={64} className="shrink-0" />
          </div>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Semua aturan yang kami jaga bersama. Cari lewat judul, nomor, atau ringkasan. Unduh PDF
            langsung supaya tetap ringan dibuka dari asrama maupun lokasi PKL.
          </p>

          <RegulasiSubnav active="/regulasi" />
          <JdihBrowser
            regulations={regulations}
            initialQuery={q ?? ''}
            initialLevel={level}
            initialStatus={status}
            initialYear={tahun}
          />
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
