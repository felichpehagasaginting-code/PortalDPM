import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { RegulasiSubnav } from '@/components/regulasi/RegulasiSubnav';
import { JdihBrowser } from '@/components/regulasi/JdihBrowser';
import { getPortalMeta } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { Regulation } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Regulasi (JDIH)',
  description:
    'Jaringan Dokumentasi dan Informasi Hukum DPM Poltek CWE: AD/ART, TAP DPM, UU Mahasiswa, Per-DPM, dan Keputusan Ketua Umum.',
};

export default async function RegulasiPage() {
  const [meta, supabase] = await Promise.all([getPortalMeta(), createServerSupabaseClient()]);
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
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            Jaringan Dokumentasi dan Informasi Hukum
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Regulasi mahasiswa</h1>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Cari berdasarkan judul, nomor, atau ringkasan. Unduh dokumen PDF langsung tanpa penampil
            tertanam agar hemat kuota saat di kebun maupun asrama.
          </p>

          <RegulasiSubnav active="/regulasi" />
          <JdihBrowser regulations={regulations} />
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
