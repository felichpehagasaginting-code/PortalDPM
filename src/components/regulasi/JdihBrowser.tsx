'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { InfoNote } from '@/components/ui/InfoNote';
import { LevelGlyph } from '@/components/regulasi/LevelGlyph';
import { REGULATION_LEVEL_LABELS } from '@/lib/constants';
import type { Regulation, RegulationStatus } from '@/types/database';

const STATUS_LABELS: Record<RegulationStatus, { label: string; colorClass: string }> = {
  berlaku: { label: 'Berlaku', colorClass: 'text-[var(--lulus)]' },
  diubah: { label: 'Diubah', colorClass: 'text-[var(--buah-teks)]' },
  dicabut: { label: 'Dicabut', colorClass: 'text-[var(--gagal)]' },
};

type LevelFilter = 1 | 2 | 3 | 4 | 5 | 'all';

function parseLevel(value: string | null | undefined): LevelFilter {
  const level = Number(value);
  return level === 1 || level === 2 || level === 3 || level === 4 || level === 5
    ? level
    : 'all';
}

function parseStatus(value: string | null | undefined): RegulationStatus | 'all' {
  return value === 'berlaku' || value === 'diubah' || value === 'dicabut' ? value : 'all';
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}

export function JdihBrowser({
  regulations,
  initialQuery = '',
  initialLevel,
  initialStatus,
  initialYear = 'all',
}: {
  regulations: Regulation[];
  initialQuery?: string;
  initialLevel?: string | null;
  initialStatus?: string | null;
  initialYear?: string | null;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedLevel, setSelectedLevel] = useState<LevelFilter>(() =>
    parseLevel(initialLevel),
  );
  const [selectedStatus, setSelectedStatus] = useState<RegulationStatus | 'all'>(() =>
    parseStatus(initialStatus),
  );
  const [selectedYear, setSelectedYear] = useState<string>(initialYear || 'all');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const closeFilterRef = useRef<HTMLButtonElement>(null);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const filterSheetRef = useRef<HTMLDivElement>(null);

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

  // Keep the URL shareable and compatible with the browser back button.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    ['q', 'level', 'status', 'tahun'].forEach((key) => params.delete(key));
    if (query.trim()) params.set('q', query.trim());
    if (selectedLevel !== 'all') params.set('level', String(selectedLevel));
    if (selectedStatus !== 'all') params.set('status', selectedStatus);
    if (selectedYear !== 'all') params.set('tahun', selectedYear);

    const search = params.toString();
    const next = `${window.location.pathname}${search ? `?${search}` : ''}${
      window.location.hash
    }`;
    window.history.replaceState(window.history.state, '', next);
  }, [query, selectedLevel, selectedStatus, selectedYear]);

  useEffect(() => {
    function syncFromUrl() {
      const params = new URLSearchParams(window.location.search);
      setQuery(params.get('q') ?? '');
      setSelectedLevel(parseLevel(params.get('level')));
      setSelectedStatus(parseStatus(params.get('status')));
      setSelectedYear(params.get('tahun') || 'all');
    }

    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  // Press "/" to jump to search, a familiar shortcut on data-heavy pages.
  useEffect(() => {
    if (mobileFilterOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === '/' && !isTypingTarget(event.target)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileFilterOpen]);

  function closeMobileFilter() {
    setMobileFilterOpen(false);
    filterTriggerRef.current?.focus();
  }

  // Mobile filter sheet: lock scroll, trap keyboard focus, and return focus on close.
  useEffect(() => {
    if (!mobileFilterOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeFilterRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileFilterOpen(false);
        filterTriggerRef.current?.focus();
        return;
      }

      if (event.key !== 'Tab' || !filterSheetRef.current) return;

      const focusable = Array.from(
        filterSheetRef.current.querySelectorAll<HTMLElement>(
          'a[href], button, select, input, textarea, [tabindex]:not([tabindex="-1"])',
        ),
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
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileFilterOpen]);

  const activeFilters: Array<{ key: string; label: string; clear: () => void }> = [];
  if (selectedLevel !== 'all') {
    activeFilters.push({
      key: 'level',
      label: REGULATION_LEVEL_LABELS[selectedLevel],
      clear: () => setSelectedLevel('all'),
    });
  }
  if (selectedStatus !== 'all') {
    activeFilters.push({
      key: 'status',
      label: selectedStatus === 'berlaku' ? 'Berlaku' : selectedStatus === 'diubah' ? 'Diubah' : 'Dicabut',
      clear: () => setSelectedStatus('all'),
    });
  }
  if (selectedYear !== 'all') {
    activeFilters.push({
      key: 'tahun',
      label: `Tahun ${selectedYear}`,
      clear: () => setSelectedYear('all'),
    });
  }

  const filterControls = (idPrefix: string) => (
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
          htmlFor={`${idPrefix}-filter-status`}
          className="mb-2 block text-[0.875rem] font-medium text-[var(--redam)]"
        >
          Status regulasi
        </label>
        <select
          id={`${idPrefix}-filter-status`}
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
          htmlFor={`${idPrefix}-filter-year`}
          className="mb-2 block text-[0.875rem] font-medium text-[var(--redam)]"
        >
          Tahun pengesahan
        </label>
        <select
          id={`${idPrefix}-filter-year`}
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
    <div className="mt-8">
      <InfoNote title="Cara membaca status dan hierarki regulasi">
        <p>
          <strong>Berlaku</strong> berarti dokumen masih resmi dipakai. <strong>Diubah</strong>{' '}
          berarti sebagian isinya diganti regulasi baru. <strong>Dicabut</strong> berarti dokumen
          tidak lagi berlaku, tetapi tetap diarsipkan.
        </p>
        <p>
          Hierarki dari tertinggi ke terendah: AD/ART, TAP DPM, UU Mahasiswa, Per-DPM, Keputusan
          Ketua Umum.{' '}
          <Link href="/bantuan#regulasi" className="underline underline-offset-2">
            Panduan JDIH lengkap
          </Link>
          .
        </p>
      </InfoNote>

      {/* Search bar + Mobile filter trigger */}
      <div className="mt-6 mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="jdih-search" className="sr-only">
            Cari regulasi berdasarkan judul, nomor, atau ringkasan
          </label>
          <input
            ref={searchRef}
            id="jdih-search"
            type="search"
            className="field-input pr-20 [&::-webkit-search-cancel-button]:hidden"
            placeholder="Cari judul, nomor regulasi, atau ringkasan…"
            autoComplete="off"
            spellCheck={false}
            aria-describedby="jdih-search-hint"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                setQuery('');
              }
            }}
          />
          {query ? (
            <button
              type="button"
              aria-label="Hapus kata kunci pencarian"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
              className="absolute top-1/2 right-1 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--garis)] text-[1.1rem] leading-none transition-colors duration-150 hover:border-[var(--tinta)]"
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <span
              id="jdih-search-hint"
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 text-[0.78rem] text-[var(--redam)] sm:flex"
            >
              <kbd className="rounded border border-[var(--garis)] bg-[var(--kertas)] px-1.5 py-0.5">
                /
              </kbd>
              untuk fokus
            </span>
          )}
        </div>
        <button
          ref={filterTriggerRef}
          type="button"
          className="btn btn-s md:hidden"
          aria-expanded={mobileFilterOpen}
          aria-controls="mobile-filter-sheet"
          onClick={() => setMobileFilterOpen(true)}
        >
          Filter{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}
        </button>
      </div>

      {/* 4 columns filter : 8 columns list */}
      <div className="grid gap-10 md:grid-cols-12">
        <aside className="hidden md:col-span-4 md:block" aria-label="Filter regulasi">
          {filterControls('desktop')}
        </aside>

        <div className="md:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tinta)] pb-3 text-[0.875rem] text-[var(--redam)]">
            <span className="tabular" aria-live="polite">
              {filtered.length} regulasi ditemukan
              {query.trim() ? ` untuk “${query.trim()}”` : ''}
            </span>
            {activeFilters.length > 0 && (
              <button type="button" className="link-u text-[0.85rem]" onClick={resetFilters}>
                Reset semua filter
              </button>
            )}
          </div>

          {activeFilters.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter aktif">
              {activeFilters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--pelepah)] px-3 text-[0.82rem] font-medium text-[var(--pelepah)] transition-colors duration-150 hover:bg-[var(--pelepah)] hover:text-[var(--kertas)]"
                  aria-label={`Hapus filter ${filter.label}`}
                  onClick={filter.clear}
                >
                  {filter.label}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="card-flat p-6">
              <p className="font-medium">
                Tidak ada regulasi yang cocok dengan pencarian atau filter saat ini.
              </p>
              <p className="mt-2 text-[0.92rem] text-[var(--redam)]">
                Coba kata kunci yang lebih singkat, pilih hierarki lain, atau tampilkan semua
                dokumen.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {query && (
                  <button type="button" className="btn btn-s" onClick={() => setQuery('')}>
                    Hapus kata kunci
                  </button>
                )}
                <button type="button" className="btn btn-p" onClick={resetFilters}>
                  Tampilkan semua regulasi
                </button>
              </div>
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
                        Detail &amp; silsilah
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
          aria-labelledby="mobile-filter-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeMobileFilter();
            }
          }}
        >
          <div
            id="mobile-filter-sheet"
            ref={filterSheetRef}
            className="max-h-[85svh] w-full overflow-y-auto overscroll-contain rounded-t-[20px] bg-[var(--kertas)] p-6"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--garis)] pb-3">
              <h2 id="mobile-filter-title" className="disp text-[1.3rem]">
                Filter regulasi
              </h2>
              <button
                ref={closeFilterRef}
                type="button"
                className="btn btn-s"
                onClick={closeMobileFilter}
              >
                Tutup
              </button>
            </div>
            {filterControls('mobile')}
            <button
              type="button"
              className="btn btn-p mt-6 w-full"
              onClick={closeMobileFilter}
            >
              Terapkan ({filtered.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
