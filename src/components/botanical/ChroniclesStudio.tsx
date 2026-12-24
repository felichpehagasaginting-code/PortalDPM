'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BotanicalEngine,
  type GardenLetter,
  type PosterScene,
  createCanvasBackend,
} from '@/lib/botanical/engine';
import {
  BOTANICAL_FONT_FAMILY,
  BOTANICAL_PALETTES,
  DEFAULT_PALETTE_INDEX,
  MOTION_PRESETS,
  type MotionPresetId,
  getPaletteByIndex,
  getPresetById,
} from '@/lib/botanical/palettes';

const SENTINEL = '\u200b';
const DEFAULT_TEXT = 'Chronicles';

export function ChroniclesStudio() {
  const [mode, setMode] = useState<'type' | 'poster'>('type');
  const [paletteIdx, setPaletteIdx] = useState<number>(DEFAULT_PALETTE_INDEX);
  const [presetId, setPresetId] = useState<MotionPresetId>('breathe');
  const [posterText, setPosterText] = useState<string>(DEFAULT_TEXT);
  const [seed, setSeed] = useState<number>(2027);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [videoMime, setVideoMime] = useState<string | null>(null);

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const typeCanvasRef = useRef<HTMLCanvasElement>(null);
  const posterCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);

  const engineRef = useRef<BotanicalEngine | null>(null);
  const lettersRef = useRef<GardenLetter[]>([]);
  const posterSceneRef = useRef<PosterScene | null>(null);
  const uidRef = useRef<number>(1);
  const stateRef = useRef({
    mode,
    paletteIdx,
    presetId,
    posterText,
    seed,
    busy,
  });

  useEffect(() => {
    stateRef.current = { mode, paletteIdx, presetId, posterText, seed, busy };
  }, [mode, paletteIdx, presetId, posterText, seed, busy]);

  const metricsRef = useRef({
    width: 0,
    height: 0,
    dpr: 1,
    St: 120,
    Sd: 120,
    ctx_: 0,
    cty: 0,
    cx: 0,
    cy: 0,
    wrapped: false,
    lastKey: 0,
    t0: 0,
    pt0: 0,
    lt: 0,
    iv: SENTINEL,
    composing: false,
    kd: false,
    reduce: false,
  });

  const rebuildPoster = useCallback((text: string, preset: MotionPresetId, nextSeed: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    posterSceneRef.current = engine.buildPosterScene(text, preset, nextSeed);
    metricsRef.current.pt0 = performance.now();
  }, []);

  const layoutTypeLetters = useCallback((snap = false) => {
    const engine = engineRef.current;
    const m = metricsRef.current;
    if (!engine || !m.width || !m.height) return;
    const active = lettersRef.current.filter((l) => !l.dead);
    const res = engine.layoutLetters(active, m.width, m.height, m.wrapped, {
      widthRatio: m.width < 600 ? 0.72 : 0.8,
    });
    m.wrapped = res.wrapped;
    active.forEach((l) => {
      if (l.x === undefined || l.y === undefined) {
        l.x = l.tx;
        l.y = l.ty;
      }
    });
    m.St = res.S;
    const last = active[active.length - 1];
    m.ctx_ = last ? (last.tx ?? 0) + (last.tw ?? 0) / 2 + 0.07 * res.S : m.width / 2;
    m.cty = last ? (last.ty ?? 0) - 0.33 * res.S : m.height / 2;
    if (snap || !m.Sd) {
      m.Sd = res.S;
      m.cx = m.ctx_;
      m.cy = m.cty;
      active.forEach((l) => {
        l.x = l.tx;
        l.y = l.ty;
      });
    }
  }, []);

  const addChar = useCallback(
    (ch: string, now: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      const active = lettersRef.current.filter((l) => !l.dead);
      const last = active[active.length - 1];
      if (ch === ' ') {
        if (last && last.ch !== ' ') {
          last.cut = now;
          engine.generateEnd(last, now - last.birth, Math.random, 1);
        }
        lettersRef.current.push({
          ch: ' ',
          id: uidRef.current++,
          birth: now,
          tb: now,
          ws: 0,
          wi: 0,
          prev: null,
          els: [],
          endEls: null,
        });
        layoutTypeLetters();
        return;
      }
      const sameWord = Boolean(last && last.ch !== ' ');
      const letter: GardenLetter = {
        ch,
        id: uidRef.current++,
        birth: now,
        tb: now,
        ws: sameWord && last ? last.ws : Math.floor(Math.random() * 1e9),
        wi: sameWord && last ? last.wi + 1 : 0,
        prev: sameWord ? last : null,
        els: [],
        endEls: null,
      };
      engine.generateLetter(letter, Math.random, 1);
      lettersRef.current.push(letter);
      layoutTypeLetters();
    },
    [layoutTypeLetters],
  );

  const witherLast = useCallback(
    (now: number) => {
      const active = lettersRef.current.filter((l) => !l.dead);
      const last = active[active.length - 1];
      if (!last) return;
      last.dead = now;
      const prev = active[active.length - 2];
      if (prev && prev.ch !== ' ') {
        prev.cut = null;
        prev.endEls = null;
        prev.tb = now;
      }
      layoutTypeLetters();
    },
    [layoutTypeLetters],
  );

  const getLiveText = () =>
    lettersRef.current
      .filter((l) => !l.dead)
      .map((l) => l.ch)
      .join('')
      .trim();

  useEffect(() => {
    const typeCanvas = typeCanvasRef.current;
    const posterCanvas = posterCanvasRef.current;
    const input = hiddenInputRef.current;
    if (!typeCanvas || !posterCanvas || !input) return;

    const ctx = typeCanvas.getContext('2d');
    if (!ctx) return;

    const engine = new BotanicalEngine(ctx);
    engineRef.current = engine;
    const m = metricsRef.current;
    m.t0 = performance.now();
    m.pt0 = m.t0;
    m.lt = m.t0;
    m.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    input.value = SENTINEL;

    import('@/lib/botanical/export')
      .then((mod) => setVideoMime(mod.getSupportedVideoMime()))
      .catch(() => setVideoMime(null));

    const resize = () => {
      const rect = typeCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      m.width = rect.width;
      m.height = rect.height;
      m.dpr = Math.min(window.devicePixelRatio || 1, 2);
      typeCanvas.width = Math.round(rect.width * m.dpr);
      typeCanvas.height = Math.round(rect.height * m.dpr);
      layoutTypeLetters(true);
    };

    const seedInitialWord = () => {
      engine.clearWidthCache();
      resize();
      lettersRef.current = engine.buildWord(DEFAULT_TEXT, 2027, {
        idBase: 1,
        birthBase: performance.now(),
        staggerMs: 55,
        density: 1,
      });
      uidRef.current = lettersRef.current.length + 20;
      layoutTypeLetters(true);
      rebuildPoster(stateRef.current.posterText, stateRef.current.presetId, stateRef.current.seed);
    };

    if (document.fonts) {
      Promise.race([
        document.fonts.load(`600 100px ${BOTANICAL_FONT_FAMILY}`),
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ])
        .then(seedInitialWord)
        .catch(seedInitialWord);
    } else {
      seedInitialWord();
    }

    const markKey = () => {
      m.lastKey = performance.now();
      m.kd = true;
      window.setTimeout(() => {
        m.kd = false;
      }, 0);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (stateRef.current.mode !== 'type') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'A')) {
        if (event.key === 'Enter' || event.key === ' ') return;
      }
      const now = performance.now();
      if (event.key === 'Backspace') {
        event.preventDefault();
        markKey();
        witherLast(now);
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        markKey();
        lettersRef.current = [];
        layoutTypeLetters();
        return;
      }
      if (event.key.length === 1) {
        event.preventDefault();
        markKey();
        addChar(event.key, now);
      }
    };

    const handleInput = () => {
      if (stateRef.current.mode !== 'type' || m.kd) {
        m.iv = m.composing ? input.value : SENTINEL;
        if (!m.composing) input.value = SENTINEL;
        return;
      }
      const old = m.iv;
      const cur = input.value;
      let p = 0;
      while (p < old.length && p < cur.length && old[p] === cur[p]) p++;
      let dels = old.length - p;
      if (p === 0 && old[0] === SENTINEL && old.length > 1) dels -= 1;
      const now = performance.now();
      m.lastKey = now;
      for (let i = 0; i < dels; i++) witherLast(now);
      for (const ch of cur.slice(p)) {
        if (ch === SENTINEL) continue;
        if (ch.charCodeAt(0) === 10) {
          lettersRef.current = [];
          layoutTypeLetters();
        } else {
          addChar(ch, now);
        }
      }
      if (m.composing) m.iv = cur;
      else {
        input.value = SENTINEL;
        m.iv = SENTINEL;
      }
    };

    const onCompStart = () => {
      m.composing = true;
    };
    const onCompEnd = () => {
      m.composing = false;
      window.setTimeout(() => {
        if (!m.composing) handleInput();
      }, 0);
    };

    let lastTap: { t: number; x: number; y: number } | null = null;
    let lastPlant = 0;
    const handlePointerMove = (event: PointerEvent) => {
      if (stateRef.current.mode !== 'type' || event.pointerType !== 'mouse') return;
      const rect = typeCanvas.getBoundingClientRect();
      engine.setPointer(event.clientX - rect.left, event.clientY - rect.top);
    };
    const handlePointerLeave = () => engine.setPointer(null, null);
    const handlePointerDown = (event: PointerEvent) => {
      if (stateRef.current.mode !== 'type') return;
      const rect = typeCanvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (event.pointerType === 'mouse') {
        input.focus({ preventScroll: true });
      }
      engine.spawnButterfly(x, y, m.width, m.height, m.Sd);
      const now = performance.now();
      const prev = lastTap;
      lastTap = { t: now, x, y };
      if (prev && now - prev.t < 350 && Math.hypot(x - prev.x, y - prev.y) < 40 && now - lastPlant > 1200) {
        lastPlant = now;
        lastTap = null;
        engine.plantPoppy(x / m.width, y / m.height, Math.floor(Math.random() * 1e6));
      }
    };

    const observer = new ResizeObserver(resize);
    if (stageWrapRef.current) observer.observe(stageWrapRef.current);

    window.addEventListener('keydown', handleKeyDown);
    input.addEventListener('input', handleInput);
    input.addEventListener('compositionstart', onCompStart);
    input.addEventListener('compositionend', onCompEnd);
    typeCanvas.addEventListener('pointermove', handlePointerMove);
    typeCanvas.addEventListener('pointerleave', handlePointerLeave);
    typeCanvas.addEventListener('pointerdown', handlePointerDown);

    let rafId = 0;
    const loop = () => {
      rafId = window.requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(64, now - (m.lt || now));
      m.lt = now;
      const s = stateRef.current;
      const { bg, colors } = getPaletteByIndex(s.paletteIdx);

      if (s.mode === 'poster') {
        if (!s.busy && posterSceneRef.current) {
          const pctx = posterCanvas.getContext('2d');
          if (pctx) {
            engine.drawPosterFrame(
              pctx,
              posterSceneRef.current,
              m.reduce ? 1e5 : now - m.pt0,
              bg,
              colors,
              { boil: !m.reduce },
            );
          }
        }
        return;
      }

      if (!m.width || !m.height) return;
      const k = 1 - Math.exp(-dt / 80);
      m.Sd += (m.St - m.Sd) * k;
      m.cx += (m.ctx_ - m.cx) * k;
      m.cy += (m.cty - m.cy) * k;
      for (const l of lettersRef.current) {
        if (!l.dead && l.tx !== undefined && l.ty !== undefined) {
          l.x = (l.x ?? l.tx) + (l.tx - (l.x ?? l.tx)) * k;
          l.y = (l.y ?? l.ty) + (l.ty - (l.y ?? l.ty)) * k;
        }
      }
      lettersRef.current = lettersRef.current.filter((l) => !(l.dead && now - l.dead > 300));

      ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, m.width, m.height);
      const backend = createCanvasBackend(ctx);
      const drawNow = m.reduce ? now + 1e5 : now;
      engine.render(backend, drawNow, {
        letters: lettersRef.current,
        S: m.Sd,
        colors,
        boil: !m.reduce,
        recoil: 20,
        speed: 1,
        wither: 260,
        face: !m.reduce,
      });
      if (!m.reduce) {
        engine.drawFlies(backend, drawNow, m.width, m.height, colors);
        engine.drawPlantedPoppies(backend, ctx, drawNow, m.width, m.height, m.Sd, colors);
      }

      const showCaret =
        now - m.lastKey < 500 || Math.floor(now / 530) % 2 === 0;
      if (showCaret) {
        const h = 0.8 * m.Sd;
        const w = Math.max(2, m.Sd * 0.03);
        backend.rect(m.cx - w / 2, m.cy - h / 2, w, h, colors.text);
      }
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      input.removeEventListener('input', handleInput);
      input.removeEventListener('compositionstart', onCompStart);
      input.removeEventListener('compositionend', onCompEnd);
      typeCanvas.removeEventListener('pointermove', handlePointerMove);
      typeCanvas.removeEventListener('pointerleave', handlePointerLeave);
      typeCanvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [addChar, layoutTypeLetters, rebuildPoster, witherLast]);

  useEffect(() => {
    rebuildPoster(posterText, presetId, seed);
  }, [posterText, presetId, seed, rebuildPoster]);

  const activePal = getPaletteByIndex(paletteIdx);
  const activePreset = getPresetById(presetId);

  const handleSavePng = async () => {
    const engine = engineRef.current;
    const canvas = typeCanvasRef.current;
    if (!engine || !canvas) return;
    const mod = await import('@/lib/botanical/export');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const m = metricsRef.current;
      ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
      ctx.fillStyle = activePal.bg;
      ctx.fillRect(0, 0, m.width, m.height);
      const backend = createCanvasBackend(ctx);
      engine.render(backend, m.lt, {
        letters: lettersRef.current,
        S: m.Sd,
        colors: activePal.colors,
        boil: !m.reduce,
        recoil: 20,
        speed: 1,
        wither: 260,
        face: false,
      });
    }
    canvas.toBlob((blob) => {
      if (blob) mod.triggerDownload(blob, `${mod.sanitizeFileSlug(getLiveText())}.png`);
    });
  };

  const handleSaveSvg = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    const mod = await import('@/lib/botanical/export');
    const m = metricsRef.current;
    const svg = mod.buildBotanicalSvg(engine, m.width, m.height, activePal.bg, m.lt, {
      letters: lettersRef.current,
      S: m.Sd,
      colors: activePal.colors,
      boil: !m.reduce,
      recoil: 20,
      speed: 1,
      wither: 260,
      face: false,
    });
    mod.triggerDownload(
      new Blob([svg], { type: 'image/svg+xml' }),
      `${mod.sanitizeFileSlug(getLiveText())}.svg`,
    );
  };

  const handleExportVideo = async () => {
    const engine = engineRef.current;
    const scene = posterSceneRef.current;
    if (!engine || !scene || busy) return;
    if (!videoMime) {
      setStatus('Export video tidak didukung di browser ini. Gunakan PNG frames (.zip).');
      return;
    }
    setBusy(true);
    try {
      const mod = await import('@/lib/botanical/export');
      const slug = `chronicles-${mod.sanitizeFileSlug(posterText)}-${presetId}`;
      const message = await mod.exportPosterVideo({
        engine,
        scene,
        bg: activePal.bg,
        colors: activePal.colors,
        mimeType: videoMime,
        filenameBase: slug,
        onProgress: setStatus,
      });
      setStatus(message);
    } catch {
      setStatus('Gagal merekam video. Coba gunakan PNG frames (.zip).');
    } finally {
      setBusy(false);
    }
  };

  const handleExportFrames = async () => {
    const engine = engineRef.current;
    const scene = posterSceneRef.current;
    if (!engine || !scene || busy) return;
    setBusy(true);
    try {
      const mod = await import('@/lib/botanical/export');
      const slug = `chronicles-${mod.sanitizeFileSlug(posterText)}-${presetId}`;
      const message = await mod.exportPosterFramesZip({
        engine,
        scene,
        bg: activePal.bg,
        colors: activePal.colors,
        filenameBase: slug,
        onProgress: setStatus,
      });
      setStatus(message);
    } catch {
      setStatus('Gagal membuat arsip ZIP frame.');
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchMode = (next: 'type' | 'poster') => {
    if (next === 'poster' && mode !== 'poster') {
      const live = getLiveText();
      if (live) setPosterText(live.slice(0, 40));
    }
    setMode(next);
    if (next === 'type') {
      window.requestAnimationFrame(() => hiddenInputRef.current?.focus({ preventScroll: true }));
    }
  };

  const uiText = mode === 'type' ? activePal.colors.text : '#F4EFE6';
  const uiBorder =
    mode === 'type'
      ? activePal.palette.isLight
        ? 'rgba(36, 29, 20, 0.25)'
        : 'rgba(255, 255, 255, 0.25)'
      : '#3A3A38';

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{
        backgroundColor: mode === 'type' ? activePal.bg : '#111110',
        color: uiText,
      }}
    >
      <input
        ref={hiddenInputRef}
        aria-label="Ketik kata untuk menumbuhkan bunga poppy"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className="pointer-events-none fixed left-0 top-0 h-px w-px border-0 bg-transparent p-0 text-[16px] opacity-0"
      />

      {/* Top bar */}
      <div className="pointer-events-none fixed left-0 right-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-full border px-4 text-[0.875rem] font-medium no-underline transition-opacity hover:opacity-80"
            style={{
              borderColor: uiBorder,
              backgroundColor: mode === 'type' ? activePal.bg : '#111110',
              color: uiText,
            }}
          >
            ← Beranda
          </Link>
          <span className="font-serif-brand hidden text-[1.15rem] sm:inline">Chronicles</span>
        </div>

        <div
          role="tablist"
          aria-label="Mode Studio Chronicles"
          className="pointer-events-auto flex gap-1 rounded-full border p-1"
          style={{
            borderColor: uiBorder,
            backgroundColor: mode === 'type' ? activePal.bg : '#111110',
          }}
        >
          {(['type', 'poster'] as const).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => handleSwitchMode(tab)}
                className="min-h-[38px] cursor-pointer rounded-full border-0 px-4 text-[0.875rem] font-semibold transition-colors"
                style={{
                  backgroundColor: active ? uiText : 'transparent',
                  color: active ? (mode === 'type' ? activePal.bg : '#111110') : uiText,
                }}
              >
                {tab === 'type' ? 'Type' : 'Poster'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode: Type */}
      <div
        ref={stageWrapRef}
        className={`relative flex-1 ${mode === 'type' ? 'block' : 'hidden'}`}
      >
        <canvas
          ref={typeCanvasRef}
          onClick={() => hiddenInputRef.current?.focus({ preventScroll: true })}
          className="block h-full w-full cursor-text"
        />

        <div
          className="pointer-events-none fixed bottom-0 left-0 right-0 z-10 flex flex-wrap items-center justify-between gap-3 px-4 pb-5 sm:px-6"
          style={{ color: activePal.colors.text }}
        >
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] opacity-85">
            <span>ketik untuk menumbuhkan</span>
            <span>spasi potong tangkai</span>
            <span>backspace layu</span>
            <span>enter bersihkan</span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-full border px-2 py-1"
              style={{ borderColor: uiBorder, backgroundColor: activePal.bg }}
            >
              {BOTANICAL_PALETTES.map((pal, idx) => {
                const selected = idx === paletteIdx;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    aria-label={`Palet ${pal.name}`}
                    title={pal.name}
                    aria-pressed={selected}
                    onClick={() => setPaletteIdx(idx)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full p-0 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: pal.bg,
                      border: `1.5px solid ${selected ? activePal.colors.text : 'transparent'}`,
                    }}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: pal.flower }}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSavePng}
              className="min-h-[44px] cursor-pointer rounded-full border px-4 text-[0.85rem] font-semibold"
              style={{
                borderColor: uiBorder,
                backgroundColor: activePal.bg,
                color: activePal.colors.text,
              }}
            >
              PNG
            </button>
            <button
              type="button"
              onClick={handleSaveSvg}
              className="min-h-[44px] cursor-pointer rounded-full border px-4 text-[0.85rem] font-semibold"
              style={{
                borderColor: uiBorder,
                backgroundColor: activePal.bg,
                color: activePal.colors.text,
              }}
            >
              SVG
            </button>
          </div>
        </div>
      </div>

      {/* Mode: Poster */}
      <div
        className={`flex-1 overflow-y-auto pt-20 ${
          mode === 'poster'
            ? 'flex flex-col md:grid md:grid-cols-[minmax(290px,350px)_minmax(0,1fr)] md:overflow-hidden'
            : 'hidden'
        }`}
      >
        <aside className="order-2 flex flex-col gap-6 border-t border-[#262624] bg-[#161615] p-5 text-[#EDEDED] md:order-1 md:h-full md:overflow-y-auto md:border-r md:border-t-0">
          <div>
            <h1 className="font-serif-brand text-[1.8rem] text-white">Poster Studio</h1>
            <p className="mt-1 text-[0.85rem] text-[#A8A8A2]">
              1:1 · loop {activePreset.periodMs / 1000} detik · 30 fps
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="poster-words" className="text-[0.8rem] font-medium text-[#A8A8A2]">
              Kata (maksimal 40 karakter)
            </label>
            <input
              id="poster-words"
              type="text"
              maxLength={40}
              spellCheck={false}
              value={posterText}
              onChange={(event) => setPosterText(event.target.value)}
              className="font-serif-brand h-12 rounded-[10px] border border-[#2E2E2C] bg-[#0E0E0D] px-3 text-[1.25rem] text-white"
            />
            <button
              type="button"
              onClick={() => setSeed(Math.floor(Math.random() * 1e6))}
              className="min-h-[44px] self-start cursor-pointer rounded-full border border-[#3A3A38] bg-transparent px-4 text-[0.85rem] font-medium text-white hover:border-white"
            >
              Tumbuhkan ulang
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[0.8rem] font-medium text-[#A8A8A2]">Pola gerak</span>
            <div className="grid grid-cols-2 gap-2">
              {MOTION_PRESETS.map((preset, idx) => {
                const selected = preset.id === presetId;
                const isLastOdd = MOTION_PRESETS.length % 2 === 1 && idx === MOTION_PRESETS.length - 1;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPresetId(preset.id)}
                    className={`flex min-h-[56px] cursor-pointer flex-col items-start justify-center rounded-[10px] border px-3 py-2 text-left ${
                      isLastOdd ? 'col-span-2' : ''
                    }`}
                    style={{
                      borderColor: selected ? '#FFFFFF' : '#2E2E2C',
                      backgroundColor: selected ? '#232320' : 'transparent',
                      color: '#FFFFFF',
                    }}
                  >
                    <span className="text-[0.85rem] font-semibold">{preset.label}</span>
                    <span className="text-[0.72rem] text-[#A8A8A2]">{preset.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[0.8rem] font-medium text-[#A8A8A2]">Palet warna</span>
            <div className="grid grid-cols-2 gap-2">
              {BOTANICAL_PALETTES.map((pal, idx) => {
                const selected = idx === paletteIdx;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPaletteIdx(idx)}
                    className="flex cursor-pointer flex-col gap-1.5 rounded-[12px] border p-1.5 text-left"
                    style={{
                      borderColor: selected ? '#FFFFFF' : '#2E2E2C',
                      backgroundColor: selected ? '#232320' : 'transparent',
                      color: '#FFFFFF',
                    }}
                  >
                    <span
                      className="flex h-11 w-full items-center justify-center rounded-[8px]"
                      style={{ backgroundColor: pal.bg }}
                    >
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{ backgroundColor: pal.flower }}
                      />
                      <span
                        className="-ml-1 h-3 w-3 rounded-full"
                        style={{ backgroundColor: pal.stem }}
                      />
                      <span
                        className="font-serif-brand ml-2 text-[1.1rem]"
                        style={{ color: pal.text }}
                      >
                        Aa
                      </span>
                    </span>
                    <span className="px-1 text-[0.8rem] font-medium">{pal.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-[#262624] pt-5">
            <span className="text-[0.8rem] font-medium text-[#A8A8A2]">
              Export 1080 × 1080 loop
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={handleExportVideo}
              className="min-h-[48px] cursor-pointer rounded-full border-0 bg-white px-4 text-[0.9rem] font-semibold text-[#111110] disabled:opacity-50"
            >
              {busy
                ? 'Memproses…'
                : videoMime
                  ? `Export ${videoMime.includes('mp4') ? 'MP4' : 'WebM'} loop`
                  : 'Video tidak didukung'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleExportFrames}
              className="min-h-[48px] cursor-pointer rounded-full border border-[#3A3A38] bg-transparent px-4 text-[0.9rem] font-medium text-white hover:border-white disabled:opacity-50"
            >
              PNG frames (.zip)
            </button>
            <p aria-live="polite" className="min-h-[1.2rem] text-[0.8rem] text-[#A8A8A2]">
              {status}
            </p>
          </div>
        </aside>

        <section className="order-1 flex items-center justify-center p-4 md:order-2 md:h-full md:p-8">
          <canvas
            ref={posterCanvasRef}
            width={1080}
            height={1080}
            aria-label={`Pratinjau poster ${posterText}`}
            className="aspect-square w-full max-w-[560px] border border-[#262624] md:max-h-[calc(100svh-140px)] md:w-auto"
          />
        </section>
      </div>
    </div>
  );
}
