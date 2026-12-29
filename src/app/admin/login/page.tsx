'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      if (!res.ok) {
        setTurnstileReset((n) => n + 1);
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? 'Email atau kata sandi salah. Periksa akun pengurus kamu.');
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setError('Gagal masuk ke panel admin. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="isi" tabIndex={-1} className="flex min-h-[100svh] items-center bg-[var(--kertas)] py-12">
      <div className="wrap w-full max-w-[480px]">
        <Link href="/" className="link-u text-[0.9rem] text-[var(--redam)]">
          Kembali ke Beranda
        </Link>

        <h1 className="mt-6 text-[clamp(2rem,4vw,3rem)]">Masuk panel admin</h1>
        <p className="mt-2 text-[var(--redam)]">
          Khusus Dewan Inti, editor komisi/badan, dan Badan Kehormatan (TI & PDD, PSDO, Kestari) DPM Poltek CWE.
        </p>

        <form className="card-flat mt-8 space-y-5 p-6 md:p-8" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="admin-email" className="mb-2 block text-[0.9rem] font-medium">
              Email pengurus
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-2 block text-[0.9rem] font-medium">
              Kata sandi
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />

          {error && (
            <p role="alert" className="text-[0.9rem] font-medium text-[var(--gagal)]">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn btn-p w-full">
            {loading ? 'Memeriksa sesi...' : 'Masuk'}
          </button>

          <p className="text-[0.84rem] text-[var(--redam)]">
            Lupa kata sandi? Hubungi Ketua Umum atau superadmin cadangan (Wakil Ketua I / II) untuk
            reset sandi melalui panel admin.
          </p>
        </form>
      </div>
    </main>
  );
}
