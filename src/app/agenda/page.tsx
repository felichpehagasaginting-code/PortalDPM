import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { SelegtifForm } from '@/components/agenda/SelegtifForm';
import { getPortalMeta } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { EventCategory, EventItem } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Agenda & SELEGTIF CWE',
  description:
    'Jadwal sidang paripurna ramah praktikum, RKD, kegiatan ormawa, dan pendaftaran Sekolah Legislatif Vokasi (SELEGTIF CWE).',
};

const CATEGORY_LABELS: Record<EventCategory, string> = {
  paripurna: 'Sidang Paripurna',
  rkd: 'Rapat Kerja Daerah (RKD)',
  ormawa: 'Kegiatan Ormawa',
  kaderisasi: 'Kaderisasi SELEGTIF',
  lainnya: 'Agenda Lainnya',
};

const CURRICULUM_MODULES = [
  'Konstitusi Mahasiswa & Teknik Legal Drafting (Perancangan Peraturan)',
  'Pengawasan Anggaran, Audit LPJ, dan Rubrik KPI Ormawa',
  'Advokasi Berbasis Riset (SKMA & Policy Brief ke Direktorat)',
  'Simulasi Sidang Paripurna & Penyusunan Daftar Inventarisasi Masalah (DIM)',
] as const;

export default async function AgendaPage() {
  const [meta, supabase] = await Promise.all([getPortalMeta(), createServerSupabaseClient()]);

  let events: EventItem[] = [];
  let totalRegistered = 0;

  if (supabase) {
    const [evRes, selRes] = await Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: true }),
      supabase.rpc('get_selegtif_summary'),
    ]);
    events = (evRes.data ?? []) as EventItem[];
    const rows = (selRes.data ?? []) as Array<{ total_registered: number }>;
    if (rows[0]) {
      totalRegistered = Number(rows[0].total_registered ?? 0);
    }
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Agenda' }]} />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            Badan PSDO & Kestari — Jadwal Terpadu
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Agenda dan kaderisasi</h1>
          <p className="mt-4 max-w-[62ch] text-[var(--redam)]">
            Daftar kronologis agenda persidangan dan ormawa. Sidang Paripurna dijadwalkan di luar
            jam praktikum kebun dan laboratorium (Jumat malam atau Sabtu sore).
          </p>

          {/* Daftar Agenda Kronologis */}
          <section className="mt-12 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Agenda mendatang</h2>
            {events.length === 0 ? (
              <div className="card-flat mt-6 p-6">
                <p>Belum ada agenda terjadwal untuk saat ini.</p>
              </div>
            ) : (
              <ul className="mt-6 list-none border-t border-[var(--garis)] p-0">
                {events.map((ev) => (
                  <li key={ev.id} className="list-row py-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular text-[0.875rem] font-semibold text-[var(--redam)]">
                        {ev.event_date} — {ev.time_label} — {CATEGORY_LABELS[ev.category]}
                      </span>
                      {ev.is_practicum_friendly && (
                        <span className="rounded-[6px] border border-[var(--pelepah)] px-2.5 py-0.5 text-[0.82rem] font-semibold text-[var(--pelepah)]">
                          Ramah praktikum
                        </span>
                      )}
                    </div>
                    <h3 className="disp mt-1.5 text-[1.4rem]">{ev.title}</h3>
                    <p className="mt-1 text-[0.92rem] text-[var(--redam)]">Lokasi: {ev.location}</p>
                    {ev.description && (
                      <p className="mt-2 max-w-[62ch] text-[0.95rem]">{ev.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* SELEGTIF CWE */}
          <section id="selegtif" className="mt-16 border-t border-[var(--tinta)] pt-12">
            <div className="grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
              <div>
                <h2 className="text-[clamp(1.8rem,3.6vw,2.8rem)]">SELEGTIF CWE</h2>
                <p className="mt-3 max-w-[44ch] text-[var(--redam)]">
                  Sekolah Legislatif Vokasi untuk menyiapkan kader parlemen dari seluruh 5 program
                  studi agar kepengurusan tetap regeneratif selama siklus PKL.
                </p>

                <h3 className="mt-8 text-[1.15rem] font-semibold">Kurikulum inti</h3>
                <ol className="mt-3 list-none border-t border-[var(--garis)] p-0">
                  {CURRICULUM_MODULES.map((mod, idx) => (
                    <li key={mod} className="list-row flex items-baseline gap-4 py-3.5">
                      <span className="tabular text-[0.9rem] font-semibold text-[var(--redam)]">
                        {idx + 1}
                      </span>
                      <span>{mod}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <SelegtifForm initialRegistered={totalRegistered} />
            </div>
          </section>
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
