import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AspirasiPortal } from '@/components/aspirasi/AspirasiPortal';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getPortalMeta } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ticketCodeSchema } from '@/lib/validation';
import type { AspirationTrackingResult } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Layanan Aspirasi',
  description:
    'Sampaikan masalah fasilitas praktikum, asrama, beasiswa BPDPKS, K3/uang saku PKL, atau kinerja ormawa secara aman dan terpantau.',
};

export default async function AspirasiPage({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string }>;
}) {
  const [{ kode }, meta, supabase] = await Promise.all([
    searchParams,
    getPortalMeta(),
    createServerSupabaseClient(),
  ]);

  let initialTicketResult: AspirationTrackingResult | null = null;
  let initialTrackError = '';

  if (kode && supabase) {
    const parsed = ticketCodeSchema.safeParse(kode);
    if (!parsed.success) {
      initialTrackError =
        parsed.error.issues[0]?.message ?? 'Format kode tiket tidak valid.';
    } else {
      const { data } = await supabase.rpc('track_aspiration', {
        p_ticket_code: parsed.data,
      });
      const rows = (data ?? []) as AspirationTrackingResult[];
      if (rows.length === 0) {
        initialTrackError = `Tiket ${parsed.data} tidak ditemukan. Periksa kembali penulisan kode tiket.`;
      } else {
        initialTicketResult = rows[0];
      }
    }
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Layanan aspirasi' }]} />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            Komisi III — Layanan Aspirasi & Advokasi 24 Jam
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Sampaikan aspirasi</h1>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Dirancang ringan agar bisa diakses dari asrama, laboratorium, maupun lokasi PKL dengan
            sinyal terbatas.
          </p>

          <AspirasiPortal
            initialTicketCode={kode}
            initialTicketResult={initialTicketResult}
            initialTrackError={initialTrackError}
          />
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
