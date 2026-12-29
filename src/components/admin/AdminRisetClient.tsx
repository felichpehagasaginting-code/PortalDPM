'use client';

import { useState } from 'react';
import { DocumentUrlField } from '@/components/admin/DocumentUrlField';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { adminFetch } from '@/lib/admin-fetch';
import type { DirectorateStatus, PolicyBrief, SkmaWave } from '@/types/database';

export function AdminRisetClient({
  initialWaves,
  initialBriefs,
}: {
  initialWaves: SkmaWave[];
  initialBriefs: PolicyBrief[];
}) {
  const { showToast } = useToast();
  const [waves, setWaves] = useState(initialWaves);
  const [briefs, setBriefs] = useState(initialBriefs);

  // SKMA form
  const [waveNum, setWaveNum] = useState<1 | 2>(1);
  const [waveTitle, setWaveTitle] = useState('');
  const [currentPct, setCurrentPct] = useState(0);
  const [surveyUrl, setSurveyUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [savingWave, setSavingWave] = useState(false);

  // Policy Brief form
  const [briefTitle, setBriefTitle] = useState('');
  const [briefTopic, setBriefTopic] = useState('');
  const [briefSummary, setBriefSummary] = useState('');
  const [briefStatus, setBriefStatus] = useState<DirectorateStatus>('diajukan');
  const [briefNote, setBriefNote] = useState('');
  const [briefPdfUrl, setBriefPdfUrl] = useState('');
  const [savingBrief, setSavingBrief] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    kind: 'skma' | 'brief';
    title: string;
  } | null>(null);

  async function createWave(e: React.FormEvent) {
    e.preventDefault();
    setSavingWave(true);
    try {
      const res = await adminFetch<{ item?: SkmaWave; error?: string }>('/api/admin/riset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'skma',
          waveNumber: waveNum,
          title: waveTitle,
          targetPct: 60,
          currentPct,
          surveyUrl,
          isActive,
        }),
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal menambah gelombang SKMA');
        return;
      }
      setWaves((prev) => [...prev, res.data!.item!]);
      setWaveTitle('');
      setSurveyUrl('');
      showToast('Gelombang SKMA ditambahkan');
    } finally {
      setSavingWave(false);
    }
  }

  async function updateWave(id: string, patch: { currentPct?: number; isActive?: boolean }) {
    setBusyId(id);
    try {
      const res = await adminFetch<{ item?: SkmaWave; error?: string }>('/api/admin/riset', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'skma', id, ...patch }),
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal memperbarui SKMA');
        return;
      }
      setWaves((prev) => prev.map((w) => (w.id === id ? res.data!.item! : w)));
      showToast('Data SKMA diperbarui');
    } finally {
      setBusyId(null);
    }
  }

  async function createBrief(e: React.FormEvent) {
    e.preventDefault();
    setSavingBrief(true);
    try {
      const fd = new FormData();
      fd.set('title', briefTitle);
      fd.set('topic', briefTopic);
      fd.set('recommendationSummary', briefSummary);
      fd.set('directorateStatus', briefStatus);
      fd.set('directorateNote', briefNote);
      if (briefPdfUrl.trim()) fd.set('pdfUrl', briefPdfUrl.trim());

      const res = await adminFetch<{ item?: PolicyBrief; error?: string }>('/api/admin/riset', {
        method: 'POST',
        body: fd,
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal menyimpan Policy Brief');
        return;
      }
      setBriefs((prev) => [res.data!.item!, ...prev]);
      setBriefTitle('');
      setBriefTopic('');
      setBriefSummary('');
      setBriefNote('');
      setBriefPdfUrl('');
      showToast('Policy Brief ditambahkan');
    } finally {
      setSavingBrief(false);
    }
  }

  async function updateBriefStatus(id: string, directorateStatus: DirectorateStatus) {
    setBusyId(id);
    try {
      const res = await adminFetch<{ item?: PolicyBrief; error?: string }>('/api/admin/riset', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'brief', id, directorateStatus }),
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal memperbarui status respon');
        return;
      }
      setBriefs((prev) => prev.map((b) => (b.id === id ? res.data!.item! : b)));
      showToast('Status respon Direktorat diperbarui');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteItem() {
    if (!pendingDelete) return;
    const { id, kind } = pendingDelete;
    setBusyId(id);
    try {
      const res = await adminFetch<{ ok?: boolean; error?: string }>(
        `/api/admin/riset?id=${encodeURIComponent(id)}&kind=${kind}`,
        { method: 'DELETE' },
      );
      if (!res.ok) {
        showToast(res.error ?? 'Gagal menghapus item');
        return;
      }
      if (kind === 'skma') setWaves((p) => p.filter((w) => w.id !== id));
      else setBriefs((p) => p.filter((b) => b.id !== id));
      showToast('Item dihapus');
    } finally {
      setBusyId(null);
      setPendingDelete(null);
    }
  }

  return (
    <div className="space-y-14">
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'skma' ? 'Hapus gelombang SKMA?' : 'Hapus Policy Brief?'}
        description={`"${pendingDelete?.title ?? ''}" akan dihapus permanen dari halaman Riset publik.`}
        busy={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={confirmDeleteItem}
        onCancel={() => setPendingDelete(null)}
      />
      <section className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={createWave} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.4rem]">Tambah gelombang survei SKMA</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[0.88rem] font-medium">Gelombang</label>
              <select
                className="field-select"
                value={waveNum}
                onChange={(e) => setWaveNum(Number(e.target.value) as 1 | 2)}
              >
                <option value={1}>Gelombang I (Bulan 4)</option>
                <option value={2}>Gelombang II (Bulan 10)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[0.88rem] font-medium">Partisipasi (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="field-input"
                value={currentPct}
                onChange={(e) => setCurrentPct(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Judul survei</label>
            <input
              required
              className="field-input"
              placeholder="Contoh: SKMA Asrama, Praktikum & PKL Gelombang I"
              value={waveTitle}
              onChange={(e) => setWaveTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Tautan kuesioner</label>
            <input
              type="url"
              className="field-input"
              placeholder="https://..."
              value={surveyUrl}
              onChange={(e) => setSurveyUrl(e.target.value)}
            />
          </div>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span>Survei sedang dibuka</span>
          </label>

          <button type="submit" disabled={savingWave} className="btn btn-p w-full">
            {savingWave ? 'Menyimpan...' : 'Simpan gelombang SKMA'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="disp text-[1.4rem]">Daftar SKMA ({waves.length})</h2>
          {waves.map((w) => (
            <div key={w.id} className="card-flat flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[0.82rem] text-[var(--redam)]">
                  Gelombang {w.wave_number} — {w.current_pct}%
                </p>
                <p className="font-semibold">{w.title}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === w.id}
                  className="btn btn-s"
                  onClick={() => updateWave(w.id, { isActive: !w.is_active })}
                >
                  {busyId === w.id ? 'Menyimpan...' : w.is_active ? 'Tutup survei' : 'Buka survei'}
                </button>
                <button
                  type="button"
                  disabled={busyId === w.id}
                  className="btn btn-s"
                  onClick={() => setPendingDelete({ id: w.id, kind: 'skma', title: w.title })}
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-8 border-t border-[var(--tinta)] pt-10 lg:grid-cols-12">
        <form onSubmit={createBrief} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.4rem]">Terbitkan Policy Brief</h2>
          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Judul Policy Brief</label>
            <input
              required
              className="field-input"
              value={briefTitle}
              onChange={(e) => setBriefTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Topik / klaster</label>
            <input
              required
              placeholder="Contoh: K3 & Uang Saku PKL / Asrama"
              className="field-input"
              value={briefTopic}
              onChange={(e) => setBriefTopic(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Ringkasan rekomendasi</label>
            <textarea
              required
              className="field-textarea"
              value={briefSummary}
              onChange={(e) => setBriefSummary(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Status respon Direktorat</label>
            <select
              className="field-select"
              value={briefStatus}
              onChange={(e) => setBriefStatus(e.target.value as DirectorateStatus)}
            >
              <option value="diajukan">Diajukan</option>
              <option value="dibahas">Dibahas</option>
              <option value="diakomodasi">Diakomodasi</option>
              <option value="ditunda">Ditunda</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Catatan respon (opsional)</label>
            <input
              className="field-input"
              value={briefNote}
              onChange={(e) => setBriefNote(e.target.value)}
            />
          </div>
          <DocumentUrlField
            id="brief-pdf-url"
            label="Tautan PDF Policy Brief (https://, opsional)"
            value={briefPdfUrl}
            onChange={setBriefPdfUrl}
          />
          <button type="submit" disabled={savingBrief} className="btn btn-p w-full">
            {savingBrief ? 'Menyimpan...' : 'Simpan Policy Brief'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="disp text-[1.4rem]">Policy Brief diterbitkan ({briefs.length})</h2>
          {briefs.map((b) => (
            <div key={b.id} className="card-flat space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[0.82rem] text-[var(--redam)]">
                  {b.topic} — {b.published_at}
                </span>
                <select
                  aria-label={`Ubah status respon ${b.title}`}
                  disabled={busyId === b.id}
                  className="field-select w-auto"
                  value={b.directorate_status}
                  onChange={(e) =>
                    updateBriefStatus(b.id, e.target.value as DirectorateStatus)
                  }
                >
                  <option value="diajukan">Diajukan</option>
                  <option value="dibahas">Dibahas</option>
                  <option value="diakomodasi">Diakomodasi</option>
                  <option value="ditunda">Ditunda</option>
                </select>
              </div>
              <p className="font-semibold">{b.title}</p>
              <button
                type="button"
                disabled={busyId === b.id}
                className="btn btn-s"
                onClick={() => setPendingDelete({ id: b.id, kind: 'brief', title: b.title })}
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
