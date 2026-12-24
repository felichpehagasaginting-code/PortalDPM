import type { Metadata } from 'next';
import Image from 'next/image';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BotanicalSprig } from '@/components/botanical/BotanicalSprig';
import { ProfilMotion } from '@/components/profil/ProfilMotion';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getPortalMeta } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Profil Lembaga',
  description:
    'Filosofi Parlemen Chronicles, visi, misi, nilai perjuangan, struktur organisasi, dan Pakta Integritas DPM Poltek CWE.',
};

const NILAI_PERJUANGAN = [
  {
    name: 'Veritas',
    desc: 'Setiap kebijakan dan advokasi berpijak pada data riset lapangan, bukan asumsi atau sentimen sepihak.',
  },
  {
    name: 'Integritas',
    desc: 'Kepatuhan penuh terhadap konstitusi mahasiswa dan Pakta Integritas dengan pengawasan etik oleh Badan Kehormatan (Badan TI & PDD, Badan PSDO, dan Badan Kestari).',
  },
  {
    name: 'Resonansi',
    desc: 'Menghubungkan suara mahasiswa kampus, asrama, hingga mahasiswa PKL di kebun luar pulau langsung ke pengambil keputusan.',
  },
  {
    name: 'Pragmatisme Vokasi',
    desc: 'Solusi legislatif dan pengawasan dirancang ringkas, terukur, dan bisa berjalan lintas pergantian semester PKL.',
  },
] as const;

const MISI_LIST = [
  'Legislasi presisi berbasis Naskah Akademik dan uji publik terbuka minimal 7 hari kalender.',
  'Pengawasan terukur atas program kerja ormawa menggunakan rubrik KPI empat bobot secara transparan.',
  'Advokasi berbasis riset melalui survei kesejahteraan mahasiswa dan Policy Brief ke Direktorat.',
  'Transparansi penuh melalui repositori JDIH, arsip risalah H+3, serta kanal aspirasi aman bagi pelapor.',
  'Kaderisasi berjenjang dan sinergi lintas 5 program studi melalui Sekolah Legislatif Vokasi (SELEGTIF CWE).',
] as const;

const PAKTA_INTEGRITAS = [
  'Kepatuhan pada Konstitusi dan Hukum Kemahasiswaan: menjunjung tinggi AD/ART Ormawa/KBM, UUD, Ketetapan DPM, Ketetapan Musma, dan Peraturan Pemira di Poltek CWE.',
  'Mandat Transisi dan Regenerasi: mengikuti seluruh tahapan verifikasi, uji kelayakan, dan mekanisme lanjutan Pemira secara jujur, sportif, dan bertanggung jawab.',
  'Pengawalan Tiga Tuntutan Reformasi Tata Kelola Kemahasiswaan: mengawal realisasi MoU ruang sekretariat Ormawa yang layak, penyederhanaan perizinan dan dispensasi akademik, serta skema rekognisi/penambahan nilai atau SKPI.',
  'Integritas, Transparansi, dan Akuntabilitas: bebas KKN, menjaga aset, stempel, dan keuangan organisasi, serta menyampaikan laporan pertanggungjawaban secara terbuka.',
  'Netralitas, Persatuan, dan Keterbukaan Aspirasi: mengutamakan kepentingan seluruh mahasiswa serta terbuka terhadap kritik dan pengawasan dari DPM, Panwaslu, dan KBM.',
  'Sanksi Organisasi: siap menerima sanksi tegas sesuai AD/ART, Peraturan Pemira, dan Ketetapan Musma apabila terbukti melanggar Pakta Integritas ini.',
] as const;

