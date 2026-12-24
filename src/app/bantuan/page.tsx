import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BotanicalSprig } from '@/components/botanical/BotanicalSprig';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getPortalMeta } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Bantuan & Kamus Istilah',
  description:
    'Panduan penggunaan portal Parlemen Chronicles: istilah JDIH, PROLEGMAS, DIM, KPI, cara melacak aspirasi, dan arti status regulasi.',
};

const GLOSSARY = [
  {
    term: 'JDIH',
    definition:
      'Jaringan Dokumentasi dan Informasi Hukum. Repositori resmi produk hukum DPM yang bisa dicari, dibaca, dan diunduh siapa saja.',
  },
  {
    term: 'PROLEGMAS',
    definition:
      'Program Legislasi Mahasiswa. Daftar prioritas rancangan undang-undang yang disusun DPM untuk satu periode.',
  },
  {
    term: 'RUU',
    definition:
      'Rancangan Undang-Undang Mahasiswa. Draf aturan yang masih dibahas sebelum disahkan menjadi UU Mahasiswa.',
  },
  {
    term: 'Uji publik',
    definition:
      'Masa 7 hari kalender saat mahasiswa dapat mengirim masukan per pasal sebelum RUU dibahas dalam DIM.',
  },
  {
    term: 'DIM',
    definition:
      'Daftar Inventarisasi Masalah. Daftar catatan dan usulan perubahan pasal yang dibahas sebelum pengesahan.',
  },
  {
    term: 'KPI',
    definition:
      'Key Performance Indicator atau indikator kinerja. Skor penilaian program kerja ormawa yang dihitung dari empat komponen berbobot.',
  },
  {
    term: 'GBHPK',
    definition:
      'Garis Besar Haluan Program Kerja. Acuan kesesuaian program kerja ormawa dengan rencana yang disepakati; bobotnya 25% dalam skor KPI.',
  },
  {
    term: 'SKMA',
    definition:
      'Survei Kesejahteraan Mahasiswa. Survei berkala Komisi III tentang asrama, praktikum, dan kondisi PKL sebagai dasar Policy Brief.',
  },
  {
    term: 'Ormawa',
    definition:
      'Organisasi kemahasiswaan, seperti BEM dan HIMA. Program kerjanya dinilai melalui rapor KPI.',
  },
  {
    term: 'SLA',
    definition:
      'Service Level Agreement atau target layanan. Untuk aspirasi, target respons awal adalah maksimal 2×24 jam.',
  },
  {
    term: 'NIM',
    definition:
      'Nomor Induk Mahasiswa 9 digit. Dipakai hanya untuk memverifikasi mahasiswa aktif, lalu disimpan dalam bentuk hash.',
  },
  {
    term: 'Badan Kehormatan',
    definition:
      'Gabungan Badan TI & PDD, Badan PSDO, dan Badan Kestari yang mengawal kode etik serta Pakta Integritas.',
  },
] as const;

const SECTION_LINKS = [
  { href: '#istilah', label: 'Kamus istilah' },
  { href: '#regulasi', label: 'Mencari regulasi' },
  { href: '#aspirasi', label: 'Mengirim dan melacak aspirasi' },
  { href: '#rapor', label: 'Membaca rapor KPI' },
  { href: '#prolegmas', label: 'Mengikuti PROLEGMAS' },
  { href: '#kontak', label: 'Kontak' },
] as const;

