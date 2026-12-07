import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { RegulasiSubnav } from '@/components/regulasi/RegulasiSubnav';
import { JdihBrowser } from '@/components/regulasi/JdihBrowser';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GlossaryTerm } from '@/components/ui/GlossaryTerm';
import { getPortalMeta } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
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
  const [{ q, level, status, tahun }, meta, supabase] = await Promise.all([
    searchParams,
    getPortalMeta(),
    createServerSupabaseClient(),
  ]);
  let regulations: Regulation[] = [];

  if (supabase) {
    const { data } = await supabase
      .from('regulations')
      .select('*')
      .order('enacted_at', { ascending: false });
    regulations = (data ?? []) as Regulation[];
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Regulasi' }]} />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            <GlossaryTerm definition="Jaringan Dokumentasi dan Informasi Hukum: repositori resmi produk hukum DPM yang terbuka untuk publik.">
              JDIH
            </GlossaryTerm>{' '}
            — Jaringan Dokumentasi dan Informasi Hukum
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Regulasi mahasiswa</h1>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Cari berdasarkan judul, nomor, atau ringkasan. Unduh dokumen PDF langsung tanpa penampil
            tertanam agar hemat kuota saat di kebun maupun asrama.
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
