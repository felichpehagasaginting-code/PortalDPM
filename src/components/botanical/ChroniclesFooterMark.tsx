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
const FOOTER_SEED = 409;

export function ChroniclesFooterMark() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new BotanicalEngine(ctx);
    const { colors } = getPaletteByIndex(DEFAULT_PALETTE_INDEX);
    let letters: GardenLetter[] = [];
    let mounted = true;

    const drawStatic = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      if (!letters.length) {
        letters = engine.buildWord(WORD, FOOTER_SEED, {
          birthBase: 0,
          staggerMs: 0,
          density: rect.width < 640 ? 0.72 : 0.92,
        });
      }

      const res = engine.layoutLetters(letters, rect.width, rect.height, false, {
        widthRatio: rect.width < 640 ? 0.84 : 0.86,
        maxScaleRatio: 0.56,
      });
      letters.forEach((l) => {
        l.x = l.tx;
        l.y = l.ty;
      });

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      const backend = createCanvasBackend(ctx);
      engine.render(backend, 1e5, {
        letters,
        S: res.S,
        colors,
        boil: false,
        recoil: 20,
        speed: 1,
        wither: 260,
        textAll: true,
        face: false,
      });
      setReady(true);
    };

    const start = () => {
      if (!mounted) return;
      engine.clearWidthCache();
      letters = [];
      drawStatic();
    };

    if (document.fonts) {
      Promise.race([
        document.fonts.load(`600 100px ${BOTANICAL_FONT_FAMILY}`),
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ])
        .then(start)
        .catch(start);
    } else {
      start();
    }

    const observer = new ResizeObserver(drawStatic);
    observer.observe(wrap);

    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="fw relative mt-4 h-[clamp(140px,24vw,290px)] w-full overflow-hidden select-none"
    >
      <div
        aria-hidden={ready}
        className={`font-serif-brand flex h-full w-full items-center justify-center whitespace-nowrap text-[clamp(3.2rem,14vw,11.5rem)] leading-[0.85] tracking-[-0.03em] text-[var(--butter-tinta)] transition-opacity duration-200 ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      >
        Chronicles
      </div>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Wordmark Chronicles berhias bunga poppy"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </div>
  );
}
