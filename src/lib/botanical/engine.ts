import {
  BOTANICAL_FONT_FAMILY,
  type BotanicalColors,
  type MotionPresetId,
  getPresetById,
} from './palettes';

export type Point2D = [number, number];

export interface StemSegment {
  u0: number;
  u1: number;
  layer: 0 | 1;
}

export interface StemThorn {
  u: number;
  s: number;
}

export interface StemElement {
  t: 'stem';
  id: number;
  pts: Point2D[];
  segs: StemSegment[];
  d0: number;
  dur: number;
  w: number;
  thorns: StemThorn[];
}

export interface LeafElement {
  t: 'leaf';
  id: number;
  x: number;
  y: number;
  a: number;
  L: number;
  bend: number;
  layer: 0 | 1;
  d0: number;
}

export interface PodElement {
  t: 'pod';
  id: number;
  x: number;
  y: number;
  a: number;
  L: number;
  layer: 0 | 1;
  d0: number;
}

export interface RoseElement {
  t: 'rose';
  id: number;
  x: number;
  y: number;
  R: number;
  rot: number;
  ph1: number;
  ph2: number;
  layer: 0 | 1;
  d0: number;
}

export type BotanicalElement = StemElement | LeafElement | PodElement | RoseElement;

export interface GardenLetter {
  ch: string;
  id: number;
  birth: number;
  tb: number;
  ws: number;
  wi: number;
  prev: GardenLetter | null;
  els: BotanicalElement[];
  endEls: BotanicalElement[] | null;
  tend?: StemElement[];
  cut?: number | null;
  cutRel?: number | null;
  dead?: number | null;
  tx?: number;
  ty?: number;
  tw?: number;
  line?: number;
  x?: number;
  y?: number;
  lean?: Point2D;
  b?: number;
  d?: number;
}

export interface DrawBackend {
  fill: (pts: Point2D[], color: string) => void;
  stroke: (pts: Point2D[], color: string, width: number) => void;
  rect: (x: number, y: number, w: number, h: number, color: string) => void;
  text: (ch: string, x: number, y: number, size: number, color: string) => void;
}

export interface PerchSpot {
  id: number;
  x: number;
  y: number;
  R: number;
}

export interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  st: 'fly' | 'sit' | 'wander' | 'leave';
  pid: number | null;
  hx: number;
  hy: number;
  ex?: number;
  ey?: number;
  t0: number;
  ph: number;
  sz: number;
  seed: number;
  ang: number;
  open?: number;
}

export interface PlantedPoppy {
  x: number;
  y: number;
  t0: number;
  rot: number;
  ph1: number;
  ph2: number;
}

export interface RenderState {
  letters: GardenLetter[];
  S: number;
  colors: BotanicalColors;
  boil: boolean;
  recoil: number;
  speed?: number;
  wither: number;
  textAll?: boolean;
  face?: boolean;
  perchOn?: boolean;
  warp?: (x: number, y: number, l: GardenLetter) => Point2D;
  rotw?: (e: LeafElement | PodElement | RoseElement) => number;
}

export interface WordParams {
  roseP: number;
  leafy: number;
  dens: number;
  lean: number;
  big: number;
  curvy: number;
  bridgeP: number;
  w: number;
}

export interface PosterScene {
  letters: GardenLetter[];
  S: number;
  periodMs: number;
  preset: MotionPresetId;
}

export function createSeededRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSin(n: number): number {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
}

export function springEase(t: number, k = 7, w = 16): number {
  if (t <= 0) return 0;
  return 1 - Math.exp(-t * k) * Math.cos(t * w);
}

export function easeOutCubic(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 3);
}

function bezierPoints(a: Point2D, b: Point2D, c: Point2D, d: Point2D, n: number): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ]);
  }
  return pts;
}

function samplePointAt(pts: Point2D[], u: number): [Point2D, number] {
  const n = pts.length;
  const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
  return [pts[i], Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0])];
}

function jitterOffset(id: number, frame: number, amp: number): [number, number, number] {
  if (!amp) return [0, 0, 0];
  return [
    (hashSin(id * 1.37 + frame * 7.13) * 2 - 1) * amp,
    (hashSin(id * 2.71 + frame * 3.11) * 2 - 1) * amp,
    (hashSin(id * 5.3 + frame * 1.7) * 2 - 1) * 0.035,
  ];
}

export interface PathBuilder {
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void;
  closePath: () => void;
}

export function traceSmoothPath(builder: PathBuilder, pts: Point2D[], closed: boolean): void {
  const n = pts.length;
  if (n < 2) return;
  const mid = (a: Point2D, b: Point2D): Point2D => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  if (closed) {
    const start = mid(pts[n - 1], pts[0]);
    builder.moveTo(start[0], start[1]);
    for (let i = 0; i < n; i++) {
      const q = mid(pts[i], pts[(i + 1) % n]);
      builder.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]);
    }
    builder.closePath();
  } else {
    builder.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const q = mid(pts[i], pts[i + 1]);
      builder.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]);
    }
    builder.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}

