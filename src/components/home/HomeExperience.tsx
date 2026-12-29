'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ChroniclesHeroCanvas } from '@/components/botanical/ChroniclesHeroCanvas';
import { LevelGlyph } from '@/components/regulasi/LevelGlyph';
import type { HomeSummaryData } from '@/lib/data';
import type { EventCategory } from '@/types/database';

const MISI_PANELS = [
  {
    title: 'Legislasi presisi',
    desc: 'Setiap aturan punya naskah akademik dan uji publik 7 hari sebelum disahkan.',
    linkLabel: 'Lihat regulasi',
    href: '/regulasi',
  },
  {
    title: 'Pengawasan terukur',
    desc: 'Program kerja eksekutif dinilai dengan empat bobot yang disepakati di awal periode.',
    linkLabel: 'Lihat rapor KPI',
    href: '/rapor',
  },
  {
    title: 'Advokasi berbasis riset',
    desc: 'Survei kesejahteraan asrama, praktikum, dan PKL jadi bahan Policy Brief ke Direktorat.',
    linkLabel: 'Lihat riset SKMA',
    href: '/riset',
  },
  {
    title: 'Transparansi dan perlindungan',
    desc: 'Risalah sidang terbuka, dan identitas pelapor tidak pernah dibuka ke pihak terlapor.',
    linkLabel: 'Sampaikan aspirasi',
    href: '/aspirasi',
  },
  {
    title: 'Kaderisasi dan sinergi',
    desc: 'Sekolah Legislatif Vokasi menyiapkan minimal 40 kader dari lima program studi.',
    linkLabel: 'Daftar SELEGTIF CWE',
    href: '/agenda#selegtif',
  },
] as const;

const HIERARCHY_LEVELS: Array<{
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  desc: string;
}> = [
  {
    level: 1,
    title: 'Anggaran Dasar dan Anggaran Rumah Tangga',
    desc: 'Konstitusi tertinggi IKM Poltek CWE. Seluruh peraturan di bawahnya wajib tunduk dan tidak boleh bertentangan dengannya.',
  },
  {
    level: 2,
    title: 'Ketetapan DPM',
    desc: 'Keputusan Sidang Paripurna atau Pleno yang mengikat seluruh anggota dewan serta kebijakan besar antar-kepengurusan.',
  },
  {
    level: 3,
    title: 'Undang-Undang Mahasiswa',
    desc: 'Produk legislasi utama DPM untuk tata kelola ormawa dan advokasi mahasiswa, selalu melewati uji publik 7 hari.',
  },
  {
    level: 4,
    title: 'Peraturan DPM',
    desc: 'Peraturan pelaksana dari UU atau TAP, seperti tata tertib sidang hibrida masa PKL dan mekanisme kerja.',
  },
  {
    level: 5,
    title: 'Keputusan Ketua Umum',
    desc: 'Keputusan operasional kepengurusan, seperti penugasan pengawas lapangan, kepanitiaan, dan pengurus cadangan.',
  },
];

const LEGISLATION_STEPS = [
  {
    num: 1,
    title: 'Perencanaan PROLEGMAS',
    desc: 'Daftar RUU prioritas ditetapkan maksimal 14 hari setelah pelantikan.',
  },
  {
    num: 2,
    title: 'Naskah Akademik dan draf',
    desc: 'Komisi I menyusun naskah dan draf RUU maksimal 14 hari kerja.',
  },
  {
    num: 3,
    title: 'Uji publik, 7 hari',
    desc: 'Semua mahasiswa boleh memberi masukan per pasal.',
  },
  {
    num: 4,
    title: 'Pembahasan dan paripurna',
    desc: 'Daftar Inventarisasi Masalah (DIM) dibahas, lalu disahkan di Sidang Paripurna.',
  },
  {
    num: 5,
    title: 'Pengundangan di JDIH',
    desc: 'Aturan resmi terbit di portal maksimal H+3 setelah disahkan.',
  },
] as const;

const STRUKTUR_ITEMS = [
  {
    title: 'Dewan Inti',
    naungan: null,
    desc: 'Ketua Umum, dua Wakil Ketua Umum, Sekretaris Jenderal, dan Bendahara Umum. Memimpin sidang paripurna dan diplomasi ke Direktorat.',
  },
  {
    title: 'Komisi I, Hukum dan Legislasi',
    naungan: 'Naungan Wakil Ketua Umum I',
    desc: 'Menyusun RUU, naskah akademik, dan memfasilitasi uji publik.',
  },
  {
    title: 'Komisi II, Pengawasan dan Audit',
    naungan: 'Naungan Wakil Ketua Umum I',
    desc: 'Menilai program kerja BEM dan HIMA dengan kartu skor KPI dan mengaudit LPJ maksimal H+14.',
  },
  {
    title: 'Komisi III, Aspirasi dan Riset',
    naungan: 'Naungan Wakil Ketua Umum II',
    desc: 'Mengelola layanan aspirasi 24 jam, survei SKMA, dan Policy Brief ke Direktorat.',
  },
  {
    title: 'Badan Kehormatan (Badan TI & PDD, PSDO, dan Kestari)',
    naungan: 'Naungan Ketua Umum dan Wakil Ketua Umum II',
    desc: 'Terdiri dari Badan TI dan PDD (portal JDIH, sistem informasi, publikasi), Badan PSDO (kaderisasi SELEGTIF CWE), serta Badan Kestari (inventaris dan kesekretariatan sidang), yang bersama-sama mengawal kode etik dan Pakta Integritas.',
  },
] as const;

