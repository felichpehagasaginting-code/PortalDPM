'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { InfoNote } from '@/components/ui/InfoNote';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { useToast } from '@/components/ui/Toast';
import { compressImageToMaxBytes } from '@/lib/image-compress';
import { ASPIRATION_CATEGORIES } from '@/lib/constants';
import { MAX_D1_IMAGE_BYTES } from '@/lib/validation-url';
import type { AspirationCategory, AspirationTrackingResult } from '@/types/database';

const DRAFT_KEY = 'parlemen-chronicles-aspirasi-draft-v1';
const LEGACY_DRAFT_KEY = 'parlemen-aksara-aspirasi-draft-v1';
const RECENT_TICKETS_KEY = 'parlemen-chronicles-recent-tickets-v1';
const LEGACY_RECENT_TICKETS_KEY = 'parlemen-aksara-recent-tickets-v1';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface LocalDraft {
  category: AspirationCategory;
  nim: string;
  description: string;
  isAnonymous: boolean;
  contact: string;
  updatedAt: string;
}

interface RecentTicket {
  code: string;
  createdAt: string;
}

function readRecentTickets(): RecentTicket[] {
  try {
    const raw =
      window.localStorage.getItem(RECENT_TICKETS_KEY) ??
      window.localStorage.getItem(LEGACY_RECENT_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentTicket =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as RecentTicket).code === 'string' &&
              typeof (item as RecentTicket).createdAt === 'string',
          ),
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

const TIMELINE_STEPS: Array<{
  key: AspirationTrackingResult['status'];
  label: string;
  desc: string;
}> = [
  {
    key: 'diterima',
    label: 'Diterima',
    desc: 'Laporan masuk ke sistem dan kode tiket diterbitkan.',
  },
  {
    key: 'diverifikasi',
    label: 'Diverifikasi (target ≤ 48 jam)',
    desc: 'Komisi III memeriksa kelengkapan laporan tanpa membuka identitas ke pihak terlapor.',
  },
  {
    key: 'diproses',
    label: 'Diproses',
    desc: 'Komisi atau Dewan Inti menindaklanjuti ke unit kampus, pengelola asrama, atau mitra PKL.',
  },
  {
    key: 'selesai',
    label: 'Selesai',
    desc: 'Tindak lanjut selesai dan catatan penyelesaian dicantumkan.',
  },
];

function formatTimeId(iso: string | null): string {
  if (!iso) return 'Menunggu';
  return new Date(iso).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function AspirasiPortal({
  initialTicketCode,
  initialTicketResult = null,
  initialTrackError = '',
}: {
  initialTicketCode?: string;
  initialTicketResult?: AspirationTrackingResult | null;
  initialTrackError?: string;
}) {
  const { showToast } = useToast();

  // Form states
  const [category, setCategory] = useState<AspirationCategory>('praktikum');
  const [nim, setNim] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [contact, setContact] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentNote, setAttachmentNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [nimTouched, setNimTouched] = useState(false);
  const [descriptionTouched, setDescriptionTouched] = useState(false);
  const [recentTickets, setRecentTickets] = useState<RecentTicket[]>([]);
  const [createdTicket, setCreatedTicket] = useState<{
    ticketCode: string;
    slaDeadlineAt: string;
  } | null>(null);

  const nimInputRef = useRef<HTMLInputElement>(null);
  const descriptionInputRef = useRef<HTMLTextAreaElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  const nimValid = /^\d{9}$/.test(nim.trim());
  const descriptionLength = description.trim().length;
  const descriptionValid = descriptionLength >= 20;
  const formDirty = Boolean(nim || description || contact || attachment);

  // Offline & localStorage draft states
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot,
  );
  const hasSavedDraft = Boolean(!createdTicket && (nim || description || contact));

  // Tracker states
  const [trackCode, setTrackCode] = useState(initialTicketCode ?? '');
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState(initialTrackError);
  const [ticketResult, setTicketResult] = useState<AspirationTrackingResult | null>(
    initialTicketResult,
  );
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  const [draftHydrated, setDraftHydrated] = useState(false);

  const rememberTicket = useCallback((code: string) => {
    setRecentTickets((prev) => {
      const next = [
        { code, createdAt: new Date().toISOString() },
        ...prev.filter((ticket) => ticket.code !== code),
      ].slice(0, 5);
      try {
        window.localStorage.setItem(RECENT_TICKETS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setRecentTickets(readRecentTickets());
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!initialTicketResult) return;
    const code = initialTicketResult.ticket_code;
    queueMicrotask(() => rememberTicket(code));
  }, [initialTicketResult, rememberTicket]);

  useEffect(() => {
    if (formError) {
      formErrorRef.current?.focus();
    }
  }, [formError]);

  // Hydrate saved draft once after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw =
          window.localStorage.getItem(DRAFT_KEY) ??
          window.localStorage.getItem(LEGACY_DRAFT_KEY);
        if (!raw) return;
        const draft = JSON.parse(raw) as Partial<LocalDraft>;
        if (draft.description || draft.nim || draft.contact) {
          if (draft.category) setCategory(draft.category);
          if (draft.nim) setNim(draft.nim);
          if (draft.description) setDescription(draft.description);
          if (typeof draft.isAnonymous === 'boolean') setIsAnonymous(draft.isAnonymous);
          if (draft.contact) setContact(draft.contact);
        }
      } catch {
        // Ignore storage read error
      } finally {
        setDraftHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save draft to localStorage
  useEffect(() => {
    if (!draftHydrated || createdTicket) return;
    if (!nim && !description && !contact) {
      try {
        window.localStorage.removeItem(DRAFT_KEY);
        window.localStorage.removeItem(LEGACY_DRAFT_KEY);
      } catch {
        // Ignore
      }
      return;
    }

    const payload: LocalDraft = {
      category,
      nim,
      description,
      isAnonymous,
      contact,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [draftHydrated, category, nim, description, isAnonymous, contact, createdTicket]);

  const runTrackLookup = useCallback(async (codeToLookup: string) => {
    const cleaned = codeToLookup.trim().toUpperCase();
    if (!cleaned) {
      setTrackError('Masukkan kode tiket, misalnya ASP-2026-0001.');
      return;
    }
    setTracking(true);
    setTrackError('');
    setTicketResult(null);

    try {
      const res = await fetch(
        `/api/aspirations/track?code=${encodeURIComponent(cleaned)}`,
      );
      const data = (await res.json()) as {
        ticket?: AspirationTrackingResult;
        error?: string;
      };
      if (!res.ok || !data.ticket) {
        setTrackError(data.error ?? 'Tiket tidak ditemukan.');
        return;
      }
      setTicketResult(data.ticket);
      rememberTicket(data.ticket.ticket_code);
    } catch {
      setTrackError('Gagal memeriksa status tiket. Periksa koneksi jaringan kamu.');
    } finally {
      setTracking(false);
    }
  }, [rememberTicket]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFormError('');
    if (!file) {
      setAttachment(null);
      setAttachmentNote('');
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFormError('Format foto harus JPG, PNG, atau WebP. Pilih file dengan format itu.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError('Ukuran foto terlalu besar (maksimal 5 MB). Pilih foto lain.');
      e.target.value = '';
      return;
    }

    try {
      const compressed = await compressImageToMaxBytes(file, 1_450_000);
      if (compressed.size > MAX_D1_IMAGE_BYTES) {
        setAttachment(null);
        setAttachmentNote('');
        setFormError(
          'Foto tetap melebihi 1,5 MB setelah kompresi. Potong gambar atau pilih foto lain yang lebih ringan.',
        );
        e.target.value = '';
        return;
      }
      setAttachment(compressed);
      const kb = Math.max(1, Math.round(compressed.size / 1024));
      setAttachmentNote(`Siap dikirim (${kb} KB setelah kompresi di perangkat).`);
    } catch {
      if (file.size > MAX_D1_IMAGE_BYTES) {
        setAttachment(null);
        setAttachmentNote('');
        setFormError(
          'Kompresi di browser tidak tersedia dan ukuran foto melebihi 1,5 MB. Pilih foto ≤ 1,5 MB.',
        );
        e.target.value = '';
        return;
      }
      setAttachment(file);
      setAttachmentNote(`Siap dikirim (${Math.round(file.size / 1024)} KB).`);
    }
  }

  function validateForm(): boolean {
    if (!nimValid) {
      setNimTouched(true);
      setFormError(
        'NIM wajib tepat 9 digit angka. Periksa angka pada kartu mahasiswamu, lalu coba lagi.',
      );
      nimInputRef.current?.focus();
      return false;
    }

    if (!descriptionValid) {
      setDescriptionTouched(true);
      setFormError(
        'Uraian masalah minimal 20 karakter. Tambahkan lokasi, kronologi, dan dampaknya agar Komisi III bisa menindaklanjuti.',
      );
      descriptionInputRef.current?.focus();
      return false;
    }

    return true;
  }

  async function submitAspiration() {
    setFormError('');
    if (!isOnline) {
      setFormError(
        'Perangkat sedang luring. Draf sudah tersimpan di perangkat dan bisa dikirim saat sinyal kembali.',
      );
      return;
    }

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set('category', category);
      fd.set('nim', nim);
      fd.set('description', description);
      fd.set('isAnonymous', String(isAnonymous));
      fd.set('contact', contact);
      if (attachment) {
        fd.set('attachment', attachment);
      }
      if (turnstileToken) {
        fd.set('turnstileToken', turnstileToken);
      }

      const res = await fetch('/api/aspirations', {
        method: 'POST',
        body: fd,
      });

      const payload = (await res.json()) as {
        ticketCode?: string;
        slaDeadlineAt?: string;
        error?: string;
      };

      if (!res.ok || !payload.ticketCode) {
        setTurnstileReset((n) => n + 1);
        setFormError(payload.error ?? 'Gagal mengirim aspirasi.');
        return;
      }

      try {
        window.localStorage.removeItem(DRAFT_KEY);
        window.localStorage.removeItem(LEGACY_DRAFT_KEY);
      } catch {
        // Ignore
      }
      setCreatedTicket({
        ticketCode: payload.ticketCode,
        slaDeadlineAt: payload.slaDeadlineAt ?? '',
      });
      rememberTicket(payload.ticketCode);
      setTrackCode(payload.ticketCode);
      setNim('');
      setDescription('');
      setContact('');
      setAttachment(null);
      setAttachmentNote('');
      setTurnstileReset((n) => n + 1);
      showToast('Aspirasi terkirim');
    } catch {
      setFormError(
        'Gagal mengirim karena koneksi terputus. Draf kamu tetap tersimpan di perangkat.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAspiration();
  }

  function clearDraft() {
    if (
      formDirty &&
      !window.confirm('Kosongkan formulir dan hapus draf yang tersimpan di perangkat ini?')
    ) {
      return;
    }

    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
    setCategory('praktikum');
    setIsAnonymous(true);
    setNim('');
    setDescription('');
    setContact('');
    setAttachment(null);
    setAttachmentNote('');
    setNimTouched(false);
    setDescriptionTouched(false);
    setFormError('');
    showToast('Formulir dan draf dihapus');
  }

  async function copyTicketCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Kode tiket disalin');
    } catch {
      showToast('Salin kode secara manual: ' + code);
    }
  }

  const currentStageIndex = ticketResult
    ? TIMELINE_STEPS.findIndex((s) => s.key === ticketResult.status)
    : -1;

  return (
    <div className="mt-10 space-y-14">
      {/* 1. Kotak jaminan kerahasiaan */}
      <section
        aria-label="Jaminan kerahasiaan pelapor"
        className="rounded-[12px] border border-[var(--tinta)] bg-[var(--lembar)] p-6 md:p-8"
      >
        <h2 className="disp text-[1.45rem]">Jaminan kerahasiaan pelapor</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.95rem] text-[var(--redam)]">
          <li>
            NIM hanya dipakai untuk memverifikasi status mahasiswa aktif dan disimpan dalam bentuk
            hash searah pada data tiket.
          </li>
          <li>
            Jika memilih kirim anonim, identitas asli dienkripsi terpisah dan hanya dapat diakses
            oleh Dewan Inti dan Komisi III dengan pencatatan audit log permanen.
          </li>
          <li>Identitas pelapor tidak pernah dibuka kepada pihak terlapor dalam kondisi apa pun.</li>
        </ul>
      </section>

      <InfoNote title="Cara kerja aspirasi, dari kirim sampai selesai">
        <p>
          Setelah dikirim, laporan mendapat kode tiket dan masuk verifikasi Komisi III dengan target
          2×24 jam. Status berubah menjadi Diverifikasi, Diproses, lalu Selesai.
        </p>
        <p>
          Identitasmu tidak dibuka ke pihak terlapor. Kamu bisa melacak status kapan saja dengan kode
          tiket, tanpa login.{' '}
          <Link href="/bantuan#aspirasi" className="link-u">
            Baca panduan lengkap
          </Link>
          .
        </p>
      </InfoNote>

      {/* Pita offline / draf belum terkirim */}
      {(!isOnline || (hasSavedDraft && !createdTicket)) && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-[var(--buah)] p-5 text-[var(--tinta)]"
        >
          <p className="font-medium">
            {!isOnline
              ? 'Kamu sedang luring. Draf tersimpan di perangkat dan bisa dikirim saat sinyal kembali.'
              : 'Draf belum terkirim tersimpan di perangkat ini.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {isOnline && hasSavedDraft && (
              <button
                type="button"
                disabled={submitting}
                className="btn btn-p"
                onClick={submitAspiration}
              >
                Kirim draf
              </button>
            )}
            {hasSavedDraft && (
              <button type="button" className="btn btn-s" onClick={clearDraft}>
                Hapus draf
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Form Aspirasi (1 kolom) atau Layar Konfirmasi */}
      <section aria-label="Formulir penyampaian aspirasi">
        {createdTicket ? (
          <div role="status" aria-live="polite" className="card-flat p-6 md:p-10">
            <p className="text-[0.9rem] font-semibold text-[var(--lulus)]">
              Aspirasi berhasil diterima
            </p>
            <h2 className="disp tabular mt-2 text-[clamp(2rem,5vw,3.5rem)]">
              {createdTicket.ticketCode}
            </h2>
            <p className="mt-3 max-w-[54ch] text-[var(--redam)]">
              Simpan kode tiket ini untuk melacak progres tindak lanjut tanpa perlu login. Target
              respon awal maksimal 2×24 jam ({formatTimeId(createdTicket.slaDeadlineAt)}).
            </p>

            <div className="mt-6 border-t border-[var(--garis)] pt-4">
              <p className="text-[0.9rem] font-semibold">Yang terjadi setelah ini</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[0.92rem] text-[var(--redam)]">
                <li>Komisi III memverifikasi laporan tanpa membuka identitas ke pihak terlapor.</li>
                <li>Status diperbarui di halaman pelacakan sesuai kode tiket.</li>
                <li>Catatan penyelesaian ditampilkan terbuka saat tiket selesai.</li>
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-p"
                onClick={() => copyTicketCode(createdTicket.ticketCode)}
              >
                Salin kode
              </button>
              <button
                type="button"
                className="btn btn-s"
                onClick={() => {
                  setCreatedTicket(null);
                  runTrackLookup(createdTicket.ticketCode);
                }}
              >
                Lacak tiket ini
              </button>
              <Link href="/bantuan#aspirasi" className="btn btn-s">
                Baca panduan
              </Link>
            </div>
          </div>
        ) : (
          <form
            className="card-flat space-y-6 p-6 md:p-8"
            onSubmit={handleFormSubmit}
            noValidate
          >
            <div>
              <p className="mb-2.5 text-[0.95rem] font-medium">Kategori masalah</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Kategori aspirasi">
                {ASPIRATION_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    className={`chip ${category === cat.value ? 'active' : ''}`}
                    aria-pressed={category === cat.value}
                    onClick={() => setCategory(cat.value)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="asp-nim" className="mb-2 block text-[0.95rem] font-medium">
                NIM mahasiswa aktif (9 digit)
              </label>
              <input
                ref={nimInputRef}
                id="asp-nim"
                name="nim"
                type="text"
                inputMode="numeric"
                maxLength={9}
                required
                autoComplete="off"
                spellCheck={false}
                placeholder="Contoh: 202515001"
                className="field-input"
                aria-invalid={nimTouched && !nimValid}
                aria-describedby="asp-nim-help"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                onBlur={() => setNimTouched(true)}
              />
              <p
                id="asp-nim-help"
                className={`mt-1.5 text-[0.82rem] ${
                  nimTouched && !nimValid ? 'text-[var(--gagal)]' : 'text-[var(--redam)]'
                }`}
              >
                {nimTouched && !nimValid
                  ? `NIM wajib tepat 9 digit angka (${nim.trim().length}/9).`
                  : '9 digit angka pada kartu mahasiswa. NIM hanya dipakai untuk verifikasi.'}
              </p>
            </div>

            <div>
              <label htmlFor="asp-desc" className="mb-2 block text-[0.95rem] font-medium">
                Uraian masalah atau usulan
              </label>
              <textarea
                ref={descriptionInputRef}
                id="asp-desc"
                name="description"
                required
                maxLength={4000}
                placeholder="Ceritakan kronologi, lokasi (asrama, lab, atau unit PKL), dan dampak yang terjadi…"
                className="field-textarea"
                aria-invalid={descriptionTouched && !descriptionValid}
                aria-describedby="asp-desc-help"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => setDescriptionTouched(true)}
              />
              <p
                id="asp-desc-help"
                className={`tabular mt-1.5 text-[0.82rem] ${
                  descriptionTouched && !descriptionValid
                    ? 'text-[var(--gagal)]'
                    : 'text-[var(--redam)]'
                }`}
              >
                {descriptionTouched && !descriptionValid
                  ? `Minimal 20 karakter (${descriptionLength}/20). Jelaskan lokasi dan dampaknya.`
                  : `${descriptionLength} / 4000 karakter · minimal 20`}
              </p>
            </div>

            <div>
              <label htmlFor="asp-photo" className="mb-2 block text-[0.95rem] font-medium">
                Lampiran foto pendukung (opsional, maks 5 MB — otomatis dikompres ≤ 1,5 MB)
              </label>
              <input
                id="asp-photo"
                name="attachment"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="block w-full text-[0.9rem] file:mr-4 file:min-h-[44px] file:rounded-[6px] file:border file:border-[var(--tinta)] file:bg-transparent file:px-4 file:font-semibold file:text-[var(--tinta)]"
                onChange={handleFileChange}
              />
              {attachmentNote && (
                <p aria-live="polite" className="mt-1.5 text-[0.85rem] text-[var(--lulus)]">
                  {attachmentNote}
                </p>
              )}
            </div>

            <div>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  name="isAnonymous"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-5 w-5 accent-[var(--pelepah)]"
                />
                <span className="text-[0.95rem] font-medium">
                  Sembunyikan identitas saya (kirim sebagai anonim terverifikasi)
                </span>
              </label>
            </div>

            <TurnstileWidget onToken={setTurnstileToken} resetSignal={turnstileReset} />

            <div>
              <label htmlFor="asp-contact" className="mb-2 block text-[0.95rem] font-medium">
                Kontak untuk tindak lanjut (opsional — WhatsApp atau email)
              </label>
              <input
                id="asp-contact"
                name="contact"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="Hanya disimpan terenkripsi jika Komisi III perlu klarifikasi"
                className="field-input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>

            {formError && (
              <p
                ref={formErrorRef}
                role="alert"
                tabIndex={-1}
                className="text-[0.92rem] font-medium text-[var(--gagal)]"
              >
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={submitting} className="btn btn-p">
                {submitting ? 'Mengirim aspirasi…' : 'Kirim aspirasi'}
              </button>
              <button
                type="button"
                className="btn btn-s"
                onClick={clearDraft}
                disabled={!formDirty || submitting}
              >
                Kosongkan formulir
              </button>
            </div>
            <p className="text-[0.85rem] text-[var(--redam)]">
              Draf tersimpan otomatis di perangkat. Butuh penjelasan?{' '}
              <Link href="/bantuan#aspirasi" className="underline underline-offset-2">
                Baca cara kerja aspirasi
              </Link>
              .
            </p>
          </form>
        )}
      </section>

      {/* 3. Pelacak tiket publik */}
      <section id="lacak" className="border-t border-[var(--tinta)] pt-12">
        <div className="grid gap-8 md:grid-cols-[5fr_7fr] md:gap-16">
          <div>
            <h2 className="text-[clamp(1.8rem,3.6vw,2.8rem)]">Lacak status tiket</h2>
            <p className="mt-3 max-w-[42ch] text-[var(--redam)]">
              Masukkan kode tiket yang diterima setelah mengirim aspirasi. Tidak perlu login.
            </p>
          </div>

          <div>
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                runTrackLookup(trackCode);
              }}
            >
              <input
                aria-label="Kode tiket aspirasi"
                aria-describedby="track-help"
                name="trackCode"
                className="field-input flex-1"
                placeholder="ASP-2026-0001"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={13}
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
              />
              <button type="submit" disabled={tracking} className="btn btn-p shrink-0">
                {tracking ? 'Mencari…' : 'Lacak tiket'}
              </button>
            </form>
            <p id="track-help" className="mt-2 text-[0.82rem] text-[var(--redam)]">
              Format kode: ASP-20XX-XXXX. Huruf besar dan kecil sama-sama bisa.
            </p>

            {recentTickets.length > 0 && !ticketResult && (
              <div className="mt-5">
                <p className="text-[0.85rem] font-medium text-[var(--redam)]">
                  Tiket terakhir dari perangkat ini
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {recentTickets.map((ticket) => (
                    <button
                      key={ticket.code}
                      type="button"
                      className="chip tabular"
                      onClick={() => {
                        setTrackCode(ticket.code);
                        runTrackLookup(ticket.code);
                      }}
                    >
                      {ticket.code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div aria-live="polite" aria-atomic="true">
              {trackError && (
                <p role="alert" className="mt-3 text-[0.92rem] font-medium text-[var(--gagal)]">
                  {trackError}
                </p>
              )}

              {ticketResult && (
                <div className="card-flat mt-6 p-6 md:p-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--garis)] pb-4">
                    <div>
                      <span className="text-[0.85rem] text-[var(--redam)]">Kode tiket</span>
                      <h3 className="disp tabular text-[1.6rem]">{ticketResult.ticket_code}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="tabular text-[0.875rem] text-[var(--redam)]">
                        Batas respon awal: {formatTimeId(ticketResult.sla_deadline_at)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-s"
                        onClick={() => copyTicketCode(ticketResult.ticket_code)}
                      >
                        Salin kode
                      </button>
                    </div>
                  </div>

                {/* Garis waktu vertikal 4 status */}
                <ol className="relative mt-6 list-none space-y-6 pl-7">
                  <span
                    className="absolute bottom-2 left-[4px] top-2 w-[2px] bg-[var(--garis)]"
                    aria-hidden="true"
                  />
                  {TIMELINE_STEPS.map((step, idx) => {
                    const reached = idx <= currentStageIndex;
                    const timestamp =
                      step.key === 'diterima'
                        ? ticketResult.created_at
                        : step.key === 'diverifikasi'
                          ? ticketResult.verified_at
                          : step.key === 'diproses'
                            ? ticketResult.in_progress_at
                            : ticketResult.resolved_at;

                    return (
                      <li key={step.key} className="relative">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-7 top-1.5 h-[10px] w-[10px] rounded-full ${
                            reached ? 'bg-[var(--pelepah)]' : 'bg-[var(--garis)]'
                          }`}
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className={`font-semibold ${reached ? '' : 'text-[var(--redam)]'}`}>
                            {step.label}
                          </p>
                          <span className="tabular text-[0.82rem] text-[var(--redam)]">
                            {timestamp ? formatTimeId(timestamp) : reached ? 'Aktif' : 'Menunggu'}
                          </span>
                        </div>
                        <p className="mt-1 text-[0.9rem] text-[var(--redam)]">{step.desc}</p>
                      </li>
                    );
                  })}
                </ol>

                {ticketResult.resolution_note && (
                  <div className="mt-6 border-t border-[var(--garis)] pt-4">
                    <p className="text-[0.85rem] font-semibold text-[var(--redam)]">
                      Catatan tindak lanjut
                    </p>
                    <p className="mt-1">{ticketResult.resolution_note}</p>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
