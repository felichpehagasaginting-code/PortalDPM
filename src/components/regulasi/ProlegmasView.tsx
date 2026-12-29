'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { useToast } from '@/components/ui/Toast';
import {
  BILL_STAGE_LABELS,
  PRODI_LIST,
  getDaysRemaining,
  isConsultationOpen,
} from '@/lib/constants';
import type { Bill } from '@/types/database';

const PROLEGMAS_DRAFT_KEY = 'parlemen-chronicles-prolegmas-draft-v1';

interface ProlegmasDraft {
  billId: string;
  nim: string;
  prodi: string;
  articleRef: string;
  feedback: string;
}

export function ProlegmasView({
  bills,
  initialSelectedSlug,
  consultationCounts = {},
}: {
  bills: Bill[];
  initialSelectedSlug?: string;
  consultationCounts?: Record<string, number>;
}) {
  const { showToast } = useToast();
  const openBills = bills.filter((b) =>
    isConsultationOpen(b.stage, b.consult_start, b.consult_end),
  );
  const defaultBill =
    openBills.find((b) => b.slug === initialSelectedSlug) ?? openBills[0] ?? null;

  const [selectedBillId, setSelectedBillId] = useState(defaultBill?.id ?? '');
  const [nim, setNim] = useState('');
  const [prodi, setProdi] = useState<string>(PRODI_LIST[0]);
  const [articleRef, setArticleRef] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(PROLEGMAS_DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw) as Partial<ProlegmasDraft>;
          if (draft.billId && openBills.some((b) => b.id === draft.billId)) {
            setSelectedBillId(draft.billId);
          }
          if (draft.nim) setNim(draft.nim);
          if (draft.prodi) setProdi(draft.prodi);
          if (draft.articleRef) setArticleRef(draft.articleRef);
          if (draft.feedback) setFeedback(draft.feedback);
        }
      } catch {
        // Ignore storage read errors
      } finally {
        setDraftHydrated(true);
      }
    });
    return () => {
      active = false;
    };
    // Hydrate once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draftHydrated) return;
    if (!nim && !articleRef && !feedback) {
      try {
        window.localStorage.removeItem(PROLEGMAS_DRAFT_KEY);
      } catch {
        // Ignore
      }
      return;
    }
    try {
      const payload: ProlegmasDraft = {
        billId: selectedBillId,
        nim,
        prodi,
        articleRef,
        feedback,
      };
      window.localStorage.setItem(PROLEGMAS_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [draftHydrated, selectedBillId, nim, prodi, articleRef, feedback]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billId: selectedBillId,
          nim,
          prodi,
          articleRef,
          feedback,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTurnstileReset((n) => n + 1);
        setError(payload.error ?? 'Gagal mengirim masukan pasal.');
        return;
      }

      setSubmitted(true);
      setArticleRef('');
      setFeedback('');
      setTurnstileReset((n) => n + 1);
      try {
        window.localStorage.removeItem(PROLEGMAS_DRAFT_KEY);
      } catch {
        // Ignore
      }
      showToast('Masukan pasal terkirim');
    } catch {
      setError('Koneksi terputus saat mengirim masukan. Draf tetap tersimpan di perangkat ini.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-10 space-y-12">
      <section aria-label="Daftar rancangan undang-undang prioritas">
        {bills.length === 0 ? (
          <div className="card-flat p-6">
            <p>Belum ada daftar RUU PROLEGMAS yang ditetapkan.</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {bills.map((bill) => {
              const isOpen = isConsultationOpen(bill.stage, bill.consult_start, bill.consult_end);
              const daysLeft = getDaysRemaining(bill.consult_end);

              return (
                <article key={bill.id} className="card-flat p-6 md:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="tabular text-[0.875rem] font-semibold text-[var(--redam)]">
                      Tahap {bill.stage} dari 5 — {BILL_STAGE_LABELS[bill.stage]}
                      {(consultationCounts[bill.id] ?? 0) > 0
                        ? ` (${consultationCounts[bill.id]} masukan uji publik)`
                        : ''}
                    </span>
                    {isOpen && (
                      <span className="rounded-[6px] bg-[var(--buah)] px-3 py-1 text-[0.85rem] font-semibold text-[var(--tinta)]">
                        Uji publik aktif, sisa {daysLeft} hari
                      </span>
                    )}
                    {bill.stage === 5 && (
                      <span className="text-[0.875rem] font-semibold text-[var(--lulus)]">
                        Disahkan{bill.enacted_at ? ` (${bill.enacted_at})` : ''}
                      </span>
                    )}
                  </div>

                  <h2 className="disp mt-3 text-[1.6rem] leading-[1.15]">{bill.title}</h2>
                  {bill.summary && (
                    <p className="mt-2 max-w-[62ch] text-[var(--redam)]">{bill.summary}</p>
                  )}

                  {/* Progress bar 5 stages */}
                  <div className="mt-5 grid grid-cols-5 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((st) => (
                      <div
                        key={st}
                        className={`h-2 rounded-[2px] ${
                          st <= bill.stage ? 'bg-[var(--pelepah)]' : 'bg-[var(--garis)]'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    {bill.academic_paper_url && (
                      <a
                        href={bill.academic_paper_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-s"
                      >
                        Unduh Naskah Akademik
                      </a>
                    )}
                    {bill.draft_url && (
                      <a
                        href={bill.draft_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-s"
                      >
                        Unduh Draf RUU
                      </a>
                    )}
                    {bill.resulting_regulation_id && (
                      <Link
                        href={`/regulasi/${bill.resulting_regulation_id}`}
                        className="btn btn-p"
                      >
                        Lihat peraturan di JDIH
                      </Link>
                    )}
                    {isOpen && (
                      <a
                        href="#uji-publik"
                        onClick={() => setSelectedBillId(bill.id)}
                        className="btn btn-a"
                      >
                        Kirim masukan pasal
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Form Uji Publik (hanya muncul jika ada RUU yang terbuka) */}
      <section id="uji-publik" className="border-t border-[var(--tinta)] pt-10">
        <div className="grid gap-8 md:grid-cols-[5fr_7fr] md:gap-16">
          <div>
            <h2 className="text-[clamp(1.8rem,3.6vw,2.8rem)]">Uji publik rancangan aturan</h2>
            <p className="mt-3 max-w-[44ch] text-[var(--redam)]">
              Mahasiswa dapat mengirim usulan redaksi per pasal selama 7 hari kalender sebelum RUU
              dibahas dalam Daftar Inventarisasi Masalah (DIM).
            </p>
          </div>

          <div>
            {openBills.length === 0 ? (
              <div className="card-flat p-6">
                <p>
                  Saat ini tidak ada rancangan undang-undang yang sedang berada pada masa uji publik
                  7 hari.
                </p>
              </div>
            ) : (
              <form className="card-flat space-y-5 p-6 md:p-8" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="bill-select" className="mb-2 block text-[0.9rem] font-medium">
                    Rancangan undang-undang
                  </label>
                  <select
                    id="bill-select"
                    className="field-select"
                    value={selectedBillId}
                    onChange={(e) => setSelectedBillId(e.target.value)}
                    required
                  >
                    {openBills.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="consult-nim" className="mb-2 block text-[0.9rem] font-medium">
                    NIM mahasiswa aktif (9 digit)
                  </label>
                  <input
                    id="consult-nim"
                    name="nim"
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    required
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Contoh: 202515001"
                    className="field-input"
                    aria-invalid={nim.length > 0 && !/^\d{9}$/.test(nim.trim())}
                    aria-describedby="consult-nim-help"
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                  />
                  <p id="consult-nim-help" className="mt-1.5 text-[0.82rem] text-[var(--redam)]">
                    {nim.length > 0 && !/^\d{9}$/.test(nim.trim())
                      ? 'NIM harus tepat 9 digit angka.'
                      : 'NIM hanya dipakai untuk verifikasi mahasiswa aktif dan disimpan dalam bentuk hash.'}
                  </p>
                </div>

                <div>
                  <label htmlFor="consult-prodi" className="mb-2 block text-[0.9rem] font-medium">
                    Program studi
                  </label>
                  <select
                    id="consult-prodi"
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
                  <label htmlFor="consult-article" className="mb-2 block text-[0.9rem] font-medium">
                    Nomor pasal / ayat yang dikomentari
                  </label>
                  <input
                    id="consult-article"
                    name="articleRef"
                    type="text"
                    required
                    placeholder="Contoh: Pasal 12 ayat (2)"
                    className="field-input"
                    value={articleRef}
                    onChange={(e) => setArticleRef(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="consult-feedback"
                    className="mb-2 block text-[0.9rem] font-medium"
                  >
                    Usulan redaksi dan alasan
                  </label>
                  <textarea
                    id="consult-feedback"
                    name="feedback"
                    required
                    maxLength={2500}
                    placeholder="Tuliskan usulan perubahan atau catatan perbaikan pasal…"
                    className="field-textarea"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                  />
                  <p className="tabular mt-1.5 text-[0.82rem] text-[var(--redam)]">
                    {feedback.trim().length} / 2500 karakter · minimal 15
                  </p>
                </div>

                {(nim.trim().length > 0 || articleRef.trim().length > 0 || feedback.trim().length > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--garis)] bg-[var(--kertas)] px-3.5 py-2.5 text-[0.84rem] text-[var(--redam)]">
                    <span>Draf masukan tersimpan otomatis di perangkat ini.</span>
                    <button
                      type="button"
                      className="underline underline-offset-2"
                      onClick={() => {
                        setArticleRef('');
                        setFeedback('');
                        try {
                          window.localStorage.removeItem(PROLEGMAS_DRAFT_KEY);
                        } catch {
                          // Ignore
                        }
                      }}
                    >
                      Kosongkan draf
                    </button>
                  </div>
                )}

                <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />

                {error && (
                  <p role="alert" className="text-[0.9rem] font-medium text-[var(--gagal)]">
                    {error}
                  </p>
                )}

                {submitted && (
                  <p role="status" className="text-[0.9rem] font-medium text-[var(--lulus)]">
                    Masukan pasal kamu sudah tercatat dan diteruskan ke Komisi I untuk pembahasan
                    DIM.
                  </p>
                )}

                <button type="submit" disabled={submitting} className="btn btn-p">
                  {submitting ? 'Mengirim masukan…' : 'Kirim masukan pasal'}
                </button>
                <p className="text-[0.85rem] text-[var(--redam)]">
                  Masukan tercatat atas nama NIM terverifikasi. Butuh penjelasan?{' '}
                  <Link href="/bantuan#prolegmas" className="underline underline-offset-2">
                    Baca alur PROLEGMAS
                  </Link>
                  .
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
