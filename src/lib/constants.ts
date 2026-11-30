export const PRODI_LIST = [
  'D3 Budidaya Perkebunan',
  'D3 Teknologi Pengolahan Hasil Perkebunan',
  'D3 Manajemen Logistik',
  'D4 Teknologi Produksi Tanaman Perkebunan',
  'D4 Teknologi Rekayasa Perangkat Lunak',
] as const;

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