export default async function BantuanPage() {
  const meta = await getPortalMeta();

  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="bg-[var(--kertas)] py-14 text-[var(--tinta)]">
        <div className="wrap max-w-[960px]">
          <Breadcrumbs items={[{ label: 'Bantuan' }]} />

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[0.9rem] font-medium text-[var(--redam)]">
                Pusat bantuan Parlemen Chronicles
              </p>
              <h1 className="text-[clamp(2.5rem,6vw,5rem)] leading-none">
                Bantuan dan kamus istilah
              </h1>
            </div>
            <BotanicalSprig size={64} className="shrink-0" />
          </div>
          <p className="mt-4 max-w-[62ch] text-[var(--redam)]">
            Semua penjelasan singkat untuk memakai portal tanpa harus menebak istilah internal DPM.
            Kalau ada yang belum terjawab, hubungi sekretariat di bagian bawah halaman.
          </p>

          <nav
            aria-label="Daftar isi bantuan"
            className="mt-8 rounded-[12px] border border-[var(--garis)] bg-[var(--lembar)] p-5"
          >
            <p className="text-[0.9rem] font-semibold">Di halaman ini</p>
            <ul className="mt-3 grid list-none gap-2 p-0 text-[0.95rem] sm:grid-cols-2">
              {SECTION_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="link-u">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <section id="istilah" className="mt-14 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Kamus istilah</h2>
            <p className="mt-3 max-w-[62ch] text-[var(--redam)]">
              Istilah yang paling sering muncul di portal, ditulis dengan bahasa sehari-hari.
            </p>
            <dl className="mt-8 divide-y divide-[var(--garis)] border-y border-[var(--garis)]">
              {GLOSSARY.map((item) => (
                <div key={item.term} className="grid gap-2 py-5 md:grid-cols-[180px_1fr] md:gap-8">
                  <dt className="disp text-[1.15rem]">{item.term}</dt>
                  <dd className="max-w-[64ch] text-[0.95rem] text-[var(--redam)]">
                    {item.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section id="regulasi" className="mt-14 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Mencari dan membaca regulasi</h2>
            <div className="mt-5 grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="disp text-[1.25rem]">Cara mencari</h3>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-[0.95rem] text-[var(--redam)]">
                  <li>Buka halaman Regulasi dan ketik judul, nomor, atau ringkasan di kolom cari.</li>
                  <li>Persempit hasil dengan hierarki, status, atau tahun pengesahan.</li>
                  <li>Buka detail untuk melihat silsilah, lalu unduh PDF atau buka di tab baru.</li>
                </ol>
                <p className="mt-4 text-[0.92rem] text-[var(--redam)]">
                  Tekan tombol <kbd className="rounded border border-[var(--garis)] px-1.5">/</kbd>{' '}
                  di halaman Regulasi untuk langsung fokus ke kolom pencarian.
                </p>
                <Link href="/regulasi" className="btn btn-p mt-5">
                  Buka JDIH
                </Link>
              </div>

              <div>
                <h3 className="disp text-[1.25rem]">Arti status</h3>
                <ul className="mt-3 list-none space-y-3 p-0 text-[0.95rem]">
                  <li>
                    <strong className="text-[var(--lulus)]">Berlaku.</strong> Dokumen masih resmi
                    dipakai dan bisa dijadikan rujukan.
                  </li>
                  <li>
                    <strong className="text-[var(--buah-teks)]">Diubah.</strong> Sebagian isinya
                    sudah diganti oleh regulasi yang lebih baru.
                  </li>
                  <li>
                    <strong className="text-[var(--gagal)]">Dicabut.</strong> Dokumen tidak lagi
                    berlaku, tetapi tetap diarsipkan untuk jejak hukum.
                  </li>
                </ul>
                <p className="mt-4 text-[0.92rem] text-[var(--redam)]">
                  Hierarki dari tertinggi ke terendah: AD/ART, TAP DPM, UU Mahasiswa, Per-DPM, lalu
                  Keputusan Ketua Umum.
                </p>
              </div>
            </div>
          </section>

          <section id="aspirasi" className="mt-14 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Mengirim dan melacak aspirasi</h2>
            <ol className="mt-6 grid gap-5 md:grid-cols-2">
              {[
                {
                  title: 'Isi laporan',
                  desc: 'Pilih kategori, isi NIM 9 digit, lalu jelaskan lokasi, kronologi, dan dampak masalah minimal 20 karakter.',
                },
                {
                  title: 'Simpan kode tiket',
                  desc: 'Setelah terkirim, kamu mendapat kode seperti ASP-2026-0001. Salin dan simpan kode itu.',
                },
                {
                  title: 'Pantau status',
                  desc: 'Buka halaman Aspirasi, tempel kode tiket, lalu lihat posisi laporan: Diterima, Diverifikasi, Diproses, atau Selesai.',
                },
                {
                  title: 'Respons awal 2×24 jam',
                  desc: 'Komisi III menargetkan verifikasi awal maksimal 2×24 jam. Catatan penyelesaian tampil terbuka di tiket.',
                },
              ].map((step, index) => (
                <li
                  key={step.title}
                  className="card-flat list-none p-5"
                >
                  <span className="tabular text-[0.85rem] font-semibold text-[var(--redam)]">
                    Langkah {index + 1}
                  </span>
                  <h3 className="disp mt-1 text-[1.2rem]">{step.title}</h3>
                  <p className="mt-2 text-[0.92rem] text-[var(--redam)]">{step.desc}</p>
                </li>
              ))}
            </ol>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="disp text-[1.2rem]">Kerahasiaan identitas</h3>
                <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
                  NIM hanya dipakai untuk memverifikasi mahasiswa aktif. NIM disimpan sebagai hash
                  satu arah; identitas terenkripsi hanya bisa dibaca Dewan Inti dan Komisi III
                  dengan audit log. Identitas pelapor tidak pernah dibuka ke pihak terlapor.
                </p>
              </div>
              <div>
                <h3 className="disp text-[1.2rem]">Kalau sinyal terputus</h3>
                <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
                  Draf form tersimpan otomatis di perangkat. Saat online kembali, buka halaman
                  Aspirasi dan tekan “Kirim draf”. Kamu juga bisa menghapus draf dari perangkat.
                </p>
              </div>
            </div>

            <p className="mt-6 text-[0.92rem] text-[var(--redam)]">
              Kode tiket hilang? Periksa daftar “Tiket terakhir dari perangkat ini” di halaman
              Aspirasi. Kalau tetap tidak ada, hubungi sekretariat dengan perkiraan tanggal kirim.
            </p>

            <Link href="/aspirasi" className="btn btn-a mt-6">
              Sampaikan aspirasi
            </Link>
          </section>

          <section id="rapor" className="mt-14 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Membaca rapor KPI</h2>
            <p className="mt-3 max-w-[62ch] text-[var(--redam)]">
              Setiap program kerja ormawa dinilai dari empat komponen. Skor akhir adalah jumlah
              komponen dikali bobotnya.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                ['Kesesuaian GBHPK', '25%'],
                ['Efisiensi anggaran', '30%'],
                ['Partisipasi peserta', '25%'],
                ['Administrasi dan waktu', '20%'],
              ].map(([label, weight]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 rounded-[8px] border border-[var(--garis)] bg-[var(--lembar)] px-4 py-3 text-[0.95rem]"
                >
                  <span>{label}</span>
                  <b className="tabular">{weight}</b>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[0.95rem] text-[var(--redam)]">
              Skor 65 ke atas berstatus <strong className="text-[var(--lulus)]">Lulus</strong>. Di
              bawah 65 masuk <strong className="text-[var(--gagal)]">Perlu pembinaan</strong> dan
              mendapat catatan Komisi II. Klik baris program untuk melihat rincian tiap komponen.
            </p>
            <Link href="/rapor" className="btn btn-p mt-5">
              Lihat rapor KPI
            </Link>
          </section>

          <section id="prolegmas" className="mt-14 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Mengikuti PROLEGMAS</h2>
            <ol className="mt-5 list-none border-t border-[var(--garis)] p-0">
              {[
                ['Perencanaan PROLEGMAS', 'Daftar RUU prioritas ditetapkan maksimal 14 hari setelah pelantikan.'],
                ['Naskah Akademik dan draf', 'Komisi I menyusun naskah dan draf RUU maksimal 14 hari kerja.'],
                ['Uji publik 7 hari', 'Mahasiswa mengirim masukan per pasal. Form menutup otomatis setelah 7 hari kalender.'],
                ['Pembahasan DIM dan paripurna', 'Masukan dibahas, lalu RUU disahkan dalam Sidang Paripurna.'],
                ['Pengundangan di JDIH', 'Aturan resmi terbit di portal maksimal H+3 setelah disahkan.'],
              ].map(([title, desc], index) => (
                <li key={title} className="list-row flex gap-5 py-4">
                  <span className="tabular text-[0.95rem] font-semibold text-[var(--redam)]">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className="text-[0.92rem] text-[var(--redam)]">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/regulasi/prolegmas" className="btn btn-s mt-5">
              Pantau PROLEGMAS
            </Link>
          </section>

          <section id="kontak" className="mt-14 border-t border-[var(--tinta)] pt-10">
            <h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">Masih butuh bantuan?</h2>
            <p className="mt-3 max-w-[62ch] text-[var(--redam)]">
              Hubungi sekretariat DPM periode {meta.periode}. Helpdesk aktif dengan target balasan
              awal maksimal 2×24 jam.
            </p>
            <ul className="mt-5 list-none space-y-2 p-0 text-[0.95rem]">
              <li>
                Email:{' '}
                <a href="mailto:dpmpoltekcwe@gmail.com" className="link-u">
                  dpmpoltekcwe@gmail.com
                </a>
              </li>
              <li>
                Instagram:{' '}
                <a
                  href="https://instagram.com/dpm.poltekcwe"
                  target="_blank"
                  rel="noreferrer"
                  className="link-u"
                >
                  @dpm.poltekcwe
                </a>
              </li>
              <li>
                Sekretariat: Gedung Kemahasiswaan, Jl. Gapura No. 8, Cibitung, Bekasi.
              </li>
            </ul>
            <a href="#atas" className="link-u mt-6">
              Kembali ke atas
            </a>
          </section>
        </div>
      </main>
      <Footer periode={meta.periode} />
    </>
  );
}
