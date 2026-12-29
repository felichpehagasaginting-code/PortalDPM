'use client';

import { useMemo, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { adminFetch } from '@/lib/admin-fetch';
import { ASPIRATION_CATEGORIES } from '@/lib/constants';
import type { AspirationCategory, AspirationRecord, AspirationStatus } from '@/types/database';

interface AdminAspirationView extends AspirationRecord {
  signedAttachmentUrl: string | null;
}

function getSlaBadge(item: AspirationRecord): { label: string; colorClass: string; urgent: boolean } {
  if (item.first_response_at) {
    const onTime =
      new Date(item.first_response_at).getTime() <= new Date(item.sla_deadline_at).getTime();
    return onTime
      ? { label: 'Respon awal ≤ 48 jam', colorClass: 'text-[var(--lulus)]', urgent: false }
      : { label: 'Respon melewati 48 jam', colorClass: 'text-[var(--redam)]', urgent: false };
  }

  const diffHours =
    (new Date(item.sla_deadline_at).getTime() - Date.now()) / (1000 * 60 * 60);
  if (diffHours <= 0) {
    return { label: 'Lewat batas SLA 48 jam', colorClass: 'text-[var(--gagal)]', urgent: true };
  }
  if (diffHours <= 12) {
    return {
      label: `Sisa SLA ${Math.ceil(diffHours)} jam`,
      colorClass: 'text-[var(--buah-teks)]',
      urgent: true,
    };
  }
  return {
    label: `Sisa SLA ${Math.ceil(diffHours)} jam`,
    colorClass: 'text-[var(--redam)]',
    urgent: false,
  };
}

export function AdminAspirasiClient({
  initialItems,
  initialFilter = 'all',
}: {
  initialItems: AdminAspirationView[];
  initialFilter?: AspirationStatus | 'all' | 'urgent';
}) {
  const { showToast } = useToast();
  const [items, setItems] = useState(initialItems);
  const [statusFilter, setStatusFilter] = useState<AspirationStatus | 'all' | 'urgent'>(
    initialFilter,
  );
  const [categoryFilter, setCategoryFilter] = useState<AspirationCategory | 'all'>('all');
  const [searchCode, setSearchCode] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [revealReasons, setRevealReasons] = useState<Record<string, string>>({});
  const [revealedIdentities, setRevealedIdentities] = useState<
    Record<string, { nim: string; contact: string | null }>
  >({});

  const filtered = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'urgent') {
        if (!getSlaBadge(item).urgent) return false;
      } else if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q && !item.ticket_code.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, statusFilter, categoryFilter, searchCode]);

  async function saveUpdate(id: string, status?: AspirationStatus) {
    setBusyId(id);
    try {
      const res = await adminFetch<{ item?: AspirationRecord; error?: string }>(
        '/api/admin/aspirations',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id,
            status,
            resolutionNote: notes[id],
          }),
        },
      );
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal memperbarui tiket');
        return;
      }
      setItems((prev) =>
        prev.map((it) =>
          it.id === id ? { ...res.data!.item!, signedAttachmentUrl: it.signedAttachmentUrl } : it,
        ),
      );
      showToast(status ? 'Status tiket diperbarui' : 'Catatan tindak lanjut disimpan');
    } finally {
      setBusyId(null);
    }
  }

  async function revealIdentity(aspirationId: string) {
    const reason = revealReasons[aspirationId] ?? '';
    setBusyId(`vault:${aspirationId}`);
    try {
      const res = await adminFetch<{
        nim?: string;
        contact?: string | null;
        error?: string;
      }>('/api/admin/aspirations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aspirationId, reason }),
      });
      if (!res.ok || !res.data?.nim) {
        showToast(res.error ?? 'Gagal membuka brankas identitas');
        return;
      }
      setRevealedIdentities((prev) => ({
        ...prev,
        [aspirationId]: { nim: res.data!.nim!, contact: res.data!.contact ?? null },
      }));
      showToast('Akses identitas dicatat ke audit log');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filter & Pencarian */}
      <div className="card-flat space-y-4 p-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status aspirasi">
          {[
            { key: 'all', label: `Semua (${items.length})` },
            { key: 'urgent', label: 'Mendekati / lewat SLA' },
            { key: 'diterima', label: 'Diterima' },
            { key: 'diverifikasi', label: 'Diverifikasi' },
            { key: 'diproses', label: 'Diproses' },
            { key: 'selesai', label: 'Selesai' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`chip ${statusFilter === tab.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.key as typeof statusFilter)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="search"
            aria-label="Cari kode tiket atau kata kunci"
            className="field-input"
            placeholder="Cari kode tiket (ASP-2026-...) atau isi laporan..."
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
          />
          <select
            aria-label="Filter kategori aspirasi"
            className="field-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as AspirationCategory | 'all')}
          >
            <option value="all">Semua kategori</option>
            {ASPIRATION_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-flat p-6">
          <p>Tidak ada tiket aspirasi yang cocok dengan filter ini.</p>
        </div>
      ) : (
        filtered.map((item) => {
          const catLabel =
            ASPIRATION_CATEGORIES.find((c) => c.value === item.category)?.label ?? item.category;
          const revealed = revealedIdentities[item.id];
          const sla = getSlaBadge(item);

          return (
            <article key={item.id} className="card-flat p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--garis)] pb-4">
                <div>
                  <h2 className="disp tabular text-[1.4rem]">{item.ticket_code}</h2>
                  <p className="text-[0.85rem] text-[var(--redam)]">
                    {catLabel} — Masuk {item.created_at.slice(0, 16).replace('T', ' ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className={`text-[0.85rem] font-semibold ${sla.colorClass}`}>
                    {sla.label}
                  </span>
                  <span className="rounded-[6px] border border-[var(--tinta)] px-3 py-1 text-[0.85rem] font-semibold">
                    {item.status}
                  </span>
                </div>
              </div>

              <p className="mt-4 max-w-[75ch] whitespace-pre-wrap">{item.description}</p>

              {item.signedAttachmentUrl && (
                <div className="mt-4">
                  <a
                    href={item.signedAttachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="link-u text-[0.9rem]"
                  >
                    Lihat lampiran foto (URL sementara)
                  </a>
                </div>
              )}

              <div className="mt-5 grid gap-4 border-t border-[var(--garis)] pt-4 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="block text-[0.88rem] font-medium">
                    Catatan tindak lanjut (ditampilkan ke pelacak publik)
                  </label>
                  <textarea
                    className="field-textarea min-h-[88px]"
                    defaultValue={item.resolution_note ?? ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [item.id]: e.target.value }))}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      className="btn btn-p"
                      onClick={() => saveUpdate(item.id)}
                    >
                      {busyId === item.id ? 'Menyimpan...' : 'Simpan catatan'}
                    </button>
                    {(['diterima', 'diverifikasi', 'diproses', 'selesai'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyId === item.id}
                        className={`chip ${item.status === st ? 'active' : ''}`}
                        onClick={() => saveUpdate(item.id, st)}
                      >
                        Set {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-[12px] border border-[var(--garis)] bg-[var(--kertas)] p-4">
                  <p className="text-[0.88rem] font-semibold">Brankas identitas (Audit Logged)</p>
                  <p className="mt-1 text-[0.82rem] text-[var(--redam)]">
                    {item.is_anonymous
                      ? 'Pelapor memilih anonim. Pembukaan identitas wajib menyertakan alasan dan tercatat permanen untuk Badan Kehormatan (TI & PDD, PSDO, Kestari).'
                      : 'Pelapor mengizinkan verifikasi langsung oleh Komisi III.'}
                  </p>

                  {revealed ? (
                    <div className="mt-3 rounded-[6px] border border-[var(--tinta)] bg-[var(--lembar)] p-3 text-[0.9rem]">
                      <p>
                        <strong>NIM:</strong> <span className="tabular">{revealed.nim}</span>
                      </p>
                      <p>
                        <strong>Kontak:</strong> {revealed.contact || 'Tidak dicantumkan'}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <input
                        className="field-input"
                        placeholder="Alasan pembukaan (min. 10 karakter)"
                        value={revealReasons[item.id] ?? ''}
                        onChange={(e) =>
                          setRevealReasons((p) => ({ ...p, [item.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        disabled={busyId === `vault:${item.id}`}
                        className="btn btn-s"
                        onClick={() => revealIdentity(item.id)}
                      >
                        {busyId === `vault:${item.id}` ? 'Membuka...' : 'Lihat identitas pelapor'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
