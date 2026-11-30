import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getDaysRemaining, isConsultationOpen } from '@/lib/constants';
import {
  buildHierarchySamples,
  buildOrmawaKpiSummary,
  type HierarchySample,
  type OrmawaKpiItem,
} from '@/lib/home-helpers';
import type { Bill, EventItem, KpiScore, MinuteRecord, PortalMeta, Regulation } from '@/types/database';

export const DEFAULT_PORTAL_META: PortalMeta = {
  periode: '2027',
  waketum1_name: 'Menyusul',
  waketum1_angkatan: '2025',
  waketum1_prodi: 'D3 Budidaya Perkebunan',
  profil_photo_url: null,
  profil_photo_caption: null,
  strict_nim_whitelist: true,
  next_meeting_title: null,
  next_meeting_date: null,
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
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEFAULT_PORTAL_META;

  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'portal_meta')
    .maybeSingle();

  if (!data?.value) return DEFAULT_PORTAL_META;
  return {
    ...DEFAULT_PORTAL_META,
    ...(data.value as Partial<PortalMeta>),
  };
}

export async function getHomeSummaryData(): Promise<HomeSummaryData> {
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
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
      latestDocuments: [],
    };
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  const [meta, metricsRes, regRes, billsRes, minutesRes, kpiRes, nextEventRes] =
    await Promise.all([
      getPortalMeta(),
      supabase.rpc('get_home_metrics'),
      supabase
        .from('regulations')
        .select('id, level, title, summary, doc_number, status, enacted_at')
        .order('enacted_at', { ascending: false })
        .limit(30),
      supabase.from('bills').select('*').order('sort_order', { ascending: true }),
      supabase
        .from('minutes')
        .select('id, title, meeting_date, is_on_time')
        .order('meeting_date', { ascending: false })
        .limit(3),
      supabase.from('kpi_scores').select('*').order('created_at', { ascending: false }),
      supabase
        .from('events')
        .select('*')
        .gte('event_date', todayIso)
        .order('event_date', { ascending: true })
        .limit(3),
    ]);

  const metricsRows = (metricsRes.data ?? []) as Array<{
    active_regulations_count: number;
    total_regulations_count: number;
    passed_bills_count: number;
    total_bills_count: number;
    responded_within_48h_pct: number | null;
    avg_kpi_score: number | null;
  }>;
  const m = metricsRows[0];

  const bills = (billsRes.data ?? []) as Bill[];
  const openBill = bills.find((b) =>
    isConsultationOpen(b.stage, b.consult_start, b.consult_end),
  );

  const kpiRows = (kpiRes.data ?? []) as KpiScore[];
  const sampleKpi =
    kpiRows.length > 0
      ? [...kpiRows].sort((a, b) => Number(b.total) - Number(a.total))[0]
      : null;
  const ormawaKpiSummary = buildOrmawaKpiSummary(kpiRows);

  const regulations = (regRes.data ?? []) as Pick<
    Regulation,
    'id' | 'level' | 'title' | 'summary' | 'doc_number' | 'status' | 'enacted_at'
  >[];
  const hierarchySamples = buildHierarchySamples(regulations);

  const minuteRows = (minutesRes.data ?? []) as Pick<
    MinuteRecord,
    'id' | 'title' | 'meeting_date' | 'is_on_time'
  >[];

  const latestDocuments = [
    ...regulations.slice(0, 3).map((r) => ({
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
      summary: min.is_on_time
        ? 'Notulensi sidang diunggah tepat waktu (≤ H+3).'
        : 'Notulensi dan catatan persidangan resmi.',
      date: min.meeting_date,
      isOnTime: min.is_on_time,
      href: '/regulasi/risalah',
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  const upcomingEvents = (nextEventRes.data ?? []) as EventItem[];
  const nextEv = upcomingEvents[0];

  const nextMeeting = nextEv
    ? { title: nextEv.title, date: nextEv.event_date, timeLabel: nextEv.time_label }
    : meta.next_meeting_title
      ? { title: meta.next_meeting_title, date: meta.next_meeting_date ?? '' }
      : null;

  return {
    meta,
    activeRegulationsCount:
      m && Number(m.total_regulations_count) > 0
        ? Number(m.active_regulations_count)
        : null,
    passedBillsCount:
      m && Number(m.total_bills_count) > 0 ? Number(m.passed_bills_count) : null,
    totalPriorityBills: m && Number(m.total_bills_count) > 0 ? Number(m.total_bills_count) : 4,
    respondedWithin48hPct:
      m && m.responded_within_48h_pct !== null ? Number(m.responded_within_48h_pct) : null,
    avgKpiScore: m && m.avg_kpi_score !== null ? Number(m.avg_kpi_score) : null,
    sampleKpi,
    ormawaKpiSummary,
    hierarchySamples,
    activeConsultationBill: openBill
      ? { ...openBill, daysLeft: getDaysRemaining(openBill.consult_end) }
      : null,
    nextMeeting,
    upcomingEvents,
    latestDocuments,
  };
}
