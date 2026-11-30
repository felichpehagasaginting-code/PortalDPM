'use client';

import { useMemo, useState } from 'react';
import type { AuditLog } from '@/types/database';

function escapeCsv(v: string): string {
  return `"${v.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`;
}

export function buildAuditCsv(logs: AuditLog[]): string {
  const header = ['Waktu', 'Peran', 'Aksi', 'Tabel', 'Row ID', 'Metadata'].map(escapeCsv).join(',');
  const rows = logs.map((l) =>
    [
      l.at,
      l.role,
      l.action,
      l.table_name,
      l.row_id ?? '',
      JSON.stringify(l.metadata ?? {}),
    ]
      .map(escapeCsv)
      .join(','),
  );
  return [header, ...rows].join('\n');
}

export function AdminAuditClient({ logs }: { logs: AuditLog[] }) {
  const [actionFilter, setActionFilter] = useState<'all' | 'reveal_reporter_vault' | string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const uniqueActions = useMemo(() => {
    const s = new Set<string>();
    logs.forEach((l) => s.add(l.action));
    return Array.from(s).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (roleFilter !== 'all' && l.role !== roleFilter) return false;
      if (
        q &&
        !l.action.toLowerCase().includes(q) &&
        !l.table_name.toLowerCase().includes(q) &&
        !JSON.stringify(l.metadata).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, actionFilter, roleFilter, query]);

  function downloadCsv() {
    const csv = buildAuditCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="card-flat space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`chip ${actionFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActionFilter('all')}
            >
              Semua aksi ({logs.length})
            </button>
            <button
              type="button"
              className={`chip ${actionFilter === 'reveal_reporter_vault' ? 'active' : ''}`}
              onClick={() => setActionFilter('reveal_reporter_vault')}
            >
              Pembukaan brankas identitas
            </button>
          </div>

          <button type="button" className="btn btn-s" onClick={downloadCsv}>
            Unduh CSV ({filtered.length})
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <input
            type="search"
            aria-label="Cari di audit log"
            className="field-input"
            placeholder="Cari aksi, tabel, atau metadata..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label="Filter aksi"
            className="field-select"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="all">Semua jenis aksi</option>
            {uniqueActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter peran"
            className="field-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">Semua peran</option>
            <option value="superadmin">superadmin</option>
            <option value="editor">editor</option>
            <option value="bk_viewer">bk_viewer</option>
            <option value="student">student</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[0.9rem]">
          <thead>
            <tr className="border-b-2 border-[var(--tinta)]">
              <th className="py-3 pr-4 font-semibold">Waktu</th>
              <th className="py-3 pr-4 font-semibold">Peran</th>
              <th className="py-3 pr-4 font-semibold">Aksi</th>
              <th className="py-3 pr-4 font-semibold">Tabel</th>
              <th className="py-3 font-semibold">Ringkasan metadata</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-[var(--redam)]">
                  Tidak ada catatan audit log yang cocok.
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr key={log.id} className="border-b border-[var(--garis)]">
                  <td className="tabular py-3 pr-4 whitespace-nowrap">
                    {log.at.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="py-3 pr-4">{log.role}</td>
                  <td
                    className={`py-3 pr-4 font-medium ${
                      log.action === 'reveal_reporter_vault' ? 'text-[var(--buah-teks)]' : ''
                    }`}
                  >
                    {log.action}
                  </td>
                  <td className="py-3 pr-4">{log.table_name}</td>
                  <td className="py-3 text-[var(--redam)]">
                    {Object.entries(log.metadata ?? {})
                      .map(([k, v]) => `${k}: ${String(v)}`)
                      .join(' | ') || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
