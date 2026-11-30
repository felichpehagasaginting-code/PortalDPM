import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Extracts the bucket-relative object path from a Supabase Storage public URL.
 * Returns null if the URL does not belong to the given bucket.
 */
export function extractStoragePath(
  publicUrl: string | null | undefined,
  bucket: string,
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const raw = publicUrl.slice(idx + marker.length).split('?')[0];
  return raw ? decodeURIComponent(raw) : null;
}

export async function removeStorageObjectByUrl(
  adminDb: SupabaseClient,
  bucket: string,
  publicUrl: string | null | undefined,
): Promise<void> {
  const path = extractStoragePath(publicUrl, bucket);
  if (!path) return;
  await adminDb.storage.from(bucket).remove([path]);
}