export function createCanvasBackend(ctx: CanvasRenderingContext2D): DrawBackend {
  return {
    fill: (pts, color) => {
      ctx.beginPath();
      traceSmoothPath(ctx, pts, true);
      ctx.fillStyle = color;
      ctx.fill();
    },
    stroke: (pts, color, width) => {
      ctx.beginPath();
      traceSmoothPath(ctx, pts, false);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    },
    rect: (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    },
    text: (ch, x, y, size, color) => {
      ctx.font = `600 ${size}px ${BOTANICAL_FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color;
      ctx.fillText(ch, x, y);
    },
  };
}

function createVine(
  base: Point2D,
  dir: number,
  len: number,
  amp: number,
  waves: number,
  phase: number,
  bend: number,
  n = 40,
): Point2D[] {
  const pts: Point2D[] = [[base[0], base[1]]];
  const step = len / n;
  let x = base[0];
  let y = base[1];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const angle = dir + bend * u + amp * Math.sin(u * Math.PI * waves + phase) * Math.min(1, u * 3);
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    pts.push([x, y]);
  }
  return pts;
}

function addCurl(pts: Point2D[], sign: number, radius: number): Point2D[] {
  const n = pts.length;
  const end = pts[n - 1];
  const angle = Math.atan2(end[1] - pts[n - 2][1], end[0] - pts[n - 2][0]);
  const center: Point2D = [
    end[0] - Math.sin(angle) * sign * radius,
    end[1] + Math.cos(angle) * sign * radius,
  ];
  const startAngle = Math.atan2(end[1] - center[1], end[0] - center[0]);
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const t = startAngle + sign * u * Math.PI * 1.6;
    const rr = radius * (1 - 0.5 * u);
    pts.push([center[0] + Math.cos(t) * rr, center[1] + Math.sin(t) * rr]);
  }
  return pts;
}

function buildWeave(rng: () => number, startLayer: 0 | 1): StemSegment[] {
  const cuts: number[] = [];
  const count = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) cuts.push(0.15 + rng() * 0.7);
  cuts.sort((a, b) => a - b);

  const segs: StemSegment[] = [];
  let u0 = 0;
  let layer: 0 | 1 = startLayer;
  for (const cut of cuts) {
    if (cut <= u0) continue;
    segs.push({ u0, u1: cut, layer });
    if (rng() < 0.3) {
      const gap = 0.02 + rng() * 0.03;
      u0 = Math.min(0.98, cut + gap);
    } else {
      u0 = cut;
    }
    layer = layer === 0 ? 1 : 0;
  }
  segs.push({ u0, u1: 1, layer });
  return segs;
}

function layerAt(segs: StemSegment[], u: number): 0 | 1 {
  for (const seg of segs) {
    if (u >= seg.u0 && u <= seg.u1) return seg.layer;
  }
  return segs[segs.length - 1].layer;
}

function strokeRange(
  backend: DrawBackend,
  pts: Point2D[],
  a: number,
  b: number,
  color: string,
  width: number,
): void {
  const n = pts.length - 1;
  const ia = a * n;
  const ib = b * n;
  const lerp = (t: number): Point2D => {
    const i = Math.min(n - 1, Math.floor(t));
    const f = t - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
  };
  const out: Point2D[] = [lerp(ia)];
  for (let i = Math.floor(ia) + 1; i < ib; i++) out.push(pts[i]);
  out.push(lerp(ib));
  if (out.length >= 2) backend.stroke(out, color, width);
}

export class BotanicalEngine {
  private glyphWidths: Record<string, number> = {};
  private faceAngles: Record<number, Point2D> = {};
  private activeColors: BotanicalColors | null = null;
  private renderNow = 0;
  private measureCtx: CanvasRenderingContext2D;
  private pointer: Point2D | null = null;
  private flyTime = 0;

  perch: PerchSpot[] = [];
  flies: Butterfly[] = [];
  gifts: PlantedPoppy[] = [];

  constructor(measureCtx: CanvasRenderingContext2D) {
    this.measureCtx = measureCtx;
  }

  clearWidthCache(): void {
    this.glyphWidths = {};
  }

  setPointer(x: number | null, y: number | null): void {
    this.pointer = x !== null && y !== null ? [x, y] : null;
  }

  measureChar(ch: string): number {
    if (this.glyphWidths[ch] !== undefined) return this.glyphWidths[ch];
    this.measureCtx.font = `600 100px ${BOTANICAL_FONT_FAMILY}`;
    let width = this.measureCtx.measureText(ch).width / 100;
    if (ch === ' ') width *= 1.4;
    this.glyphWidths[ch] = width;
    return width;
  }

  layoutLetters(
    active: GardenLetter[],
    width: number,
    height: number,
    prevWrapped: boolean,
    options?: { widthRatio?: number; maxScaleRatio?: number; lineHeightRatio?: number },
  ): { S: number; wrapped: boolean; lines: number } {
    const maxW = width * (options?.widthRatio ?? (width < 600 ? 0.8 : 0.82));
    const baseS = height * (options?.maxScaleRatio ?? 0.28);
    const lhRatio = options?.lineHeightRatio ?? 2.1;
    const widths = active.map((l) => this.measureChar(l.ch));

    const words: Array<{ sp?: boolean; idx: number[] }> = [];
    let current: { idx: number[] } | null = null;
    active.forEach((l, i) => {
      if (l.ch === ' ') {
        if (current) {
          words.push(current);
          current = null;
        }
        words.push({ sp: true, idx: [i] });
      } else {
        if (!current) current = { idx: [] };
        current.idx.push(i);
      }
    });
    if (current) words.push(current);

    const lineWidth = (indices: number[], S: number): number => {
      let end = indices.length;
      while (end > 0 && active[indices[end - 1]].ch === ' ') end--;
      let total = 0;
      for (let k = 0; k < end; k++) total += widths[indices[k]];
      return total * S;
    };

    const wrap = (S: number): number[][] => {
      const lines: number[][] = [[]];
      let lw = 0;
      for (const word of words) {
        const ww = word.idx.reduce((sum, i) => sum + widths[i], 0) * S;
        if (!word.sp && lw > 0 && lw + ww > maxW) {
          lines.push([]);
          lw = 0;
        }
        lines[lines.length - 1].push(...word.idx);
        lw += ww;
      }
      return lines;
    };

    let lines: number[][] = [active.map((_, i) => i)];
    const unit = lineWidth(lines[0], 1);
    let S = unit > 0 ? Math.min(baseS, maxW / unit) : baseS;
    const multiWord = words.filter((w) => !w.sp).length > 1;
    let wrapped = multiWord && (S < height * 0.1 || (prevWrapped && S < height * 0.14));

    if (wrapped) {
      let lo = height * 0.03;
      let hi = height * 0.15;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        const testLines = wrap(mid);
        const fits =
          testLines.every((li) => lineWidth(li, mid) <= maxW) &&
          testLines.length * lhRatio * mid <= height * 0.82;
        if (fits) lo = mid;
        else hi = mid;
      }
      S = lo;
      lines = wrap(S);
      if (lines.length < 2) wrapped = false;
    }

    const lineCount = lines.length;
    const lineH = lhRatio * S;
    lines.forEach((indices, lineIdx) => {
      let x = width / 2 - lineWidth(indices, S) / 2;
      const y = height / 2 + (lineIdx - (lineCount - 1) / 2) * lineH + 0.33 * S;
      indices.forEach((i) => {
        const letter = active[i];
        const w = widths[i] * S;
        letter.tx = x + w / 2;
        letter.ty = y;
        letter.tw = w;
        letter.line = lineIdx;
        x += w;
      });
    });

    return { S, wrapped, lines: lineCount };
  }

  private wordParams(ws: number, density: number): WordParams {
    const rng = createSeededRng(ws * 7 + 13);
    return {
      roseP: 0.24 + rng() * 0.22,
      leafy: (0.6 + rng() * 0.8) * density,
      dens: density,
      lean: (rng() - 0.5) * 0.6,
      big: 0.85 + rng() * 0.45,
      curvy: 0.8 + rng() * 0.6,
      bridgeP: Math.min(0.95, (0.45 + rng() * 0.35) * density),
      w: 0.5,
    };
  }

  private grow(
    rng: () => number,
    elements: BotanicalElement[],
    nextId: () => number,
    params: WordParams,
    opts: {
      base?: Point2D;
      pts?: Point2D[];
      dir?: number;
      len?: number;
      d0: number;
      tip?: 'poppy' | 'pod' | 'leaf' | 'curl' | null;
      depth?: number;
      layer0?: 0 | 1;
    },
  ): Point2D[] {
    const tip =
      opts.tip ??
      (rng() < params.roseP
        ? 'poppy'
        : rng() < 0.45
          ? 'pod'
          : rng() < 0.6
            ? 'leaf'
            : 'curl');

    let pts =
      opts.pts ??
      createVine(
        opts.base ?? [0, 0],
        opts.dir ?? -Math.PI / 2,
        opts.len ?? 0.8,
        (0.35 + rng() * 0.45) * params.curvy,
        1 + rng() * 1.6,
        rng() * Math.PI * 2,
        (rng() - 0.5) * 1.2,
        40,
      );

    if (tip === 'curl') {
      pts = addCurl(pts, rng() < 0.5 ? -1 : 1, 0.05 + rng() * 0.05);
    }

    const segs = buildWeave(rng, opts.layer0 ?? (rng() < 0.5 ? 0 : 1));
    const dur = Math.max(320, (opts.len ?? 0.8) * 620);
    const thorns: StemThorn[] = [];
    const thornCount = Math.floor(rng() * 2.5);
    for (let i = 0; i < thornCount; i++) {
      thorns.push({ u: 0.15 + rng() * 0.65, s: rng() < 0.5 ? -1 : 1 });
    }
    elements.push({
      t: 'stem',
      id: nextId(),
      pts,
      segs,
      d0: opts.d0,
      dur,
      w: opts.depth ? 0.82 : 1,
      thorns,
    });

    const leafCount = Math.floor(rng() * 2.8 * params.leafy);
    let side = rng() < 0.5 ? -1 : 1;
    for (let i = 0; i < leafCount; i++) {
      const u = 0.25 + rng() * 0.6;
      const [pos, angle] = samplePointAt(pts, u);
      side = -side;
      elements.push({
        t: 'leaf',
        id: nextId(),
        x: pos[0],
        y: pos[1],
        a: angle + side * (0.55 + rng() * 0.5),
        L: (0.14 + rng() * 0.2) * (opts.depth ? 0.8 : 1),
        bend: (rng() - 0.5) * 1.2,
        layer: layerAt(segs, u),
        d0: opts.d0 + dur * u,
      });
    }

    const [tipPos, tipAngle] = samplePointAt(pts, 1);
    const tipDelay = opts.d0 + dur * 0.8;
    const tipLayer = layerAt(segs, 1);

    if (tip === 'poppy') {
      const R = (0.17 + rng() * 0.16) * params.big * (opts.depth ? 0.75 : 1);
      const overGlyph =
        tipPos[1] > -0.78 && tipPos[1] < 0.05 && Math.abs(tipPos[0]) < params.w * 0.5;
      const layer: 0 | 1 = overGlyph ? (rng() < 0.22 ? 1 : 0) : rng() < 0.6 ? 1 : tipLayer;
      elements.push({
        t: 'rose',
        id: nextId(),
        x: tipPos[0],
        y: tipPos[1],
        R,
        rot: (rng() - 0.5) * 1.0,
        ph1: rng() * Math.PI * 2,
        ph2: rng() * Math.PI * 2,
        layer,
        d0: tipDelay,
      });
      if (rng() < 0.1) {
        const offset = tipAngle + (rng() < 0.5 ? 1 : -1) * 1.3;
        elements.push({
          t: 'rose',
          id: nextId(),
          x: tipPos[0] + Math.cos(offset) * R * 1.4,
          y: tipPos[1] + Math.sin(offset) * R * 1.4,
          R: R * (0.6 + rng() * 0.3),
          rot: (rng() - 0.5) * 1.2,
          ph1: rng() * Math.PI * 2,
          ph2: rng() * Math.PI * 2,
          layer,
          d0: tipDelay + 120,
        });
      }
    } else if (tip === 'pod') {
      elements.push({
        t: 'pod',
        id: nextId(),
        x: tipPos[0],
        y: tipPos[1],
        a: tipAngle,
        L: 0.11 + rng() * 0.05,
        layer: tipLayer,
        d0: tipDelay,
      });
    } else if (tip === 'leaf') {
      elements.push({
        t: 'leaf',
        id: nextId(),
        x: tipPos[0],
        y: tipPos[1],
        a: tipAngle + (rng() - 0.5) * 0.3,
        L: 0.16 + rng() * 0.16,
        bend: rng() - 0.5,
        layer: tipLayer,
        d0: tipDelay,
      });
    }

    if (!opts.depth && rng() < 0.3) {
      const u = 0.35 + rng() * 0.35;
      const [pos, angle] = samplePointAt(pts, u);
      this.grow(rng, elements, nextId, params, {
        base: pos,
        dir: angle + (rng() < 0.5 ? -1 : 1) * (0.7 + rng() * 0.4),
        len: (opts.len ?? 0.8) * (0.35 + rng() * 0.2),
        d0: opts.d0 + dur * u,
        depth: 1,
        layer0: layerAt(segs, u),
      });
    }

    return pts;
  }

  generateLetter(letter: GardenLetter, rng: () => number, density = 1): void {
    const seeded = createSeededRng(
      (letter.ws ^ Math.imul(letter.wi + 1, 2654435761)) + Math.floor(rng() * 1e6),
    );
    const params = this.wordParams(letter.ws, density);
    const elements: BotanicalElement[] = [];
    let counter = 0;
    const nextId = () => letter.id * 100 + counter++;
    const w = this.measureChar(letter.ch);
    const inX = () => (seeded() - 0.5) * w * 0.7;
    params.w = w;

    const upCount = 1 + (seeded() < 0.45 * params.dens ? 1 : 0);
    for (let i = 0; i < upCount; i++) {
      this.grow(seeded, elements, nextId, params, {
        base: [inX(), -seeded() * 0.3],
        dir: -Math.PI / 2 + params.lean * 0.5 + (seeded() - 0.5) * 0.7,
        len: 0.6 + seeded() * 0.5,
        d0: 40 + i * 130,
        tip: letter.wi === 0 && i === 0 ? 'poppy' : null,
      });
    }

    if (seeded() < 0.4 * params.dens) {
      this.grow(seeded, elements, nextId, params, {
        base: [inX(), -0.1 - seeded() * 0.35],
        dir: Math.PI / 2 + (seeded() - 0.5) * 0.8,
        len: 0.35 + seeded() * 0.35,
        d0: 160,
      });
    }

    if (letter.prev && seeded() < params.bridgeP) {
      const prevX = -(this.measureChar(letter.prev.ch) + w) / 2;
      const a: Point2D = [inX(), -0.05 - seeded() * 0.55];
      const b: Point2D = [prevX + (seeded() - 0.5) * 0.25, -0.05 - seeded() * 0.55];
      const bulge = (seeded() < 0.55 ? -1 : 1) * (0.4 + seeded() * 0.4);
      const dx = b[0] - a[0];
      let pts = bezierPoints(
        a,
        [a[0] + dx * 0.15, a[1] + bulge],
        [b[0] - dx * 0.15, b[1] + bulge * 0.9],
        b,
        40,
      );
      if (seeded() < 0.45) {
        pts = pts.slice(0, Math.floor(pts.length * (0.7 + seeded() * 0.2)));
      }
      this.grow(seeded, elements, nextId, params, {
        pts,
        len: Math.abs(dx) + Math.abs(bulge),
        d0: 90,
        tip: seeded() < 0.5 ? 'curl' : seeded() < 0.5 ? 'leaf' : 'poppy',
      });
    }

    if (letter.wi === 0) {
      this.grow(seeded, elements, nextId, params, {
        base: [-w * 0.3, -0.15 - seeded() * 0.4],
        dir: Math.PI + (seeded() - 0.5) * 1.2,
        len: 0.45 + seeded() * 0.3,
        d0: 120,
        tip: 'curl',
      });
    }

    letter.els = elements;
    letter.endEls = null;

    const tendrils: BotanicalElement[] = [];
    const trng = createSeededRng(letter.id * 977 + Math.floor(rng() * 1e6));
    this.grow(trng, tendrils, () => letter.id * 100 + 90 + tendrils.length, params, {
      base: [w * 0.25, -0.1 - trng() * 0.45],
      dir: (trng() - 0.5) * 1.4,
      len: 0.45 + trng() * 0.25,
      d0: 0,
      tip: 'curl',
      depth: 1,
    });
    letter.tend = tendrils.filter((e): e is StemElement => e.t === 'stem').slice(0, 1);
  }

  generateEnd(letter: GardenLetter, relMs: number, rng: () => number, density = 1): void {
    const seeded = createSeededRng(letter.ws + letter.wi * 31 + Math.floor(rng() * 1e6));
    const params = this.wordParams(letter.ws, density);
    const elements: BotanicalElement[] = [];
    let counter = 50;
    const nextId = () => letter.id * 100 + counter++;
    const w = this.measureChar(letter.ch);
    const count = 1 + Math.floor(seeded() * 2.5);
    params.w = w;

    for (let i = 0; i < count; i++) {
      const dir = -Math.PI / 2 + 0.6 + (i - (count - 1) / 2) * 0.9 + (seeded() - 0.5) * 0.4;
      this.grow(seeded, elements, nextId, params, {
        base: [(seeded() - 0.2) * w * 0.6, -seeded() * 0.5],
        dir,
        len: 0.4 + seeded() * 0.45,
        d0: relMs + 40 + i * 90,
        depth: 1,
        tip: i === 0 || seeded() < 0.5 ? 'poppy' : 'pod',
      });
    }
    letter.endEls = elements;
  }

  buildWord(
    text: string,
    seed: number,
    options?: { idBase?: number; birthBase?: number; staggerMs?: number; density?: number },
  ): GardenLetter[] {
    const rng = createSeededRng(seed * 7919 + 1);
    const idBase = options?.idBase ?? 9000;
    const birthBase = options?.birthBase ?? 0;
    const staggerMs = options?.staggerMs ?? 0;
    const density = options?.density ?? 1;

    const letters: GardenLetter[] = [];
    let prev: GardenLetter | null = null;
    let uid = 1;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === ' ') {
        const sp: GardenLetter = {
          ch: ' ',
          id: idBase + uid++,
          birth: birthBase + i * staggerMs,
          tb: birthBase + i * staggerMs,
          ws: 0,
          wi: 0,
          prev: null,
          els: [],
          endEls: null,
        };
        letters.push(sp);
        prev = sp;
        continue;
      }

      const sameWord = Boolean(prev && prev.ch !== ' ');
      const letter: GardenLetter = {
        ch,
        id: idBase + uid++,
        birth: birthBase + i * staggerMs,
        tb: birthBase + i * staggerMs,
        ws: sameWord && prev ? prev.ws : Math.floor(rng() * 1e9),
        wi: sameWord && prev ? prev.wi + 1 : 0,
        prev: sameWord ? prev : null,
        els: [],
        endEls: null,
      };
      this.generateLetter(letter, rng, density);
      letters.push(letter);
      prev = letter;
    }

    // Add gentle trailing blooms on the last character so the word looks lush like the reference.
    const last = letters[letters.length - 1];
    if (last && last.ch !== ' ') {
      this.generateEnd(last, 120, rng, density);
    }

    return letters;
  }

  buildPosterScene(text: string, presetId: MotionPresetId, seed: number): PosterScene {
    const preset = getPresetById(presetId);
    const safeText = (text || '').slice(0, 40) || ' ';
    const rng = createSeededRng(seed * 7919 + 1);
    const letters: GardenLetter[] = [];
    let prev: GardenLetter | null = null;
    let uid = 1;

    for (const ch of safeText) {
      if (ch === ' ') {
        const sp: GardenLetter = {
          ch: ' ',
          id: 9000 + uid++,
          birth: 0,
          tb: 0,
          ws: 0,
          wi: 0,
          prev: null,
          els: [],
          endEls: null,
        };
        letters.push(sp);
        prev = sp;
        continue;
      }
      const same = Boolean(prev && prev.ch !== ' ');
      const letter: GardenLetter = {
        ch,
        id: 9000 + uid++,
        birth: 0,
        tb: 0,
        ws: same && prev ? prev.ws : Math.floor(rng() * 1e9),
        wi: same && prev ? prev.wi + 1 : 0,
        prev: same ? prev : null,
        els: [],
        endEls: null,
      };
      this.generateLetter(letter, rng, 1);
      letters.push(letter);
      prev = letter;
    }

    const n = letters.length;
    const step =
      preset.id === 'grow' ? Math.min(110, 3000 / n) : preset.id === 'typed' ? Math.min(85, 3600 / n) : 0;
    const off = preset.id === 'grow' ? 200 : preset.id === 'typed' ? 300 : 0;
    letters.forEach((l, i) => {
      l.b = off + i * step;
    });
    if (preset.id === 'scatter') {
      const srng = createSeededRng(seed * 31 + 5);
      letters.forEach((l) => {
        l.b = 150 + srng() * 2400;
      });
    }

    const wd = Math.min(60, 900 / n);
    letters.forEach((l, i) => {
      l.d = preset.id === 'scatter' ? 4700 + i * 8 : 4200 + (n - 1 - i) * wd;
      const nx = letters[i + 1];
      l.cutRel = null;
      if (preset.id !== 'scatter' && l.ch !== ' ' && nx && nx.ch === ' ') {
        l.cutRel = Math.max(30, (nx.b ?? 0) - (l.b ?? 0));
        this.generateEnd(l, l.cutRel, rng, 1);
      }
    });

    const Z = 1080;
    const res = this.layoutLetters(letters, Z, Z, false, { widthRatio: 0.8 });
    const S = res.S;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;

    const addBound = (l: GardenLetter, x: number, y: number, r = 0) => {
      const X = (l.tx ?? 0) + x * S;
      const Y = (l.ty ?? 0) + y * S;
      const R = r * S;
      x0 = Math.min(x0, X - R);
      x1 = Math.max(x1, X + R);
      y0 = Math.min(y0, Y - R);
      y1 = Math.max(y1, Y + R);
    };

    for (const l of letters) {
      if (l.ch === ' ') continue;
      addBound(l, -(l.tw ?? 0) / S / 2, -0.75);
      addBound(l, (l.tw ?? 0) / S / 2, 0.1);
      for (const e of [...l.els, ...(l.endEls ?? [])]) {
        if (e.t === 'stem') e.pts.forEach((q) => addBound(l, q[0], q[1], 0.02));
        else if (e.t === 'leaf') addBound(l, e.x, e.y, e.L);
        else if (e.t === 'pod') addBound(l, e.x, e.y, e.L * 1.3);
        else addBound(l, e.x, e.y, e.R * 1.15);
      }
    }

    let tx0 = 1e9;
    let tx1 = -1e9;
    let ty0 = 1e9;
    let ty1 = -1e9;
    for (const l of letters) {
      if (l.ch === ' ') continue;
      tx0 = Math.min(tx0, (l.tx ?? 0) - (l.tw ?? 0) / 2);
      tx1 = Math.max(tx1, (l.tx ?? 0) + (l.tw ?? 0) / 2);
      ty0 = Math.min(ty0, (l.ty ?? 0) - 0.72 * S);
      ty1 = Math.max(ty1, l.ty ?? 0);
    }

    const half = Z * 0.44;
    const bcx = (tx0 + tx1) / 2;
    const bcy = (ty0 + ty1) / 2;
    const k = Math.min(
      1.25,
      half / Math.max(1, bcx - x0, x1 - bcx),
      half / Math.max(1, bcy - y0, y1 - bcy),
    );

    letters.forEach((l) => {
      l.tx = Z / 2 + ((l.tx ?? 0) - bcx) * k;
      l.ty = Z / 2 + ((l.ty ?? 0) - bcy) * k;
      l.tw = (l.tw ?? 0) * k;
      l.x = l.tx;
      l.y = l.ty;
    });

    return {
      letters,
      S: S * k,
      periodMs: preset.periodMs,
      preset: preset.id,
    };
  }

  private drawThorn(backend: DrawBackend, pts: Point2D[], u: number, s: number, S: number): void {
    const colors = this.activeColors;
    if (!colors) return;
    const [p, a] = samplePointAt(pts, u);
    const d = a + s * 2.5;
    const L = S * 0.035;
    backend.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], colors.stem, S * 0.012);
  }

  private drawLeaf(
    backend: DrawBackend,
    bx: number,
    by: number,
    a: number,
    L: number,
    bend: number,
  ): void {
    const colors = this.activeColors;
    if (!colors || L < 0.5) return;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const py = ca;
    const axis = (u: number): Point2D => {
      const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
      return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
    };
    const tooth = (u: number) => {
      const f = (u * 5.5) % 1;
      return f < 0.7 ? f / 0.7 : (1 - f) / 0.3;
    };
    const hw = (u: number, ph: number) =>
      L * 0.3 * Math.sin(Math.PI * Math.pow(u, 0.8)) * (0.28 + 0.72 * tooth(u + ph));

    const N = 44;
    const s1: Point2D[] = [];
    const s2: Point2D[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const c = axis(u);
      const w1 = hw(u, 0);
      const w2 = hw(u, 0.09);
      s1.push([c[0] + px * w1, c[1] + py * w1]);
      s2.push([c[0] - px * w2, c[1] - py * w2]);
    }
    const tip = axis(1);
    const base = axis(0);
    backend.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], colors.stem);

    if (L > 6) {
      const vein: Point2D[] = [];
      for (let i = 0; i <= 8; i++) vein.push(axis(0.05 + (0.8 * i) / 8));
      backend.stroke(vein, colors.vein, Math.max(0.7, L * 0.022));
    }
  }

  private drawPod(backend: DrawBackend, bx: number, by: number, a: number, L: number): void {
    const colors = this.activeColors;
    if (!colors || L < 0.5) return;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const T = (u: number, v: number): Point2D => [
      bx + ca * u * L - sa * v * L,
      by + sa * u * L + ca * v * L,
    ];

    const body: Point2D[] = [];
    for (let k = 0; k < 24; k++) {
      const th = (k / 24) * Math.PI * 2;
      body.push(T(0.55 + Math.cos(th) * 0.55, Math.sin(th) * 0.44));
    }
    backend.fill(body, colors.stem);

    const crown: Point2D[] = [];
    for (let k = 0; k < 18; k++) {
      const th = (k / 18) * Math.PI * 2;
      crown.push(T(1.12 + Math.cos(th) * 0.1, Math.sin(th) * 0.36));
    }
    backend.fill(crown, colors.stem);

    const lw = Math.max(0.7, L * 0.045);
    for (let k = -2; k <= 2; k++) {
      backend.stroke([T(1.06, k * 0.06), T(1.24, k * 0.16)], colors.stem, lw * 1.3);
    }
    backend.stroke([T(0.14, -0.2), T(0.55, -0.3), T(0.98, -0.18)], colors.vein, lw);
    backend.stroke([T(0.14, 0.2), T(0.55, 0.3), T(0.98, 0.18)], colors.vein, lw);
    backend.stroke([T(0.04, 0), T(0.55, 0.02), T(1.04, 0)], colors.vein, lw);
  }

  drawPoppy(
    backend: DrawBackend,
    cx: number,
    cy: number,
    R: number,
    rot: number,
    e: { ph1: number; ph2: number },
    ageMs: number,
    tilt: Point2D | null,
    colorsOverride?: BotanicalColors,
  ): void {
    const colors = colorsOverride ?? this.activeColors;
    if (!colors) return;

    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const tm = tilt ? Math.hypot(tilt[0], tilt[1]) : 0;
    const ux = tm ? tilt![0] / tm : 0;
    const uy = tm ? tilt![1] / tm : 0;
    const sq = -0.28 * tm;

    const T = (x: number, y: number, z = 0): Point2D => {
      let dx = x * cr - y * sr;
      let dy = x * sr + y * cr;
      if (tm && tilt) {
        const k = (dx * ux + dy * uy) * sq;
        dx += k * ux + tilt[0] * R * z;
        dy += k * uy + tilt[1] * R * z;
      }
      return [cx + dx, cy + dy];
    };

    const petals: Array<[number, number, number, number, number, number]> = [
      [-0.42, -0.24, 0.6, 0.56, -0.4, 0],
      [0.44, -0.22, 0.6, 0.56, 0.4, 0],
      [-0.38, 0.24, 0.6, 0.5, 0.3, 0.12],
      [0.4, 0.26, 0.6, 0.5, -0.3, 0.12],
    ];
    const ax0 = 0;
    const ay0 = 0.45;
    const lw = Math.max(0.7, R * 0.032);
    const stagger = 85;
    const C0: Point2D = [0, -0.02];
    const scales: number[] = [];

    petals.forEach((q, i) => {
      const s = springEase((ageMs - i * stagger) / 1000, 8, 14);
      scales.push(s);
      if (s <= 0.001) return;
      const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5);
      const ang = q[4] + open;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const pts: Point2D[] = [];
      for (let k = 0; k < 34; k++) {
        const th = (k / 34) * Math.PI * 2;
        const rr =
          1 +
          0.045 * Math.sin(5 * th + e.ph1 + i) +
          0.03 * Math.sin(9 * th + e.ph2) +
          0.012 * Math.sin(15 * th + i * 2);
        const lx = Math.cos(th) * q[2] * rr;
        const ly = Math.sin(th) * q[3] * rr;
        const px = q[0] + lx * ca - ly * sa;
        const py = q[1] + lx * sa + ly * ca;
        pts.push(T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R, q[5]));
      }
      backend.fill(pts, colors.flower);
    });

    if (R >= 10) {
      petals.forEach((q, i) => {
        const s = scales[i];
        if (s <= 0.4) return;
        const fr = Math.min(1, (s - 0.4) / 0.5);
        const base = Math.atan2(q[1] - C0[1], q[0] - C0[0]);
        const d = Math.hypot(q[0] - C0[0], q[1] - C0[1]);
        for (const off of [-0.32, 0.05, 0.36]) {
          const an = base + off;
          const reach = d + q[2] * (0.55 + 0.1 * Math.sin(e.ph1 + i + off * 5));
          const pts: Point2D[] = [];
          for (let k = 0; k <= 6; k++) {
            const u = 0.32 + (0.68 * k) / 6;
            const bend = Math.sin(u * Math.PI) * 0.06 * (off < 0 ? -1 : 1);
            pts.push(
              T(
                (C0[0] + Math.cos(an + bend) * reach * u) * R,
                (C0[1] + Math.sin(an + bend) * reach * u) * R,
                q[5] * u,
              ),
            );
          }
          strokeRange(backend, pts, 0, fr, colors.line, lw * (off === 0.05 ? 0.9 : 0.75));
        }
      });
    }

    const fr = easeOutCubic((ageMs - petals.length * stagger - 80) / 520);
    if (fr > 0 && R > 3) {
      const core: Point2D[] = [];
      for (let k = 0; k < 20; k++) {
        const th = (k / 20) * Math.PI * 2;
        const rr = 0.24 * fr * (1 + 0.06 * Math.sin(4 * th + e.ph2));
        core.push(T((C0[0] + Math.cos(th) * rr) * R, (C0[1] + Math.sin(th) * rr * 0.86) * R, 0.3));
      }
      backend.fill(core, colors.core);

      if (R >= 9) {
        const n = 11;
        for (let k = 0; k < n; k++) {
          const f2 = Math.min(1, Math.max(0, fr * 1.6 - (k / n) * 0.6));
          if (f2 <= 0) continue;
          const th = (k / n) * Math.PI * 2 + e.ph1;
          const rr = 0.33;
          const dr = 0.045 * f2;
          const ox = C0[0] + Math.cos(th) * rr;
          const oy = C0[1] + Math.sin(th) * rr * 0.86;
          const dot: Point2D[] = [];
          for (let j = 0; j < 8; j++) {
            const t2 = (j / 8) * Math.PI * 2;
            dot.push(T((ox + Math.cos(t2) * dr) * R, (oy + Math.sin(t2) * dr) * R, 0.3));
          }
          backend.fill(dot, colors.core);
        }
      }

      const cap: Point2D[] = [];
      for (let k = 0; k < 14; k++) {
        const th = (k / 14) * Math.PI * 2;
        cap.push(T((C0[0] + Math.cos(th) * 0.085 * fr) * R, (C0[1] + Math.sin(th) * 0.075 * fr) * R, 0.36));
      }
      backend.fill(cap, colors.stem);
    }
  }

  drawButterfly(
    backend: DrawBackend,
    x: number,
    y: number,
    s: number,
    ang: number,
    open: number,
    colors: BotanicalColors,
  ): void {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const T = (px: number, py: number): Point2D => [
      x + (px * ca - py * sa) * s,
      y + (px * sa + py * ca) * s,
    ];
    const wingFn =
      (cx: number, cy: number, rx: number, ry: number, a: number, side: number) =>
      (k: number, n: number): Point2D => {
        const th = (k / n) * Math.PI * 2;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const r = 1 + 0.08 * Math.sin(th * 3);
        const lx = Math.cos(th) * rx * r;
        const ly = Math.sin(th) * ry * r;
        return T(side * (cx + lx * c - ly * sn) * (0.12 + 0.88 * open), cy + lx * sn + ly * c);
      };
    const ring = (f: (k: number, n: number) => Point2D): Point2D[] => {
      const pts: Point2D[] = [];
      for (let k = 0; k < 22; k++) pts.push(f(k, 22));
      return pts;
    };

    const lw = Math.max(0.7, s * 0.035);
    for (const side of [-1, 1]) {
      backend.fill(ring(wingFn(0.46, 0.28, 0.36, 0.3, 0.5, side)), colors.text);
      backend.fill(ring(wingFn(0.55, -0.32, 0.55, 0.36, -0.55, side)), colors.text);
      if (open > 0.3) {
        backend.fill(ring(wingFn(0.92, -0.5, 0.15, 0.12, -0.55, side)), colors.flower);
        const vx = (0.12 + 0.88 * open) * side;
        backend.stroke([T(0.04 * side, -0.1), T(vx * 0.5, -0.3), T(vx * 0.9, -0.5)], colors.vein, lw);
        backend.stroke([T(0.04 * side, 0), T(vx * 0.45, 0.2), T(vx * 0.7, 0.36)], colors.vein, lw);
      }
    }

    const body: Point2D[] = [];
    for (let k = 0; k < 18; k++) {
      const th = (k / 18) * Math.PI * 2;
      body.push(T(Math.cos(th) * 0.07, Math.sin(th) * 0.46));
    }
    backend.fill(body, colors.stem);

    const al = Math.max(0.8, s * 0.045);
    backend.stroke([T(0, -0.42), T(-0.14, -0.72), T(-0.24, -0.86)], colors.stem, al);
    backend.stroke([T(0, -0.42), T(0.14, -0.72), T(0.24, -0.86)], colors.stem, al);
  }

  spawnButterfly(cx: number, cy: number, width: number, height: number, scale: number): void {
    if (this.flies.length >= 6) {
      const oldest = this.flies.find((f) => f.st !== 'leave');
      if (oldest) this.releaseButterfly(oldest, width, height);
    }
    const taken = new Set(this.flies.filter((f) => f.st !== 'leave').map((f) => f.pid));
    let best: PerchSpot | null = null;
    let bestDist = 1e9;
    for (const p of this.perch) {
      if (taken.has(p.id)) continue;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    const fromLeft = cx < width / 2;
    const sz = Math.max(14, scale * 0.15);
    this.flies.push({
      x: fromLeft ? -40 : width + 40,
      y: cy + (Math.random() - 0.5) * height * 0.4,
      vx: 0,
      vy: 0,
      st: best ? 'fly' : 'wander',
      pid: best ? best.id : null,
      hx: cx,
      hy: cy,
      t0: performance.now(),
      ph: Math.random() * 6,
      sz,
      seed: Math.random() * 100,
      ang: 0,
    });
  }

  private releaseButterfly(f: Butterfly, width: number, height: number): void {
    f.st = 'leave';
    f.pid = null;
    f.ex = f.x < width / 2 ? -80 : width + 80;
    f.ey = f.y - height * 0.3;
  }

  drawFlies(
    backend: DrawBackend,
    now: number,
    width: number,
    height: number,
    colors: BotanicalColors,
  ): void {
    const dt = Math.min(48, now - (this.flyTime || now));
    this.flyTime = now;
    const byId: Record<number, PerchSpot> = {};
    for (const p of this.perch) byId[p.id] = p;

    this.flies = this.flies.filter((f) => {
      const t = (now - f.t0) / 1000;
      let tx = f.hx;
      let ty = f.hy;

      if (f.st === 'sit' || f.st === 'fly') {
        const p = f.pid !== null ? byId[f.pid] : undefined;
        if (!p) {
          this.releaseButterfly(f, width, height);
        } else {
          tx = p.x + p.R * 0.05;
          ty = p.y - p.R * 0.55;
        }
      }
      if (f.st === 'wander') {
        tx = f.hx + Math.sin(t * 1.3 + f.seed) * 70;
        ty = f.hy + Math.sin(t * 2.1 + f.seed) * 40;
        if (t > 3.5) this.releaseButterfly(f, width, height);
      }
      if (f.st === 'leave') {
        tx = f.ex ?? -80;
        ty = f.ey ?? f.y - height * 0.3;
      }

      if (f.st === 'sit') {
        f.x += (tx - f.x) * 0.35;
        f.y += (ty - f.y) * 0.35;
        f.ang *= 0.85;
        f.ph += dt * 0.004;
        const burst = Math.sin((now / 1000) * 0.9 + f.seed) > 0.75;
        f.open = burst
          ? 0.2 + 0.8 * Math.abs(Math.cos((now / 1000) * 9 + f.seed))
          : 0.25 + 0.15 * Math.sin(f.ph);
      } else {
        const dx = tx - f.x;
        const dy = ty - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = f.st === 'leave' ? 0.42 : Math.min(0.34, 0.06 + d * 0.0016);
        const flut = Math.sin(t * 7 + f.seed) * 0.12;
        const wob = Math.cos(t * 4.3 + f.seed) * 0.1;
        const ax = (dx / d) * sp + wob - f.vx;
        const ay = (dy / d) * sp + flut - f.vy;
        f.vx += ((ax * 0.06 * dt) / 16);
        f.vy += ((ay * 0.06 * dt) / 16);
        f.x += f.vx * dt;
        f.y += f.vy * dt + Math.sin(t * 13 + f.seed) * 0.6;
        f.ang += (Math.max(-0.5, Math.min(0.5, f.vx * 1.4)) - f.ang) * 0.1;
        f.open = Math.abs(Math.cos(t * 17 + f.seed));
        if (f.st === 'fly' && d < 5) {
          f.st = 'sit';
          f.ph = 0;
        }
        if (f.st === 'leave' && (f.x < -60 || f.x > width + 60 || f.y < -60)) {
          return false;
        }
      }

      this.drawButterfly(backend, f.x, f.y, f.sz, f.ang, f.open ?? 0.5, colors);
      return true;
    });
  }

  plantPoppy(nx: number, ny: number, seed: number): void {
    const rng = createSeededRng((seed | 0) || 1);
    this.gifts.push({
      x: Math.min(1, Math.max(0, nx)),
      y: Math.min(1, Math.max(0, ny)),
      t0: performance.now(),
      rot: (rng() - 0.5) * 0.8,
      ph1: rng() * Math.PI * 2,
      ph2: rng() * Math.PI * 2,
    });
    if (this.gifts.length > 14) this.gifts.shift();
  }

  drawPlantedPoppies(
    backend: DrawBackend,
    ctx: CanvasRenderingContext2D,
    now: number,
    width: number,
    height: number,
    scale: number,
    colors: BotanicalColors,
  ): void {
    if (!this.gifts.length) return;
    const life = 60000;
    this.gifts = this.gifts.filter((gf) => now - gf.t0 < life);
    for (const gf of this.gifts) {
      const age = now - gf.t0;
      const w = 1 - easeOutCubic((age - (life - 2200)) / 2200);
      ctx.globalAlpha = Math.max(0, w);
      this.drawPoppy(
        backend,
        gf.x * width,
        gf.y * height + (1 - w) * scale * 0.3,
        scale * 0.24 * (0.65 + 0.35 * w),
        gf.rot + (1 - w) * 0.6,
        { ph1: gf.ph1, ph2: gf.ph2 },
        age,
        null,
        colors,
      );
    }
    ctx.globalAlpha = 1;
  }

  private faceTurn(e: RoseElement, x: number, y: number): Point2D {
    let wx = 0;
    let wy = 0;
    if (this.pointer) {
      const dx = this.pointer[0] - x;
      const dy = this.pointer[1] - y;
      const d = Math.hypot(dx, dy);
      const reach = 300;
      if (d < reach && d > 0.001) {
        const w = 1 - d / reach;
        const s = w * w * (3 - 2 * w) * Math.min(1, d / 40);
        wx = (dx / d) * s;
        wy = (dy / d) * s;
      }
    }
    const curr = this.faceAngles[e.id] ?? [0, 0];
    curr[0] += (wx - curr[0]) * 0.09;
    curr[1] += (wy - curr[1]) * 0.09;
    this.faceAngles[e.id] = curr;
    return curr;
  }

  private warpPoint(st: RenderState, letter: GardenLetter, x: number, y: number): Point2D {
    let px = x;
    let py = y;
    const ly = letter.y ?? 0;
    const lx = letter.x ?? 0;
    if (letter.birth != null) {
      const t = ((this.renderNow - letter.birth) * (st.speed ?? 1)) / 1000;
      if (t > 0 && t < 2.5) {
        const hh = Math.max(0, (ly - py) / st.S);
        const dmp = Math.exp(-t * 3.2);
        const dir = letter.id % 2 ? 1 : -1;
        px += st.S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
        py += st.S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
      }
    }
    if (st.face && letter.lean) {
      const hh = Math.min(2.5, Math.max(0, (ly - py) / st.S));
      const f = hh * hh * 0.5 + hh * 0.5;
      px += letter.lean[0] * st.S * 0.1 * f;
      py += letter.lean[1] * st.S * 0.05 * f;
    }
    void lx;
    return st.warp ? st.warp(px, py, letter) : [px, py];
  }

  private drawStem(
    backend: DrawBackend,
    e: StemElement,
    l: GardenLetter,
    age: number,
    kk: number,
    st: RenderState,
    frame: number,
    amp: number,
    layer: 0 | 1,
    frOverride?: number,
  ): void {
    const S = st.S;
    const fr = frOverride !== undefined ? frOverride : easeOutCubic((age - e.d0) / e.dur) * kk;
    if (fr <= 0) return;
    const j = jitterOffset(e.id, frame, amp);
    const lx = l.x ?? 0;
    const ly = l.y ?? 0;
    const pts = e.pts.map((p) => this.warpPoint(st, l, lx + p[0] * S + j[0], ly + p[1] * S + j[1]));
    for (const seg of e.segs) {
      if (seg.layer !== layer) continue;
      const b = Math.min(seg.u1, fr);
      if (b <= seg.u0) continue;
      strokeRange(backend, pts, seg.u0, b, st.colors.stem, S * 0.017 * (e.w || 1));
    }
    for (const th of e.thorns) {
      if (fr > th.u && layerAt(e.segs, th.u) === layer) {
        this.drawThorn(backend, pts, th.u, th.s, S);
      }
    }
  }

  private drawElement(
    backend: DrawBackend,
    e: LeafElement | PodElement | RoseElement,
    l: GardenLetter,
    age: number,
    kk: number,
    st: RenderState,
    frame: number,
    amp: number,
  ): void {
    const S = st.S;
    const j = jitterOffset(e.id, frame, amp);
    const lx = l.x ?? 0;
    const ly = l.y ?? 0;
    const wx = (x: number, y: number) => this.warpPoint(st, l, lx + x * S + j[0], ly + y * S + j[1]);
    const rw = st.rotw ? st.rotw(e) : 0;

    if (e.t === 'leaf') {
      const sc = springEase((age - e.d0) / 1000, 7, 15) * kk;
      if (sc <= 0) return;
      const p = wx(e.x, e.y);
      this.drawLeaf(backend, p[0], p[1], e.a + j[2] + rw, e.L * S * sc, e.bend);
    } else if (e.t === 'pod') {
      const sc = springEase((age - e.d0) / 1000, 7, 15) * kk;
      if (sc <= 0) return;
      const p = wx(e.x, e.y);
      this.drawPod(backend, p[0], p[1], e.a + j[2] + rw, e.L * S * sc);
    } else {
      const a = age - e.d0;
      if (a < 0 || kk <= 0.001) return;
      const p = wx(e.x, e.y);
      const tilt = st.face ? this.faceTurn(e, p[0], p[1]) : null;
      if ((st.face || st.perchOn) && !l.dead && a > 700) {
        this.perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
      }
      this.drawPoppy(
        backend,
        p[0],
        p[1],
        e.R * S * kk,
        e.rot + j[2] + rw + (tilt ? tilt[0] * 0.22 : 0),
        { ph1: e.ph1, ph2: e.ph2 },
        a,
        tilt,
      );
    }
  }

  render(backend: DrawBackend, now: number, st: RenderState): void {
    const S = st.S;
    const letters = st.letters;
    const active = letters.filter((l) => !l.dead);
    const sp = st.speed ?? 1;
    this.activeColors = st.colors;
    this.renderNow = now;
    if (st.face || st.perchOn) this.perch = [];

    if (st.face) {
      for (const l of letters) {
        let tx = 0;
        let ty = 0;
        const lx = l.x ?? 0;
        const ly = l.y ?? 0;
        if (!l.dead && l.ch !== ' ' && this.pointer) {
          const dx = this.pointer[0] - lx;
          const dy = this.pointer[1] - (ly - S * 0.6);
          const d = Math.hypot(dx, dy);
          const reach = Math.max(260, S * 3.2);
          if (d < reach && d > 1) {
            const w = 1 - d / reach;
            const s = w * w * (3 - 2 * w);
            tx = (dx / d) * s;
            ty = (dy / d) * s;
          }
        }
        const curr = l.lean ?? (l.lean = [0, 0]);
        curr[0] += (tx - curr[0]) * 0.07;
        curr[1] += (ty - curr[1]) * 0.07;
      }
    }

    const frame = st.boil ? Math.floor(now / 120) : 0;
    const amp = st.boil ? Math.max(0.8, S * 0.01) : 0;
    const kd = (l: GardenLetter) => (l.dead ? 1 - easeOutCubic((now - l.dead) / st.wither) : 1);

    const drawLayer = (layer: 0 | 1) => {
      for (const l of letters) {
        if (l.ch === ' ' || !l.els) continue;
        const age = (now - l.birth) * sp;
        const kk = kd(l);
        const each = (e: BotanicalElement) => {
          if (e.t === 'stem') {
            this.drawStem(backend, e, l, age, kk, st, frame, amp, layer);
          } else if (e.layer === layer) {
            this.drawElement(backend, e, l, age, kk, st, frame, amp);
          }
        };
        l.els.forEach(each);
        if (l.endEls) l.endEls.forEach(each);

        const idx = active.indexOf(l);
        const next = idx >= 0 ? active[idx + 1] : null;
        if (l.tend && (l.dead || !next || next.ch === ' ')) {
          let fr = easeOutCubic(((now - l.tb) * sp - 150) / 450);
          if (l.cut != null) {
            fr *= 1 - easeOutCubic(((now - l.cut) * sp) / 150) * Math.min(0.85, st.recoil / (0.6 * S));
          }
          for (const stem of l.tend) {
            this.drawStem(backend, stem, l, age, kk, st, frame, amp, layer, fr * kk);
          }
        }
      }
    };

    drawLayer(0);
    for (const l of letters) {
      if (l.ch !== ' ' && (st.textAll || !l.dead)) {
        backend.text(l.ch, l.x ?? 0, l.y ?? 0, S, st.colors.text);
      }
    }
    drawLayer(1);
  }

  private drawPosterButterfly(
    backend: DrawBackend,
    tt: number,
    scene: PosterScene,
    colors: BotanicalColors,
  ): void {
    const spots = this.perch.slice().sort((a, b) => a.x - b.x);
    if (!spots.length) return;
    const p1 = spots[Math.floor(spots.length * 0.25)];
    const p2 = spots[Math.min(spots.length - 1, Math.floor(spots.length * 0.75))];
    const start: Point2D = [-80, 300];
    const s1: Point2D = [p1.x, p1.y - p1.R * 0.55];
    const s2: Point2D = [p2.x, p2.y - p2.R * 0.55];
    const end: Point2D = [1160, 260];
    const sz = Math.max(16, scene.S * 0.15);
    const t = tt / 1000;
    const leg = (a: Point2D, b: Point2D, u: number, lift: number): Point2D => {
      const e = easeOutCubic(Math.max(0, Math.min(1, u)));
      return [
        a[0] + (b[0] - a[0]) * e,
        a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * lift,
      ];
    };

    let pos: Point2D;
    let flying = true;
    let vx = 0;
    if (t < 1.8) {
      pos = leg(start, s1, t / 1.8, 160);
      vx = 1;
    } else if (t < 3.4) {
      pos = s1;
      flying = false;
    } else if (t < 4.6) {
      pos = leg(s1, s2, (t - 3.4) / 1.2, 140);
      vx = s2[0] > s1[0] ? 1 : -1;
    } else if (t < 5.8) {
      pos = s2;
      flying = false;
    } else {
      pos = leg(s2, end, (t - 5.8) / 1.2, 60);
      vx = 1;
    }

    let open: number;
    let ang: number;
    if (flying) {
      open = Math.abs(Math.cos(t * 17));
      pos = [pos[0] + Math.sin(t * 7) * 6, pos[1] + Math.sin(t * 13) * 4];
      ang = vx * 0.3;
    } else {
      const burst = (t > 2.4 && t < 2.8) || (t > 5 && t < 5.3);
      open = burst ? 0.2 + 0.8 * Math.abs(Math.cos(t * 9)) : 0.3 + 0.1 * Math.sin(t * 3);
      ang = 0;
    }
    this.drawButterfly(backend, pos[0], pos[1], sz, ang, open, colors);
  }

  drawPosterFrame(
    ctx: CanvasRenderingContext2D,
    scene: PosterScene,
    t: number,
    bg: string,
    colors: BotanicalColors,
    options?: { boil?: boolean; recoil?: number },
  ): void {
    const Z = 1080;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, Z, Z);

    const tt = ((t % scene.periodMs) + scene.periodMs) % scene.periodMs;
    const letters = scene.letters;
    const backend = createCanvasBackend(ctx);
    const st: RenderState = {
      letters,
      S: scene.S,
      colors,
      boil: options?.boil ?? true,
      recoil: options?.recoil ?? 20,
      speed: 1,
      wither: 600,
      textAll: true,
    };

    letters.forEach((l) => {
      l.x = l.tx;
      l.y = l.ty;
      l.dead = null;
    });

    const setBirth = (base: number) =>
      letters.forEach((l) => {
        l.birth = base + (l.b ?? 0);
        l.tb = l.birth;
        l.cut = l.cutRel != null ? l.birth + l.cutRel : null;
      });

    let lightPos: Point2D | null = null;
    if (scene.preset === 'breathe') {
      setBirth(-1e5);
      const ph = (tt / scene.periodMs) * Math.PI * 2;
      const S = scene.S;
      st.warp = (x, y, l) => {
        const h = Math.max(0, ((l.y ?? 0) - y) / S);
        return [
          x + Math.sin(ph + (l.x ?? 0) * 0.004 + h * 1.1) * S * 0.03 * h,
          y + Math.cos(ph + x * 0.003) * S * 0.008 * h,
        ];
      };
      st.rotw = (e) => Math.sin(ph + e.id * 0.7) * 0.12;
    } else if (scene.preset === 'grow' || scene.preset === 'scatter') {
      setBirth(0);
      letters.forEach((l) => {
        if (l.d != null && tt >= l.d) l.dead = l.d;
      });
    } else if (scene.preset === 'wind') {
      setBirth(-1e5);
      const S = scene.S;
      const u = tt / scene.periodMs;
      const front = -0.35 + u * 1.9;
      st.warp = (x, y, l) => {
        const hh = Math.max(0, ((l.y ?? 0) - y) / S);
        const d = (l.x ?? 0) / Z - front;
        const gust = d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30);
        const idle = Math.sin((tt / 1000) * 1.6 + (l.x ?? 0) * 0.01) * 0.012;
        return [
          x + (gust * 0.13 + idle) * S * hh * hh * 0.6 + (gust * 0.13 + idle) * S * hh * 0.4,
          y + Math.abs(gust) * 0.02 * S * hh,
        ];
      };
      st.rotw = (e) => {
        const d = e.x / Z - front;
        return (d < 0 ? Math.exp(d * 2.2) * Math.cos(-d * 9) : Math.exp(-d * d * 30)) * 0.35;
      };
    } else if (scene.preset === 'reach') {
      setBirth(-1e5);
      const S = scene.S;
      const ph = (tt / scene.periodMs) * Math.PI * 2;
      const lx = 540 + Math.sin(ph) * 430;
      const ly = 540 + Math.sin(ph * 2) * 260;
      lightPos = [lx, ly];
      st.warp = (x, y, l) => {
        const dx = lx - (l.x ?? 0);
        const dy = ly - ((l.y ?? 0) - S * 0.6);
        const d = Math.hypot(dx, dy) || 1;
        const w = Math.max(0, 1 - d / 560);
        const s = w * w * (3 - 2 * w);
        const hh = Math.min(2.5, Math.max(0, ((l.y ?? 0) - y) / S));
        const f = hh * hh * 0.5 + hh * 0.5;
        return [x + (dx / d) * s * S * 0.12 * f, y + (dy / d) * s * S * 0.06 * f];
      };
      st.rotw = (e) => Math.sin(Math.atan2(ly - e.y, lx - e.x)) * 0.15;
    } else if (scene.preset === 'visit') {
      setBirth(-1e5);
      st.perchOn = true;
      this.perch = [];
      const ph = (tt / scene.periodMs) * Math.PI * 2;
      st.warp = (x, y, l) => {
        const hh = Math.max(0, ((l.y ?? 0) - y) / scene.S);
        return [x + Math.sin(ph + (l.x ?? 0) * 0.004 + hh) * scene.S * 0.015 * hh, y];
      };
    } else {
      if (tt >= 4400) return;
      setBirth(0);
      st.letters = letters.filter((l) => tt >= l.birth);
      st.textAll = false;
    }

    this.render(backend, tt, st);

    if (scene.preset === 'reach' && lightPos) {
      const r = scene.S * 0.09;
      const pts: Point2D[] = [];
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        pts.push([lightPos[0] + Math.cos(a) * r, lightPos[1] + Math.sin(a) * r]);
      }
      backend.fill(pts, colors.line);
    }
    if (scene.preset === 'visit') {
      this.drawPosterButterfly(backend, tt, scene, colors);
    }
    if (scene.preset === 'typed') {
      const born = st.letters;
      const last = born[born.length - 1];
      const S = scene.S;
      if (Math.floor(tt / 400) % 2 === 0 || (last && tt - last.birth < 300)) {
        const x = last ? (last.tx ?? 0) + (last.tw ?? 0) / 2 + 0.07 * S : 540;
        const y = last ? (last.ty ?? 0) - 0.33 * S : 540;
        backend.rect(x - Math.max(2, S * 0.03) / 2, y - (0.8 * S) / 2, Math.max(2, S * 0.03), 0.8 * S, colors.text);
      }
    }
  }
}
