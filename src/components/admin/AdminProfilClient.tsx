'use client';

import { useState } from 'react';
import { DocumentUrlField } from '@/components/admin/DocumentUrlField';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { adminFetch } from '@/lib/admin-fetch';
import type {
  FinancialReport,
  FinancialReportKind,
  KpiScore,
  LeadershipPrivateMeta,
  PortalMeta,
} from '@/types/database';

export function AdminProfilClient({
  initialMeta,
  initialPrivateMeta,
  initialKpis,
  initialReports,
  isSuperadmin,
}: {
  initialMeta: PortalMeta;
  initialPrivateMeta: LeadershipPrivateMeta | null;
  initialKpis: KpiScore[];
  initialReports: FinancialReport[];
  isSuperadmin: boolean;
}) {
  const { showToast } = useToast();
  const [meta, setMeta] = useState(initialMeta);
  const [privateMeta, setPrivateMeta] = useState<LeadershipPrivateMeta>({
    waketum1_nim: initialPrivateMeta?.waketum1_nim ?? '',
    waketum2_nim: initialPrivateMeta?.waketum2_nim ?? '',
  });
  const [savingMeta, setSavingMeta] = useState(false);

  const [photoUrl, setPhotoUrl] = useState(initialMeta.profil_photo_url ?? '');
  const [photoCaption, setPhotoCaption] = useState(initialMeta.profil_photo_caption ?? '');
  const [savingPhoto, setSavingPhoto] = useState(false);

  // KPI CRUD
  const [kpis, setKpis] = useState(initialKpis);
  const [editingKpiId, setEditingKpiId] = useState<string | null>(null);
  const [editKpi, setEditKpi] = useState<{
    ormawa: string;
    program: string;
    quarter: number;
    scoreGbhpk: number;
    scoreBudget: number;
    scoreParticipation: number;
    scoreAdmin: number;
    note: string;
  } | null>(null);
  const [ormawa, setOrmawa] = useState('');
  const [program, setProgram] = useState('');
  const [quarter, setQuarter] = useState(1);
  const [gbhpk, setGbhpk] = useState(80);
  const [budget, setBudget] = useState(75);
  const [participation, setParticipation] = useState(70);
  const [adminScore, setAdminScore] = useState(85);
  const [note, setNote] = useState('');
  const [savingKpi, setSavingKpi] = useState(false);

  // Financial & Audit Reports CRUD
  const [reports, setReports] = useState(initialReports);
  const [repKind, setRepKind] = useState<FinancialReportKind>('audit_triwulan');
  const [repTitle, setRepTitle] = useState('');
  const [repPeriod, setRepPeriod] = useState('');
  const [repPdfUrl, setRepPdfUrl] = useState('');
  const [savingReport, setSavingReport] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    kind: 'kpi' | 'report';
    title: string;
  } | null>(null);

  async function handleCreateReport(e: React.FormEvent) {
    e.preventDefault();
    if (!repPdfUrl.trim()) {
      showToast('Tempel tautan PDF https:// laporan terlebih dahulu');
      return;
    }
    setSavingReport(true);
    try {
      const fd = new FormData();
      fd.set('kind', repKind);
      fd.set('title', repTitle);
      fd.set('periodLabel', repPeriod);
      fd.set('pdfUrl', repPdfUrl.trim());
      const res = await adminFetch<{ item?: FinancialReport; error?: string }>(
        '/api/admin/reports',
        { method: 'POST', body: fd },
      );
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal menyimpan laporan');
        return;
      }
      setReports((prev) => [res.data!.item!, ...prev]);
      setRepTitle('');
      setRepPeriod('');
      setRepPdfUrl('');
      showToast('Laporan diterbitkan');
    } finally {
      setSavingReport(false);
    }
  }

  async function confirmDeleteItem() {
    if (!pendingDelete) return;
    const { id, kind } = pendingDelete;
    setBusyId(id);
    try {
      const endpoint =
        kind === 'report'
          ? `/api/admin/reports?id=${encodeURIComponent(id)}`
          : `/api/admin/kpi?id=${encodeURIComponent(id)}`;
      const res = await adminFetch<{ ok?: boolean; error?: string }>(endpoint, {
        method: 'DELETE',
      });
      if (!res.ok) {
        showToast(res.error ?? (kind === 'report' ? 'Gagal menghapus laporan' : 'Gagal menghapus skor KPI'));
        return;
      }
      if (kind === 'report') {
        setReports((prev) => prev.filter((r) => r.id !== id));
        showToast('Laporan dihapus');
      } else {
        setKpis((prev) => prev.filter((k) => k.id !== id));
        showToast('Skor KPI dihapus');
      }
    } finally {
      setBusyId(null);
      setPendingDelete(null);
    }
  }

  async function saveMeta(e: React.FormEvent) {
    e.preventDefault();
    setSavingMeta(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...meta,
          waketum1_nim: privateMeta.waketum1_nim,
          waketum2_nim: privateMeta.waketum2_nim,
        }),
      });
      const data = (await res.json()) as {
        meta?: PortalMeta;
        privateMeta?: LeadershipPrivateMeta;
        error?: string;
      };
      if (!res.ok || !data.meta) {
        showToast(data.error ?? 'Gagal menyimpan pengaturan');
        return;
      }
      setMeta(data.meta);
      if (data.privateMeta) setPrivateMeta(data.privateMeta);
      showToast('Pengaturan profil diperbarui');
    } finally {
      setSavingMeta(false);
    }
  }

  async function savePhotoUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!photoUrl.trim()) {
      showToast('Tempel tautan foto https:// terlebih dahulu');
      return;
    }
    setSavingPhoto(true);
    try {
      const fd = new FormData();
      fd.set('action', 'set_photo_url');
      fd.set('photoUrl', photoUrl.trim());
      fd.set('caption', photoCaption);

      const res = await fetch('/api/admin/settings', { method: 'PATCH', body: fd });
      const data = (await res.json()) as { meta?: PortalMeta; error?: string };
      if (!res.ok || !data.meta) {
        showToast(data.error ?? 'Gagal menyimpan tautan foto');
        return;
      }
      setMeta(data.meta);
      showToast('Foto halaman Profil diperbarui');
    } finally {
      setSavingPhoto(false);
    }
  }

  async function removePhoto() {
    const fd = new FormData();
    fd.set('action', 'remove_photo');
    const res = await fetch('/api/admin/settings', { method: 'PATCH', body: fd });
    const data = (await res.json()) as { meta?: PortalMeta; error?: string };
    if (!res.ok || !data.meta) {
      showToast(data.error ?? 'Gagal menghapus foto');
      return;
    }
    setMeta(data.meta);
    showToast('Foto dihapus dari halaman Profil');
  }

  async function handleCreateKpi(e: React.FormEvent) {
    e.preventDefault();
    setSavingKpi(true);
    try {
      const res = await fetch('/api/admin/kpi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ormawa,
          program,
          quarter,
          scoreGbhpk: gbhpk,
          scoreBudget: budget,
          scoreParticipation: participation,
          scoreAdmin: adminScore,
          note,
        }),
      });
      const data = (await res.json()) as { item?: KpiScore; error?: string };
      if (!res.ok || !data.item) {
        showToast(data.error ?? 'Gagal menyimpan skor KPI');
        return;
      }
      setKpis((prev) => [data.item!, ...prev]);
      setOrmawa('');
      setProgram('');
      setNote('');
      showToast('Skor KPI ditambahkan');
    } finally {
      setSavingKpi(false);
    }
  }

  async function handleSaveEditKpi(e: React.FormEvent) {
    e.preventDefault();
    if (!editingKpiId || !editKpi) return;
    setBusyId(editingKpiId);
    try {
      const res = await adminFetch<{ item?: KpiScore; error?: string }>('/api/admin/kpi', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingKpiId, ...editKpi }),
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal memperbarui skor KPI');
        return;
      }
      setKpis((prev) => prev.map((k) => (k.id === editingKpiId ? res.data!.item! : k)));
      setEditingKpiId(null);
      setEditKpi(null);
      showToast('Skor KPI diperbarui');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-14">
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'kpi' ? 'Hapus skor KPI?' : 'Hapus laporan audit/keuangan?'}
        description={`Data "${pendingDelete?.title ?? ''}" akan dihapus permanen dari rapor publik dan dicatat di audit log.`}
        busy={Boolean(pendingDelete && busyId === pendingDelete.id)}
        onConfirm={confirmDeleteItem}
        onCancel={() => setPendingDelete(null)}
      />
      {isSuperadmin && (
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Identitas Kepengurusan & Jadwal */}
          <form onSubmit={saveMeta} className="card-flat space-y-4 p-6">
            <h2 className="disp text-[1.45rem]">Identitas kepengurusan & agenda terdekat</h2>

            <div>
              <label htmlFor="meta-periode" className="mb-1.5 block text-[0.9rem] font-medium">
                Periode kepengurusan
              </label>
              <input
                id="meta-periode"
                className="field-input"
                value={meta.periode}
                onChange={(e) => setMeta({ ...meta, periode: e.target.value })}
              />
            </div>

            <div className="space-y-3 rounded-[10px] border border-[var(--garis)] bg-[var(--kertas)] p-4">
              <p className="text-[0.88rem] font-semibold">Wakil Ketua Umum I</p>
              <div>
                <label htmlFor="meta-waketum1" className="mb-1 block text-[0.85rem] font-medium">
                  Nama lengkap
                </label>
                <input
                  id="meta-waketum1"
                  className="field-input"
                  value={meta.waketum1_name}
                  onChange={(e) => setMeta({ ...meta, waketum1_name: e.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="meta-angkatan" className="mb-1 block text-[0.85rem] font-medium">
                    Angkatan
                  </label>
                  <input
                    id="meta-angkatan"
                    className="field-input"
                    value={meta.waketum1_angkatan}
                    onChange={(e) => setMeta({ ...meta, waketum1_angkatan: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="meta-prodi" className="mb-1 block text-[0.85rem] font-medium">
                    Program studi
                  </label>
                  <input
                    id="meta-prodi"
                    className="field-input"
                    value={meta.waketum1_prodi}
                    onChange={(e) => setMeta({ ...meta, waketum1_prodi: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="meta-waketum1-nim" className="mb-1 block text-[0.85rem] font-medium">
                  NIM (privat, hanya superadmin)
                </label>
                <input
                  id="meta-waketum1-nim"
                  inputMode="numeric"
                  className="field-input tabular"
                  value={privateMeta.waketum1_nim}
                  onChange={(e) =>
                    setPrivateMeta({ ...privateMeta, waketum1_nim: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-3 rounded-[10px] border border-[var(--garis)] bg-[var(--kertas)] p-4">
              <p className="text-[0.88rem] font-semibold">Wakil Ketua Umum II</p>
              <div>
                <label htmlFor="meta-waketum2" className="mb-1 block text-[0.85rem] font-medium">
                  Nama lengkap
                </label>
                <input
                  id="meta-waketum2"
                  className="field-input"
                  value={meta.waketum2_name}
                  onChange={(e) => setMeta({ ...meta, waketum2_name: e.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="meta-w2-angkatan"
                    className="mb-1 block text-[0.85rem] font-medium"
                  >
                    Angkatan
                  </label>
                  <input
                    id="meta-w2-angkatan"
                    className="field-input"
                    value={meta.waketum2_angkatan}
                    onChange={(e) => setMeta({ ...meta, waketum2_angkatan: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="meta-w2-prodi" className="mb-1 block text-[0.85rem] font-medium">
                    Program studi
                  </label>
                  <input
                    id="meta-w2-prodi"
                    className="field-input"
                    value={meta.waketum2_prodi}
                    onChange={(e) => setMeta({ ...meta, waketum2_prodi: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="meta-waketum2-nim" className="mb-1 block text-[0.85rem] font-medium">
                  NIM (privat, hanya superadmin)
                </label>
                <input
                  id="meta-waketum2-nim"
                  inputMode="numeric"
                  className="field-input tabular"
                  value={privateMeta.waketum2_nim}
                  onChange={(e) =>
                    setPrivateMeta({ ...privateMeta, waketum2_nim: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="meta-meeting" className="mb-1.5 block text-[0.9rem] font-medium">
                  Judul sidang terdekat (opsional)
                </label>
                <input
                  id="meta-meeting"
                  className="field-input"
                  placeholder="Contoh: Sidang Paripurna Triwulan I"
                  value={meta.next_meeting_title ?? ''}
                  onChange={(e) =>
                    setMeta({ ...meta, next_meeting_title: e.target.value || null })
                  }
                />
              </div>
              <div>
                <label
                  htmlFor="meta-meeting-date"
                  className="mb-1.5 block text-[0.9rem] font-medium"
                >
                  Tanggal sidang terdekat
                </label>
                <input
                  id="meta-meeting-date"
                  type="date"
                  className="field-input"
                  value={meta.next_meeting_date ?? ''}
                  onChange={(e) =>
                    setMeta({ ...meta, next_meeting_date: e.target.value || null })
                  }
                />
              </div>
            </div>

            <button type="submit" disabled={savingMeta} className="btn btn-p">
              {savingMeta ? 'Menyimpan...' : 'Simpan profil lembaga'}
            </button>
          </form>

          {/* Tautan Foto Profil DPM */}
          <form onSubmit={savePhotoUrl} className="card-flat space-y-4 p-6">
            <h2 className="disp text-[1.45rem]">Foto halaman Profil</h2>
            <p className="text-[0.9rem] text-[var(--redam)]">
              Tanpa R2, gunakan tautan gambar publik berawalan https:// (mis. tautan langsung
              dari penyimpanan resmi DPM).
            </p>

            {meta.profil_photo_url ? (
              <div className="rounded-[12px] border border-[var(--garis)] bg-[var(--kertas)] p-4">
                <p className="text-[0.85rem] font-medium text-[var(--lulus)]">
                  Foto aktif saat ini terpasang di /profil
                </p>
                <a
                  href={meta.profil_photo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="link-u mt-1 text-[0.9rem]"
                >
                  Pratinjau foto saat ini
                </a>
                <div className="mt-3">
                  <button type="button" className="btn btn-s" onClick={removePhoto}>
                    Hapus foto dari /profil
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[0.88rem] text-[var(--redam)]">
                Belum ada foto yang dipasang. Halaman /profil tampil bersih tanpa foto stok.
              </p>
            )}

            <DocumentUrlField
              id="profil-photo-url"
              label="Tautan foto (https://)"
              required
              placeholder="https://..."
              value={photoUrl}
              onChange={setPhotoUrl}
              helperText="Gunakan tautan gambar langsung (https://) dengan akses baca publik."
            />

            <div>
              <label htmlFor="profil-caption" className="mb-1.5 block text-[0.9rem] font-medium">
                Keterangan foto (opsional)
              </label>
              <input
                id="profil-caption"
                className="field-input"
                placeholder="Contoh: Sidang Paripurna DPM Poltek CWE Periode 2027"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
              />
            </div>

            <button type="submit" disabled={savingPhoto} className="btn btn-p">
              {savingPhoto ? 'Menyimpan...' : 'Simpan & pasang foto'}
            </button>
          </form>
        </div>
      )}

      {/* Kelola KPI Ormawa (mengisi Beranda & Rapor) */}
      <section className="grid gap-8 border-t border-[var(--tinta)] pt-10 lg:grid-cols-12">
        <form onSubmit={handleCreateKpi} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.45rem]">Input skor KPI program kerja</h2>
          <p className="text-[0.88rem] text-[var(--redam)]">
            Skor total dihitung otomatis (GBHPK 25%, Anggaran 30%, Partisipasi 25%, Administrasi
            20%; batas lulus ≥ 65).
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="kpi-ormawa" className="mb-1 block text-[0.88rem] font-medium">
                Ormawa
              </label>
              <input
                id="kpi-ormawa"
                required
                placeholder="Contoh: BEM / HIMA BP"
                className="field-input"
                value={ormawa}
                onChange={(e) => setOrmawa(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="kpi-q" className="mb-1 block text-[0.88rem] font-medium">
                Triwulan
              </label>
              <select
                id="kpi-q"
                className="field-select"
                value={quarter}
                onChange={(e) => setQuarter(Number(e.target.value))}
              >
                <option value={1}>Triwulan I</option>
                <option value={2}>Triwulan II</option>
                <option value={3}>Triwulan III</option>
                <option value={4}>Triwulan IV</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="kpi-prog" className="mb-1 block text-[0.88rem] font-medium">
              Nama program kerja
            </label>
            <input
              id="kpi-prog"
              required
              className="field-input"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[0.82rem]">GBHPK (25%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="field-input"
                value={gbhpk}
                onChange={(e) => setGbhpk(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[0.82rem]">Anggaran (30%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="field-input"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[0.82rem]">Partisipasi (25%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="field-input"
                value={participation}
                onChange={(e) => setParticipation(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[0.82rem]">Administrasi (20%)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="field-input"
                value={adminScore}
                onChange={(e) => setAdminScore(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label htmlFor="kpi-note" className="mb-1 block text-[0.88rem] font-medium">
              Catatan Komisi II (opsional)
            </label>
            <input
              id="kpi-note"
              className="field-input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <button type="submit" disabled={savingKpi} className="btn btn-p w-full">
            {savingKpi ? 'Menyimpan...' : 'Simpan skor KPI'}
          </button>
        </form>

        <div className="lg:col-span-7">
          <h2 className="disp mb-4 text-[1.45rem]">Rekap skor KPI ({kpis.length})</h2>
          {kpis.length === 0 ? (
            <p className="text-[var(--redam)]">Belum ada data KPI di database.</p>
          ) : (
            <ul className="list-none border-t border-[var(--garis)] p-0">
              {kpis.map((k) => (
                <li key={k.id} className="list-row space-y-3 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[0.82rem] text-[var(--redam)]">
                        {k.ormawa} — Triwulan {k.quarter}
                      </p>
                      <p className="font-semibold">{k.program}</p>
                      <p
                        className={`tabular text-[0.88rem] font-semibold ${
                          k.flag === 'lulus' ? 'text-[var(--lulus)]' : 'text-[var(--gagal)]'
                        }`}
                      >
                        Skor {k.total} ({k.flag === 'lulus' ? 'Lulus' : 'Perlu pembinaan'})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-s"
                        onClick={() => {
                          if (editingKpiId === k.id) {
                            setEditingKpiId(null);
                            setEditKpi(null);
                          } else {
                            setEditingKpiId(k.id);
                            setEditKpi({
                              ormawa: k.ormawa,
                              program: k.program,
                              quarter: k.quarter,
                              scoreGbhpk: k.score_gbhpk,
                              scoreBudget: k.score_budget,
                              scoreParticipation: k.score_participation,
                              scoreAdmin: k.score_admin,
                              note: k.note ?? '',
                            });
                          }
                        }}
                      >
                        {editingKpiId === k.id ? 'Batal' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === k.id}
                        className="btn btn-s"
                        onClick={() =>
                          setPendingDelete({
                            id: k.id,
                            kind: 'kpi',
                            title: `${k.ormawa} — ${k.program}`,
                          })
                        }
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  {editingKpiId === k.id && editKpi && (
                    <form
                      onSubmit={handleSaveEditKpi}
                      className="card-flat space-y-3 bg-[var(--kertas)] p-4"
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          required
                          className="field-input"
                          value={editKpi.ormawa}
                          onChange={(e) => setEditKpi({ ...editKpi, ormawa: e.target.value })}
                        />
                        <input
                          required
                          className="field-input"
                          value={editKpi.program}
                          onChange={(e) => setEditKpi({ ...editKpi, program: e.target.value })}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label="GBHPK"
                          className="field-input"
                          value={editKpi.scoreGbhpk}
                          onChange={(e) =>
                            setEditKpi({ ...editKpi, scoreGbhpk: Number(e.target.value) })
                          }
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label="Anggaran"
                          className="field-input"
                          value={editKpi.scoreBudget}
                          onChange={(e) =>
                            setEditKpi({ ...editKpi, scoreBudget: Number(e.target.value) })
                          }
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label="Partisipasi"
                          className="field-input"
                          value={editKpi.scoreParticipation}
                          onChange={(e) =>
                            setEditKpi({
                              ...editKpi,
                              scoreParticipation: Number(e.target.value),
                            })
                          }
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label="Administrasi"
                          className="field-input"
                          value={editKpi.scoreAdmin}
                          onChange={(e) =>
                            setEditKpi({ ...editKpi, scoreAdmin: Number(e.target.value) })
                          }
                        />
                      </div>
                      <input
                        className="field-input"
                        placeholder="Catatan Komisi II"
                        value={editKpi.note}
                        onChange={(e) => setEditKpi({ ...editKpi, note: e.target.value })}
                      />
                      <button type="submit" className="btn btn-p">
                        Simpan skor KPI
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Arsip Audit Triwulanan & Keuangan Bulanan */}
      <section className="grid gap-8 border-t border-[var(--tinta)] pt-10 lg:grid-cols-12">
        <form onSubmit={handleCreateReport} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.45rem]">Unggah laporan audit / keuangan</h2>
          <div>
            <label htmlFor="rep-kind" className="mb-1 block text-[0.88rem] font-medium">
              Jenis laporan
            </label>
            <select
              id="rep-kind"
              className="field-select"
              value={repKind}
              onChange={(e) => setRepKind(e.target.value as FinancialReportKind)}
            >
              <option value="audit_triwulan">Laporan Audit Triwulanan</option>
              <option value="keuangan_bulanan">Laporan Keuangan Bulanan DPM</option>
            </select>
          </div>
          <div>
            <label htmlFor="rep-title" className="mb-1 block text-[0.88rem] font-medium">
              Judul laporan
            </label>
            <input
              id="rep-title"
              required
              className="field-input"
              value={repTitle}
              onChange={(e) => setRepTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="rep-period" className="mb-1 block text-[0.88rem] font-medium">
              Label periode
            </label>
            <input
              id="rep-period"
              required
              placeholder="Contoh: Triwulan I 2027 / Januari 2027"
              className="field-input"
              value={repPeriod}
              onChange={(e) => setRepPeriod(e.target.value)}
            />
          </div>
          <DocumentUrlField
            id="rep-pdf-url"
            label="Tautan PDF laporan (https://)"
            required
            value={repPdfUrl}
            onChange={setRepPdfUrl}
          />
          <button type="submit" disabled={savingReport} className="btn btn-p w-full">
            {savingReport ? 'Menyimpan...' : 'Simpan laporan'}
          </button>
        </form>

        <div className="lg:col-span-7">
          <h2 className="disp mb-4 text-[1.45rem]">Daftar laporan ({reports.length})</h2>
          {reports.length === 0 ? (
            <p className="text-[var(--redam)]">Belum ada laporan audit atau keuangan.</p>
          ) : (
            <ul className="list-none border-t border-[var(--garis)] p-0">
              {reports.map((r) => (
                <li key={r.id} className="list-row flex items-center justify-between gap-3 py-4">
                  <div>
                    <p className="text-[0.82rem] text-[var(--redam)]">
                      {r.kind === 'audit_triwulan' ? 'Audit Triwulanan' : 'Keuangan Bulanan'} —{' '}
                      {r.period_label}
                    </p>
                    <p className="font-semibold">{r.title}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    className="btn btn-s"
                    onClick={() => setPendingDelete({ id: r.id, kind: 'report', title: r.title })}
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