const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  paripurna: 'Sidang Paripurna',
  rkd: 'Rapat Kerja Daerah',
  ormawa: 'Agenda Ormawa',
  kaderisasi: 'SELEGTIF CWE',
  lainnya: 'Agenda',
};

function formatStat(n: number | null, suffix = '', decimals = 0): string {
  if (n === null || Number.isNaN(n)) return 'Belum ada data';
  return (
    n.toLocaleString('id-ID', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) + suffix
  );
}

export function HomeExperience({ data }: { data: HomeSummaryData }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [ticketInput, setTicketInput] = useState('');
  const [ticketError, setTicketError] = useState('');
  const [activeHierarchyLevel, setActiveHierarchyLevel] = useState<1 | 2 | 3 | 4 | 5>(1);

  useEffect(() => {
    document.body.classList.add('home-body-bg');
    return () => {
      document.body.classList.remove('home-body-bg', 'hemat');
      document.documentElement.classList.remove('js');
    };
  }, []);

  useLayoutEffect(() => {
    let active = true;
    let revertFn: (() => void) | undefined;
    let destroyLenis: (() => void) | undefined;
    let onScrollHide: (() => void) | undefined;

    const timer = window.setTimeout(async () => {
      const motion = await import('@/lib/motion');
      if (!active || !rootRef.current) return;

      const manifestoEl = rootRef.current.querySelector<HTMLElement>('.mf');
      const words = manifestoEl ? motion.splitElementWords(manifestoEl) : [];

      if (motion.isHematMode()) {
        document.body.classList.add('hemat');
        rootRef.current.querySelectorAll('.step').forEach((el) => el.classList.add('on'));
        return;
      }

      document.documentElement.classList.add('js');
      const { lenis, destroy } = motion.initLenisWithScrollTrigger();
      destroyLenis = destroy;

      const header = document.getElementById('site-header');
      onScrollHide = () => {
        if (!header) return;
        header.classList.toggle('hide', lenis.direction === 1 && lenis.scroll > 200);
      };
      lenis.on('scroll', onScrollHide);

      const { gsap, ScrollTrigger } = motion;

      const ctx = gsap.context(() => {
        // Global top scroll progress
        gsap.to('#scroll-progress', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: true },
        });

        // 1. Hero entrance (single sequence < 1.6s)
        const animateCounters = () => {
          rootRef.current?.querySelectorAll<HTMLElement>('.stat-val[data-n]').forEach((el) => {
            const target = Number(el.dataset.n);
            const decimals = Number(el.dataset.d || 0);
            const suffix = el.dataset.s || '';
            if (Number.isNaN(target)) return;
            const obj = { v: 0 };
            gsap.to(obj, {
              v: target,
              duration: 1.4,
              ease: 'power2.out',
              onUpdate: () => {
                el.textContent =
                  obj.v.toLocaleString('id-ID', {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                  }) + suffix;
              },
            });
          });
        };

        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from('.hero-fade', { autoAlpha: 0, y: 16, duration: 0.7, stagger: 0.08 })
          .add(animateCounters, '-=0.5');

        const mm = gsap.matchMedia();
        mm.add({ d: '(min-width: 768px)', m: '(max-width: 767px)' }, (mCtx) => {
          const mob = Boolean(mCtx.conditions?.m);

          // Hero parallax
          rootRef.current?.querySelectorAll<HTMLElement>('[data-speed]').forEach((el) => {
            let speed = Number(el.dataset.speed ?? 1);
            if (mob) speed = 1 - (1 - speed) / 2;
            gsap.to(el, {
              y: () => (1 - speed) * window.innerHeight,
              ease: 'none',
              scrollTrigger: {
                trigger: '.hero',
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            });
          });

          gsap.to('.hero-brand-wrap', {
            y: () => -window.innerHeight * (mob ? 0.04 : 0.08),
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });

          // 2. Manifesto (Pin 1)
          if (words.length > 0) {
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: '.manifesto-section',
                  start: 'top top',
                  end: '+=150%',
                  pin: true,
                  scrub: true,
                  anticipatePin: 1,
                },
              })
              .to(
                '.manifesto-section',
                { backgroundColor: '#22301F', color: '#F6F1E6', duration: 0.25, ease: 'none' },
                0,
              )
              .fromTo(
                words,
                { opacity: 0.18 },
                { opacity: 1, duration: 0.1, stagger: 0.65 / words.length, ease: 'none' },
                0.2,
              );
          }

          // KPI bars entrance
          if (rootRef.current?.querySelector('.trk i')) {
            gsap.from('.trk i', {
              scaleX: 0,
              duration: 1.1,
              ease: 'expo.out',
              stagger: 0.08,
              scrollTrigger: { trigger: '.angka-section', start: 'top 65%' },
            });
          }

          // 4. Lima Misi (Pin 2 + Horizontal scroll)
          const track = rootRef.current?.querySelector<HTMLElement>('.misi-track');
          if (track) {
            const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
            const factor = mob ? 1.1 : 1;
            const segs = rootRef.current?.querySelectorAll<HTMLElement>('.misi-seg i') ?? [];
            const tw = gsap.to(track, {
              x: () => -dist(),
              ease: 'none',
              scrollTrigger: {
                trigger: '.misi-section',
                start: 'top top',
                end: () => '+=' + dist() * factor,
                pin: true,
                scrub: true,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                  segs.forEach((bar, idx) => {
                    const p = Math.min(1, Math.max(0, self.progress * 5 - idx));
                    bar.style.transform = `scaleX(${p})`;
                  });
                },
              },
            });

            rootRef.current?.querySelectorAll<HTMLElement>('.misi-panel .big').forEach((titleEl) => {
              gsap.fromTo(
                titleEl,
                { x: 30 },
                {
                  x: -30,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: titleEl.parentElement,
                    containerAnimation: tw,
                    start: 'left right',
                    end: 'right left',
                    scrub: true,
                  },
                },
              );
            });

            const panels = Array.from(
              rootRef.current?.querySelectorAll<HTMLElement>('.misi-panel') ?? [],
            );
            panels.forEach((panel, idx) => {
              const link = panel.querySelector('a');
              if (!link) return;
              link.addEventListener('focus', () => {
                const st = tw.scrollTrigger;
                if (!st) return;
                const targetY =
                  st.start + (st.end - st.start) * (idx / Math.max(1, panels.length - 1));
                lenis.scrollTo(targetY, { immediate: true });
              });
            });
          }

          // 5. Alur Legislasi (Pin 3)
          const steps = rootRef.current?.querySelectorAll<HTMLElement>('.step') ?? [];
          const dots = rootRef.current?.querySelectorAll<HTMLElement>('.alur-dots i') ?? [];
          const railBar = rootRef.current?.querySelector<HTMLElement>('.alur-rail i');
          if (railBar) railBar.style.transform = 'scaleY(0.2)';

          ScrollTrigger.create({
            trigger: '.alur-section',
            start: 'top top',
            end: '+=250%',
            pin: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              const idx = Math.min(4, Math.floor(self.progress * 5));
              steps.forEach((el, j) => el.classList.toggle('on', j === idx));
              dots.forEach((el, j) => el.classList.toggle('on', j === idx));
              if (railBar) railBar.style.transform = `scaleY(${(idx + 1) / 5})`;
            },
          });

          // 7. Aspirasi CTA headline
          gsap.from('.asp-section .line > span', {
            yPercent: 110,
            duration: 0.9,
            stagger: 0.1,
            ease: 'expo.out',
            scrollTrigger: { trigger: '.asp-section', start: 'top 65%' },
          });

          // 8. Footer wordmark reveal parallax
          if (document.querySelector('.fw')) {
            gsap.fromTo(
              '.fw',
              { yPercent: 25 },
              {
                yPercent: 0,
                ease: 'none',
                scrollTrigger: {
                  trigger: '.asp-section',
                  start: 'bottom bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              },
            );
          }
        });
      }, rootRef);

      revertFn = () => ctx.revert();
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      revertFn?.();
      destroyLenis?.();
    };
  }, []);

  function handleTrackSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = ticketInput.trim().toUpperCase();
    if (!cleaned) {
      setTicketError('Masukkan kode tiket, misalnya ASP-2026-0001.');
      return;
    }
    setTicketError('');
    router.push(`/aspirasi?kode=${encodeURIComponent(cleaned)}#lacak`);
  }

  const sampleKpi = data.sampleKpi;

  return (
    <div ref={rootRef}>
      <div id="scroll-progress" className="progress-top" aria-hidden="true" />
      <Header fixed tone="butter" />

      <main id="isi" tabIndex={-1} className="home-main">
        {/* 1. Hero — nuansa Linen & tipografi botani Chronicles */}
        <section className="hero relative flex min-h-[100svh] flex-col justify-between overflow-hidden border-b border-[var(--butter-garis)] bg-[var(--butter)] pb-8 pt-24 text-[var(--butter-tinta)]">
          <div className="wrap relative flex w-full flex-1 flex-col justify-center">
            <p className="hero-fade mb-2 text-[0.95rem] font-medium text-[var(--butter-redam)]">
              Catatan terbuka DPM Poltek CWE, periode {data.meta.periode}
            </p>

            <div className="hero-brand-wrap -mx-2 sm:mx-0">
              <ChroniclesHeroCanvas />
            </div>

            <p className="hero-fade mt-1 text-[0.82rem] font-medium text-[var(--butter-redam)]">
              Ketuk area ini untuk memanggil kupu-kupu, ketuk ganda untuk menanam bunga.
            </p>
          </div>

          <div className="wrap relative w-full">
            <div className="mt-4 grid gap-5 md:grid-cols-[5fr_7fr] md:items-end">
              <p className="hero-fade max-w-[38ch] text-[1.12rem] leading-[1.5]">
                Aturan kampus, suara mahasiswa, dan catatan kerja kami. Ditulis terbuka supaya bisa
                kamu cek kapan saja.
              </p>
              <div className="hero-fade flex flex-wrap items-center gap-3">
                <Link href="/regulasi" className="btn btn-butter-p">
                  Cari regulasi
                </Link>
                <Link href="/aspirasi" className="btn btn-butter-a">
                  Sampaikan aspirasi
                </Link>
                <Link href="/studio" className="btn btn-butter-s">
                  Studio Chronicles
                </Link>
              </div>
            </div>

            <div className="hero-fade mt-7 grid grid-cols-2 gap-4 border-t border-[var(--butter-tinta)] pt-4 md:grid-cols-4">
              <div>
                <b
                  className="stat-val disp tabular block text-[clamp(1.6rem,3.4vw,2.8rem)] leading-none"
                  data-n={data.activeRegulationsCount ?? undefined}
                >
                  {formatStat(data.activeRegulationsCount)}
                </b>
                <span className="text-[0.85rem] text-[var(--butter-redam)]">
                  regulasi aktif di JDIH
                </span>
              </div>
              <div>
                <b
                  className="stat-val disp tabular block text-[clamp(1.6rem,3.4vw,2.8rem)] leading-none"
                  data-n={data.passedBillsCount ?? undefined}
                  data-s={` / ${data.totalPriorityBills}`}
                >
                  {data.passedBillsCount !== null
                    ? `${data.passedBillsCount} / ${data.totalPriorityBills}`
                    : 'Belum ada data'}
                </b>
                <span className="text-[0.85rem] text-[var(--butter-redam)]">
                  RUU prioritas disahkan
                </span>
              </div>
              <div>
                <b
                  className="stat-val disp tabular block text-[clamp(1.6rem,3.4vw,2.8rem)] leading-none"
                  data-n={data.respondedWithin48hPct ?? undefined}
                  data-s="%"
                >
                  {formatStat(data.respondedWithin48hPct, '%')}
                </b>
                <span className="text-[0.85rem] text-[var(--butter-redam)]">
                  aspirasi dibalas dalam 48 jam
                </span>
              </div>
              <div>
                <b
                  className="stat-val disp tabular block text-[clamp(1.6rem,3.4vw,2.8rem)] leading-none"
                  data-n={data.avgKpiScore ?? undefined}
                  data-d={1}
                >
                  {formatStat(data.avgKpiScore, '', 1)}
                </b>
                <span className="text-[0.85rem] text-[var(--butter-redam)]">
                  rata-rata skor KPI program kerja
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Manifesto (Pin 1) */}
        <section
          className="manifesto-section flex min-h-[100svh] items-center bg-[var(--kertas)] text-[var(--tinta)]"
          id="manifesto"
        >
          <div className="wrap py-16">
            <p className="mb-5 text-[0.95rem] font-medium opacity-70">
              Visi Periode {data.meta.periode}
            </p>
            <h2 className="mf max-w-[24ch] text-[clamp(2rem,4.8vw,4.2rem)] leading-[1.1]">
              Mewujudkan DPM Poltek CWE sebagai parlemen vokasi yang presisi, transparan, dan
              akuntabel dalam mengawal konstitusi serta kesejahteraan mahasiswa seluruh program
              studi.
            </h2>
          </div>
        </section>

        {/* 3. Angka terbuka & Rapor per ormawa */}
        <section
          className="angka-section bg-[var(--pelepah)] py-[clamp(96px,14vw,200px)] text-[var(--kertas)]"
          id="angka"
        >
          <div className="wrap">
            <div className="grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
              <div>
                <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">
                  Penilaian yang bisa kamu lihat sendiri.
                </h2>
                <p className="mt-4 max-w-[46ch] opacity-85">
                  Setiap program kerja ormawa dinilai dengan empat bobot. Skor 65 ke atas lulus.
                  Di bawah itu, program kerja masuk pembinaan.
                </p>

                {data.activeConsultationBill && (
                  <div className="mt-8 rounded-[12px] bg-[var(--butter-poppy-teks)] p-5 text-[#F6F1E6]">
                    <p className="text-[0.85rem] font-semibold">
                      Uji publik aktif, sisa {data.activeConsultationBill.daysLeft} hari
                    </p>
                    <p className="disp mt-1 text-[1.35rem] leading-tight">
                      {data.activeConsultationBill.title}
                    </p>
                    <Link
                      href={`/regulasi/prolegmas?bill=${data.activeConsultationBill.slug}#uji-publik`}
                      className="btn btn-p mt-4"
                    >
                      Kirim masukan pasal
                    </Link>
                  </div>
                )}
              </div>

              <div>
                {sampleKpi ? (
                  <>
                    <div className="mb-4 text-[0.9rem] opacity-85">
                      Contoh data nyata: {sampleKpi.ormawa} — {sampleKpi.program} (Skor total{' '}
                      <span className="tabular font-semibold">{sampleKpi.total}</span>)
                    </div>
                    <div className="grid gap-6">
                      {[
                        { label: 'Kesesuaian GBHPK, bobot 25%', val: sampleKpi.score_gbhpk },
                        { label: 'Efisiensi anggaran, bobot 30%', val: sampleKpi.score_budget },
                        {
                          label: 'Partisipasi peserta, bobot 25%',
                          val: sampleKpi.score_participation,
                        },
                        { label: 'Administrasi dan waktu, bobot 20%', val: sampleKpi.score_admin },
                      ].map((row) => (
                        <div key={row.label}>
                          <div className="tabular mb-2 flex justify-between text-[0.95rem]">
                            <span>{row.label}</span>
                            <span>{row.val}</span>
                          </div>
                          <div className="trk relative h-2 rounded bg-[rgba(251,244,220,0.2)]">
                            <i
                              className="block h-full origin-left rounded bg-[var(--kertas)]"
                              style={{ width: `${Math.min(100, Math.max(0, row.val))}%` }}
                            />
                            <span
                              className="pointer-events-none absolute -top-2 -bottom-2 left-[65%] border-l-2 border-dashed border-[var(--buah)]"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <span className="mt-3 ml-[65%] inline-block -translate-x-1/2 text-[0.8rem] text-[#FFAB85]">
                      Batas lulus 65
                    </span>
                  </>
                ) : (
                  <div className="rounded-[12px] border border-[rgba(251,244,220,0.28)] p-6">
                    <p className="max-w-[50ch] opacity-90">
                      Belum ada data evaluasi KPI yang diterbitkan untuk periode {data.meta.periode}.
                      Penilaian kuartalan dihitung otomatis berdasarkan bobot GBHPK 25%, Anggaran
                      30%, Partisipasi 25%, dan Administrasi 20%.
                    </p>
                    <Link href="/rapor" className="link-u mt-3 text-[var(--kertas)]">
                      Lihat rapor KPI
                    </Link>
                  </div>
                )}

                {/* Rapor rata-rata per ormawa (diadopsi dari prototipe, 100% data nyata DB) */}
                {data.ormawaKpiSummary.length > 0 && (
                  <div className="mt-12 border-t border-[rgba(238,241,235,0.2)] pt-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h3 className="disp text-[1.45rem]">Rata-rata skor per ormawa</h3>
                      <Link href="/rapor" className="link-u text-[0.9rem] text-[var(--kertas)]">
                        Lihat rapor lengkap
                      </Link>
                    </div>
                    <p className="mt-1 text-[0.85rem] opacity-75">
                      Bar oranye menandakan rata-rata di bawah batas lulus 65 dan masuk pembinaan.
                    </p>

                    <div className="mt-6 space-y-5">
                      {data.ormawaKpiSummary.map((item) => {
                        const warn = item.flag === 'pembinaan';
                        return (
                          <div
                            key={item.ormawa}
                            className="grid gap-2 md:grid-cols-[220px_1fr_54px] md:items-center md:gap-4"
                          >
                            <div>
                              <span className="block text-[0.95rem] font-medium">
                                {item.ormawa}
                              </span>
                              <small className="text-[0.8rem] opacity-70">
                                {warn ? 'Perlu pembinaan' : 'Lulus'} ({item.count} program)
                              </small>
                            </div>
                            <div className="trk relative h-2 rounded bg-[rgba(251,244,220,0.2)]">
                              <i
                                className={`block h-full origin-left rounded ${
                                  warn ? 'bg-[var(--buah)]' : 'bg-[var(--kertas)]'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(0, item.avgTotal))}%` }}
                              />
                              <span
                                className="pointer-events-none absolute -top-2 -bottom-2 left-[65%] border-l-2 border-dashed border-[var(--buah)]"
                                aria-hidden="true"
                              />
                            </div>
                            <b
                              className={`disp tabular text-right text-[1.05rem] ${
                                warn ? 'text-[#FFAB85]' : ''
                              }`}
                            >
                              {item.avgTotal.toLocaleString('id-ID', {
                                minimumFractionDigits: 1,
                                maximumFractionDigits: 1,
                              })}
                            </b>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Lima Misi (Pin 2 + Horizontal Scroll) */}
        <section
          className="misi-section flex h-[100svh] flex-col justify-center gap-7 overflow-hidden bg-[var(--kertas)] pt-[70px]"
          id="misi"
        >
          <div className="wrap w-full">
            <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Lima misi, satu parlemen.</h2>
          </div>

          <div className="misi-track flex w-max gap-6 px-5 md:px-10 min-[1100px]:px-16">
            {MISI_PANELS.map((panel, index) => (
              <article
                key={panel.title}
                className={`misi-panel flex h-[min(52svh,440px)] flex-[0_0_84vw] flex-col justify-between overflow-hidden rounded-[20px] border border-[var(--garis)] p-6 md:flex-[0_0_70vw] md:px-10 md:py-8 ${
                  index % 2 === 1 ? 'bg-[var(--garis)]' : 'bg-[var(--lembar)]'
                }`}
              >
                <div className="big disp max-w-[11ch] text-[clamp(2.4rem,6.2vw,5.5rem)] leading-[0.98] tracking-[-0.04em]">
                  {panel.title}
                </div>
                <div>
                  <p className="max-w-[42ch]">{panel.desc}</p>
                  <Link href={panel.href} className="link-u mt-2">
                    {panel.linkLabel}
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div
            className="misi-seg flex gap-1.5 px-5 md:px-10 min-[1100px]:px-16"
            aria-hidden="true"
          >
            {MISI_PANELS.map((panel) => (
              <b key={panel.title} className="h-[3px] flex-1 overflow-hidden bg-[var(--garis)]">
                <i className="block h-full origin-left scale-x-0 bg-[var(--pelepah)]" />
              </b>
            ))}
          </div>
        </section>

        {/* 4B. Lima Hierarki Hukum (Sticky kiri, tanpa pin ke-4 agar tetap patuh DESIGN.md) */}
        <section
          className="border-t border-[var(--garis)] bg-[var(--kertas)] py-[clamp(80px,11vw,150px)]"
          id="hierarki"
        >
          <div className="wrap grid gap-10 md:grid-cols-[5fr_7fr] md:gap-16">
            <div className="md:sticky md:top-24 md:self-start">
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Lima hierarki hukum, satu arsip.</h2>
              <p className="mt-4 max-w-[40ch] text-[var(--redam)]">
                Setiap dokumen JDIH memiliki kedudukan yang jelas, dari konstitusi mahasiswa
                hingga keputusan operasional.
              </p>
              <div
                aria-hidden="true"
                className="disp tabular mt-6 hidden text-[clamp(5rem,11vw,10rem)] font-extrabold leading-[0.9] tracking-[-0.045em] text-[var(--garis)] md:block"
                style={{ fontVariationSettings: '"wdth" 80' }}
              >
                {activeHierarchyLevel}
              </div>
              <Link href="/regulasi" className="link-u mt-4">
                Buka repositori JDIH
              </Link>
            </div>

            <ol className="list-none border-t border-[var(--garis)] p-0">
              {HIERARCHY_LEVELS.map((item) => {
                const sample = data.hierarchySamples.find((s) => s.level === item.level);
                const active = activeHierarchyLevel === item.level;

                return (
                  <li
                    key={item.level}
                    className={`border-b border-[var(--garis)] py-6 transition-colors duration-200 ${
                      active ? 'bg-[var(--lembar)] px-4' : 'px-1'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveHierarchyLevel(item.level)}
                      onFocus={() => setActiveHierarchyLevel(item.level)}
                      className="w-full cursor-pointer text-left"
                    >
                      <LevelGlyph level={item.level} />
                      <h3 className="disp mt-2 text-[clamp(1.3rem,2.4vw,1.8rem)]">
                        {item.title}
                      </h3>
                    </button>
                    <p className="mt-2 max-w-[58ch] text-[0.95rem] text-[var(--redam)]">
                      {item.desc}
                    </p>
                    {sample?.id ? (
                      <p className="mt-3 text-[0.9rem]">
                        <span className="text-[var(--redam)]">Arsip terbaru: </span>
                        <Link href={`/regulasi/${sample.id}`} className="link-u">
                          {sample.docNumber} — {sample.title}
                        </Link>
                      </p>
                    ) : (
                      <p className="mt-3 text-[0.85rem] text-[var(--redam)]">
                        Belum ada dokumen di level ini.
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 5. Alur Legislasi (Pin 3) */}
        <section
          className="alur-section flex min-h-[100svh] items-center border-t border-[var(--garis)] bg-[var(--kertas)] pb-7 pt-20"
          id="alur"
        >
          <div className="wrap grid w-full gap-6 md:grid-cols-[5fr_7fr] md:gap-16">
            <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Dari gagasan jadi aturan.</h2>

            <div>
              <div className="alur-dots mb-4 hidden gap-2" aria-hidden="true">
                {LEGISLATION_STEPS.map((st, idx) => (
                  <i
                    key={st.num}
                    className={`h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                      idx === 0 ? 'on scale-125 bg-[var(--pelepah)]' : 'bg-[var(--garis)]'
                    }`}
                  />
                ))}
              </div>

              <ol className="alur-steps relative list-none pl-8">
                <div
                  className="alur-rail absolute bottom-2 left-1 top-2 w-[2px] bg-[var(--garis)]"
                  aria-hidden="true"
                >
                  <i className="block h-full origin-top bg-[var(--pelepah)]" />
                </div>

                {LEGISLATION_STEPS.map((step, idx) => (
                  <li
                    key={step.num}
                    className={`step relative py-2 transition-opacity duration-200 ${
                      idx === 0 ? 'on' : ''
                    }`}
                  >
                    <span aria-hidden="true" className="hidden md:block" />
                    <h3 className="font-sans text-[1.15rem] font-semibold tracking-normal">
                      <em className="tabular mr-2 not-italic text-[var(--redam)]">{step.num}</em>
                      {step.title}
                    </h3>
                    <p className="step-desc max-h-24 overflow-hidden text-[0.95rem] text-[var(--redam)] transition-[max-height] duration-200">
                      {step.desc}
                    </p>
                    {step.num === 3 && data.activeConsultationBill && (
                      <Link
                        href={`/regulasi/prolegmas?bill=${data.activeConsultationBill.slug}#uji-publik`}
                        className="mt-2 inline-flex min-h-[44px] items-center rounded-[6px] bg-[var(--buah)] px-4 text-[0.85rem] font-semibold text-[var(--tinta)] no-underline transition-colors duration-150 hover:bg-[var(--tinta)] hover:text-[var(--kertas)]"
                      >
                        Kirim masukan pasal ({data.activeConsultationBill.daysLeft} hari tersisa)
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 6. Struktur */}
        <section
          className="border-t border-[var(--garis)] bg-[var(--kertas)] py-[clamp(96px,12vw,180px)]"
          id="struktur"
        >
          <div className="wrap grid gap-9 md:grid-cols-[5fr_7fr] md:gap-16">
            <div>
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Siapa mengerjakan apa.</h2>
              <Link href="/profil#struktur" className="link-u mt-4">
                Lihat struktur lengkap
              </Link>
            </div>

            <div>
              {STRUKTUR_ITEMS.map((item) => (
                <details
                  key={item.title}
                  className="group border-b border-[var(--garis)] transition-colors duration-200 hover:bg-[var(--lembar)]"
                  onToggle={() => {
                    import('gsap/ScrollTrigger')
                      .then(({ ScrollTrigger }) => ScrollTrigger.refresh())
                      .catch(() => {});
                  }}
                >
                  <summary className="disp flex min-h-[64px] cursor-pointer list-none items-center justify-between px-2 text-[clamp(1.3rem,2.4vw,1.8rem)] tracking-[-0.02em] [&::-webkit-details-marker]:hidden">
                    <span>{item.title}</span>
                    <span aria-hidden="true" className="font-normal transition-transform duration-150 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  {item.naungan && (
                    <span className="block px-2 pb-1 text-[0.82rem] font-medium text-[var(--buah-teks)]">
                      {item.naungan}
                    </span>
                  )}
                  <p className="max-w-[52ch] px-2 pb-5 text-[var(--redam)]">{item.desc}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 6B. Sorotan Arsip & Agenda Parlemen (diadopsi dari prototipe, pola ledger) */}
        <section
          className="border-t border-[var(--garis)] bg-[var(--kertas)] py-[clamp(80px,10vw,140px)]"
          id="sorot"
        >
          <div className="wrap grid gap-12 md:grid-cols-[7fr_5fr] md:gap-16">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Terbaru dari arsip.</h2>
                <Link href="/regulasi" className="link-u">
                  Semua regulasi
                </Link>
              </div>

              {data.latestDocuments.length === 0 ? (
                <p className="mt-8 text-[var(--redam)]">
                  Belum ada dokumen JDIH atau risalah sidang yang diunggah untuk periode{' '}
                  {data.meta.periode}.
                </p>
              ) : (
                <ul className="mt-8 list-none border-t border-[var(--garis)] p-0">
                  {data.latestDocuments.map((doc) => (
                    <li
                      key={doc.id}
                      className="grid gap-2 border-b border-[var(--garis)] py-5 md:grid-cols-[90px_1fr_auto] md:items-baseline md:gap-4"
                    >
                      <span className="text-[0.82rem] font-semibold text-[var(--pelepah)]">
                        {doc.badgeLabel}
                      </span>
                      <div>
                        <Link href={doc.href} className="font-semibold no-underline hover:underline">
                          {doc.title}
                        </Link>
                        {doc.summary && (
                          <p className="mt-1 max-w-[54ch] text-[0.9rem] text-[var(--redam)]">
                            {doc.summary}
                          </p>
                        )}
                      </div>
                      <span className="tabular text-[0.82rem] text-[var(--redam)] md:text-right">
                        {doc.date}
                        {doc.kind === 'Risalah' && doc.isOnTime ? ' (≤ H+3)' : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-[clamp(1.6rem,3vw,2.4rem)]">Agenda parlemen.</h2>
                <Link href="/agenda" className="link-u">
                  Lihat semua
                </Link>
              </div>

              {data.upcomingEvents.length === 0 ? (
                <div className="mt-8 border-t border-[var(--garis)] pt-5">
                  {data.nextMeeting ? (
                    <>
                      <p className="font-semibold">{data.nextMeeting.title}</p>
                      <p className="tabular mt-1 text-[0.9rem] text-[var(--redam)]">
                        {data.nextMeeting.date}
                        {data.nextMeeting.timeLabel ? `, ${data.nextMeeting.timeLabel}` : ''}
                      </p>
                    </>
                  ) : (
                    <p className="text-[var(--redam)]">
                      Belum ada jadwal agenda mendatang yang diterbitkan.
                    </p>
                  )}
                </div>
              ) : (
                <ul className="mt-8 list-none border-t border-[var(--garis)] p-0">
                  {data.upcomingEvents.map((ev) => (
                    <li key={ev.id} className="border-b border-[var(--garis)] py-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.82rem]">
                        <span className="font-semibold text-[var(--pelepah)]">
                          {EVENT_CATEGORY_LABELS[ev.category]}
                        </span>
                        <span className="tabular text-[var(--redam)]">
                          {ev.event_date}, {ev.time_label}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold">{ev.title}</p>
                      <p className="mt-1 text-[0.88rem] text-[var(--redam)]">
                        {ev.location}
                        {ev.is_practicum_friendly ? ' — Ramah praktikum' : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* 6C. SmartPemira (tautan resmi ke portal e-voting independen KPUM) */}
        <section
          className="border-t border-[var(--garis)] bg-[var(--kertas)] py-[clamp(72px,9vw,120px)]"
          id="pemira"
        >
          <div className="wrap grid gap-9 md:grid-cols-[5fr_7fr] md:gap-16">
            <div>
              <h2 className="text-[clamp(2rem,4.5vw,3.5rem)]">Pemira digital Poltek CWE.</h2>
              <p className="mt-4 max-w-[40ch] text-[var(--redam)]">
                Pemungutan suara Pemilihan Raya Mahasiswa (Pemira) dikelola secara independen oleh
                KPUM melalui sistem Smart Pemira, terhubung dan setema dengan Parlemen Chronicles.
              </p>
            </div>

            <div className="card-flat flex flex-col justify-between gap-6 p-6 md:p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.875rem] font-semibold text-[var(--pelepah)]">
                    Kanal resmi e-voting KPUM
                  </p>
                  <span
                    className={`inline-flex items-center rounded-[6px] border px-2.5 py-0.5 text-[0.8rem] font-semibold ${
                      data.pemiraStatus?.state === 'open'
                        ? 'border-[var(--lulus)] text-[var(--lulus)]'
                        : data.pemiraStatus?.state === 'freeze'
                          ? 'border-[var(--buah-teks)] text-[var(--buah-teks)]'
                          : data.pemiraStatus?.state === 'pleno'
                            ? 'border-[var(--pelepah)] text-[var(--pelepah)]'
                            : 'border-[var(--garis)] text-[var(--redam)]'
                    }`}
                  >
                    {data.pemiraStatus?.label ?? 'Status live menyusul'}
                  </span>
                </div>
                <h3 className="disp mt-2 text-[clamp(1.5rem,2.8vw,2.1rem)] leading-[1.15]">
                  Smart Pemira Politeknik Kelapa Sawit Citra Widya Edukasi
                </h3>
                <p className="mt-3 max-w-[56ch] text-[var(--redam)]">
                  Akses bilik suara digital, cek struk suara, audit Berita Acara, dan lihat daftar
                  paslon tanpa membuka data pribadi pemilih.
                </p>
                {data.pemiraStatus &&
                  data.pemiraStatus.dptTotal !== null &&
                  data.pemiraStatus.dptTotal > 0 &&
                  data.pemiraStatus.turnoutPct !== null && (
                    <p className="tabular mt-3 text-[0.9rem] font-medium text-[var(--tinta)]">
                      Partisipasi saat ini:{' '}
                      {data.pemiraStatus.voted?.toLocaleString('id-ID') ?? 0} dari{' '}
                      {data.pemiraStatus.dptTotal.toLocaleString('id-ID')} DPT (
                      {data.pemiraStatus.turnoutPct.toLocaleString('id-ID')}%)
                    </p>
                  )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Link href="/pemira" className="btn btn-p">
                  Lihat info &amp; status Pemira
                </Link>
                <a
                  href={data.pemiraBaseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-s"
                >
                  Buka Smart Pemira
                </a>
                <Link href="/regulasi/prolegmas" className="link-u">
                  Lihat RUU Pemira Digital
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Aspirasi (blok penuh poppy gelap hangat + zona aman pelapor + ilustrasi pelacak) */}
        <section
          className="asp-section bg-[var(--butter-poppy-teks)] py-[clamp(80px,12vw,160px)] text-[#F6F1E6]"
          id="aspirasi"
        >
          <div className="wrap">
            <h2 className="max-w-[14ch] text-[clamp(2.6rem,8vw,7rem)] leading-[0.95] tracking-[-0.04em]">
              <span className="line">
                <span>Ada ganjalan di asrama,</span>
              </span>
              <span className="line">
                <span>lab, atau PKL?</span>
              </span>
              <span className="line">
                <span>Cerita di sini.</span>
              </span>
            </h2>

            <div className="mt-10 grid gap-7 md:grid-cols-2 md:items-end">
              <div>
                <Link href="/aspirasi" className="btn btn-butter-p">
                  Sampaikan aspirasi
                </Link>
                <p className="mt-3 text-[0.9rem]">
                  Identitasmu tidak pernah dibuka ke pihak terlapor. Balasan awal maksimal 2×24 jam.
                </p>
              </div>

              <div>
                <form className="flex gap-2" onSubmit={handleTrackSubmit}>
                  <input
                    className="field-input flex-1 border-[var(--tinta)] bg-[var(--lembar)] text-[var(--tinta)]"
                    aria-label="Kode tiket aspirasi"
                    name="ticketCode"
                    placeholder="ASP-2026-0001"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={13}
                    value={ticketInput}
                    onChange={(e) => setTicketInput(e.target.value)}
                  />
                  <button className="btn btn-cream-s shrink-0" type="submit">
                    Lacak tiket
                  </button>
                </form>
                {ticketError && (
                  <p role="alert" className="mt-2 text-[0.88rem] font-medium">
                    {ticketError}
                  </p>
                )}
                <p className="mt-2 text-[0.85rem]">
                  Kode hilang?{' '}
                  <Link href="/bantuan#aspirasi" className="underline underline-offset-2">
                    Lihat cara menemukan tiket
                  </Link>
                  .
                </p>
              </div>
            </div>

            {/* Zona aman pelapor & ilustrasi alur tiket */}
            <div className="mt-12 grid gap-8 border-t border-[rgba(246,241,230,0.35)] pt-9 md:grid-cols-2 md:gap-12">
              <div>
                <h3 className="text-[1.15rem] font-semibold">Zona aman pelapor</h3>
                <ul className="mt-4 list-none space-y-3.5 p-0 text-[0.94rem]">
                  <li>
                    <strong>Anonim terverifikasi NIM.</strong> NIM hanya dipakai untuk validasi
                    mahasiswa aktif, lalu di-hash satu arah dan tidak pernah dibuka ke pihak
                    terlapor.
                  </li>
                  <li>
                    <strong>Akses terbatas dengan audit log.</strong> Identitas terenkripsi hanya
                    dapat dibuka Dewan Inti dan Komisi III dengan pengawasan audit log oleh Badan
                    Kehormatan.
                  </li>
                  <li>
                    <strong>Draf luring untuk mahasiswa PKL.</strong> Draf otomatis tersimpan di
                    perangkat saat sinyal terputus dan siap dikirim ketika koneksi kembali.
                  </li>
                </ul>
              </div>

              <div>
                <div className="rounded-[12px] border border-[var(--tinta)] bg-[var(--lembar)] p-6 text-[var(--tinta)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="disp tabular text-[1.05rem] font-bold">ASP-2026-0001</span>
                    <span className="rounded-[6px] border border-[var(--pelepah)] px-2 py-1 text-[0.78rem] font-semibold text-[var(--pelepah)]">
                      Contoh tampilan pelacak
                    </span>
                  </div>
                  <ol className="relative mt-4 list-none space-y-4 pl-6">
                    <span
                      className="absolute bottom-2 left-[4px] top-2 w-[2px] bg-[var(--garis)]"
                      aria-hidden="true"
                    />
                    {[
                      { title: 'Diterima', desc: 'Kode tiket diterbitkan otomatis oleh sistem.', done: true },
                      {
                        title: 'Diverifikasi (SLA ≤ 48 jam)',
                        desc: 'Komisi III memeriksa kelengkapan laporan tanpa membuka identitas.',
                        done: true,
                      },
                      {
                        title: 'Proses advokasi',
                        desc: 'Ditindaklanjuti ke unit kampus, asrama, atau mitra PKL.',
                        done: true,
                      },
                      {
                        title: 'Selesai',
                        desc: 'Catatan penyelesaian dirilis terbuka pada tiket ini.',
                        done: false,
                      },
                    ].map((st) => (
                      <li key={st.title} className="relative">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-6 top-1.5 h-[10px] w-[10px] rounded-full ${
                            st.done ? 'bg-[var(--pelepah)]' : 'border-2 border-[var(--garis)] bg-[var(--kertas)]'
                          }`}
                        />
                        <p className="text-[0.92rem] font-semibold">{st.title}</p>
                        <p className="text-[0.85rem] text-[var(--redam)]">{st.desc}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer reveal periode={data.meta.periode} />
    </div>
  );
}
