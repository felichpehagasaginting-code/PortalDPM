import { z } from 'zod';
export { PRODI_LIST } from '@/lib/constants';

export const REGULATION_LEVEL_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'AD/ART',
  2: 'TAP DPM',
  3: 'UU Mahasiswa',
  4: 'Per-DPM',
  5: 'Keputusan Ketua Umum',
};

export const ASPIRATION_CATEGORIES = [
  { value: 'praktikum', label: 'Fasilitas praktikum' },
  { value: 'asrama', label: 'Asrama' },
  { value: 'bpdpks', label: 'Beasiswa BPDPKS' },
  { value: 'pkl', label: 'K3, barak, atau uang saku PKL' },
  { value: 'ormawa', label: 'Kinerja ormawa' },
  { value: 'lainnya', label: 'Lainnya' },
] as const;

export const BILL_STAGE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Perencanaan PROLEGMAS',
  2: 'Naskah Akademik & draf',
  3: 'Uji publik',
  4: 'Pembahasan DIM & paripurna',
  5: 'Disahkan & diundangkan',
};

export const nimSchema = z
  .string()
  .trim()
  .regex(/^\d{9}$/, 'NIM tidak valid. Periksa 9 digit NIM di kartu mahasiswamu.');

export const aspirationCreateSchema = z.object({
  nim: nimSchema,
  category: z.enum(['praktikum', 'asrama', 'bpdpks', 'pkl', 'ormawa', 'lainnya']),
  description: z
    .string()
    .trim()
    .min(20, 'Jelaskan masalah minimal 20 karakter agar komisi dapat menindaklanjuti.')
    .max(4000, 'Deskripsi maksimal 4000 karakter.'),
  isAnonymous: z.boolean().default(true),
  contact: z.string().trim().max(120, 'Kontak maksimal 120 karakter.').optional().or(z.literal('')),
});

export const consultationCreateSchema = z.object({
  billId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{3,80}$/, 'ID rancangan undang-undang tidak valid.'),
  nim: nimSchema,
  prodi: z.string().trim().min(2, 'Pilih program studi kamu.').max(100),
  articleRef: z
    .string()
    .trim()
    .min(1, 'Isi nomor pasal atau bagian yang dikomentari.')
    .max(60, 'Referensi pasal maksimal 60 karakter.'),
  feedback: z
    .string()
    .trim()
    .min(15, 'Usulan redaksi minimal 15 karakter.')
    .max(2500, 'Usulan redaksi maksimal 2500 karakter.'),
});

export const ticketCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^ASP-\d{4}-\d{4}(?:-[A-Z0-9]{3})?$/,
    'Format kode tiket harus seperti ASP-2027-0001-K7M atau ASP-2026-0001.',
  );

export function isConsultationOpen(
  stage: number,
  consultStart: string | null,
  consultEnd: string | null,
  now = new Date(),
): boolean {
  if (stage !== 3 || !consultStart || !consultEnd) return false;
  const start = new Date(consultStart).getTime();
  const end = new Date(consultEnd).getTime();
  const t = now.getTime();
  return t >= start && t <= end;
}

export function getDaysRemaining(endIso: string | null, now = new Date()): number {
  if (!endIso) return 0;
  const diff = new Date(endIso).getTime() - now.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function isMinuteOnTime(meetingDate: string, publishedAt: string): boolean {
  const m = new Date(meetingDate);
  const p = new Date(publishedAt);
  const mDay = Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate());
  const pDay = Date.UTC(p.getUTCFullYear(), p.getUTCMonth(), p.getUTCDate());
  const diffDays = (pDay - mDay) / (1000 * 60 * 60 * 24);
  return diffDays <= 3;
}

export function calculateKpiTotal(scores: {
  gbhpk: number;
  budget: number;
  participation: number;
  admin: number;
}): { total: number; flag: 'lulus' | 'pembinaan' } {
  const total =
    Math.round(
      (scores.gbhpk * 0.25 +
        scores.budget * 0.3 +
        scores.participation * 0.25 +
        scores.admin * 0.2) *
        100,
    ) / 100;
  return {
    total,
    flag: total >= 65 ? 'lulus' : 'pembinaan',
  };
}

export const selegtifRegisterSchema = z.object({
  nim: nimSchema,
  fullName: z.string().trim().min(3, 'Isi nama lengkap minimal 3 karakter.').max(120),
  prodi: z.string().trim().min(2, 'Pilih program studi.').max(100),
  angkatan: z.string().trim().regex(/^\d{4}$/, 'Isi tahun angkatan 4 digit, misalnya 2025.'),
  motivation: z
    .string()
    .trim()
    .min(20, 'Tuliskan motivasi mengikuti SELEGTIF CWE minimal 20 karakter.')
    .max(1500),
});

export function calculateDirectorateResponseRate(
  briefs: Array<{ directorate_status: string }>,
): number | null {
  if (briefs.length === 0) return null;
  const responded = briefs.filter(
    (b) => b.directorate_status === 'dibahas' || b.directorate_status === 'diakomodasi',
  ).length;
  return Math.round((responded / briefs.length) * 100);
}
