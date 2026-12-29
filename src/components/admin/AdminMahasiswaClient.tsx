'use client';

import { useState } from 'react';
import type { StudentCohortSummary } from '@/app/api/admin/students/route';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { adminFetch } from '@/lib/admin-fetch';
import { PRODI_LIST } from '@/lib/constants';
import type { AdminProfile, AdminRole, AdminScope, PortalMeta } from '@/types/database';

const ALL_SCOPES: AdminScope[] = ['jdih', 'legislasi', 'kpi', 'aspirasi', 'keuangan', 'kader'];

export function AdminMahasiswaClient({
  initialStrictWhitelist,
  initialStudentCount,
  initialCohorts,
  initialAdmins,
  currentUserId,
}: {
  initialStrictWhitelist: boolean;
  initialStudentCount: number;
  initialCohorts: StudentCohortSummary[];
  initialAdmins: AdminProfile[];
  currentUserId: string;
}) {
  const { showToast } = useToast();
  const [strictWhitelist, setStrictWhitelist] = useState(initialStrictWhitelist);
  const [studentCount, setStudentCount] = useState(initialStudentCount);
  const [cohorts, setCohorts] = useState<StudentCohortSummary[]>(initialCohorts);
  const [rawList, setRawList] = useState('');
  const [prodi, setProdi] = useState<string>(PRODI_LIST[0]);
  const [angkatan, setAngkatan] = useState('2025');
  const [importing, setImporting] = useState(false);

  // Check single NIM status
  const [checkNimInput, setCheckNimInput] = useState('');
  const [checkingNim, setCheckingNim] = useState(false);
  const [checkNimResult, setCheckNimResult] = useState<string>('');

  // Confirm cohort toggle
  const [pendingCohort, setPendingCohort] = useState<{
    angkatan: string;
    prodi: string;
    nextActive: boolean;
  } | null>(null);

  const [admins, setAdmins] = useState(initialAdmins);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('editor');
  const [newScopes, setNewScopes] = useState<AdminScope[]>(['jdih']);
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // Reset password per admin
  const [resetOpenFor, setResetOpenFor] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refreshCohorts() {
    const res = await adminFetch<{
      totalActive?: number;
      groups?: StudentCohortSummary[];
      error?: string;
    }>('/api/admin/students');
    if (res.ok && res.data) {
      if (typeof res.data.totalActive === 'number') setStudentCount(res.data.totalActive);
      if (Array.isArray(res.data.groups)) setCohorts(res.data.groups);
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await adminFetch<{ profile?: AdminProfile; error?: string }>('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail,
          displayName: newName,
          password: newPassword,
          role: newRole,
          scopes: newRole === 'editor' ? newScopes : [],
        }),
      });
      if (!res.ok || !res.data?.profile) {
        showToast(res.error ?? 'Gagal menambahkan admin baru');
        return;
      }
      setAdmins((prev) => [...prev, res.data!.profile!]);
      setNewEmail('');
      setNewName('');
      setNewPassword('');
      showToast('Akun admin baru ditambahkan');
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function toggleWhitelist() {
    const next = !strictWhitelist;
    setBusyId('whitelist');
    try {
      const res = await adminFetch<{ meta?: PortalMeta; error?: string }>('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strict_nim_whitelist: next } satisfies Partial<PortalMeta>),
      });
      if (!res.ok) {
        showToast(res.error ?? 'Gagal mengubah mode validasi NIM');
        return;
      }
      setStrictWhitelist(next);
      showToast(next ? 'Mode whitelist NIM diaktifkan' : 'Mode format 9 digit diaktifkan');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const matches = text.match(/\b\d{9}\b/g) ?? [];
      if (matches.length === 0) {
        showToast('Tidak ditemukan NIM 9 digit di file tersebut');
        return;
      }
      const unique = Array.from(new Set(matches));
      setRawList((prev) => (prev.trim() ? `${prev.trim()}\n${unique.join('\n')}` : unique.join('\n')));
      showToast(`${unique.length} NIM dimuat dari file ke kotak impor`);
    } catch {
      showToast('Gagal membaca file CSV/TXT');
    } finally {
      e.target.value = '';
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    try {
      const res = await adminFetch<{ imported?: number; error?: string }>('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawList, prodi, angkatan }),
      });
      if (!res.ok || typeof res.data?.imported !== 'number') {
        showToast(res.error ?? 'Gagal mengimpor daftar NIM');
        return;
      }
      setRawList('');
      await refreshCohorts();
      showToast(`${res.data.imported} NIM berhasil di-hash dan disimpan`);
    } finally {
      setImporting(false);
    }
  }

  async function handleCheckNim(e: React.FormEvent) {
    e.preventDefault();
    setCheckNimResult('');
    setCheckingNim(true);
    try {
      const res = await adminFetch<{
        registered?: boolean;
        isActive?: boolean;
        prodi?: string;
        angkatan?: string;
        error?: string;
      }>(`/api/admin/students?checkNim=${encodeURIComponent(checkNimInput.trim())}`);
      if (!res.ok || !res.data) {
        setCheckNimResult(res.error ?? 'Gagal memeriksa status NIM.');
        return;
      }
      if (!res.data.registered) {
        setCheckNimResult('Belum terdaftar di whitelist NIM.');
      } else if (res.data.isActive) {
        setCheckNimResult(
          `Terdaftar AKTIF (${res.data.prodi}, Angkatan ${res.data.angkatan}).`,
        );
      } else {
        setCheckNimResult(
          `Terdaftar NONAKTIF (${res.data.prodi}, Angkatan ${res.data.angkatan}).`,
        );
      }
    } finally {
      setCheckingNim(false);
    }
  }

  async function confirmToggleCohort() {
    if (!pendingCohort) return;
    setBusyId(`cohort:${pendingCohort.angkatan}:${pendingCohort.prodi}`);
    try {
      const res = await adminFetch<{ ok?: boolean; affected?: number; error?: string }>(
        '/api/admin/students',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            angkatan: pendingCohort.angkatan,
            prodi:
              pendingCohort.prodi === 'Tanpa prodi' ? undefined : pendingCohort.prodi,
            isActive: pendingCohort.nextActive,
          }),
        },
      );
      if (!res.ok) {
        showToast(res.error ?? 'Gagal memperbarui status angkatan');
        return;
      }
      await refreshCohorts();
      showToast(
        `${res.data?.affected ?? 0} NIM ${pendingCohort.nextActive ? 'diaktifkan kembali' : 'dinonaktifkan'}`,
      );
    } finally {
      setBusyId(null);
      setPendingCohort(null);
    }
  }

  async function updateAdmin(
    userId: string,
    patch: {
      role?: AdminRole;
      scopes?: AdminScope[];
      isActive?: boolean;
      resetPassword?: string;
    },
  ) {
    setBusyId(userId);
    try {
      const res = await adminFetch<{ profile?: AdminProfile; error?: string }>('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...patch }),
      });
      if (!res.ok || !res.data?.profile) {
        showToast(res.error ?? 'Gagal memperbarui akun admin');
        return;
      }
      setAdmins((prev) => prev.map((a) => (a.user_id === userId ? res.data!.profile! : a)));
      if (patch.resetPassword) {
        setResetOpenFor(null);
        setResetPasswordValue('');
        showToast('Kata sandi direset & seluruh sesi lama dikeluarkan');
      } else {
        showToast('Peran admin diperbarui');
      }
    } finally {
      setBusyId(null);
    }
  }

  function toggleScope(admin: AdminProfile, scope: AdminScope) {
    const has = admin.scopes.includes(scope);
    const nextScopes = has
      ? admin.scopes.filter((s) => s !== scope)
      : [...admin.scopes, scope];
    updateAdmin(admin.user_id, { scopes: nextScopes });
  }

  return (
    <div className="space-y-14">
      <ConfirmDialog
        open={Boolean(pendingCohort)}
        title={
          pendingCohort?.nextActive
            ? `Aktifkan kembali angkatan ${pendingCohort.angkatan}?`
            : `Nonaktifkan angkatan ${pendingCohort?.angkatan}?`
        }
        description={
          pendingCohort?.nextActive
            ? `Seluruh NIM pada ${pendingCohort.prodi} angkatan ${pendingCohort.angkatan} akan kembali diterima pada form publik.`
            : `Mahasiswa pada ${pendingCohort?.prodi} angkatan ${pendingCohort?.angkatan} tidak akan bisa mengirim aspirasi/uji publik saat mode whitelist ketat aktif (cocok untuk angkatan yang sudah lulus/wisuda).`
        }
        confirmLabel={pendingCohort?.nextActive ? 'Ya, aktifkan' : 'Ya, nonaktifkan'}
        busy={Boolean(busyId?.startsWith('cohort:'))}
        onConfirm={confirmToggleCohort}
        onCancel={() => setPendingCohort(null)}
      />

      {/* Validasi NIM Aktif */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="card-flat space-y-4 p-6">
            <h2 className="disp text-[1.45rem]">Status validasi NIM aktif</h2>
            <p className="tabular text-[2rem] font-bold">{studentCount} NIM aktif</p>
            <p className="text-[0.9rem] text-[var(--redam)]">
              Semua NIM di-hash dengan HMAC-SHA256 di server dan tidak pernah ditampilkan kembali ke
              publik maupun antar admin.
            </p>

            <div className="border-t border-[var(--garis)] pt-4">
              <p className="text-[0.9rem] font-medium">
                Mode saat ini:{' '}
                <strong>
                  {strictWhitelist
                    ? 'Ketat (wajib cocok dengan daftar NIM aktif)'
                    : 'Terbuka (validasi format 9 digit NIM)'}
                </strong>
              </p>
              {strictWhitelist && studentCount === 0 && (
                <p className="mt-2 text-[0.85rem] font-medium text-[var(--gagal)]">
                  Daftar NIM masih kosong — mahasiswa belum bisa mengirim formulir sampai daftar
                  diimpor atau mode diubah ke terbuka.
                </p>
              )}
              <button
                type="button"
                disabled={busyId === 'whitelist'}
                className="btn btn-s mt-3"
                onClick={toggleWhitelist}
              >
                {busyId === 'whitelist'
                  ? 'Menyimpan...'
                  : strictWhitelist
                    ? 'Ubah ke format 9 digit'
                    : 'Aktifkan validasi whitelist NIM'}
              </button>
            </div>
          </div>

          <form onSubmit={handleCheckNim} className="card-flat space-y-3 p-6">
            <h3 className="disp text-[1.2rem]">Cek status 1 NIM</h3>
            <div className="flex flex-wrap gap-2">
              <input
                aria-label="Masukkan 9 digit NIM untuk diperiksa"
                inputMode="numeric"
                maxLength={9}
                required
                placeholder="202515001"
                className="field-input min-w-0 flex-1 tabular"
                value={checkNimInput}
                onChange={(e) => setCheckNimInput(e.target.value)}
              />
              <button type="submit" disabled={checkingNim} className="btn btn-s">
                {checkingNim ? 'Mengecek...' : 'Cek'}
              </button>
            </div>
            {checkNimResult && (
              <p aria-live="polite" className="text-[0.88rem] font-medium text-[var(--pelepah)]">
                {checkNimResult}
              </p>
            )}
          </form>
        </div>

        <form onSubmit={handleImport} className="card-flat space-y-4 p-6 lg:col-span-7">
          <h2 className="disp text-[1.45rem]">Impor daftar NIM mahasiswa aktif</h2>
          <p className="text-[0.9rem] text-[var(--redam)]">
            Tempel daftar NIM 9 digit (pisahkan dengan baris baru, koma, atau spasi) atau muat dari
            file CSV/TXT BAAK. Sistem otomatis mengubahnya menjadi hash aman.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nim-prodi" className="mb-1 block text-[0.88rem] font-medium">
                Program studi
              </label>
              <select
                id="nim-prodi"
                className="field-select"
                value={prodi}
                onChange={(e) => setProdi(e.target.value)}
              >
                {PRODI_LIST.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="nim-angkatan" className="mb-1 block text-[0.88rem] font-medium">
                Angkatan
              </label>
              <input
                id="nim-angkatan"
                className="field-input"
                value={angkatan}
                onChange={(e) => setAngkatan(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="nim-csv" className="mb-1 block text-[0.88rem] font-medium">
              Muat dari file CSV / TXT (opsional)
            </label>
            <input
              id="nim-csv"
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="block w-full text-[0.88rem]"
              onChange={handleCsvFile}
            />
          </div>

          <div>
            <label htmlFor="nim-bulk" className="mb-1 block text-[0.88rem] font-medium">
              Daftar 9-digit NIM
            </label>
            <textarea
              id="nim-bulk"
              required
              placeholder={'202515001\n202515002'}
              className="field-textarea"
              value={rawList}
              onChange={(e) => setRawList(e.target.value)}
            />
          </div>

          <button type="submit" disabled={importing} className="btn btn-p">
            {importing ? 'Memproses hash NIM...' : 'Simpan daftar NIM'}
          </button>
        </form>
      </section>

      {/* Rekap NIM per angkatan/prodi */}
      {cohorts.length > 0 && (
        <section className="border-t border-[var(--garis)] pt-8">
          <h2 className="disp mb-4 text-[1.35rem]">Rekap NIM per angkatan &amp; prodi</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[0.9rem]">
              <thead>
                <tr className="border-b-2 border-[var(--tinta)]">
                  <th className="py-2.5 pr-4 font-semibold">Angkatan</th>
                  <th className="py-2.5 pr-4 font-semibold">Program studi</th>
                  <th className="py-2.5 pr-4 font-semibold">Aktif</th>
                  <th className="py-2.5 pr-4 font-semibold">Nonaktif</th>
                  <th className="py-2.5 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {cohorts.map((g) => (
                  <tr
                    key={`${g.angkatan}-${g.prodi}`}
                    className="border-b border-[var(--garis)]"
                  >
                    <td className="tabular py-3 pr-4 font-medium">{g.angkatan}</td>
                    <td className="py-3 pr-4">{g.prodi}</td>
                    <td className="tabular py-3 pr-4 text-[var(--lulus)]">{g.activeCount}</td>
                    <td className="tabular py-3 pr-4 text-[var(--redam)]">{g.inactiveCount}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-2">
                        {g.activeCount > 0 && (
                          <button
                            type="button"
                            className="btn btn-s"
                            onClick={() =>
                              setPendingCohort({
                                angkatan: g.angkatan,
                                prodi: g.prodi,
                                nextActive: false,
                              })
                            }
                          >
                            Nonaktifkan
                          </button>
                        )}
                        {g.inactiveCount > 0 && (
                          <button
                            type="button"
                            className="btn btn-s"
                            onClick={() =>
                              setPendingCohort({
                                angkatan: g.angkatan,
                                prodi: g.prodi,
                                nextActive: true,
                              })
                            }
                          >
                            Aktifkan lagi
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Peran Admin & Admin Cadangan */}
      <section className="border-t border-[var(--tinta)] pt-10">
        <h2 className="disp text-[1.45rem]">Pengurus &amp; admin cadangan ({admins.length})</h2>
        <p className="mt-1 max-w-[60ch] text-[0.9rem] text-[var(--redam)]">
          Pastikan terdapat minimal 2 admin cadangan lintas angkatan dengan peran superadmin (mis.
          Wakil Ketua Umum I &amp; II) agar operasional portal tetap berjalan selama masa PKL.
        </p>

        <form onSubmit={handleCreateAdmin} className="card-flat mt-6 space-y-4 p-6">
          <h3 className="disp text-[1.25rem]">Tambah akun admin baru</h3>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label htmlFor="adm-name" className="mb-1 block text-[0.85rem] font-medium">
                Nama / jabatan
              </label>
              <input
                id="adm-name"
                required
                placeholder="Contoh: Wakil Ketua Umum I (2025)"
                className="field-input"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="adm-email" className="mb-1 block text-[0.85rem] font-medium">
                Email login
              </label>
              <input
                id="adm-email"
                type="email"
                required
                className="field-input"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="mb-1 block text-[0.85rem] font-medium">
                Kata sandi awal (min. 8 karakter)
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={8}
                placeholder="Minimal 8 karakter"
                className="field-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <select
              aria-label="Peran akun baru"
              className="field-select w-auto"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as AdminRole)}
            >
              <option value="superadmin">superadmin</option>
              <option value="editor">editor</option>
              <option value="bk_viewer">bk_viewer</option>
            </select>

            {newRole === 'editor' && (
              <div className="flex flex-wrap gap-2">
                {ALL_SCOPES.map((sc) => {
                  const selected = newScopes.includes(sc);
                  return (
                    <button
                      key={sc}
                      type="button"
                      className={`chip ${selected ? 'active' : ''}`}
                      onClick={() =>
                        setNewScopes((prev) =>
                          selected ? prev.filter((x) => x !== sc) : [...prev, sc],
                        )
                      }
                    >
                      {sc}
                    </button>
                  );
                })}
              </div>
            )}

            <button type="submit" disabled={creatingAdmin} className="btn btn-p">
              {creatingAdmin ? 'Menyimpan...' : 'Buat akun admin'}
            </button>
          </div>
        </form>

        <ul className="mt-5 list-none border-t border-[var(--garis)] p-0">
          {admins.map((adm) => {
            const isSelf = adm.user_id === currentUserId;
            const isBusy = busyId === adm.user_id;
            return (
              <li key={adm.user_id} className="list-row space-y-3 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {adm.display_name}{' '}
                      {isSelf && (
                        <span className="ml-1 rounded-[4px] border border-[var(--pelepah)] px-2 py-0.5 text-[0.75rem] font-medium text-[var(--pelepah)]">
                          Akun aktif kamu
                        </span>
                      )}
                    </p>
                    <p className="text-[0.82rem] text-[var(--redam)]">ID: {adm.user_id}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Peran ${adm.display_name}`}
                      disabled={isBusy}
                      className="field-select w-auto"
                      value={adm.role}
                      onChange={(e) =>
                        updateAdmin(adm.user_id, { role: e.target.value as AdminRole })
                      }
                    >
                      <option value="superadmin">superadmin</option>
                      <option value="editor">editor</option>
                      <option value="bk_viewer">bk_viewer</option>
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      className="btn btn-s"
                      onClick={() => {
                        setResetOpenFor(resetOpenFor === adm.user_id ? null : adm.user_id);
                        setResetPasswordValue('');
                      }}
                    >
                      {resetOpenFor === adm.user_id ? 'Batal reset' : 'Reset sandi'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      className="btn btn-s"
                      onClick={() => updateAdmin(adm.user_id, { isActive: !adm.is_active })}
                    >
                      {isBusy ? 'Menyimpan...' : adm.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </div>

                {resetOpenFor === adm.user_id && (
                  <form
                    className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[var(--garis)] bg-[var(--kertas)] p-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateAdmin(adm.user_id, { resetPassword: resetPasswordValue });
                    }}
                  >
                    <input
                      type="password"
                      required
                      minLength={8}
                      aria-label={`Kata sandi baru untuk ${adm.display_name}`}
                      placeholder="Kata sandi baru (min. 8 karakter)"
                      className="field-input min-w-[220px] flex-1"
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                    />
                    <button type="submit" disabled={isBusy} className="btn btn-p">
                      {isBusy ? 'Mereset...' : 'Simpan sandi baru'}
                    </button>
                  </form>
                )}

                {adm.role === 'editor' && (
                  <div className="flex flex-wrap gap-2">
                    {ALL_SCOPES.map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        disabled={isBusy}
                        className={`chip ${adm.scopes.includes(sc) ? 'active' : ''}`}
                        onClick={() => toggleScope(adm, sc)}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
