import { asc, desc, eq, gte } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getDaysRemaining, isConsultationOpen } from '@/lib/constants';
import {
  buildHierarchySamples,
  buildOrmawaKpiSummary,
  type HierarchySample,
  type OrmawaKpiItem,
} from '@/lib/home-helpers';
import { mapBill, mapEvent, mapKpiScore } from '@/lib/mappers';
import { getPemiraBaseUrl, getPemiraStatus, type PemiraPublicStatus } from '@/lib/pemira';
import type {
  Bill,
  EventItem,
  KpiScore,
  LeadershipPrivateMeta,
  PortalMeta,
} from '@/types/database';

export const DEFAULT_PORTAL_META: PortalMeta = {
  periode: '2027',
  waketum1_name: 'Stiven Jhonatan Bangun',
  waketum1_angkatan: '2025',
  waketum1_prodi: 'Budidaya Perkebunan Kelapa Sawit',
  waketum2_name: 'Muhammad Nazif Fathoni',
  waketum2_angkatan: '2026',
  waketum2_prodi: 'Teknologi Produksi Tanaman Perkebunan',
  profil_photo_url: null,
  profil_photo_caption: null,
  strict_nim_whitelist: true,
  next_meeting_title: null,
  next_meeting_date: null,
};

export const DEFAULT_LEADERSHIP_PRIVATE: LeadershipPrivateMeta = {
  waketum1_nim: '',
  waketum2_nim: '',
};

export interface HomeSummaryData {
  meta: PortalMeta;
  activeRegulationsCount: number | null;
  passedBillsCount: number | null;
  totalPriorityBills: number;
  respondedWithin48hPct: number | null;
  avgKpiScore: number | null;
  sampleKpi: KpiScore | null;
  ormawaKpiSummary: OrmawaKpiItem[];
  hierarchySamples: HierarchySample[];
  activeConsultationBill: (Bill & { daysLeft: number }) | null;
  nextMeeting: { title: string; date: string; timeLabel?: string } | null;
  upcomingEvents: EventItem[];
  pemiraBaseUrl: string;
  pemiraStatus: PemiraPublicStatus | null;
  latestDocuments: Array<{
    id: string;
    kind: 'Regulasi' | 'Risalah';
    badgeLabel: string;
    title: string;
    summary: string;
    date: string;
    isOnTime?: boolean;
    href: string;
  }>;
}

export async function getPortalMeta(): Promise<PortalMeta> {
  const db = await getDb();
  if (!db) return DEFAULT_PORTAL_META;

  try {
    const rows = await db
      .select({ valueJson: schema.siteSettings.valueJson })
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.key, 'portal_meta'))
      .limit(1);

    if (rows.length === 0) return DEFAULT_PORTAL_META;
    const parsed = JSON.parse(rows[0].valueJson) as Partial<PortalMeta>;
    return {
      periode: parsed.periode ?? DEFAULT_PORTAL_META.periode,
      waketum1_name: parsed.waketum1_name ?? DEFAULT_PORTAL_META.waketum1_name,
      waketum1_angkatan: parsed.waketum1_angkatan ?? DEFAULT_PORTAL_META.waketum1_angkatan,
      waketum1_prodi: parsed.waketum1_prodi ?? DEFAULT_PORTAL_META.waketum1_prodi,
      waketum2_name: parsed.waketum2_name ?? DEFAULT_PORTAL_META.waketum2_name,
      waketum2_angkatan: parsed.waketum2_angkatan ?? DEFAULT_PORTAL_META.waketum2_angkatan,
      waketum2_prodi: parsed.waketum2_prodi ?? DEFAULT_PORTAL_META.waketum2_prodi,
      profil_photo_url: parsed.profil_photo_url ?? DEFAULT_PORTAL_META.profil_photo_url,
      profil_photo_caption: parsed.profil_photo_caption ?? DEFAULT_PORTAL_META.profil_photo_caption,
      strict_nim_whitelist:
        typeof parsed.strict_nim_whitelist === 'boolean'
          ? parsed.strict_nim_whitelist
          : DEFAULT_PORTAL_META.strict_nim_whitelist,
      next_meeting_title: parsed.next_meeting_title ?? DEFAULT_PORTAL_META.next_meeting_title,
      next_meeting_date: parsed.next_meeting_date ?? DEFAULT_PORTAL_META.next_meeting_date,
    };
  } catch {
    return DEFAULT_PORTAL_META;
  }
}

/**
 * Only call behind a verified superadmin check. Never expose on public pages or non-superadmin APIs.
 */
export async function getLeadershipPrivateMeta(): Promise<LeadershipPrivateMeta> {
  const db = await getDb();
  if (!db) return DEFAULT_LEADERSHIP_PRIVATE;

  try {
    const rows = await db
      .select({ valueJson: schema.siteSettings.valueJson })
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.key, 'leadership_private'))
      .limit(1);

    if (rows.length === 0) return DEFAULT_LEADERSHIP_PRIVATE;
    const parsed = JSON.parse(rows[0].valueJson) as Partial<LeadershipPrivateMeta>;
    return {
      waketum1_nim: typeof parsed.waketum1_nim === 'string' ? parsed.waketum1_nim : '',
      waketum2_nim: typeof parsed.waketum2_nim === 'string' ? parsed.waketum2_nim : '',
    };
  } catch {
    return DEFAULT_LEADERSHIP_PRIVATE;
  }
}

