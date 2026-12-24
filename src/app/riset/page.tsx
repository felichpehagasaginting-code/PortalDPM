import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GlossaryTerm } from '@/components/ui/GlossaryTerm';
import { asc, desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getPortalMeta } from '@/lib/data';
import { mapPolicyBrief, mapSkmaWave } from '@/lib/mappers';
import { calculateDirectorateResponseRate } from '@/lib/validation';
import type { DirectorateStatus, PolicyBrief, SkmaWave } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Riset & Policy Brief',
  description:
    'Survei Kesejahteraan Mahasiswa (SKMA) dan pelacak tindak lanjut Policy Brief DPM Poltek CWE ke Direktorat.',
};

const DIRECTORATE_STATUS_META: Record<
  DirectorateStatus,
  { label: string; colorClass: string }
> = {
  diajukan: { label: 'Diajukan', colorClass: 'text-[var(--redam)]' },
  dibahas: { label: 'Dibahas Direktorat', colorClass: 'text-[var(--buah-teks)]' },
  diakomodasi: { label: 'Diakomodasi', colorClass: 'text-[var(--lulus)]' },
  ditunda: { label: 'Ditunda', colorClass: 'text-[var(--gagal)]' },
};

export default async function RisetPage() {
  const [meta, db] = await Promise.all([getPortalMeta(), getDb()]);

  let waves: SkmaWave[] = [];
  let briefs: PolicyBrief[] = [];

  if (db) {
    const [wRows, bRows] = await Promise.all([
      db.select().from(schema.skmaWaves).orderBy(asc(schema.skmaWaves.waveNumber)),
      db.select().from(schema.policyBriefs).orderBy(desc(schema.policyBriefs.publishedAt)),
    ]);
    waves = wRows.map(mapSkmaWave);
    briefs = bRows.map(mapPolicyBrief);
  }

  const responseRate = calculateDirectorateResponseRate(briefs);

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Riset' }]} />
          <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
            Komisi III — Advokasi Berbasis Riset
          </p>
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Riset dan Policy Brief</h1>
          <p className="mt-4 max-w-[62ch] text-[var(--redam)]">
            Data <GlossaryTerm definition="Survei Kesejahteraan Mahasiswa: survei berkala tentang asrama, praktikum, dan kondisi PKL sebagai dasar Policy Brief.">SKMA</GlossaryTerm>{' '}
            gelombang I dan II menjadi dasar rekomendasi tertulis kepada Direktorat Politeknik
            Kelapa Sawit Citra Widya Edukasi.
          </p>

          {/* Survei SKMA */}
          <section className="mt-12 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Survei SKMA (target ≥ 60%)</h2>
            {waves.length === 0 ? (
              <div className="card-flat mt-6 p-6">
                <p>
                  Belum ada gelombang survei SKMA yang dibuka untuk periode {meta.periode}.
                  Gelombang I dijadwalkan pada Bulan 4 dan Gelombang II pada Bulan 10.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {waves.map((wave) => (
                  <article key={wave.id} className="card-flat p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[0.875rem] font-semibold text-[var(--redam)]">
                        Gelombang {wave.wave_number}
                      </span>
                      <span
                        className={`text-[0.85rem] font-semibold ${
                          wave.is_active ? 'text-[var(--buah-teks)]' : 'text-[var(--redam)]'
                        }`}
                      >
                        {wave.is_active ? 'Sedang berlangsung' : 'Selesai / terjadwal'}
                      </span>
                    </div>

                    <h3 className="disp mt-2 text-[1.4rem]">{wave.title}</h3>

                    <div className="mt-5">
                      <div className="tabular mb-1.5 flex justify-between text-[0.9rem]">
                        <span>Partisipasi mahasiswa</span>
                        <span className="font-semibold">
                          {wave.current_pct}% (target {wave.target_pct}%)
                        </span>
                      </div>
                      <div className="relative h-2 rounded bg-[var(--garis)]">
                        <div
                          className="h-full rounded bg-[var(--pelepah)]"
                          style={{ width: `${Math.min(100, Math.max(0, wave.current_pct))}%` }}
                        />
                        <span
                          className="pointer-events-none absolute -top-1.5 -bottom-1.5 border-l-2 border-dashed border-[var(--buah)]"
                          style={{ left: `${Math.min(100, Math.max(0, wave.target_pct))}%` }}
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    {wave.notes && (
                      <p className="mt-4 text-[0.92rem] text-[var(--redam)]">{wave.notes}</p>
                    )}

                    {wave.is_active && wave.survey_url && (
                      <a
                        href={wave.survey_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-a mt-5"
                      >
                        Isi survei SKMA
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Pelacak Policy Brief ke Direktorat */}
          <section className="mt-14 border-t border-[var(--tinta)] pt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">
                  Pelacak Policy Brief Direktorat
                </h2>
                <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                  Target kelembagaan minimal 75% rekomendasi Policy Brief memperoleh respon resmi dari
                  Direktorat.
                </p>
              </div>
              <div className="card-flat px-5 py-3">
                <span className="block text-[0.8rem] text-[var(--redam)]">Tingkat respon</span>
                <b className="disp tabular text-[1.7rem]">
                  {responseRate !== null ? `${responseRate}%` : 'Belum ada data'}
                </b>
              </div>
            </div>

            {briefs.length === 0 ? (
              <div className="card-flat mt-6 p-6">
                <p>Belum ada Policy Brief yang diterbitkan.</p>
              </div>
            ) : (
              <ul className="mt-6 list-none border-t border-[var(--garis)] p-0">
                {briefs.map((brief) => {
                  const st = DIRECTORATE_STATUS_META[brief.directorate_status];
                  return (
                    <li key={brief.id} className="list-row py-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[0.875rem] font-medium text-[var(--redam)]">
                          {brief.topic} — {brief.published_at}
                        </span>
                        <span className={`text-[0.875rem] font-semibold ${st.colorClass}`}>
                          {st.label}
                        </span>
                      </div>

                      <h3 className="disp mt-1.5 text-[1.4rem]">{brief.title}</h3>
                      <p className="mt-2 max-w-[64ch] text-[0.95rem] text-[var(--redam)]">
                        {brief.recommendation_summary}
                      </p>

                      {brief.directorate_note && (
                        <p className="mt-2 text-[0.9rem]">
                          <strong>Catatan respon:</strong> {brief.directorate_note}
                        </p>
                      )}

                      {brief.pdf_url && (
                        <a
                          href={brief.pdf_url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-s mt-4"
                        >
                          Unduh Policy Brief (PDF)
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
