import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BotanicalSprig } from '@/components/botanical/BotanicalSprig';
import { AspirasiPortal } from '@/components/aspirasi/AspirasiPortal';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getDb } from '@/db';
import { getPortalMeta } from '@/lib/data';
import { trackAspirationByCode } from '@/lib/queries/tickets';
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
  const [{ kode }, meta, db] = await Promise.all([
    searchParams,
    getPortalMeta(),
    getDb(),
  ]);

  let initialTicketResult: AspirationTrackingResult | null = null;
  let initialTrackError = '';

  if (kode && db) {
    const parsed = ticketCodeSchema.safeParse(kode);
    if (!parsed.success) {
      initialTrackError =
        parsed.error.issues[0]?.message ?? 'Format kode tiket tidak valid.';
    } else {
      const ticket = await trackAspirationByCode(db, parsed.data);
      if (!ticket) {
        initialTrackError = `Tiket ${parsed.data} tidak ditemukan. Periksa kembali penulisan kode tiket.`;
      } else {
        initialTicketResult = ticket;
      }
    }
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Layanan aspirasi' }]} />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
                Komisi III — Layanan Aspirasi &amp; Advokasi 24 Jam
              </p>
              <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Sampaikan aspirasi</h1>
            </div>
            <BotanicalSprig size={64} className="shrink-0" />
          </div>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Kalau ada hal yang kurang nyaman di kampus, asrama, atau lokasi PKL, sampaikan saja di
            sini. Form ini dibuat ringan agar tetap jalan saat sinyal tipis.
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
