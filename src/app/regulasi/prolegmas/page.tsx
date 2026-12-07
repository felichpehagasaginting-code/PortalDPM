import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { RegulasiSubnav } from '@/components/regulasi/RegulasiSubnav';
import { ProlegmasView } from '@/components/regulasi/ProlegmasView';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GlossaryTerm } from '@/components/ui/GlossaryTerm';
import { getPortalMeta } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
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
  const [{ bill }, meta, supabase] = await Promise.all([
    searchParams,
    getPortalMeta(),
    createServerSupabaseClient(),
  ]);

  let bills: Bill[] = [];
  const consultationCounts: Record<string, number> = {};

  if (supabase) {
    const [bRes, cRes] = await Promise.all([
      supabase.from('bills').select('*').order('sort_order', { ascending: true }),
      supabase.rpc('get_consultation_counts'),
    ]);
    bills = (bRes.data ?? []) as Bill[];
    const rows = (cRes.data ?? []) as Array<{ bill_id: string; feedback_count: number }>;
    rows.forEach((r) => {
      consultationCounts[r.bill_id] = Number(r.feedback_count ?? 0);
    });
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
