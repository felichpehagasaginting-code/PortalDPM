import Link from 'next/link';

export function Footer({
  reveal = false,
  periode = '2027',
}: {
  reveal?: boolean;
  periode?: string;
}) {
  return (
    <footer
      className={`bg-[var(--tinta)] text-[var(--kertas)] flex flex-col justify-between pt-12 overflow-hidden ${
        reveal ? 'home-footer-reveal' : 'pt-14'
      }`}
    >
      <div className="wrap w-full">
        <div className="grid gap-6 text-[0.95rem] md:grid-cols-3">
          <div>
            <b className="block text-[0.85rem] font-medium text-[#9DB0A5]">Email</b>
            <a
              href="mailto:dpmpoltekcwe@gmail.com"
              className="inline-flex min-h-[44px] items-center border-b border-[#4A5A51] no-underline hover:border-[var(--kertas)]"
            >
              dpmpoltekcwe@gmail.com
            </a>
          </div>
          <div>
            <b className="block text-[0.85rem] font-medium text-[#9DB0A5]">Instagram</b>
            <a
              href="https://instagram.com/dpm.poltekcwe"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center border-b border-[#4A5A51] no-underline hover:border-[var(--kertas)]"
            >
              @dpm.poltekcwe
            </a>
          </div>
          <div>
            <b className="block text-[0.85rem] font-medium text-[#9DB0A5]">Sekretariat</b>
            <p className="mt-2 leading-relaxed">
              Gedung Kemahasiswaan, Jl. Gapura No. 8, Cibitung, Bekasi
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[0.85rem] text-[#9DB0A5]">
          <p>#ParlemenAksara #VokasiBerdaulat #KawalDenganData</p>
          <div className="flex flex-wrap items-center gap-5">
            <span>Helpdesk aktif, balasan awal maksimal 2×24 jam</span>
            <span>Periode {periode}</span>
            <Link
              href="/bantuan"
              className="inline-flex min-h-[44px] items-center border-b border-[#4A5A51] text-[var(--kertas)] no-underline"
            >
              Bantuan &amp; istilah
            </Link>
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center border-b border-[#4A5A51] text-[var(--kertas)] no-underline"
            >
              Portal Admin
            </Link>
            <a
              href="#atas"
              className="inline-flex min-h-[44px] items-center border-b border-[#4A5A51] text-[var(--kertas)] no-underline"
            >
              Kembali ke atas
            </a>
          </div>
        </div>
      </div>

      <div
        className="disp fw mt-6 select-none whitespace-nowrap pl-5 text-[clamp(3.2rem,14.5vw,15rem)] font-extrabold leading-[0.8] tracking-[-0.05em]"
        style={{ fontVariationSettings: '"wdth" 80', marginBottom: '-0.06em' }}
      >
        Parlemen Aksara
      </div>
    </footer>
  );
}
