'use client';

import { useLayoutEffect, useRef } from 'react';

export function ProfilMotion({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let active = true;
    let revertFn: (() => void) | undefined;
    let destroyLenis: (() => void) | undefined;

    const timer = window.setTimeout(async () => {
      const motion = await import('@/lib/motion');
      if (!active || !ref.current) return;

      if (motion.isHematMode()) {
        document.body.classList.add('hemat');
        return;
      }

      const { destroy } = motion.initLenisWithScrollTrigger();
      destroyLenis = destroy;

      const { gsap } = motion;
      const ctx = gsap.context(() => {
        gsap.from('.profil-h1 .line > span', {
          yPercent: 110,
          duration: 0.9,
          stagger: 0.1,
          ease: 'expo.out',
        });

        ref.current?.querySelectorAll<HTMLElement>('[data-speed]').forEach((el) => {
          const speed = Number(el.dataset.speed ?? 0.9);
          gsap.to(el, {
            yPercent: (1 - speed) * 40,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          });
        });
      }, ref);

      revertFn = () => ctx.revert();
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      revertFn?.();
      destroyLenis?.();
      document.body.classList.remove('hemat');
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
