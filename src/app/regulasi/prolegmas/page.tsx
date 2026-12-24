import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { RegulasiSubnav } from '@/components/regulasi/RegulasiSubnav';
import { ProlegmasView } from '@/components/regulasi/ProlegmasView';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GlossaryTerm } from '@/components/ui/GlossaryTerm';
import { asc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getPortalMeta } from '@/lib/data';
import { mapBill } from '@/lib/mappers';
import { getConsultationCounts } from '@/lib/queries/tickets';
import type { Bill } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'PROLEGMAS & Uji Publik',
  description:
    'Program Legislasi Mahasiswa DPM Poltek CWE: pantau tahapan RUU prioritas dan kirim masukan pasal saat masa uji publik.',
};

export default async function ProlegmasPage({
  searchParams,
}: {
  searchParams: Promise<{ bill?: string }>;
}) {
  const [{ bill }, meta, db] = await Promise.all([
    searchParams,
    getPortalMeta(),
    getDb(),
  ]);

  let bills: Bill[] = [];
  let consultationCounts: Record<string, number> = {};

  if (db) {
    const [bRows, counts] = await Promise.all([
      db.select().from(schema.bills).orderBy(asc(schema.bills.sortOrder)),
      getConsultationCounts(db),
    ]);
    bills = bRows.map(mapBill);
    consultationCounts = counts;
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs
            items={[{ label: 'Regulasi', href: '/regulasi' }, { label: 'PROLEGMAS' }]}
          />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            <GlossaryTerm definition="Program Legislasi Mahasiswa: daftar prioritas rancangan undang-undang yang disusun DPM untuk satu periode.">
              PROLEGMAS
            </GlossaryTerm>{' '}
            — Program Legislasi Mahasiswa
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">
            Rancangan undang-undang prioritas
          </h1>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Pantau status penyusunan empat RUU prioritas dari tahap perencanaan hingga pengundangan
            resmi di JDIH.
          </p>

          <RegulasiSubnav active="/regulasi/prolegmas" />
          <ProlegmasView
            bills={bills}
            initialSelectedSlug={bill}
            consultationCounts={consultationCounts}
          />
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
