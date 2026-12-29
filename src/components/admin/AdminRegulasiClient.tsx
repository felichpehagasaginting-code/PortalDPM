'use client';

import { useState } from 'react';
import { DocumentUrlField } from '@/components/admin/DocumentUrlField';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { adminFetch } from '@/lib/admin-fetch';
import { REGULATION_LEVEL_LABELS } from '@/lib/constants';
import type { MinuteRecord, Regulation, RegulationStatus } from '@/types/database';

export function AdminRegulasiClient({
  initialRegulations,
  initialMinutes,
}: {
  initialRegulations: Regulation[];
  initialMinutes: MinuteRecord[];
}) {
  const { showToast } = useToast();
  const [regulations, setRegulations] = useState(initialRegulations);
  const [minutes, setMinutes] = useState(initialMinutes);

  // Regulation form
  const [level, setLevel] = useState<number>(4);
  const [docNumber, setDocNumber] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState<RegulationStatus>('berlaku');
  const [enactedAt, setEnactedAt] = useState('');
  const [supersedesId, setSupersedesId] = useState('');
  const [regPdfUrl, setRegPdfUrl] = useState('');
  const [savingReg, setSavingReg] = useState(false);

  // Regulation inline edit
  const [editingRegId, setEditingRegId] = useState<string | null>(null);
  const [editReg, setEditReg] = useState<{
    level: number;
    docNumber: string;
    title: string;
    summary: string;
    enactedAt: string;
    supersedesRegulationId: string;
  } | null>(null);

  // Minute form
  const [minType, setMinType] = useState<'paripurna' | 'komisi' | 'rkd' | 'lainnya'>('paripurna');
  const [minTitle, setMinTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [minPdfUrl, setMinPdfUrl] = useState('');
  const [savingMin, setSavingMin] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    kind: 'regulation' | 'minute';
    title: string;
  } | null>(null);

  async function handleCreateRegulation(e: React.FormEvent) {
    e.preventDefault();
    if (!regPdfUrl.trim()) {
      showToast('Tempel tautan PDF https:// regulasi terlebih dahulu');
      return;
    }
    setSavingReg(true);
    try {
      const fd = new FormData();
      fd.set('kind', 'regulation');
      fd.set('level', String(level));
      fd.set('docNumber', docNumber);
      fd.set('title', title);
      fd.set('summary', summary);
      fd.set('status', status);
      fd.set('enactedAt', enactedAt);
      if (supersedesId) fd.set('supersedesId', supersedesId);
      fd.set('pdfUrl', regPdfUrl.trim());

      const res = await adminFetch<{ item?: Regulation; error?: string }>('/api/admin/regulations', {
        method: 'POST',
        body: fd,
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal menyimpan regulasi');
        return;
      }
      setRegulations((prev) => [res.data!.item!, ...prev]);
      setDocNumber('');
      setTitle('');
      setSummary('');
      setEnactedAt('');
      setRegPdfUrl('');
      showToast('Regulasi ditambahkan');
    } finally {
      setSavingReg(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: RegulationStatus) {
    setBusyId(id);
    try {
      const res = await adminFetch<{ item?: Regulation; error?: string }>('/api/admin/regulations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal mengubah status');
        return;
      }
      setRegulations((prev) => prev.map((r) => (r.id === id ? res.data!.item! : r)));
      showToast('Status regulasi diperbarui');
    } finally {
      setBusyId(null);
    }
  }

  function startEditRegulation(r: Regulation) {
    setEditingRegId(r.id);
    setEditReg({
      level: r.level,
      docNumber: r.doc_number,
      title: r.title,
      summary: r.summary,
      enactedAt: r.enacted_at,
      supersedesRegulationId: r.supersedes_regulation_id ?? '',
    });
  }

  async function saveEditRegulation(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRegId || !editReg) return;
    setBusyId(editingRegId);
    try {
      const res = await adminFetch<{ item?: Regulation; error?: string }>('/api/admin/regulations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingRegId,
          level: editReg.level,
          docNumber: editReg.docNumber,
          title: editReg.title,
          summary: editReg.summary,
          enactedAt: editReg.enactedAt,
          supersedesRegulationId: editReg.supersedesRegulationId || null,
        }),
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal memperbarui regulasi');
        return;
      }
      setRegulations((prev) => prev.map((r) => (r.id === editingRegId ? res.data!.item! : r)));
      setEditingRegId(null);
      setEditReg(null);
      showToast('Data regulasi diperbarui');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const { id, kind } = pendingDelete;
    setBusyId(id);
    try {
      const res = await adminFetch<{ ok?: boolean; error?: string }>(
        `/api/admin/regulations?id=${encodeURIComponent(id)}&kind=${kind}`,
        { method: 'DELETE' },
      );
      if (!res.ok) {
        showToast(res.error ?? 'Gagal menghapus dokumen');
        return;
      }
      if (kind === 'regulation') {
        setRegulations((prev) => prev.filter((r) => r.id !== id));
      } else {
        setMinutes((prev) => prev.filter((m) => m.id !== id));
      }
      showToast('Dokumen dihapus');
    } finally {
      setBusyId(null);
      setPendingDelete(null);
    }
  }

  async function handleCreateMinute(e: React.FormEvent) {
    e.preventDefault();
    if (!minPdfUrl.trim()) {
      showToast('Tempel tautan PDF https:// risalah terlebih dahulu');
      return;
    }
    setSavingMin(true);
    try {
      const fd = new FormData();
      fd.set('kind', 'minute');
      fd.set('type', minType);
      fd.set('title', minTitle);
      fd.set('meetingDate', meetingDate);
      fd.set('pdfUrl', minPdfUrl.trim());

      const res = await adminFetch<{ item?: MinuteRecord; error?: string }>(
        '/api/admin/regulations',
        { method: 'POST', body: fd },
      );
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal menyimpan risalah');
        return;
      }
      setMinutes((prev) => [res.data!.item!, ...prev]);
      setMinTitle('');
      setMeetingDate('');
      setMinPdfUrl('');
      showToast('Risalah ditambahkan');
    } finally {
      setSavingMin(false);
    }
  }

  return (
    <div className="space-y-14">
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'regulation' ? 'Hapus regulasi JDIH?' : 'Hapus risalah sidang?'}
        description={`Dokumen "${pendingDelete?.title ?? ''}" akan dihapus permanen dari repositori publik dan dicatat di audit log.`}
        busy={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
      {/* Tambah Regulasi */}
      <section className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleCreateRegulation} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.45rem]">Unggah regulasi JDIH</h2>

          <div>
            <label htmlFor="reg-level" className="mb-1.5 block text-[0.9rem] font-medium">
              Hierarki peraturan
            </label>
            <select
              id="reg-level"
              className="field-select"
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            >
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <option key={lvl} value={lvl}>
                  Level {lvl} — {REGULATION_LEVEL_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reg-num" className="mb-1.5 block text-[0.9rem] font-medium">
              Nomor regulasi
            </label>
            <input
              id="reg-num"
              required
              placeholder="Contoh: UU-MHS No. 01 Tahun 2027"
              className="field-input"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="reg-title" className="mb-1.5 block text-[0.9rem] font-medium">
              Judul regulasi
            </label>
            <input
              id="reg-title"
              required
              className="field-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="reg-summary" className="mb-1.5 block text-[0.9rem] font-medium">
              Ringkasan singkat
            </label>
            <textarea
              id="reg-summary"
              className="field-textarea"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-date" className="mb-1.5 block text-[0.9rem] font-medium">
                Tanggal pengesahan
              </label>
              <input
                id="reg-date"
                type="date"
                required
                className="field-input"
                value={enactedAt}
                onChange={(e) => setEnactedAt(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="reg-status" className="mb-1.5 block text-[0.9rem] font-medium">
                Status
              </label>
              <select
                id="reg-status"
                className="field-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as RegulationStatus)}
              >
                <option value="berlaku">Berlaku</option>
                <option value="diubah">Diubah</option>
                <option value="dicabut">Dicabut</option>
              </select>
            </div>
          </div>

          <DocumentUrlField
            id="reg-pdf-url"
            label="Tautan PDF regulasi (https://)"
            required
            value={regPdfUrl}
            onChange={setRegPdfUrl}
          />

          <div>
            <label htmlFor="reg-sup" className="mb-1.5 block text-[0.9rem] font-medium">
              Menggantikan / mengubah regulasi lama (opsional)
            </label>
            <select
              id="reg-sup"
              className="field-select"
              value={supersedesId}
              onChange={(e) => setSupersedesId(e.target.value)}
            >
              <option value="">Tidak menggantikan regulasi sebelumnya</option>
              {regulations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.doc_number} — {r.title}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={savingReg} className="btn btn-p w-full">
            {savingReg ? 'Menyimpan...' : 'Simpan regulasi'}
          </button>
        </form>

        <div className="lg:col-span-7">
          <h2 className="disp mb-4 text-[1.45rem]">Daftar regulasi ({regulations.length})</h2>
          {regulations.length === 0 ? (
            <p className="text-[var(--redam)]">Belum ada regulasi di database.</p>
          ) : (
            <ul className="list-none border-t border-[var(--garis)] p-0">
              {regulations.map((r) => (
                <li key={r.id} className="list-row space-y-3 py-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-[0.82rem] text-[var(--redam)]">
                        {REGULATION_LEVEL_LABELS[r.level]} — {r.doc_number} ({r.enacted_at})
                      </p>
                      <p className="font-semibold">{r.title}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Ubah status ${r.title}`}
                        disabled={busyId === r.id}
                        className="field-select h-[44px] w-auto text-[0.88rem]"
                        value={r.status}
                        onChange={(e) => handleStatusChange(r.id, e.target.value as RegulationStatus)}
                      >
                        <option value="berlaku">Berlaku</option>
                        <option value="diubah">Diubah</option>
                        <option value="dicabut">Dicabut</option>
                      </select>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        className="btn btn-s"
                        onClick={() =>
                          editingRegId === r.id ? setEditingRegId(null) : startEditRegulation(r)
                        }
                      >
                        {editingRegId === r.id ? 'Batal' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        className="btn btn-s"
                        onClick={() =>
                          setPendingDelete({ id: r.id, kind: 'regulation', title: r.title })
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  {editingRegId === r.id && editReg && (
                    <form
                      onSubmit={saveEditRegulation}
                      className="card-flat space-y-3 bg-[var(--kertas)] p-4"
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          required
                          className="field-input"
                          placeholder="Nomor dokumen"
                          value={editReg.docNumber}
                          onChange={(e) =>
                            setEditReg({ ...editReg, docNumber: e.target.value })
                          }
                        />
                        <input
                          type="date"
                          required
                          className="field-input"
                          value={editReg.enactedAt}
                          onChange={(e) =>
                            setEditReg({ ...editReg, enactedAt: e.target.value })
                          }
                        />
                      </div>
                      <input
                        required
                        className="field-input"
                        placeholder="Judul regulasi"
                        value={editReg.title}
                        onChange={(e) => setEditReg({ ...editReg, title: e.target.value })}
                      />
                      <textarea
                        className="field-textarea min-h-[72px]"
                        placeholder="Ringkasan"
                        value={editReg.summary}
                        onChange={(e) => setEditReg({ ...editReg, summary: e.target.value })}
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <select
                          className="field-select"
                          value={editReg.level}
                          onChange={(e) =>
                            setEditReg({ ...editReg, level: Number(e.target.value) })
                          }
                        >
                          {([1, 2, 3, 4, 5] as const).map((lvl) => (
                            <option key={lvl} value={lvl}>
                              Level {lvl} — {REGULATION_LEVEL_LABELS[lvl]}
                            </option>
                          ))}
                        </select>
                        <select
                          className="field-select"
                          value={editReg.supersedesRegulationId}
                          onChange={(e) =>
                            setEditReg({
                              ...editReg,
                              supersedesRegulationId: e.target.value,
                            })
                          }
                        >
                          <option value="">Tidak menggantikan regulasi lain</option>
                          {regulations
                            .filter((x) => x.id !== r.id)
                            .map((x) => (
                              <option key={x.id} value={x.id}>
                                {x.doc_number} — {x.title}
                              </option>
                            ))}
                        </select>
                      </div>
                      <button type="submit" className="btn btn-p">
                        Simpan perubahan
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Arsip Risalah */}
      <section className="grid gap-8 border-t border-[var(--tinta)] pt-10 lg:grid-cols-12">
        <form onSubmit={handleCreateMinute} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.45rem]">Unggah risalah sidang</h2>

          <div>
            <label htmlFor="min-type" className="mb-1.5 block text-[0.9rem] font-medium">
              Jenis persidangan
            </label>
            <select
              id="min-type"
              className="field-select"
              value={minType}
              onChange={(e) =>
                setMinType(e.target.value as 'paripurna' | 'komisi' | 'rkd' | 'lainnya')
              }
            >
              <option value="paripurna">Sidang Paripurna</option>
              <option value="komisi">Rapat Komisi</option>
              <option value="rkd">Rapat Kerja Daerah (RKD)</option>
              <option value="lainnya">Rapat Lainnya</option>
            </select>
          </div>

          <div>
            <label htmlFor="min-title" className="mb-1.5 block text-[0.9rem] font-medium">
              Judul risalah
            </label>
            <input
              id="min-title"
              required
              className="field-input"
              value={minTitle}
              onChange={(e) => setMinTitle(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="min-date" className="mb-1.5 block text-[0.9rem] font-medium">
              Tanggal sidang
            </label>
            <input
              id="min-date"
              type="date"
              required
              className="field-input"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
            />
          </div>

          <DocumentUrlField
            id="min-pdf-url"
            label="Tautan PDF risalah (https://)"
            required
            value={minPdfUrl}
            onChange={setMinPdfUrl}
            helperText="Gunakan tautan Google Drive resmi DPM dengan akses baca publik."
          />

          <button type="submit" disabled={savingMin} className="btn btn-p w-full">
            {savingMin ? 'Menyimpan...' : 'Simpan risalah'}
          </button>
        </form>

        <div className="lg:col-span-7">
          <h2 className="disp mb-4 text-[1.45rem]">Arsip risalah ({minutes.length})</h2>
          {minutes.length === 0 ? (
            <p className="text-[var(--redam)]">Belum ada risalah di database.</p>
          ) : (
            <ul className="list-none border-t border-[var(--garis)] p-0">
              {minutes.map((m) => (
                <li key={m.id} className="list-row flex items-center justify-between gap-3 py-4">
                  <div>
                    <p className="text-[0.82rem] text-[var(--redam)]">
                      {m.meeting_date} — {m.is_on_time ? 'Tepat waktu ≤ H+3' : 'Melewati H+3'}
                    </p>
                    <p className="font-semibold">{m.title}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    className="btn btn-s"
                    onClick={() => setPendingDelete({ id: m.id, kind: 'minute', title: m.title })}
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
