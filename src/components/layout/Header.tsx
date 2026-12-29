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

export function Header({
  fixed = false,
  tone = 'kertas',
}: {
  fixed?: boolean;
  tone?: 'kertas' | 'butter';
}) {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const open = openForPath === pathname;
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = window.requestAnimationFrame(() => {
      sheetRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenForPath(null);
        menuBtnRef.current?.focus();
        return;
      }

      if (event.key !== 'Tab' || !sheetRef.current) return;

      const focusable = Array.from(
        sheetRef.current.querySelectorAll<HTMLElement>('a, button'),
      ).filter((element) => !element.hasAttribute('disabled'));

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <header
        id="site-header"
        className={`site-header ${fixed ? 'is-fixed' : ''} ${tone === 'butter' ? 'is-butter' : ''}`}
      >
        <div className="wrap flex h-[60px] items-center gap-3 sm:gap-5">
          <Link
            href="/"
            className="disp mr-auto whitespace-nowrap text-[0.98rem] font-bold tracking-[-0.02em] no-underline sm:text-[1.15rem]"
          >
            Parlemen Chronicles
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-5 lg:flex">
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(item.href + '/'));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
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

          <Link
            href="/bantuan"
            aria-label="Bantuan dan kamus istilah"
            title="Bantuan & kamus istilah"
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--garis)] text-[0.95rem] font-semibold no-underline transition-colors duration-150 hover:border-[var(--tinta)] lg:inline-flex"
          >
            <span aria-hidden="true">?</span>
          </Link>

          <Link href="/aspirasi" className="btn btn-a shrink-0 whitespace-nowrap px-4 sm:px-[22px]">
            <span className="sm:hidden">Aspirasi</span>
            <span className="hidden sm:inline">Sampaikan aspirasi</span>
          </Link>

          <button
            ref={menuBtnRef}
            type="button"
            className="btn btn-s menu-toggle min-w-[44px] shrink-0 whitespace-nowrap px-3.5 lg:hidden"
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
        ref={sheetRef}
        aria-label="Menu seluler"
        aria-hidden={!open}
        inert={!open}
        className={`mobile-sheet ${open ? 'open' : ''}`}
      >
        {NAV_LINKS.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href + '/'));
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={() => setOpenForPath(null)}
              className={`disp py-2 text-[2.4rem] font-bold tracking-[-0.03em] no-underline ${
                active ? 'text-[var(--pelepah)]' : ''
              }`}
            >
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/aspirasi"
          onClick={() => setOpenForPath(null)}
          className="disp py-2 text-[2.4rem] font-bold tracking-[-0.03em] text-[var(--buah-teks)] no-underline"
        >
          Sampaikan aspirasi
        </Link>
        <Link
          href="/pemira"
          onClick={() => setOpenForPath(null)}
          className="mt-5 border-t border-[var(--garis)] pt-5 text-[1rem] font-semibold no-underline"
        >
          Pemira digital (Smart Pemira)
        </Link>
        <Link
          href="/bantuan"
          onClick={() => setOpenForPath(null)}
          className="text-[1rem] font-semibold no-underline"
        >
          Bantuan &amp; kamus istilah
        </Link>
        <Link
          href="/studio"
          onClick={() => setOpenForPath(null)}
          className="text-[1rem] font-semibold no-underline"
        >
          Studio Chronicles
        </Link>
      </div>
    </>
  );
}
