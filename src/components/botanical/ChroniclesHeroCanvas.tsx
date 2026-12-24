'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BotanicalEngine,
  type GardenLetter,
  createCanvasBackend,
} from '@/lib/botanical/engine';
import {
  BOTANICAL_FONT_FAMILY,
  DEFAULT_PALETTE_INDEX,
  getPaletteByIndex,
} from '@/lib/botanical/palettes';

const WORD = 'Chronicles';
const HERO_SEED = 2027;
const INITIAL_DELAY_MS = 260;
const HOLD_DURATION_MS = 8000;
const ERASE_INTERVAL_MS = 95;
const RESTART_PAUSE_MS = 520;
const AUTO_FLY_INTERVAL_MS = 2000;
const TYPE_INTERVALS_MS = [170, 130, 145, 135, 150, 125, 140, 130, 155, 145];

type LoopPhase = 'typing' | 'holding' | 'erasing' | 'paused';

export function ChroniclesHeroCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const engine = new BotanicalEngine(ctx);
    const { colors } = getPaletteByIndex(DEFAULT_PALETTE_INDEX);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetScale = 120;
    let drawScale = 120;
    let fixedScale = 120;
    let caretX = 0;
    let caretY = 0;
    let targetCaretX = 0;
    let targetCaretY = 0;

    let allLetters: GardenLetter[] = [];
    let visibleCount = 0;
    let phase: LoopPhase = 'typing';
    let nextStepAt = 0;
    let holdStartedAt = 0;
    let nextAutoFlyAt = 0;
    let cycleCount = 0;

    let rafId = 0;
    let lastFrameTime = performance.now();
    let startTime = performance.now();
    let mounted = true;
    let lastTap: { t: number; x: number; y: number } | null = null;
    let lastPlant = 0;

    const buildLetters = () => {
      const density = width < 640 ? 0.85 : 1.08;
      // Keep the iconic opening bloom seed on cycle 0, then vary gently on subsequent cycles.
      const seed = cycleCount === 0 ? HERO_SEED : HERO_SEED + cycleCount * 37;
      allLetters = engine.buildWord(WORD, seed, {
        birthBase: 0,
        staggerMs: 0,
        density,
      });
      const fullMeasure = engine.layoutLetters(allLetters, width, height, false, {
        widthRatio: width < 640 ? 0.82 : 0.78,
        maxScaleRatio: width < 640 ? 0.44 : 0.48,
      });
      fixedScale = fullMeasure.S;
    };

    const layoutActive = (snap: boolean) => {
      if (!width || !height) return;
      const alive = allLetters.filter((l) => !l.dead && l.birth > 0);
      if (alive.length === 0) {
        targetCaretX = width / 2;
        targetCaretY = height / 2;
        if (snap) {
          caretX = targetCaretX;
          caretY = targetCaretY;
        }
        return;
      }

      let totalWidth = 0;
      const charWidths = alive.map((l) => {
        const w = engine.measureChar(l.ch) * fixedScale;
        totalWidth += w;
        return w;
      });
      let cursorX = width / 2 - totalWidth / 2;
      const baseY = height / 2 + 0.33 * fixedScale;
      alive.forEach((l, i) => {
        const w = charWidths[i];
        l.tx = cursorX + w / 2;
        l.ty = baseY;
        l.tw = w;
        cursorX += w;
      });

      targetScale = fixedScale;
      const last = alive[alive.length - 1];
      targetCaretX = (last.tx ?? width / 2) + (last.tw ?? 0) / 2 + 0.065 * fixedScale;
      targetCaretY = (last.ty ?? height / 2) - 0.34 * fixedScale;

      alive.forEach((l) => {
        if (snap || l.x === undefined || l.y === undefined) {
          l.x = l.tx;
          l.y = l.ty;
        }
      });

      if (snap) {
        drawScale = fixedScale;
        caretX = targetCaretX;
        caretY = targetCaretY;
      }
    };

    const resizeCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      if (!allLetters.length) {
        buildLetters();
      } else {
        const fullMeasure = engine.layoutLetters(allLetters, width, height, false, {
          widthRatio: width < 640 ? 0.82 : 0.78,
          maxScaleRatio: width < 640 ? 0.44 : 0.48,
        });
        fixedScale = fullMeasure.S;
      }

      layoutActive(true);
    };

    const stepSequence = (now: number) => {
      if (phase === 'typing') {
        if (visibleCount < allLetters.length) {
          const letter = allLetters[visibleCount];
          letter.birth = now;
          letter.tb = now;
          letter.dead = null;
          visibleCount += 1;
          layoutActive(visibleCount === 1);

          if (visibleCount >= allLetters.length) {
            phase = 'holding';
            holdStartedAt = now;
            nextStepAt = now + HOLD_DURATION_MS;
          } else {
            const gap = TYPE_INTERVALS_MS[visibleCount % TYPE_INTERVALS_MS.length] ?? 140;
            nextStepAt = now + gap;
          }
        }
        return;
      }

      if (phase === 'holding') {
        phase = 'erasing';
        nextStepAt = now;
        return;
      }

      if (phase === 'erasing') {
        const alive = allLetters.filter((l) => !l.dead && l.birth > 0);
        const last = alive[alive.length - 1];
        if (!last) {
          phase = 'paused';
          nextStepAt = now + RESTART_PAUSE_MS;
          return;
        }
        last.dead = now;
        layoutActive(false);
        nextStepAt = now + ERASE_INTERVAL_MS;
        return;
      }

      // paused -> start fresh typing cycle
      cycleCount += 1;
      visibleCount = 0;
      buildLetters();
      layoutActive(true);
      phase = 'typing';
      nextStepAt = now + INITIAL_DELAY_MS;
    };

    const spawnRandomButterfly = () => {
      if (!width || !height) return;
      const rx = width * (0.12 + Math.random() * 0.76);
      const ry = height * (0.16 + Math.random() * 0.68);
      engine.spawnButterfly(rx, ry, width, height, drawScale);
    };

    const drawFrame = (now: number, dt: number, allowBoil: boolean) => {
      if (!width || !height) return;

      if (!reduceMotion && !document.hidden) {
        if (now >= nextStepAt) {
          stepSequence(now);
        }
        if (now >= nextAutoFlyAt) {
          spawnRandomButterfly();
          nextAutoFlyAt = now + AUTO_FLY_INTERVAL_MS;
        }
      }

      const rendered = allLetters.filter((l) => {
        if (reduceMotion) return true;
        if (l.birth <= 0) return false;
        return !(l.dead && now - l.dead > 320);
      });

      if (!reduceMotion) {
        // Silky spring glide matching Chronicles Studio typing physics.
        const k = 1 - Math.exp(-dt / 95);
        drawScale += (targetScale - drawScale) * k;
        caretX += (targetCaretX - caretX) * k;
        caretY += (targetCaretY - caretY) * k;
        for (const l of rendered) {
          if (!l.dead && l.tx !== undefined && l.ty !== undefined) {
            l.x = (l.x ?? l.tx) + (l.tx - (l.x ?? l.tx)) * k;
            l.y = (l.y ?? l.ty) + (l.ty - (l.y ?? l.ty)) * k;
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const backend = createCanvasBackend(ctx);

      if (rendered.length > 0) {
        engine.render(backend, now, {
          letters: rendered,
          S: drawScale,
          colors,
          boil: allowBoil,
          recoil: 20,
          speed: 1,
          wither: 260,
          textAll: reduceMotion,
          face: !reduceMotion,
        });
      }

      if (!reduceMotion) {
        engine.drawFlies(backend, now, width, height, colors);
        engine.drawPlantedPoppies(backend, ctx, now, width, height, drawScale, colors);

        let caretAlpha = 0;
        if (phase === 'typing' || phase === 'erasing') {
          caretAlpha = 0.9;
        } else if (phase === 'paused') {
          caretAlpha = Math.floor((now - nextStepAt + RESTART_PAUSE_MS) / 260) % 2 === 0 ? 0.85 : 0.2;
        } else if (phase === 'holding') {
          const elapsed = now - holdStartedAt;
          if (elapsed < 1050) {
            caretAlpha = Math.floor(elapsed / 420) % 2 === 0 ? 0.85 : 0.2;
          } else if (elapsed < 1650) {
            caretAlpha = (1 - (elapsed - 1050) / 600) * 0.8;
          }
        }

        if (caretAlpha > 0.02) {
          const ch = 0.78 * drawScale;
          const cw = Math.max(2, drawScale * 0.026);
          ctx.globalAlpha = caretAlpha;
          backend.rect(caretX - cw / 2, caretY - ch / 2, cw, ch, colors.text);
          ctx.globalAlpha = 1;
        }
      }
    };

    const init = () => {
      if (!mounted) return;
      engine.clearWidthCache();
      startTime = performance.now();
      lastFrameTime = startTime;
      allLetters = [];
      visibleCount = 0;
      cycleCount = 0;
      phase = 'typing';
      resizeCanvas();

      if (reduceMotion) {
        allLetters.forEach((l) => {
          l.birth = 1;
          l.tb = 1;
          l.dead = null;
        });
        visibleCount = allLetters.length;
        layoutActive(true);
        setCanvasReady(true);
        drawFrame(startTime + 1e5, 16, false);
        return;
      }

      drawScale = fixedScale;
      targetScale = fixedScale;
      caretX = width / 2;
      caretY = height / 2;
      targetCaretX = caretX;
      targetCaretY = caretY;
      nextStepAt = startTime + INITIAL_DELAY_MS;
      nextAutoFlyAt = startTime + AUTO_FLY_INTERVAL_MS;
      setCanvasReady(true);

      const loop = () => {
        if (!mounted) return;
        const now = performance.now();
        const dt = Math.min(64, now - lastFrameTime);
        lastFrameTime = now;
        drawFrame(now, dt, true);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !reduceMotion) {
        const now = performance.now();
        lastFrameTime = now;
        nextAutoFlyAt = now + AUTO_FLY_INTERVAL_MS;
        if (phase === 'holding') {
          nextStepAt = Math.max(nextStepAt, now + 1200);
        }
      }
    };

    // Wait briefly for Playfair Display so vine bridge measurements match the real serif glyphs.
    if (document.fonts) {
      Promise.race([
        document.fonts.load(`600 100px ${BOTANICAL_FONT_FAMILY}`),
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ])
        .then(init)
        .catch(init);
    } else {
      init();
    }

    const observer = new ResizeObserver(() => {
      resizeCanvas();
      if (reduceMotion) drawFrame(startTime + 1e5, 16, false);
    });
    observer.observe(wrap);

    const handlePointerMove = (event: PointerEvent) => {
      if (reduceMotion || event.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      engine.setPointer(event.clientX - rect.left, event.clientY - rect.top);
    };

    const handlePointerLeave = () => {
      engine.setPointer(null, null);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (reduceMotion) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      engine.spawnButterfly(x, y, width, height, drawScale);

      const now = performance.now();
      const prev = lastTap;
      lastTap = { t: now, x, y };
      if (
        prev &&
        now - prev.t < 360 &&
        Math.hypot(x - prev.x, y - prev.y) < 42 &&
        now - lastPlant > 1200
      ) {
        lastPlant = now;
        lastTap = null;
        engine.plantPoppy(x / width, y / height, Math.floor(Math.random() * 1e6));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointerdown', handlePointerDown);

    return () => {
      mounted = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative w-full h-[clamp(210px,38vw,440px)] select-none"
      style={{ touchAction: 'pan-y' }}
    >
      <h1
        className={`font-serif-brand pointer-events-none flex h-full w-full items-center justify-center text-[clamp(3.3rem,14.5vw,12rem)] leading-none tracking-[-0.02em] text-[var(--butter-tinta)] transition-opacity duration-200 ${
          canvasReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        Chronicles
      </h1>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full cursor-pointer"
      />
    </div>
  );
}
