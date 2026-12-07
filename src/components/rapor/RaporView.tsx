'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { InfoNote } from '@/components/ui/InfoNote';
import type { FinancialReport, KpiScore } from '@/types/database';

export function RaporView({
  scores,
  reports,
}: {
  scores: KpiScore[];
  reports: FinancialReport[];
}) {
  const [quarter, setQuarter] = useState<number | 'all'>('all');
  const [ormawaFilter, setOrmawaFilter] = useState<string>('all');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const ormawaList = useMemo(() => {
    const set = new Set<string>();
    scores.forEach((s) => set.add(s.ormawa));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [scores]);

  const filtered = useMemo(() => {
    return scores.filter((s) => {
      if (quarter !== 'all' && s.quarter !== quarter) return false;
      if (ormawaFilter !== 'all' && s.ormawa !== ormawaFilter) return false;
      return true;
    });
  }, [scores, quarter, ormawaFilter]);

  function toggleRow(id: string) {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function resetFilters() {
    setQuarter('all');
    setOrmawaFilter('all');
  }

  const hasActiveFilter = quarter !== 'all' || ormawaFilter !== 'all';

  const auditReports = reports.filter((r) => r.kind === 'audit_triwulan');
  const monthlyReports = reports.filter((r) => r.kind === 'keuangan_bulanan');

  return (
    <div className="mt-8 space-y-16">
      <InfoNote title="Cara menghitung skor dan membaca batas lulus">
        <p>
          Skor akhir = GBHPK 25% + Anggaran 30% + Partisipasi 25% + Administrasi 20%. Garis putus-putus
          pada setiap bar menandai batas lulus 65.
        </p>
        <p>
          Skor 65 ke atas berstatus Lulus. Di bawah 65 masuk Perlu pembinaan dan mendapat catatan
          Komisi II.{' '}
          <Link href="/bantuan#rapor" className="underline underline-offset-2">
            Panduan rapor KPI
          </Link>
          .
        </p>
      </InfoNote>

      {/* Filter */}
      <section aria-label="Filter rapor KPI">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tinta)] pb-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter triwulan">
            <button
              type="button"
              className={`chip ${quarter === 'all' ? 'active' : ''}`}
              aria-pressed={quarter === 'all'}
              onClick={() => setQuarter('all')}
            >
              Semua triwulan
            </button>
            {[1, 2, 3, 4].map((q) => (
              <button
                key={q}
                type="button"
                className={`chip ${quarter === q ? 'active' : ''}`}
                aria-pressed={quarter === q}
                onClick={() => setQuarter(q)}
              >
                Triwulan {q}
              </button>
            ))}
          </div>

          <div className="min-w-[220px]">
            <label htmlFor="rapor-ormawa" className="sr-only">
              Pilih ormawa
            </label>
            <select
              id="rapor-ormawa"
              className="field-select"
              value={ormawaFilter}
              onChange={(e) => setOrmawaFilter(e.target.value)}
            >
              <option value="all">Semua ormawa (BEM & HIMA)</option>
              {ormawaList.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[0.875rem] text-[var(--redam)]">
          <p className="tabular" aria-live="polite">
            Menampilkan {filtered.length} dari {scores.length} program kerja
            {ormawaFilter !== 'all' ? ` — ${ormawaFilter}` : ''}
            {quarter !== 'all' ? ` — Triwulan ${quarter}` : ''}.
          </p>
          {hasActiveFilter && (
            <button type="button" className="link-u text-[0.85rem]" onClick={resetFilters}>
              Reset filter
            </button>
          )}
        </div>

        {/* Daftar skor KPI */}
        {filtered.length === 0 ? (
          <div className="card-flat mt-4 p-6">
            <p>
              {scores.length === 0
                ? 'Belum ada skor KPI yang diterbitkan untuk periode ini.'
                : 'Tidak ada program kerja yang cocok dengan filter saat ini.'}
            </p>
            <p className="mt-2 text-[0.92rem] text-[var(--redam)]">
              {scores.length === 0
                ? 'Rapor akan tampil setelah Komisi II menerbitkan evaluasi triwulanan.'
                : 'Coba pilih semua triwulan atau semua ormawa.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {hasActiveFilter && (
                <button type="button" className="btn btn-p" onClick={resetFilters}>
                  Tampilkan semua program kerja
                </button>
              )}
              <Link href="/bantuan#rapor" className="btn btn-s">
                Baca panduan KPI
              </Link>
            </div>
          </div>
        ) : (
          <ul className="mt-2 list-none p-0">
            {filtered.map((item) => {
              const isOpen = Boolean(openIds[item.id]);
              const isPass = item.flag === 'lulus';
              const bars = [
                { label: 'Kesesuaian GBHPK, bobot 25%', val: item.score_gbhpk },
                { label: 'Efisiensi anggaran, bobot 30%', val: item.score_budget },
                { label: 'Partisipasi peserta, bobot 25%', val: item.score_participation },
                { label: 'Administrasi dan waktu, bobot 20%', val: item.score_admin },
              ];

              return (
                <li key={item.id} className="border-b border-[var(--garis)]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`kpi-detail-${item.id}`}
                    onClick={() => toggleRow(item.id)}
                    className="flex min-h-[72px] w-full cursor-pointer flex-col justify-between gap-3 py-5 text-left transition-colors duration-150 hover:bg-[var(--lembar)] md:flex-row md:items-center md:px-2"
                  >
                    <div>
                      <span className="text-[0.875rem] font-medium text-[var(--redam)]">
                        {item.ormawa} — Triwulan {item.quarter}
                      </span>
                      <h2 className="disp mt-1 text-[1.35rem]">{item.program}</h2>
                    </div>

                    <div className="flex items-center gap-6">
                      <span
                        className={`text-[0.9rem] font-semibold ${
                          isPass ? 'text-[var(--lulus)]' : 'text-[var(--gagal)]'
                        }`}
                      >
                        {isPass ? 'Lulus' : 'Perlu pembinaan'}
                      </span>
                      <b className="disp tabular text-[2rem] leading-none">
                        {Number(item.total).toLocaleString('id-ID', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 2,
                        })}
                      </b>
                    </div>
                  </button>

                  <div
                    id={`kpi-detail-${item.id}`}
                    role="region"
                    aria-label={`Rincian ${item.program}`}
                    hidden={!isOpen}
                    className="border-t border-[var(--garis)] bg-[var(--lembar)] px-4 py-6 md:px-6"
                  >
                    <div className="grid gap-5">
                      {bars.map((bar) => (
                        <div key={bar.label}>
                          <div className="tabular mb-1.5 flex justify-between text-[0.9rem]">
                            <span>{bar.label}</span>
                            <span className="font-semibold">{bar.val}</span>
                          </div>
                          <div className="relative h-2 rounded bg-[var(--garis)]">
                            <div
                              className="h-full rounded bg-[var(--pelepah)]"
                              style={{ width: `${Math.min(100, Math.max(0, bar.val))}%` }}
                            />
                            <span
                              className="pointer-events-none absolute -top-1.5 -bottom-1.5 left-[65%] border-l-2 border-dashed border-[var(--buah)]"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <span className="mt-3 ml-[65%] inline-block -translate-x-1/2 text-[0.8rem] font-medium text-[var(--buah-teks)]">
                      Batas lulus 65
                    </span>
                    {item.note && (
                      <p className="mt-4 border-t border-[var(--garis)] pt-3 text-[0.92rem] text-[var(--redam)]">
                        Catatan Komisi II: {item.note}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Arsip Audit Triwulanan & Laporan Keuangan Bulanan */}
      <section className="grid gap-10 border-t border-[var(--tinta)] pt-12 md:grid-cols-2">
        <div>
          <h2 className="text-[clamp(1.6rem,3vw,2.2rem)]">Laporan audit triwulanan</h2>
          <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
            Empat laporan audit evaluasi Komisi II atas realisasi program dan LPJ ormawa.
          </p>
          {auditReports.length === 0 ? (
            <p className="mt-4 text-[var(--redam)]">Belum ada laporan audit yang diunggah.</p>
          ) : (
            <ul className="mt-4 list-none border-t border-[var(--garis)] p-0">
              {auditReports.map((rep) => (
                <li
                  key={rep.id}
                  className="list-row flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <span className="text-[0.82rem] text-[var(--redam)]">
                      {rep.period_label} — {rep.published_at}
                    </span>
                    <p className="font-semibold">{rep.title}</p>
                  </div>
                  <a href={rep.pdf_url} target="_blank" rel="noreferrer" className="btn btn-s shrink-0">
                    Unduh PDF
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className="text-[clamp(1.6rem,3vw,2.2rem)]">Laporan keuangan bulanan DPM</h2>
          <p className="mt-2 text-[0.95rem] text-[var(--redam)]">
            Ringkasan arus kas operasional dan penggunaan anggaran lembaga setiap bulan.
          </p>
          {monthlyReports.length === 0 ? (
            <p className="mt-4 text-[var(--redam)]">Belum ada laporan keuangan bulanan.</p>
          ) : (
            <ul className="mt-4 list-none border-t border-[var(--garis)] p-0">
              {monthlyReports.map((rep) => (
                <li
                  key={rep.id}
                  className="list-row flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <span className="text-[0.82rem] text-[var(--redam)]">
                      {rep.period_label} — {rep.published_at}
                    </span>
                    <p className="font-semibold">{rep.title}</p>
                  </div>
                  <a href={rep.pdf_url} target="_blank" rel="noreferrer" className="btn btn-s shrink-0">
                    Unduh PDF
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
