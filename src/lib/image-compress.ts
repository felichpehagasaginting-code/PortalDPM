/**
 * Compresses an image File client-side on a canvas before upload so students
 * on 2G/3G plantation connections do not spend heavy bandwidth.
 */
export async function compressImageForUpload(
  file: File,
  maxEdge = 1600,
  quality = 0.78,
): Promise<File> {
  if (!file.type.startsWith('image/')) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/webp', quality);
  });

  if (!blob || blob.size >= file.size) {
    return file;
  }

  const cleanName = file.name.replace(/\.[^.]+$/, '') || 'lampiran';
  return new File([blob], `${cleanName}.webp`, { type: 'image/webp' });
}

const PROGRESSIVE_PASSES: ReadonlyArray<{ maxEdge: number; quality: number }> = [
  { maxEdge: 1600, quality: 0.78 },
  { maxEdge: 1280, quality: 0.65 },
  { maxEdge: 960, quality: 0.52 },
  { maxEdge: 720, quality: 0.42 },
];

/**
 * Progressively compresses an image until it fits safely under Cloudflare D1's
 * 1.5 MB attachment limit, keeping the smallest candidate produced.
 */
export async function compressImageToMaxBytes(
  file: File,
  maxBytes = 1_450_000,
): Promise<File> {
  if (!file.type.startsWith('image/')) {
    return file;
  }

  let best = file;
  for (const pass of PROGRESSIVE_PASSES) {
    const candidate = await compressImageForUpload(file, pass.maxEdge, pass.quality);
    if (candidate.size < best.size) {
      best = candidate;
    }
    if (best.size <= maxBytes) {
      return best;
    }
  }
  return best;
}
