'use client';

import { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { AdminProfile } from '@/types/database';

export function AdminAkunClient({
  profile,
  email,
}: {
  profile: AdminProfile;
  email: string;
}) {
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Gagal mengganti kata sandi.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Kata sandi diperbarui dan sesi di perangkat lain dikeluarkan');
    } catch {
      setError('Koneksi terputus saat mengganti kata sandi. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="card-flat space-y-3 p-6 lg:col-span-5">
        <h2 className="disp text-[1.4rem]">Detail akun aktif</h2>
        <dl className="space-y-2 text-[0.92rem]">
          <div>
            <dt className="text-[0.82rem] text-[var(--redam)]">Nama tampilan</dt>
            <dd className="font-semibold">{profile.display_name}</dd>
          </div>
          <div>
            <dt className="text-[0.82rem] text-[var(--redam)]">Email login</dt>
            <dd>{email}</dd>
          </div>
          <div>
            <dt className="text-[0.82rem] text-[var(--redam)]">Peran</dt>
            <dd className="font-medium">{profile.role}</dd>
          </div>
          {profile.scopes.length > 0 && (
            <div>
              <dt className="text-[0.82rem] text-[var(--redam)]">Cakupan modul</dt>
              <dd>{profile.scopes.join(', ')}</dd>
            </div>
          )}
        </dl>
        <p className="border-t border-[var(--garis)] pt-3 text-[0.85rem] text-[var(--redam)]">
          Setelah mengganti kata sandi, seluruh sesi masuk di perangkat lain otomatis dikeluarkan.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="card-flat space-y-4 p-6 lg:col-span-7">
        <h2 className="disp text-[1.4rem]">Ganti kata sandi</h2>

        <div>
          <label htmlFor="pw-current" className="mb-1.5 block text-[0.9rem] font-medium">
            Kata sandi saat ini
          </label>
          <input
            id="pw-current"
            type="password"
            required
            autoComplete="current-password"
            className="field-input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="pw-new" className="mb-1.5 block text-[0.9rem] font-medium">
            Kata sandi baru (minimal 8 karakter)
          </label>
          <input
            id="pw-new"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="field-input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="pw-confirm" className="mb-1.5 block text-[0.9rem] font-medium">
            Ulangi kata sandi baru
          </label>
          <input
            id="pw-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="field-input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="text-[0.9rem] font-medium text-[var(--gagal)]">
            {error}
          </p>
        )}

        <button type="submit" disabled={saving} className="btn btn-p">
          {saving ? 'Menyimpan...' : 'Simpan kata sandi baru'}
        </button>
      </form>
    </div>
  );
}
