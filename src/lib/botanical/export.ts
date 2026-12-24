import {
  type BotanicalEngine,
  type DrawBackend,
  type PathBuilder,
  type PosterScene,
  type RenderState,
  traceSmoothPath,
} from './engine';
import type { BotanicalColors } from './palettes';

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sanitizeFileSlug(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 24);
  return cleaned || 'chronicles';
}

export function buildBotanicalSvg(
  engine: BotanicalEngine,
  width: number,
  height: number,
  bg: string,
  now: number,
  state: RenderState,
): string {
  const parts: string[] = [];
  const round = (v: number) => Math.round(v * 100) / 100;
  const createPathBuilder = (): PathBuilder & { d: string } => ({
    d: '',
    moveTo(x, y) {
      this.d += `M${round(x)} ${round(y)}`;
    },
    lineTo(x, y) {
      this.d += `L${round(x)} ${round(y)}`;
    },
    quadraticCurveTo(a, b, x, y) {
      this.d += `Q${round(a)} ${round(b)} ${round(x)} ${round(y)}`;
    },
    closePath() {
      this.d += 'Z';
    },
  });

  const backend: DrawBackend = {
    fill: (pts, color) => {
      const pb = createPathBuilder();
      traceSmoothPath(pb, pts, true);
      parts.push(`<path d="${pb.d}" fill="${escapeXml(color)}"/>`);
    },
    stroke: (pts, color, strokeWidth) => {
      const pb = createPathBuilder();
      traceSmoothPath(pb, pts, false);
      parts.push(
        `<path d="${pb.d}" fill="none" stroke="${escapeXml(color)}" stroke-width="${round(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"/>`,
      );
    },
    rect: () => {},
    text: (ch, x, y, size, color) => {
      parts.push(
        `<text x="${round(x)}" y="${round(y)}" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="600" font-size="${round(size)}" fill="${escapeXml(color)}">${escapeXml(ch)}</text>`,
      );
    },
  };

  engine.render(backend, now, state);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}"><rect width="100%" height="100%" fill="${escapeXml(bg)}"/>${parts.join('')}</svg>`;
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

let cachedCrcTable: Uint32Array | null = null;
function getCrcTable(): Uint32Array {
  if (cachedCrcTable) return cachedCrcTable;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  cachedCrcTable = table;
  return table;
}

function crc32(data: Uint8Array): number {
  const table = getCrcTable();
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = table[(c ^ data[i]) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBlob(files: Array<{ name: string; data: Uint8Array }>): Blob {
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const crc = crc32(file.data);
    const size = file.data.length;

    const localHeader = new DataView(new ArrayBuffer(30));
    localHeader.setUint32(0, 0x04034b50, true);
    localHeader.setUint16(4, 20, true);
    localHeader.setUint16(8, 0, true);
    localHeader.setUint16(12, 33, true);
    localHeader.setUint32(14, crc, true);
    localHeader.setUint32(18, size, true);
    localHeader.setUint32(22, size, true);
    localHeader.setUint16(26, nameBytes.length, true);
    parts.push(localHeader.buffer, nameBytes, file.data as unknown as BlobPart);

    const centralHeader = new DataView(new ArrayBuffer(46));
    centralHeader.setUint32(0, 0x02014b50, true);
    centralHeader.setUint16(4, 20, true);
    centralHeader.setUint16(6, 20, true);
    centralHeader.setUint16(14, 33, true);
    centralHeader.setUint32(16, crc, true);
    centralHeader.setUint32(20, size, true);
    centralHeader.setUint32(24, size, true);
    centralHeader.setUint16(28, nameBytes.length, true);
    centralHeader.setUint32(42, offset, true);
    central.push(centralHeader.buffer, nameBytes);

    offset += 30 + nameBytes.length + size;
  }

  const centralSize = central.reduce((sum, chunk) => {
    if (chunk instanceof ArrayBuffer) return sum + chunk.byteLength;
    if (chunk instanceof Uint8Array) return sum + chunk.byteLength;
    return sum;
  }, 0);

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

export function getSupportedVideoMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  return candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? null;
}

export async function exportPosterVideo(options: {
  engine: BotanicalEngine;
  scene: PosterScene;
  bg: string;
  colors: BotanicalColors;
  mimeType: string;
  filenameBase: string;
  onProgress: (status: string) => void;
}): Promise<string> {
  const { engine, scene, bg, colors, mimeType, filenameBase, onProgress } = options;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');

  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14e6 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  onProgress('Merekam video…');
  engine.drawPosterFrame(ctx, scene, 0, bg, colors);
  recorder.start();

  const frameCount = Math.round((scene.periodMs / 1000) * 30);
  const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const t0 = performance.now();

  for (let i = 0; i < frameCount; i++) {
    engine.drawPosterFrame(ctx, scene, (i * 1000) / 30, bg, colors);
    track.requestFrame?.();
    if (i % 15 === 0) onProgress(`Merekam ${Math.round((i / frameCount) * 100)}%`);
    const target = t0 + ((i + 1) * 1000) / 30;
    await wait(Math.max(0, target - performance.now()));
  }

  recorder.stop();
  await stopped;
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  triggerDownload(new Blob(chunks, { type: mimeType.split(';')[0] }), `${filenameBase}.${ext}`);
  return `Tersimpan ${ext.toUpperCase()} · ${frameCount} frame`;
}

export async function exportPosterFramesZip(options: {
  engine: BotanicalEngine;
  scene: PosterScene;
  bg: string;
  colors: BotanicalColors;
  filenameBase: string;
  onProgress: (status: string) => void;
}): Promise<string> {
  const { engine, scene, bg, colors, filenameBase, onProgress } = options;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');

  const frameCount = Math.round((scene.periodMs / 1000) * 30);
  const files: Array<{ name: string; data: Uint8Array }> = [];
  onProgress('Merender frame PNG…');

  for (let i = 0; i < frameCount; i++) {
    engine.drawPosterFrame(ctx, scene, (i * 1000) / 30, bg, colors);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) continue;
    files.push({
      name: `frame_${String(i + 1).padStart(4, '0')}.png`,
      data: new Uint8Array(await blob.arrayBuffer()),
    });
    if (i % 10 === 0) onProgress(`Merender ${Math.round((i / frameCount) * 100)}%`);
  }

  triggerDownload(buildZipBlob(files), `${filenameBase}-frames.zip`);
  return `Tersimpan ${files.length} frame PNG · 30 fps`;
}
