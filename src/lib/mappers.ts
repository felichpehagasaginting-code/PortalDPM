import type { schema } from '@/db';
import type {
  AspirationCategory,
  AspirationRecord,
  AspirationStatus,
  AuditLog,
  Bill,
  Consultation,
  DirectorateStatus,
  EventCategory,
  EventItem,
  FinancialReport,
  FinancialReportKind,
  KpiScore,
  MinuteRecord,
  MinutesType,
  PolicyBrief,
  Regulation,
  RegulationStatus,
  SelegtifRegistration,
  SelegtifStatus,
  SkmaWave,
} from '@/types/database';

export function mapRegulation(row: typeof schema.regulations.$inferSelect): Regulation {
  return {
    id: row.id,
    level: row.level as 1 | 2 | 3 | 4 | 5,
    doc_number: row.docNumber,
    title: row.title,
    summary: row.summary,
    status: row.status as RegulationStatus,
    enacted_at: row.enactedAt,
    published_at: row.publishedAt,
    pdf_url: row.pdfUrl,
    supersedes_regulation_id: row.supersedesRegulationId ?? null,
    created_by: row.createdBy ?? null,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapBill(row: typeof schema.bills.$inferSelect): Bill {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    stage: row.stage as 1 | 2 | 3 | 4 | 5,
    academic_paper_url: row.academicPaperUrl ?? null,
    draft_url: row.draftUrl ?? null,
    consult_start: row.consultStart ?? null,
    consult_end: row.consultEnd ?? null,
    enacted_at: row.enactedAt ?? null,
    resulting_regulation_id: row.resultingRegulationId ?? null,
    sort_order: row.sortOrder,
    updated_at: row.updatedAt,
  };
}

export function mapConsultation(row: typeof schema.consultations.$inferSelect): Consultation {
  return {
    id: row.id,
    bill_id: row.billId,
    nim_hash: row.nimHash,
    prodi: row.prodi,
    article_ref: row.articleRef,
    feedback: row.feedback,
    created_at: row.createdAt,
  };
}

export function mapMinute(row: typeof schema.minutes.$inferSelect): MinuteRecord {
  return {
    id: row.id,
    type: row.type as MinutesType,
    title: row.title,
    meeting_date: row.meetingDate,
    published_at: row.publishedAt,
    pdf_url: row.pdfUrl,
    is_on_time: Boolean(row.isOnTime),
    created_at: row.createdAt,
  };
}

export function mapAspiration(row: typeof schema.aspirations.$inferSelect): AspirationRecord {
  return {
    id: row.id,
    ticket_code: row.ticketCode,
    category: row.category as AspirationCategory,
    description: row.description,
    attachment_url: row.attachmentUrl ?? null,
    is_anonymous: Boolean(row.isAnonymous),
    nim_hash: row.nimHash,
    status: row.status as AspirationStatus,
    sla_deadline_at: row.slaDeadlineAt,
    verified_at: row.verifiedAt ?? null,
    in_progress_at: row.inProgressAt ?? null,
    resolved_at: row.resolvedAt ?? null,
    first_response_at: row.firstResponseAt ?? null,
    resolution_note: row.resolutionNote ?? null,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapKpiScore(row: typeof schema.kpiScores.$inferSelect): KpiScore {
  return {
    id: row.id,
    ormawa: row.ormawa,
    program: row.program,
    quarter: row.quarter as 1 | 2 | 3 | 4,
    score_gbhpk: Number(row.scoreGbhpk),
    score_budget: Number(row.scoreBudget),
    score_participation: Number(row.scoreParticipation),
    score_admin: Number(row.scoreAdmin),
    total: Number(row.total),
    flag: row.flag as 'lulus' | 'pembinaan',
    note: row.note ?? null,
    created_at: row.createdAt,
  };
}

export function mapAuditLog(row: typeof schema.auditLogs.$inferSelect): AuditLog {
  let metadata: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(row.metadataJson) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      metadata = parsed as Record<string, unknown>;
    }
  } catch {
    metadata = {};
  }
  return {
    id: row.id,
    actor_id: row.actorId ?? null,
    role: row.role,
    action: row.action,
    table_name: row.tableName,
    row_id: row.rowId ?? null,
    metadata,
    at: row.at,
  };
}

export function mapFinancialReport(
  row: typeof schema.financialReports.$inferSelect,
): FinancialReport {
  return {
    id: row.id,
    kind: row.kind as FinancialReportKind,
    title: row.title,
    period_label: row.periodLabel,
    published_at: row.publishedAt,
    pdf_url: row.pdfUrl,
    created_at: row.createdAt,
  };
}

export function mapSkmaWave(row: typeof schema.skmaWaves.$inferSelect): SkmaWave {
  return {
    id: row.id,
    wave_number: row.waveNumber as 1 | 2,
    title: row.title,
    target_pct: Number(row.targetPct),
    current_pct: Number(row.currentPct),
    survey_url: row.surveyUrl ?? null,
    is_active: Boolean(row.isActive),
    notes: row.notes ?? null,
    updated_at: row.updatedAt,
  };
}

export function mapPolicyBrief(row: typeof schema.policyBriefs.$inferSelect): PolicyBrief {
  return {
    id: row.id,
    title: row.title,
    topic: row.topic,
    recommendation_summary: row.recommendationSummary,
    directorate_status: row.directorateStatus as DirectorateStatus,
    directorate_note: row.directorateNote ?? null,
    pdf_url: row.pdfUrl ?? null,
    published_at: row.publishedAt,
    created_at: row.createdAt,
  };
}

export function mapEvent(row: typeof schema.events.$inferSelect): EventItem {
  return {
    id: row.id,
    title: row.title,
    category: row.category as EventCategory,
    event_date: row.eventDate,
    time_label: row.timeLabel,
    location: row.location,
    is_practicum_friendly: Boolean(row.isPracticumFriendly),
    description: row.description ?? null,
    created_at: row.createdAt,
  };
}

export function mapSelegtif(
  row: typeof schema.selegtifRegistrations.$inferSelect,
): SelegtifRegistration {
  return {
    id: row.id,
    nim_hash: row.nimHash,
    full_name_encrypted: row.fullNameEncrypted,
    prodi: row.prodi,
    angkatan: row.angkatan,
    motivation: row.motivation,
    status: row.status as SelegtifStatus,
    created_at: row.createdAt,
  };
}
