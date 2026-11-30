import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

export function isHematMode(): boolean {
  if (typeof window === 'undefined') return true;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const navConn = (
    navigator as Navigator & { connection?: NetworkInformationLike }
  ).connection;
  const saveData = Boolean(navConn?.saveData);
  const slowConn = /2g/.test(navConn?.effectiveType ?? '');
  return reducedMotion || saveData || slowConn;
}

export function initLenisWithScrollTrigger(): {
  lenis: Lenis;
  destroy: () => void;
} {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const onTick = (timeSeconds: number) => {
    lenis.raf(timeSeconds * 1000);
  };

  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  if (document.fonts) {
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh();
    });
  }

  return {
    lenis,
    destroy: () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
    },
  };
}

export function splitElementWords(el: HTMLElement): HTMLElement[] {
  const words = (el.textContent ?? '').trim().split(/\s+/).filter(Boolean);
  el.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(' ');
  return Array.from(el.querySelectorAll<HTMLElement>('.word'));
}

export { gsap, ScrollTrigger };
