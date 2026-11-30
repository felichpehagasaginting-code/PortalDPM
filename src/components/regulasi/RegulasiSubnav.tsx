import Link from 'next/link';

const TABS = [
  { href: '/regulasi', label: 'Daftar regulasi' },
  { href: '/regulasi/prolegmas', label: 'PROLEGMAS & uji publik' },
  { href: '/regulasi/risalah', label: 'Arsip risalah sidang' },
] as const;

export function RegulasiSubnav({ active }: { active: '/regulasi' | '/regulasi/prolegmas' | '/regulasi/risalah' }) {
  return (
    <div className="mt-8 flex flex-wrap gap-2" role="navigation" aria-label="Submenu regulasi">
      {TABS.map((tab) => {
        const isActive = tab.href === active;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`chip no-underline ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
