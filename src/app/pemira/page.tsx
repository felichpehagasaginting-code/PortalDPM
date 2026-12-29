import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { BotanicalSprig } from '@/components/botanical/BotanicalSprig';
import { getPortalMeta } from '@/lib/data';
import {
  getPemiraBaseUrl,
  getPemiraStatus,
  type PemiraCandidateSummary,
  type PemiraState,
} from '@/lib/pemira';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pemira Digital — Smart Pemira',
  description:
    'Informasi status live Pemilihan Raya Mahasiswa (Pemira) Poltek CWE, tautan bilik suara online, cek struk suara, dan verifikasi Berita Acara KPUM.',
};

const STATUS_STYLES: Record<PemiraState, { badge: string; note: string }> = {
  open: {
    badge: 'border-[var(--lulus)] text-[var(--lulus)]',
    note: 'Pemungutan suara sedang dibuka. Siapkan token anonim dari pos bantuan PPUR untuk masuk ke bilik suara.',
  },
  closed: {
    badge: 'border-[var(--redam)] text-[var(--redam)]',
    note: 'Pemungutan suara saat ini belum dibuka atau sudah selesai. Kamu tetap bisa membaca profil calon dan memeriksa arsip verifikasi.',
  },
  freeze: {
    badge: 'border-[var(--buah-teks)] text-[var(--buah-teks)]',
    note: 'Pemungutan suara dihentikan sementara oleh penyelenggara. Pantau pengumuman resmi KPUM dan Panwaslu.',
  },
  pleno: {
    badge: 'border-[var(--pelepah)] text-[var(--pelepah)]',
    note: 'Sidang pleno sudah dibuka. Hasil resmi dan Berita Acara Model C-KWE bisa diverifikasi secara terbuka.',
  },
  unavailable: {
    badge: 'border-[var(--garis)] text-[var(--redam)]',
    note: 'Status live Smart Pemira sedang tidak bisa dihubungi dari sini. Tautan langsung ke bilik suara dan verifikasi tetap bisa dibuka.',
  },
};

function groupCandidates(candidates: PemiraCandidateSummary[]) {
  const groups: Array<{
    key: PemiraCandidateSummary['category'];
    title: string;
    items: PemiraCandidateSummary[];
  }> = [
    {
      key: 'DPM',
      title: 'Pimpinan DPM',
      items: candidates.filter((c) => c.category === 'DPM'),
    },
    {
      key: 'PRESMA',
      title: 'BEM — Presma dan Wapresma',
      items: candidates.filter((c) => c.category === 'PRESMA'),
    },
    {
      key: 'HIMA',
      title: 'Himpunan Mahasiswa Program Studi',
      items: candidates.filter((c) => c.category === 'HIMA'),
    },
  ];
  return groups.filter((g) => g.items.length > 0);
}

function formatNames(c: PemiraCandidateSummary): string {
  return [c.presidentName, c.viceName, c.secondViceName].filter(Boolean).join(' · ');
}