export async function getHomeSummaryData(): Promise<HomeSummaryData> {
  const db = await getDb();

  if (!db) {
    const pemiraStatus = await getPemiraStatus();
    return {
      meta: DEFAULT_PORTAL_META,
      activeRegulationsCount: null,
      passedBillsCount: null,
      totalPriorityBills: 4,
      respondedWithin48hPct: null,
      avgKpiScore: null,
      sampleKpi: null,
      ormawaKpiSummary: [],
      hierarchySamples: buildHierarchySamples([]),
      activeConsultationBill: null,
      nextMeeting: null,
      upcomingEvents: [],
      pemiraBaseUrl: getPemiraBaseUrl(),
      pemiraStatus,
      latestDocuments: [],
    };
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  const [meta, regRows, billRows, minuteRows, kpiRawRows, aspRows, eventRows, pemiraStatus] =
    await Promise.all([
      getPortalMeta(),
      db
        .select({
          id: schema.regulations.id,
          level: schema.regulations.level,
          title: schema.regulations.title,
          summary: schema.regulations.summary,
          doc_number: schema.regulations.docNumber,
          status: schema.regulations.status,
          enacted_at: schema.regulations.enactedAt,
        })
        .from(schema.regulations)
        .orderBy(desc(schema.regulations.enactedAt)),
      db.select().from(schema.bills).orderBy(asc(schema.bills.sortOrder)),
      db
        .select({
          id: schema.minutes.id,
          title: schema.minutes.title,
          meetingDate: schema.minutes.meetingDate,
          isOnTime: schema.minutes.isOnTime,
        })
        .from(schema.minutes)
        .orderBy(desc(schema.minutes.meetingDate))
        .limit(3),
      db.select().from(schema.kpiScores).orderBy(desc(schema.kpiScores.createdAt)),
      db
        .select({
          createdAt: schema.aspirations.createdAt,
          firstResponseAt: schema.aspirations.firstResponseAt,
        })
        .from(schema.aspirations),
      db
        .select()
        .from(schema.events)
        .where(gte(schema.events.eventDate, todayIso))
        .orderBy(asc(schema.events.eventDate))
        .limit(3),
      getPemiraStatus(),
    ]);

  const bills = billRows.map(mapBill);
  const openBill = bills.find((b) =>
    isConsultationOpen(b.stage, b.consult_start, b.consult_end),
  );

  const kpiRows = kpiRawRows.map(mapKpiScore);
  const sampleKpi =
    kpiRows.length > 0
      ? [...kpiRows].sort((a, b) => Number(b.total) - Number(a.total))[0]
      : null;
  const ormawaKpiSummary = buildOrmawaKpiSummary(kpiRows);
  const avgKpiScore =
    kpiRows.length > 0
      ? Math.round((kpiRows.reduce((acc, r) => acc + r.total, 0) / kpiRows.length) * 10) / 10
      : null;

  const activeRegs = regRows.filter((r) => r.status === 'berlaku').length;
  const passedBills = bills.filter((b) => b.stage === 5).length;

  let respondedWithin48hPct: number | null = null;
  if (aspRows.length > 0) {
    const onTimeCount = aspRows.filter((a) => {
      if (!a.firstResponseAt) return false;
      const diffMs = new Date(a.firstResponseAt).getTime() - new Date(a.createdAt).getTime();
      return diffMs <= 48 * 60 * 60 * 1000;
    }).length;
    respondedWithin48hPct = Math.round((onTimeCount / aspRows.length) * 100);
  }

  const typedRegs = regRows.map((r) => ({
    id: r.id,
    level: r.level as 1 | 2 | 3 | 4 | 5,
    doc_number: r.doc_number,
    title: r.title,
    status: r.status as 'berlaku' | 'diubah' | 'dicabut',
    enacted_at: r.enacted_at,
  }));
  const hierarchySamples = buildHierarchySamples(typedRegs);

  const latestDocuments = [
    ...regRows.slice(0, 3).map((r) => ({
      id: `reg-${r.id}`,
      kind: 'Regulasi' as const,
      badgeLabel: `Level ${r.level}`,
      title: `${r.doc_number} — ${r.title}`,
      summary: r.summary,
      date: r.enacted_at,
      href: `/regulasi/${r.id}`,
    })),
    ...minuteRows.map((min) => ({
      id: `min-${min.id}`,
      kind: 'Risalah' as const,
      badgeLabel: 'Risalah',
      title: min.title,
      summary: min.isOnTime
        ? 'Notulensi sidang diunggah tepat waktu (≤ H+3).'
        : 'Notulensi dan catatan persidangan resmi.',
      date: min.meetingDate,
      isOnTime: Boolean(min.isOnTime),
      href: '/regulasi/risalah',
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  const upcomingEvents = eventRows.map(mapEvent);
  const nextEv = upcomingEvents[0];

  const nextMeeting = nextEv
    ? { title: nextEv.title, date: nextEv.event_date, timeLabel: nextEv.time_label }
    : meta.next_meeting_title
      ? { title: meta.next_meeting_title, date: meta.next_meeting_date ?? '' }
      : null;

  return {
    meta,
    activeRegulationsCount: regRows.length > 0 ? activeRegs : null,
    passedBillsCount: bills.length > 0 ? passedBills : null,
    totalPriorityBills: bills.length > 0 ? bills.length : 4,
    respondedWithin48hPct,
    avgKpiScore,
    sampleKpi,
    ormawaKpiSummary,
    hierarchySamples,
    activeConsultationBill: openBill
      ? { ...openBill, daysLeft: getDaysRemaining(openBill.consult_end) }
      : null,
    nextMeeting,
    upcomingEvents,
    pemiraBaseUrl: getPemiraBaseUrl(),
    pemiraStatus,
    latestDocuments,
  };
}
