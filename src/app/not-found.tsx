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
            Gunakan tombol di bawah untuk kembali ke Beranda atau mencari di JDIH.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-p">
              Kembali ke Beranda
            </Link>
            <Link href="/regulasi" className="btn btn-s">
              Cari regulasi
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
