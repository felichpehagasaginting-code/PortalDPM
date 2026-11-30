'use client';

import Link from 'next/link';

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="isi" tabIndex={-1} className="flex min-h-[100svh] items-center bg-[var(--kertas)] py-16 text-[var(--tinta)]">
      <div className="wrap max-w-[720px]">
        <p className="text-[0.95rem] font-medium text-[var(--gagal)]">Gangguan sementara</p>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,4rem)] leading-none">
          Halaman gagal dimuat.
        </h1>
        <p className="mt-4 max-w-[52ch] text-[var(--redam)]">
          Koneksi ke server terganggu atau terjadi kesalahan teknis. Coba muat ulang halaman ini.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn btn-p" onClick={() => reset()}>
            Muat ulang halaman
          </button>
          <Link href="/" className="btn btn-s">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
