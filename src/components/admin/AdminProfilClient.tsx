'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { compressImageForUpload } from '@/lib/image-compress';
import type { FinancialReport, FinancialReportKind, KpiScore, PortalMeta } from '@/types/database';

export function AdminProfilClient({
  initialMeta,
  initialKpis,
  initialReports,
  isSuperadmin,
}: {
  initialMeta: PortalMeta;
  initialKpis: KpiScore[];
  initialReports: FinancialReport[];
  isSuperadmin: boolean;
}) {
  const { showToast } = useToast();
  const [meta, setMeta] = useState(initialMeta);
  const [savingMeta, setSavingMeta] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoSizeNote, setPhotoSizeNote] = useState('');
  const [photoCaption, setPhotoCaption] = useState(initialMeta.profil_photo_caption ?? '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  async function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoFile(null);
      setPhotoSizeNote('');
      return;
    }

    let compressed = await compressImageForUpload(file, 1280, 0.78);
    if (compressed.size > 60 * 1024) {
      compressed = await compressImageForUpload(compressed, 1024, 0.58);
    }

    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(compressed);
    setPhotoPreviewUrl(URL.createObjectURL(compressed));
    const kb = Math.max(1, Math.round(compressed.size / 1024));
    setPhotoSizeNote(`Terkompres ke WebP (${kb} KB).`);
  }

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
  const [repPdf, setRepPdf] = useState<File | null>(null);
  const [savingReport, setSavingReport] = useState(false);

  async function handleCreateReport(e: React.FormEvent) {
    e.preventDefault();
    if (!repPdf) {
      showToast('Pilih file PDF laporan terlebih dahulu');
      return;
    }
    setSavingReport(true);
    try {
      const fd = new FormData();
      fd.set('kind', repKind);
      fd.set('title', repTitle);
      fd.set('periodLabel', repPeriod);
      fd.set('pdf', repPdf);
      const res = await fetch('/api/admin/reports', { method: 'POST', body: fd });
      const data = (await res.json()) as { item?: FinancialReport; error?: string };
      if (!res.ok || !data.item) {
        showToast(data.error ?? 'Gagal mengunggah laporan');
        return;
      }
      setReports((prev) => [data.item!, ...prev]);
      setRepTitle('');
      setRepPeriod('');
      setRepPdf(null);
      showToast('Laporan diterbitkan');
    } finally {
      setSavingReport(false);
    }
  }

  async function handleDeleteReport(id: string) {
    const res = await fetch(`/api/admin/reports?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      showToast('Gagal menghapus laporan');
      return;
    }
    setReports((prev) => prev.filter((r) => r.id !== id));
    showToast('Laporan dihapus');
  }

  async function saveMeta(e: React.FormEvent) {
    e.preventDefault();
    setSavingMeta(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meta),
      });
      const data = (await res.json()) as { meta?: PortalMeta; error?: string };
      if (!res.ok || !data.meta) {
        showToast(data.error ?? 'Gagal menyimpan pengaturan');
        return;
      }
      setMeta(data.meta);
      showToast('Pengaturan profil diperbarui');
    } finally {
      setSavingMeta(false);
    }
  }

  async function uploadPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!photoFile) {
      showToast('Pilih file foto terlebih dahulu');
      return;
    }
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.set('action', 'upload_photo');
      fd.set('photo', photoFile);
      fd.set('caption', photoCaption);

      const res = await fetch('/api/admin/settings', { method: 'PATCH', body: fd });
      const data = (await res.json()) as { meta?: PortalMeta; error?: string };
      if (!res.ok || !data.meta) {
        showToast(data.error ?? 'Gagal mengunggah foto');
        return;
      }
      setMeta(data.meta);
      setPhotoFile(null);
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      setPhotoPreviewUrl(null);
      setPhotoSizeNote('');
      showToast('Foto halaman Profil diperbarui');
    } finally {
      setUploadingPhoto(false);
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

  async function handleDeleteKpi(id: string) {
    const res = await fetch(`/api/admin/kpi?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) {
      showToast('Gagal menghapus skor KPI');
      return;
    }
    setKpis((prev) => prev.filter((k) => k.id !== id));
    showToast('Skor KPI dihapus');
  }

  async function handleSaveEditKpi(e: React.FormEvent) {
    e.preventDefault();
    if (!editingKpiId || !editKpi) return;
    const res = await fetch('/api/admin/kpi', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingKpiId, ...editKpi }),
    });
    const data = (await res.json()) as { item?: KpiScore; error?: string };
    if (!res.ok || !data.item) {
      showToast(data.error ?? 'Gagal memperbarui skor KPI');
      return;
    }
    setKpis((prev) => prev.map((k) => (k.id === editingKpiId ? data.item! : k)));
    setEditingKpiId(null);
    setEditKpi(null);
    showToast('Skor KPI diperbarui');
  }

  return (
    <div className="space-y-14">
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

            <div>
              <label htmlFor="meta-waketum1" className="mb-1.5 block text-[0.9rem] font-medium">
                Nama Wakil Ketua Umum I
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
                <label htmlFor="meta-angkatan" className="mb-1.5 block text-[0.9rem] font-medium">
                  Angkatan Wakil Ketua Umum I
                </label>
                <input
                  id="meta-angkatan"
                  className="field-input"
                  value={meta.waketum1_angkatan}
                  onChange={(e) => setMeta({ ...meta, waketum1_angkatan: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor="meta-prodi" className="mb-1.5 block text-[0.9rem] font-medium">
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

          {/* Unggah Foto Profil DPM */}
          <form onSubmit={uploadPhoto} className="card-flat space-y-4 p-6">
            <h2 className="disp text-[1.45rem]">Foto halaman Profil</h2>
            <p className="text-[0.9rem] text-[var(--redam)]">
              Disarankan format WebP beresolusi lebar (maks 2 MB, ideal di bawah 100 KB untuk
              jaringan lambat).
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
                Belum ada foto yang diunggah. Halaman /profil tampil bersih tanpa foto stok.
              </p>
            )}

            <div>
              <label htmlFor="profil-photo" className="mb-1.5 block text-[0.9rem] font-medium">
                Pilih file foto baru (otomatis dikompres ke WebP ringan)
              </label>
              <input
                id="profil-photo"
                type="file"
                accept="image/webp,image/jpeg,image/png"
                onChange={handlePhotoSelect}
              />
              {photoSizeNote && (
                <p className="mt-1.5 text-[0.85rem] text-[var(--lulus)]">{photoSizeNote}</p>
              )}
              {photoPreviewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoPreviewUrl}
                  alt="Pratinjau foto profil"
                  width={640}
                  height={360}
                  className="mt-3 h-auto max-h-48 w-full rounded-[12px] border border-[var(--garis)] object-cover"
                />
              )}
            </div>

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

            <button type="submit" disabled={uploadingPhoto} className="btn btn-p">
              {uploadingPhoto ? 'Mengunggah...' : 'Unggah & pasang foto'}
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
                        className="btn btn-s"
                        onClick={() => handleDeleteKpi(k.id)}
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
          <div>
            <label htmlFor="rep-pdf" className="mb-1 block text-[0.88rem] font-medium">
              File PDF
            </label>
            <input
              id="rep-pdf"
              type="file"
              accept="application/pdf"
              required
              onChange={(e) => setRepPdf(e.target.files?.[0] ?? null)}
            />
          </div>
          <button type="submit" disabled={savingReport} className="btn btn-p w-full">
            {savingReport ? 'Mengunggah...' : 'Simpan laporan'}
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
                    className="btn btn-s"
                    onClick={() => handleDeleteReport(r.id)}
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
