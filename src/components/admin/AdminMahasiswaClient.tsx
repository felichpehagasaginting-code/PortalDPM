'use client';

import { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { PRODI_LIST } from '@/lib/constants';
import type { AdminProfile, AdminRole, AdminScope, PortalMeta } from '@/types/database';

const ALL_SCOPES: AdminScope[] = ['jdih', 'legislasi', 'kpi', 'aspirasi', 'keuangan', 'kader'];

export function AdminMahasiswaClient({
  initialStrictWhitelist,
  initialStudentCount,
  initialAdmins,
}: {
  initialStrictWhitelist: boolean;
  initialStudentCount: number;
  initialAdmins: AdminProfile[];
}) {
  const { showToast } = useToast();
  const [strictWhitelist, setStrictWhitelist] = useState(initialStrictWhitelist);
  const [studentCount, setStudentCount] = useState(initialStudentCount);
  const [rawList, setRawList] = useState('');
  const [prodi, setProdi] = useState<string>(PRODI_LIST[0]);
  const [angkatan, setAngkatan] = useState('2025');
  const [importing, setImporting] = useState(false);

  const [admins, setAdmins] = useState(initialAdmins);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('editor');
  const [newScopes, setNewScopes] = useState<AdminScope[]>(['jdih']);
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await fetch('/api/admin/users', {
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
      const data = (await res.json()) as { profile?: AdminProfile; error?: string };
      if (!res.ok || !data.profile) {
        showToast(data.error ?? 'Gagal menambahkan admin baru');
        return;
      }
      setAdmins((prev) => [...prev, data.profile!]);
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
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strict_nim_whitelist: next } satisfies Partial<PortalMeta>),
    });
    if (!res.ok) {
      showToast('Gagal mengubah mode validasi NIM');
      return;
    }
    setStrictWhitelist(next);
    showToast(next ? 'Mode whitelist NIM diaktifkan' : 'Mode format 9 digit diaktifkan');
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawList, prodi, angkatan }),
      });
      const data = (await res.json()) as { imported?: number; error?: string };
      if (!res.ok || typeof data.imported !== 'number') {
        showToast(data.error ?? 'Gagal mengimpor daftar NIM');
        return;
      }
      setStudentCount((c) => c + data.imported!);
      setRawList('');
      showToast(`${data.imported} NIM berhasil di-hash dan disimpan`);
    } finally {
      setImporting(false);
    }
  }

  async function updateAdmin(
    userId: string,
    patch: { role?: AdminRole; scopes?: AdminScope[]; isActive?: boolean },
  ) {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...patch }),
    });
    const data = (await res.json()) as { profile?: AdminProfile; error?: string };
    if (!res.ok || !data.profile) {
      showToast(data.error ?? 'Gagal memperbarui peran admin');
      return;
    }
    setAdmins((prev) => prev.map((a) => (a.user_id === userId ? data.profile! : a)));
    showToast('Peran admin diperbarui');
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
      {/* Validasi NIM Aktif (Privasi terjaga: hanya hash) */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.45rem]">Status validasi NIM aktif</h2>
          <p className="tabular text-[2rem] font-bold">{studentCount} NIM terdaftar</p>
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
            <button type="button" className="btn btn-s mt-3" onClick={toggleWhitelist}>
              {strictWhitelist ? 'Ubah ke format 9 digit' : 'Aktifkan validasi whitelist NIM'}
            </button>
          </div>
        </div>

        <form onSubmit={handleImport} className="card-flat space-y-4 p-6 lg:col-span-7">
          <h2 className="disp text-[1.45rem]">Impor daftar NIM mahasiswa aktif</h2>
          <p className="text-[0.9rem] text-[var(--redam)]">
            Tempel daftar NIM 9 digit (pisahkan dengan baris baru, koma, atau spasi). Sistem
            otomatis mengubahnya menjadi hash aman.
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

      {/* Peran Admin & Admin Cadangan */}
      <section className="border-t border-[var(--tinta)] pt-10">
        <h2 className="disp text-[1.45rem]">Pengurus & admin cadangan ({admins.length})</h2>
        <p className="mt-1 max-w-[60ch] text-[0.9rem] text-[var(--redam)]">
          Pastikan terdapat minimal 2 admin cadangan lintas angkatan dengan peran superadmin agar
          operasional portal tetap berjalan selama masa PKL.
        </p>

        <form onSubmit={handleCreateAdmin} className="card-flat mt-6 space-y-4 p-6">
          <h3 className="disp text-[1.25rem]">Tambah / undang akun admin baru</h3>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label htmlFor="adm-name" className="mb-1 block text-[0.85rem] font-medium">
                Nama / jabatan
              </label>
              <input
                id="adm-name"
                required
                placeholder="Contoh: Admin Cadangan 2026"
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
          {admins.map((adm) => (
            <li key={adm.user_id} className="list-row space-y-3 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{adm.display_name}</p>
                  <p className="text-[0.82rem] text-[var(--redam)]">ID: {adm.user_id}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Peran ${adm.display_name}`}
                    className="field-select w-auto"
                    value={adm.role}
                    onChange={(e) => updateAdmin(adm.user_id, { role: e.target.value as AdminRole })}
                  >
                    <option value="superadmin">superadmin</option>
                    <option value="editor">editor</option>
                    <option value="bk_viewer">bk_viewer</option>
                  </select>

                  <button
                    type="button"
                    className="btn btn-s"
                    onClick={() => updateAdmin(adm.user_id, { isActive: !adm.is_active })}
                  >
                    {adm.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </div>
              </div>

              {adm.role === 'editor' && (
                <div className="flex flex-wrap gap-2">
                  {ALL_SCOPES.map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      className={`chip ${adm.scopes.includes(sc) ? 'active' : ''}`}
                      onClick={() => toggleScope(adm, sc)}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
