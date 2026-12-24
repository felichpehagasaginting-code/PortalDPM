import { and, eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { hashNim, normalizeNim } from '@/lib/crypto';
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
      error:
        parsed.error.issues[0]?.message ??
        'NIM tidak valid. Periksa 9 digit NIM di kartu mahasiswamu.',
    };
  }

  const normalized = parsed.data;
  const nimHash = hashNim(normalized);

  const db = await getDb();
  if (!db) {
    return {
      valid: false,
      error: 'Layanan verifikasi NIM belum terhubung ke database D1.',
    };
  }

  const settingRows = await db
    .select({ valueJson: schema.siteSettings.valueJson })
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, 'portal_meta'))
    .limit(1);

  let strictWhitelist = true;
  if (settingRows.length > 0) {
    try {
      const parsedMeta = JSON.parse(settingRows[0].valueJson) as Record<string, unknown>;
      strictWhitelist = Boolean(parsedMeta.strict_nim_whitelist ?? true);
    } catch {
      strictWhitelist = true;
    }
  }

  if (strictWhitelist) {
    const studentRows = await db
      .select({ nimHash: schema.activeStudents.nimHash })
      .from(schema.activeStudents)
      .where(
        and(eq(schema.activeStudents.nimHash, nimHash), eq(schema.activeStudents.isActive, true)),
      )
      .limit(1);

    if (studentRows.length === 0) {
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
