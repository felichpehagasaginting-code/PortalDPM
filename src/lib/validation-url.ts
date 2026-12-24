import { z } from 'zod';

/**
 * Validates external document URLs (e.g. Google Drive share links for PDFs).
 * Blocks javascript:, data:, file:, and insecure http:// links.
 */
export const httpsDocumentUrlSchema = z
  .string()
  .trim()
  .url('Tautan dokumen tidak valid.')
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Tautan dokumen wajib menggunakan https:// (mis. Google Drive DPM).' },
  );

export const optionalHttpsDocumentUrlSchema = z
  .union([httpsDocumentUrlSchema, z.literal(''), z.null(), z.undefined()])
  .transform((v) => (v && v.length > 0 ? v : null));

export const MAX_D1_IMAGE_BYTES = 1_500_000; // 1.5 MB safe under D1 2 MB row cap
export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function validateAttachmentForD1(mimeType: string, sizeBytes: number): {
  ok: true;
} | {
  ok: false;
  error: string;
  status: number;
} {
  if (!ALLOWED_IMAGE_MIMES.includes(mimeType as (typeof ALLOWED_IMAGE_MIMES)[number])) {
    return {
      ok: false,
      error: 'Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.',
      status: 400,
    };
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_D1_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Ukuran foto maksimal 1,5 MB setelah kompresi (batas aman Cloudflare D1).',
      status: 413,
    };
  }
  return { ok: true };
}
