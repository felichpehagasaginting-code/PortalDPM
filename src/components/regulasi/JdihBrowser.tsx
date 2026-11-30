'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { LevelGlyph } from '@/components/regulasi/LevelGlyph';
import { REGULATION_LEVEL_LABELS } from '@/lib/constants';
import type { Regulation, RegulationStatus } from '@/types/database';

const STATUS_LABELS: Record<RegulationStatus, { label: string; colorClass: string }> = {
  berlaku: { label: 'Berlaku', colorClass: 'text-[var(--lulus)]' },
  diubah: { label: 'Diubah', colorClass: 'text-[var(--buah-teks)]' },
  dicabut: { label: 'Dicabut', colorClass: 'text-[var(--gagal)]' },
};

export function JdihBrowser({ regulations }: { regulations: Regulation[] }) {
  const [query, setQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<number | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<RegulationStatus | 'all'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const years = useMemo(() => {
    const set = new Set<string>();
    regulations.forEach((r) => {
      const y = r.enacted_at.slice(0, 4);
      if (y) set.add(y);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [regulations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return regulations.filter((item) => {
      if (selectedLevel !== 'all' && item.level !== selectedLevel) return false;
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      if (selectedYear !== 'all' && !item.enacted_at.startsWith(selectedYear)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.doc_number.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [regulations, query, selectedLevel, selectedStatus, selectedYear]);

  function resetFilters() {
    setQuery('');
    setSelectedLevel('all');
    setSelectedStatus('all');
    setSelectedYear('all');
  }

  const filterControls = (
    <div className="space-y-6">
      <div>
        <p className="mb-2.5 text-[0.875rem] font-medium text-[var(--redam)]">Hierarki hukum</p>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            className={`chip justify-start ${selectedLevel === 'all' ? 'active' : ''}`}
            aria-pressed={selectedLevel === 'all'}
            onClick={() => setSelectedLevel('all')}
          >
            Semua hierarki
          </button>
          {([1, 2, 3, 4, 5] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={`chip justify-start ${selectedLevel === lvl ? 'active' : ''}`}
              aria-pressed={selectedLevel === lvl}
              onClick={() => setSelectedLevel(lvl)}
            >
              {REGULATION_LEVEL_LABELS[lvl]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-status"
          className="mb-2 block text-[0.875rem] font-medium text-[var(--redam)]"
        >
          Status regulasi
        </label>
        <select
          id="filter-status"
          className="field-select"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as RegulationStatus | 'all')}
        >
          <option value="all">Semua status</option>
          <option value="berlaku">Berlaku</option>
          <option value="diubah">Diubah</option>
          <option value="dicabut">Dicabut</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-year"
          className="mb-2 block text-[0.875rem] font-medium text-[var(--redam)]"
        >
          Tahun pengesahan
        </label>
        <select
          id="filter-year"
          className="field-select"
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
        >
          <option value="all">Semua tahun</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <button type="button" className="btn btn-s w-full" onClick={resetFilters}>
        Reset filter
      </button>
    </div>
  );

  return (
    <div className="mt-10">
      {/* Search bar + Mobile filter trigger */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="jdih-search" className="sr-only">
            Cari regulasi berdasarkan judul, nomor, atau ringkasan
          </label>
          <input
            id="jdih-search"
            type="search"
            className="field-input"
            placeholder="Cari judul, nomor regulasi, atau ringkasan..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-s md:hidden"
          aria-expanded={mobileFilterOpen}
          onClick={() => setMobileFilterOpen(true)}
        >
          Filter hierarki & tahun
        </button>
      </div>

      {/* 4 columns filter : 8 columns list */}
      <div className="grid gap-10 md:grid-cols-12">
        <aside className="hidden md:col-span-4 md:block">{filterControls}</aside>

        <div className="md:col-span-8">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--tinta)] pb-3 text-[0.875rem] text-[var(--redam)]">
            <span className="tabular">{filtered.length} regulasi ditemukan</span>
          </div>

          {filtered.length === 0 ? (
            <div className="card-flat p-6">
              <p className="font-medium">
                Belum ada regulasi di level ini. Coba level lain atau ubah kata kunci pencarian.
              </p>
              <button type="button" className="btn btn-s mt-4" onClick={resetFilters}>
                Tampilkan semua regulasi
              </button>
            </div>
          ) : (
            <ul className="list-none p-0">
              {filtered.map((reg) => {
                const st = STATUS_LABELS[reg.status];
                return (
                  <li key={reg.id} className="list-row py-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <LevelGlyph level={reg.level} />
                      <span className={`text-[0.875rem] font-semibold ${st.colorClass}`}>
                        {st.label}
                      </span>
                    </div>

                    <h2 className="disp mt-2 text-[1.4rem] leading-[1.2] tracking-[-0.02em]">
                      <Link href={`/regulasi/${reg.id}`} className="no-underline hover:underline">
                        {reg.title}
                      </Link>
                    </h2>

                    <p className="tabular mt-1 text-[0.9rem] font-medium text-[var(--redam)]">
                      {reg.doc_number} — Disahkan {reg.enacted_at}
                    </p>

                    {reg.summary && (
                      <p className="mt-2 max-w-[60ch] text-[0.95rem] text-[var(--redam)]">
                        {reg.summary}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-3">
                      <a href={reg.pdf_url} download className="btn btn-p">
                        Unduh PDF
                      </a>
                      <a
                        href={reg.pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-s"
                      >
                        Buka di tab baru
                      </a>
                      <Link href={`/regulasi/${reg.id}`} className="link-u">
                        Detail & silsilah
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Mobile bottom sheet filter */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[rgba(20,33,26,0.45)] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter regulasi"
        >
          <div className="max-h-[85svh] w-full overflow-y-auto rounded-t-[20px] bg-[var(--kertas)] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--garis)] pb-3">
              <h2 className="disp text-[1.3rem]">Filter regulasi</h2>
              <button
                type="button"
                className="btn btn-s"
                onClick={() => setMobileFilterOpen(false)}
              >
                Tutup
              </button>
            </div>
            {filterControls}
            <button
              type="button"
              className="btn btn-p mt-6 w-full"
              onClick={() => setMobileFilterOpen(false)}
            >
              Terapkan ({filtered.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
