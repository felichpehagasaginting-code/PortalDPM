import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export default function NotFoundPage() {
  return (
    <>
      <Header />
      <main id="isi" tabIndex={-1} className="min-h-[65svh] bg-[var(--kertas)] py-20 text-[var(--tinta)]">
        <div className="wrap max-w-[720px]">
          <p className="text-[0.95rem] font-medium text-[var(--redam)]">404 — Halaman tidak ditemukan</p>
          <h1 className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] leading-none">
            Tautan ini tidak ada di portal.
          </h1>
          <p className="mt-5 max-w-[52ch] text-[var(--redam)]">
            Halaman atau dokumen yang kamu cari mungkin sudah dipindahkan atau alamatnya keliru.
            Coba cari di JDIH, atau mulai dari salah satu tautan di bawah.
          </p>

          <form
            action="/regulasi"
            method="get"
            className="mt-8 flex max-w-[560px] flex-col gap-2 sm:flex-row"
          >
            <label htmlFor="notfound-search" className="sr-only">
              Cari regulasi berdasarkan judul, nomor, atau ringkasan
            </label>
            <input
              id="notfound-search"
              name="q"
              type="search"
              className="field-input flex-1"
              placeholder="Cari judul atau nomor regulasi…"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn btn-p shrink-0">
              Cari di JDIH
            </button>
          </form>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-p">
              Kembali ke Beranda
            </Link>
            <Link href="/aspirasi" className="btn btn-s">
              Sampaikan aspirasi
            </Link>
            <Link href="/bantuan" className="btn btn-s">
              Bantuan
            </Link>
          </div>

          <div className="mt-10 border-t border-[var(--garis)] pt-6">
            <p className="text-[0.9rem] font-semibold">Halaman yang sering dibuka</p>
            <ul className="mt-3 grid list-none gap-2 p-0 text-[0.95rem] sm:grid-cols-2">
              {[
                { href: '/regulasi', label: 'Daftar regulasi JDIH' },
                { href: '/regulasi/prolegmas', label: 'PROLEGMAS & uji publik' },
                { href: '/rapor', label: 'Rapor KPI ormawa' },
                { href: '/agenda', label: 'Agenda & SELEGTIF' },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="link-u">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