export default async function ProfilPage() {
  const meta = await getPortalMeta();

  return (
    <ProfilMotion>
      <Header />
      <main id="isi" tabIndex={-1} className="bg-[var(--kertas)] text-[var(--tinta)]">
        {/* Header Profil */}
        <section className="border-b border-[var(--garis)] py-16 md:py-24">
          <div className="wrap">
            <Breadcrumbs items={[{ label: 'Profil' }]} />
            <p className="mb-3 text-[0.95rem] font-medium text-[var(--redam)]">
              DPM Politeknik Kelapa Sawit Citra Widya Edukasi, Periode {meta.periode}
            </p>
            <h1 className="profil-h1 max-w-[16ch] text-[clamp(2.5rem,6vw,5rem)] leading-none">
              <span className="line">
                <span>Parlemen Chronicles,</span>
              </span>
              <span className="line">
                <span>terbuka dan membumi.</span>
              </span>
            </h1>
            <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
              <p className="max-w-[62ch] text-[1.0625rem] text-[var(--redam)]">
                Nama Chronicles mengingatkan kami bahwa suara mahasiswa bukan sekadar tumpukan
                arsip. Setiap aturan, evaluasi kegiatan, dan keluhan di lapangan kami catat rapi
                supaya bisa kamu periksa bersama, lintas angkatan.
              </p>
              <BotanicalSprig size={72} className="shrink-0" />
            </div>
          </div>
        </section>

        {/* Foto opsional DPM (diunggah oleh admin/Ketum) */}
        {meta.profil_photo_url && (
          <section className="border-b border-[var(--garis)] py-12">
            <div className="wrap">
              <figure className="overflow-hidden rounded-[12px] border border-[var(--garis)] bg-[var(--lembar)]">
                <Image
                  src={meta.profil_photo_url}
                  alt={meta.profil_photo_caption || 'Dokumentasi kegiatan DPM Poltek CWE'}
                  width={1280}
                  height={720}
                  loading="lazy"
                  data-speed="0.9"
                  className="h-auto w-full object-cover"
                />
                {meta.profil_photo_caption && (
                  <figcaption className="px-5 py-3 text-[0.875rem] text-[var(--redam)]">
                    {meta.profil_photo_caption}
                  </figcaption>
                )}
              </figure>
            </div>
          </section>
        )}

        {/* Visi & Misi */}
        <section className="border-b border-[var(--garis)] py-[clamp(72px,10vw,140px)]">
          <div className="wrap grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
            <div>
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Visi dan lima misi</h2>
            </div>
            <div>
              <p className="disp text-[clamp(1.5rem,2.8vw,2.2rem)] leading-[1.2] tracking-[-0.02em]">
                Mewujudkan DPM Poltek CWE sebagai parlemen vokasi yang presisi, transparan, dan
                akuntabel dalam mengawal konstitusi serta kesejahteraan mahasiswa seluruh program
                studi.
              </p>
              <ol className="mt-10 list-none border-t border-[var(--garis)] p-0">
                {MISI_LIST.map((misi, idx) => (
                  <li
                    key={idx}
                    className="list-row flex items-baseline gap-5 py-4"
                  >
                    <span className="tabular text-[0.95rem] font-semibold text-[var(--redam)]">
                      {idx + 1}
                    </span>
                    <span className="max-w-[58ch]">{misi}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Empat Nilai Perjuangan */}
        <section
          id="nilai"
          className="border-b border-[var(--garis)] py-[clamp(72px,10vw,140px)]"
        >
          <div className="wrap grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
            <div>
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Empat nilai perjuangan</h2>
              <p className="mt-4 max-w-[40ch] text-[var(--redam)]">
                Menjadi ukuran etik dan standar kerja dalam setiap produk hukum serta evaluasi
                organisasi kemahasiswaan (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi
                20%, batas lulus 65).
              </p>
            </div>
            <ul className="list-none border-t border-[var(--garis)] p-0">
              {NILAI_PERJUANGAN.map((item) => (
                <li key={item.name} className="list-row py-5">
                  <h3 className="disp text-[1.5rem]">{item.name}</h3>
                  <p className="mt-2 max-w-[56ch] text-[var(--redam)]">{item.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Struktur Organisasi */}
        <section
          id="struktur"
          className="border-b border-[var(--garis)] py-[clamp(72px,10vw,140px)]"
        >
          <div className="wrap grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
            <div>
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Struktur kepengurusan</h2>
              <p className="mt-4 max-w-[40ch] text-[var(--redam)]">
                Periode kepengurusan {meta.periode}. Tiga badan kelengkapan (Badan TI & PDD,
                Badan PSDO, dan Badan Kestari) menjalankan fungsi Badan Kehormatan dalam menjaga
                kode etik dan Pakta Integritas.
              </p>
            </div>

            <div>
              <div className="border-t border-[var(--garis)]">
                <div className="list-row py-5">
                  <h3 className="disp text-[1.45rem]">Dewan Inti</h3>
                  <ul className="mt-3 list-none space-y-2 p-0 text-[var(--redam)]">
                    <li>
                      <strong className="font-medium text-[var(--tinta)]">Ketua Umum:</strong>{' '}
                      Felich Pehagasa Ginting (Teknologi Rekayasa Perangkat Lunak)
                    </li>
                    <li>
                      <strong className="font-medium text-[var(--tinta)]">Wakil Ketua Umum I:</strong>{' '}
                      {meta.waketum1_name} ({meta.waketum1_prodi}, Angkatan {meta.waketum1_angkatan})
                    </li>
                    <li>
                      <strong className="font-medium text-[var(--tinta)]">Wakil Ketua Umum II:</strong>{' '}
                      {meta.waketum2_name} ({meta.waketum2_prodi}, Angkatan {meta.waketum2_angkatan})
                    </li>
                  </ul>
                  <p className="mt-3 max-w-[58ch] text-[0.9rem] text-[var(--redam)]">
                    Ketua Komisi, Ketua Badan, Sekretaris Jenderal, Bendahara Umum, dan anggota
                    akan diperbarui setelah proses open recruitment selesai.
                  </p>
                </div>

                <div className="list-row py-5">
                  <h3 className="disp text-[1.45rem]">Komisi I — Hukum dan Legislasi</h3>
                  <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                    Menyusun PROLEGMAS, Naskah Akademik, draf RUU, dan memfasilitasi uji publik 7
                    hari bersama mahasiswa.
                  </p>
                </div>

                <div className="list-row py-5">
                  <h3 className="disp text-[1.45rem]">Komisi II — Pengawasan dan Audit</h3>
                  <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                    Mengawasi pelaksanaan GBHPK, mengevaluasi program kerja BEM dan 5 HIMA dengan
                    kartu skor KPI, dan mengaudit LPJ.
                  </p>
                </div>

                <div className="list-row py-5">
                  <h3 className="disp text-[1.45rem]">Komisi III — Aspirasi dan Riset</h3>
                  <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                    Mengelola layanan aspirasi mahasiswa dengan SLA respon awal 48 jam, survei
                    kesejahteraan (SKMA), dan Policy Brief ke Direktorat.
                  </p>
                </div>

                <div className="list-row py-5">
                  <p className="text-[0.875rem] font-medium text-[var(--buah-teks)]">
                    Badan Kehormatan (Badan TI & PDD, Badan PSDO, dan Badan Kestari)
                  </p>
                  <h3 className="disp mt-1 text-[1.45rem]">Badan TI dan PDD</h3>
                  <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                    Mengelola portal JDIH Parlemen Chronicles, sistem informasi, arsip dokumen,
                    serta publikasi dan dokumentasi resmi, sekaligus mengawal pengawasan audit log
                    etik.
                  </p>
                </div>

                <div className="list-row py-5">
                  <h3 className="disp text-[1.45rem]">Badan PSDO</h3>
                  <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                    Menyelenggarakan kaderisasi legislatif (SELEGTIF CWE), pembinaan internal, dan
                    penegakan disiplin keanggotaan bersama Badan Kehormatan.
                  </p>
                </div>

                <div className="list-row py-5">
                  <h3 className="disp text-[1.45rem]">Badan Kestari</h3>
                  <p className="mt-2 max-w-[58ch] text-[var(--redam)]">
                    Mengelola tata kelola kesekretariatan, inventaris lembaga, administrasi sidang,
                    serta kelengkapan dokumentasi penegakan kode etik dan Pakta Integritas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pakta Integritas (sticky left title, large right items) */}
        <section className="py-[clamp(72px,10vw,140px)]">
          <div className="wrap grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
            <div className="md:sticky md:top-24 md:self-start">
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Pakta Integritas</h2>
              <p className="mt-4 max-w-[38ch] text-[var(--redam)]">
                Lima butir komitmen yang mengikat seluruh fungsionaris DPM Poltek CWE selama masa
                bakti.
              </p>
            </div>

            <ol className="list-none space-y-8 p-0">
              {PAKTA_INTEGRITAS.map((butir, idx) => (
                <li key={idx} className="border-b border-[var(--garis)] pb-7">
                  <span className="tabular text-[0.875rem] font-semibold text-[var(--redam)]">
                    Butir {idx + 1}
                  </span>
                  <p className="disp mt-2 text-[clamp(1.25rem,2.3vw,1.75rem)] leading-[1.25] tracking-[-0.02em]">
                    {butir}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <Footer periode={meta.periode} />
    </ProfilMotion>
  );
}
