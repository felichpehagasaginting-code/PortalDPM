'use client';

import { useState } from 'react';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { useToast } from '@/components/ui/Toast';
import { PRODI_LIST } from '@/lib/constants';

export function SelegtifForm({ initialRegistered }: { initialRegistered: number }) {
  const { showToast } = useToast();
  const [registeredCount, setRegisteredCount] = useState(initialRegistered);
  const [nim, setNim] = useState('');
  const [fullName, setFullName] = useState('');
  const [prodi, setProdi] = useState<string>(PRODI_LIST[0]);
  const [angkatan, setAngkatan] = useState('2025');
  const [motivation, setMotivation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/selegtif', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nim,
          fullName,
          prodi,
          angkatan,
          motivation,
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTurnstileReset((n) => n + 1);
        setError(data.error ?? 'Gagal mendaftar SELEGTIF CWE.');
        return;
      }
      setDone(true);
      setRegisteredCount((c) => c + 1);
      setNim('');
      setFullName('');
      setMotivation('');
      setTurnstileReset((n) => n + 1);
      showToast('Pendaftaran SELEGTIF CWE diterima');
    } catch {
      setError('Koneksi terputus saat mengirim pendaftaran.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-flat flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <span className="text-[0.85rem] text-[var(--redam)]">Target lulusan lintas 5 prodi</span>
          <p className="disp tabular text-[1.6rem]">{registeredCount} pendaftar / target ≥ 40</p>
        </div>
        <span className="text-[0.88rem] font-medium text-[var(--pelepah)]">
          Pendaftaran terbuka
        </span>
      </div>

      {done ? (
        <div className="card-flat p-6">
          <p className="font-semibold text-[var(--lulus)]">Pendaftaran tercatat.</p>
          <p className="mt-2 text-[var(--redam)]">
            Badan PSDO akan mengumumkan jadwal pembekalan Sekolah Legislatif Vokasi (SELEGTIF CWE)
            melalui daftar agenda di halaman ini.
          </p>
          <button type="button" className="btn btn-s mt-4" onClick={() => setDone(false)}>
            Daftarkan peserta lain
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card-flat space-y-5 p-6 md:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sel-nim" className="mb-1.5 block text-[0.9rem] font-medium">
                NIM aktif (9 digit)
              </label>
              <input
                id="sel-nim"
                name="nim"
                type="text"
                inputMode="numeric"
                maxLength={9}
                required
                autoComplete="off"
                spellCheck={false}
                className="field-input"
                placeholder="202515001"
                aria-invalid={nim.length > 0 && !/^\d{9}$/.test(nim.trim())}
                aria-describedby="sel-nim-help"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
              />
              <p id="sel-nim-help" className="mt-1 text-[0.8rem] text-[var(--redam)]">
                {nim.length > 0 && !/^\d{9}$/.test(nim.trim())
                  ? `Wajib 9 digit angka (${nim.trim().length}/9).`
                  : '9 digit angka pada kartu mahasiswa.'}
              </p>
            </div>

            <div>
              <label htmlFor="sel-angkatan" className="mb-1.5 block text-[0.9rem] font-medium">
                Angkatan
              </label>
              <input
                id="sel-angkatan"
                name="angkatan"
                type="text"
                inputMode="numeric"
                maxLength={4}
                required
                autoComplete="off"
                className="field-input"
                value={angkatan}
                onChange={(e) => setAngkatan(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="sel-name" className="mb-1.5 block text-[0.9rem] font-medium">
              Nama lengkap
            </label>
            <input
              id="sel-name"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              className="field-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="sel-prodi" className="mb-1.5 block text-[0.9rem] font-medium">
              Program studi
            </label>
            <select
              id="sel-prodi"
              name="prodi"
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
            <label htmlFor="sel-motivation" className="mb-1.5 block text-[0.9rem] font-medium">
              Motivasi mengikuti SELEGTIF CWE
            </label>
            <textarea
              id="sel-motivation"
              name="motivation"
              required
              className="field-textarea"
              placeholder="Ceritakan minatmu di bidang legislasi, pengawasan anggaran, atau advokasi mahasiswa…"
              maxLength={1500}
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
            />
            <p className="tabular mt-1 text-[0.82rem] text-[var(--redam)]">
              {motivation.trim().length} / 1500 karakter · minimal 20
            </p>
          </div>

          <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />

          {error && (
            <p role="alert" className="text-[0.9rem] font-medium text-[var(--gagal)]">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn btn-p">
            {submitting ? 'Mengirim pendaftaran...' : 'Daftar SELEGTIF CWE'}
          </button>
        </form>
      )}
    </div>
  );
}
