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
