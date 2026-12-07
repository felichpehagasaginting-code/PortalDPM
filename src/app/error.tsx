'use client';

import Link from 'next/link';

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="isi"
      tabIndex={-1}
      role="alert"
      className="flex min-h-[100svh] items-center bg-[var(--kertas)] py-16 text-[var(--tinta)]"
    >
      <div className="wrap max-w-[720px]">
        <p className="text-[0.95rem] font-medium text-[var(--gagal)]">Gangguan sementara</p>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,4rem)] leading-none">
          Halaman gagal dimuat.
        </h1>
        <p className="mt-4 max-w-[52ch] text-[var(--redam)]">
          Koneksi ke server terganggu atau terjadi kesalahan teknis. Coba muat ulang halaman ini.
          Kalau kamu sedang mengisi aspirasi, draf tetap tersimpan otomatis di perangkat.
        </p>

        {error.digest && (
          <p className="tabular mt-3 text-[0.82rem] text-[var(--redam)]">
            Kode gangguan: {error.digest}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn btn-p" onClick={() => reset()}>
            Muat ulang halaman
          </button>
          <Link href="/" className="btn btn-s">
            Kembali ke Beranda
          </Link>
          <Link href="/bantuan" className="btn btn-s">
            Bantuan
          </Link>
        </div>

        <p className="mt-6 text-[0.9rem] text-[var(--redam)]">
          Kalau masalah berulang, kirim kode gangguan di atas ke{' '}
          <a href="mailto:dpmpoltekcwe@gmail.com" className="link-u">
            dpmpoltekcwe@gmail.com
          </a>
          .
        </p>
      </div>
    </main>
  );
}
