import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { RegulasiSubnav } from '@/components/regulasi/RegulasiSubnav';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getPortalMeta } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { MinuteRecord, MinutesType } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Arsip Risalah Sidang',
  description:
    'Arsip risalah sidang paripurna, rapat komisi, dan Rapat Kerja Daerah DPM Poltek CWE dengan penanda tepat waktu H+3.',
};

const TYPE_LABELS: Record<MinutesType, string> = {
  paripurna: 'Sidang Paripurna',
  komisi: 'Rapat Komisi',
  rkd: 'Rapat Kerja Daerah (RKD)',
  lainnya: 'Rapat Lainnya',
};

export default async function RisalahPage() {
  const [meta, supabase] = await Promise.all([getPortalMeta(), createServerSupabaseClient()]);
  let minutes: MinuteRecord[] = [];

  if (supabase) {
    const { data } = await supabase
      .from('minutes')
      .select('*')
      .order('meeting_date', { ascending: false });
    minutes = (data ?? []) as MinuteRecord[];
  }

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs
            items={[{ label: 'Regulasi', href: '/regulasi' }, { label: 'Risalah sidang' }]}
          />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            Keterbukaan catatan persidangan
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Arsip risalah sidang</h1>
          <p className="mt-4 max-w-[60ch] text-[var(--redam)]">
            Setiap risalah ditargetkan terunggah maksimal H+3 setelah sidang atau rapat berakhir.
          </p>

          <RegulasiSubnav active="/regulasi/risalah" />

          <div className="mt-10">
            {minutes.length === 0 ? (
              <div className="card-flat p-6">
                <p>Belum ada risalah sidang yang diunggah untuk periode {meta.periode}.</p>
              </div>
            ) : (
              <ul className="list-none border-t border-[var(--garis)] p-0">
                {minutes.map((item) => (
                  <li
                    key={item.id}
                    className="list-row flex flex-col justify-between gap-4 py-6 md:flex-row md:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3 text-[0.875rem]">
                        <span className="font-medium text-[var(--redam)]">
                          {TYPE_LABELS[item.type]}
                        </span>
                        <span
                          className={`font-semibold ${
                            item.is_on_time ? 'text-[var(--lulus)]' : 'text-[var(--buah-teks)]'
                          }`}
                        >
                          {item.is_on_time ? 'Tepat waktu (≤ H+3)' : 'Diunggah > H+3'}
                        </span>
                      </div>
                      <h2 className="disp mt-1.5 text-[1.35rem]">{item.title}</h2>
                      <p className="tabular mt-1 text-[0.875rem] text-[var(--redam)]">
                        Tanggal sidang {item.meeting_date} — Terbit{' '}
                        {item.published_at.slice(0, 10)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-3">
                      <a href={item.pdf_url} download className="btn btn-p">
                        Unduh PDF
                      </a>
                      <a
                        href={item.pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-s"
                      >
                        Buka di tab baru
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
