import Link from 'next/link';
import { ChroniclesFooterMark } from '@/components/botanical/ChroniclesFooterMark';

export function Footer({
  reveal = false,
  periode = '2027',
}: {
  reveal?: boolean;
  periode?: string;
}) {
  return (
    <footer
      className={`flex flex-col justify-between overflow-hidden border-t border-[var(--butter-garis)] bg-[var(--butter)] pt-12 text-[var(--butter-tinta)] ${
        reveal ? 'home-footer-reveal' : 'pt-14'
      }`}
    >
      <div className="wrap w-full">
        <div className="grid gap-6 text-[0.95rem] md:grid-cols-3">
          <div>
            <b className="block text-[0.85rem] font-medium text-[var(--butter-redam)]">Email</b>
            <a
              href="mailto:dpmpoltekcwe@gmail.com"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-tinta)] no-underline hover:border-b-2"
            >
              dpmpoltekcwe@gmail.com
            </a>
          </div>
          <div>
            <b className="block text-[0.85rem] font-medium text-[var(--butter-redam)]">Instagram</b>
            <a
              href="https://instagram.com/dpm.poltekcwe"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-tinta)] no-underline hover:border-b-2"
            >
              @dpm.poltekcwe
            </a>
          </div>
          <div>
            <b className="block text-[0.85rem] font-medium text-[var(--butter-redam)]">
              Sekretariat
            </b>
            <p className="mt-2 leading-relaxed">
              Gedung Kemahasiswaan, Jl. Gapura No. 8, Cibitung, Bekasi
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[0.85rem] text-[var(--butter-redam)]">
          <p>#ParlemenChronicles #VokasiBerdaulat #KawalDenganData</p>
          <div className="flex flex-wrap items-center gap-5">
            <span>Kami usahakan balas awal dalam 2×24 jam</span>
            <span>Periode {periode}</span>
            <Link
              href="/pemira"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-garis)] text-[var(--butter-tinta)] no-underline hover:border-[var(--butter-tinta)]"
            >
              Pemira digital
            </Link>
            <Link
              href="/studio"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-garis)] text-[var(--butter-tinta)] no-underline hover:border-[var(--butter-tinta)]"
            >
              Studio Chronicles
            </Link>
            <Link
              href="/bantuan"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-garis)] text-[var(--butter-tinta)] no-underline hover:border-[var(--butter-tinta)]"
            >
              Bantuan &amp; istilah
            </Link>
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-garis)] text-[var(--butter-tinta)] no-underline hover:border-[var(--butter-tinta)]"
            >
              Portal Admin
            </Link>
            <a
              href="#atas"
              className="inline-flex min-h-[44px] items-center border-b border-[var(--butter-garis)] text-[var(--butter-tinta)] no-underline hover:border-[var(--butter-tinta)]"
            >
              Kembali ke atas
            </a>
          </div>
        </div>
      </div>

      <ChroniclesFooterMark />
    </footer>
  );
}
