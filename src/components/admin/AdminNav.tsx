'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AdminProfile } from '@/types/database';

export function AdminNav({
  profile,
  email,
}: {
  profile: AdminProfile;
  email: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isSuper = profile.role === 'superadmin';
  const hasScope = (s: AdminProfile['scopes'][number]) =>
    isSuper || (profile.role === 'editor' && profile.scopes.includes(s));

  const links = [
    { href: '/admin', label: 'Ringkasan', show: true },
    { href: '/admin/regulasi', label: 'Regulasi & Risalah', show: hasScope('jdih') },
    { href: '/admin/legislasi', label: 'PROLEGMAS', show: hasScope('legislasi') },
    { href: '/admin/aspirasi', label: 'Aspirasi', show: hasScope('aspirasi') },
    { href: '/admin/riset', label: 'Riset & SKMA', show: hasScope('aspirasi') },
    {
      href: '/admin/agenda',
      label: 'Agenda & SELEGTIF',
      show: hasScope('kader') || hasScope('jdih'),
    },
    {
      href: '/admin/profil',
      label: 'Profil, KPI & Keuangan',
      show: isSuper || hasScope('kpi') || hasScope('keuangan'),
    },
    { href: '/admin/mahasiswa', label: 'NIM & Admin', show: isSuper },
    { href: '/admin/audit', label: 'Audit Log', show: isSuper || profile.role === 'bk_viewer' },
    { href: '/admin/akun', label: 'Akun & Sandi', show: true },
  ].filter((l) => l.show);

  async function handleSignOut() {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <header className="border-b border-[var(--garis)] bg-[var(--lembar)]">
      <div className="wrap py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <Link href="/admin" className="disp text-[1.2rem] font-bold no-underline sm:text-[1.25rem]">
              Panel Admin Parlemen Chronicles
            </Link>
            <p className="truncate text-[0.85rem] text-[var(--redam)]">
              {profile.display_name} ({email}) — Peran: {profile.role}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link href="/" className="btn btn-s">
              Lihat situs publik
            </Link>
            <button type="button" className="btn btn-p" onClick={handleSignOut}>
              Keluar
            </button>
          </div>
        </div>

        <nav
          aria-label="Menu admin"
          className="-mx-4 mt-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? 'page' : undefined}
              className={`chip shrink-0 whitespace-nowrap no-underline ${pathname === l.href ? 'active' : ''}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
