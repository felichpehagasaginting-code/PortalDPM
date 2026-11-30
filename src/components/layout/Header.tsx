'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const NAV_LINKS = [
  { href: '/profil', label: 'Profil' },
  { href: '/regulasi', label: 'Regulasi' },
  { href: '/rapor', label: 'Rapor KPI' },
  { href: '/riset', label: 'Riset' },
  { href: '/agenda', label: 'Agenda' },
];

export function Header({ fixed = false }: { fixed?: boolean }) {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const open = openForPath === pathname;
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) {
        setOpenForPath(null);
        menuBtnRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <header
        id="site-header"
        className={`site-header ${fixed ? 'is-fixed' : ''}`}
      >
        <div className="wrap flex h-[60px] items-center gap-7">
          <Link
            href="/"
            className="disp mr-auto text-[1.15rem] font-bold tracking-[-0.02em] no-underline"
          >
            Parlemen Aksara
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(item.href + '/'));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[44px] items-center border-b py-2 text-[0.95rem] font-medium no-underline transition-colors duration-150 ${
                    active
                      ? 'border-[var(--pelepah)] text-[var(--pelepah)]'
                      : 'border-transparent hover:border-[var(--tinta)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link href="/aspirasi" className="btn btn-a">
            Sampaikan aspirasi
          </Link>

          <button
            ref={menuBtnRef}
            type="button"
            className="btn btn-s min-w-[44px] md:hidden"
            aria-expanded={open}
            aria-controls="mobile-sheet"
            onClick={() => setOpenForPath(open ? null : pathname)}
          >
            {open ? 'Tutup' : 'Menu'}
          </button>
        </div>
      </header>

      <div
        id="mobile-sheet"
        aria-label="Menu seluler"
        className={`mobile-sheet ${open ? 'open' : ''}`}
      >
        {NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpenForPath(null)}
            className="disp py-2 text-[2.4rem] font-bold tracking-[-0.03em] no-underline"
          >
            {item.label}
          </Link>
        ))}
        <Link
          href="/aspirasi"
          onClick={() => setOpenForPath(null)}
          className="disp py-2 text-[2.4rem] font-bold tracking-[-0.03em] text-[var(--buah-teks)] no-underline"
        >
          Sampaikan aspirasi
        </Link>
      </div>
    </>
  );
}