export default async function PemiraPage() {
  const [meta, pemira] = await Promise.all([getPortalMeta(), getPemiraStatus()]);
  const pemiraUrl = getPemiraBaseUrl();
  const stateKey: PemiraState = pemira?.state ?? 'unavailable';
  const statusStyle = STATUS_STYLES[stateKey];
  const candidateGroups = pemira ? groupCandidates(pemira.candidates) : [];
  const hasTurnout = pemira !== null && pemira.dptTotal !== null && pemira.dptTotal > 0;

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'Pemira digital' }]} />

          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
                Ekosistem Parlemen Chronicles · Penyelenggara independen KPUM
              </p>
              <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">Pemira digital</h1>
              <p className="mt-4 max-w-[62ch] text-[var(--redam)]">
                Pemungutan suara Pemilihan Raya Mahasiswa (Pemira) Poltek CWE berjalan terpisah di
                sistem Smart Pemira milik KPUM. Halaman ini menjadi pintu informasi status, bilik
                suara, dan tautan verifikasi resmi tanpa membuka data pribadi pemilih.
              </p>
            </div>
            <BotanicalSprig size={64} className="hidden shrink-0 sm:block" />
          </div>

          <section className="card-flat mt-10 p-6 md:p-8" aria-labelledby="status-pemira-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="status-pemira-heading" className="disp text-[1.45rem]">
                Status pelaksanaan
              </h2>
              <span
                className={`inline-flex items-center rounded-[6px] border px-3 py-1 text-[0.875rem] font-semibold ${statusStyle.badge}`}
              >
                {pemira?.label ?? 'Status sementara belum terbaca'}
              </span>
            </div>

            <p className="mt-3 max-w-[64ch] text-[0.96rem] text-[var(--redam)]">{statusStyle.note}</p>

            <dl className="mt-6 grid gap-5 border-t border-[var(--garis)] pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-[0.875rem] text-[var(--redam)]">Daftar pemilih tetap (DPT)</dt>
                <dd className="disp tabular mt-1 text-[1.8rem] leading-none">
                  {hasTurnout ? pemira.dptTotal?.toLocaleString('id-ID') : 'Belum ada data'}
                </dd>
              </div>
              <div>
                <dt className="text-[0.875rem] text-[var(--redam)]">Suara tercatat</dt>
                <dd className="disp tabular mt-1 text-[1.8rem] leading-none">
                  {hasTurnout && pemira.voted !== null
                    ? pemira.voted.toLocaleString('id-ID')
                    : 'Belum ada data'}
                </dd>
              </div>
              <div>
                <dt className="text-[0.875rem] text-[var(--redam)]">Partisipasi</dt>
                <dd className="disp tabular mt-1 text-[1.8rem] leading-none">
                  {hasTurnout && pemira.turnoutPct !== null
                    ? `${pemira.turnoutPct.toLocaleString('id-ID')}%`
                    : 'Belum ada data'}
                </dd>
              </div>
            </dl>

            <p className="mt-5 text-[0.85rem] text-[var(--redam)]">
              Dasar hukum: {pemira?.legalBasis ?? 'Ketetapan DPM No. 005/DPM-CWE/KEP/VII/2024'}.
              Angka di atas hanya menunjukkan tingkat partisipasi — perolehan suara tetap terkunci
              hingga sidang pleno dibuka oleh KPUM.
            </p>
          </section>

          <section className="mt-12 border-t border-[var(--tinta)] pt-10" aria-labelledby="jalur-pemira-heading">
            <h2 id="jalur-pemira-heading" className="text-[clamp(1.8rem,3.6vw,2.6rem)]">
              Tiga pintu utama mahasiswa
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              <div className="card-flat flex flex-col justify-between gap-5 p-6">
                <div>
                  <h3 className="disp text-[1.35rem]">Bilik suara online</h3>
                  <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
                    Pilih dari ponsel atau laptop memakai token anonim 6 karakter dari pos bantuan
                    PPUR. Draf pilihan tersimpan otomatis bila sinyal terputus.
                  </p>
                </div>
                <a
                  href={`${pemiraUrl}/pemilih`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-p w-full"
                >
                  Buka bilik suara
                </a>
              </div>

              <div className="card-flat flex flex-col justify-between gap-5 p-6">
                <div>
                  <h3 className="disp text-[1.35rem]">Cek struk suara</h3>
                  <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
                    Pastikan kode struk 12 karaktermu tercatat di rantai hash prodi tanpa pernah
                    membuka isi pilihanmu.
                  </p>
                </div>
                <a
                  href={`${pemiraUrl}/cek-struk`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-s w-full"
                >
                  Periksa struk
                </a>
              </div>

              <div className="card-flat flex flex-col justify-between gap-5 p-6">
                <div>
                  <h3 className="disp text-[1.35rem]">Verifikasi Berita Acara</h3>
                  <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
                    Audit keaslian Berita Acara Model C-KWE dan konsensus multi-signature Ed25519
                    lintas penyelenggara dan saksi.
                  </p>
                </div>
                <a
                  href={`${pemiraUrl}/verifikasi`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-s w-full"
                >
                  Buka portal verifikasi
                </a>
              </div>
            </div>
          </section>

          {candidateGroups.length > 0 && (
            <section
              className="mt-14 border-t border-[var(--tinta)] pt-10"
              aria-labelledby="kandidat-pemira-heading"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 id="kandidat-pemira-heading" className="text-[clamp(1.8rem,3.6vw,2.6rem)]">
                    Ringkasan calon terdaftar
                  </h2>
                  <p className="mt-2 max-w-[60ch] text-[var(--redam)]">
                    Diambil langsung dari Smart Pemira tanpa angka perolehan suara. Untuk foto dan
                    misi lengkap, buka portal Smart Pemira.
                  </p>
                </div>
                <a href={pemiraUrl} target="_blank" rel="noreferrer" className="link-u">
                  Buka Smart Pemira lengkap
                </a>
              </div>

              <div className="mt-8 space-y-10">
                {candidateGroups.map((group) => (
                  <div key={group.key}>
                    <h3 className="disp text-[1.35rem]">{group.title}</h3>
                    <ul className="mt-4 list-none border-t border-[var(--garis)] p-0">
                      {group.items.map((c) => (
                        <li key={c.id} className="list-row py-5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-[1.05rem] font-semibold">
                              <span className="tabular mr-2 text-[var(--pelepah)]">
                                {String(c.number).padStart(2, '0')}
                              </span>
                              {formatNames(c)}
                            </p>
                            {c.studyProgramId && (
                              <span className="text-[0.875rem] text-[var(--redam)]">
                                Prodi {c.studyProgramId}
                              </span>
                            )}
                          </div>
                          {c.vision && (
                            <p className="mt-1.5 max-w-[68ch] text-[0.94rem] text-[var(--redam)]">
                              {c.vision}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mt-14 border-t border-[var(--tinta)] pt-10">
            <div className="grid gap-8 md:grid-cols-[5fr_7fr] md:gap-14">
              <h2 className="text-[clamp(1.6rem,3vw,2.2rem)]">Pemisahan kewenangan</h2>
              <div className="space-y-4 text-[var(--redam)]">
                <p>
                  DPM menyusun dasar hukum dan mengawasi berjalannya regulasi kemahasiswaan lewat
                  Parlemen Chronicles. Penyelenggaraan teknis Pemira, pengelolaan DPT, token, dan
                  penghitungan suara sepenuhnya dijalankan secara independen oleh KPUM bersama
                  Panwaslu di Smart Pemira.
                </p>
                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <a href={pemiraUrl} target="_blank" rel="noreferrer" className="btn btn-s">
                    Buka portal petugas KPUM
                  </a>
                  <Link href="/regulasi/prolegmas" className="link-u">
                    Lihat RUU Pemira Digital
                  </Link>
                  <Link href="/aspirasi" className="link-u">
                    Laporkan kendala ke DPM
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
