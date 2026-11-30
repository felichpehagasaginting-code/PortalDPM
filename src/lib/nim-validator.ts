import { hashNim, normalizeNim } from '@/lib/crypto';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { nimSchema } from '@/lib/validation';

export interface NimCheckResult {
  valid: boolean;
  normalizedNim?: string;
  nimHash?: string;
  error?: string;
}

export async function validateActiveStudentNim(rawNim: string): Promise<NimCheckResult> {
  const parsed = nimSchema.safeParse(normalizeNim(rawNim));
  if (!parsed.success) {
    return {
      valid: false,
      error: parsed.error.issues[0]?.message ?? 'NIM tidak valid. Periksa 9 digit NIM di kartu mahasiswamu.',
    };
  }

  const normalized = parsed.data;
  const nimHash = hashNim(normalized);

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return {
      valid: false,
      error: 'Layanan verifikasi NIM belum aktif. Hubungi Badan TI DPM.',
    };
  }

  const { data: setting } = await admin
    .from('site_settings')
    .select('value')
    .eq('key', 'portal_meta')
    .maybeSingle();

  const strictWhitelist = Boolean(
    (setting?.value as Record<string, unknown> | undefined)?.strict_nim_whitelist ?? true,
  );

  if (strictWhitelist) {
    const { data: student } = await admin
      .from('active_students')
      .select('nim_hash, is_active')
      .eq('nim_hash', nimHash)
      .eq('is_active', true)
      .maybeSingle();

    if (!student) {
      return {
        valid: false,
        error:
          'NIM tidak ditemukan di daftar mahasiswa aktif. Periksa 9 digit NIM atau hubungi Komisi III DPM.',
      };
    }
  }

  return {
    valid: true,
    normalizedNim: normalized,
    nimHash,
  };
}
