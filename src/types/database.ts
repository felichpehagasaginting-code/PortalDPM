export type AdminRole = 'superadmin' | 'editor' | 'bk_viewer';
export type AdminScope = 'jdih' | 'legislasi' | 'kpi' | 'aspirasi' | 'keuangan' | 'kader';

export type RegulationStatus = 'berlaku' | 'diubah' | 'dicabut';
export type AspirationCategory = 'praktikum' | 'asrama' | 'bpdpks' | 'pkl' | 'ormawa' | 'lainnya';
export type AspirationStatus = 'diterima' | 'diverifikasi' | 'diproses' | 'selesai';
export type MinutesType = 'paripurna' | 'komisi' | 'rkd' | 'lainnya';

export interface AdminProfile {
  user_id: string;
  display_name: string;
  role: AdminRole;
  scopes: AdminScope[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PortalMeta {
  periode: string;
  waketum1_name: string;
  waketum1_angkatan: string;
  waketum1_prodi: string;
  waketum2_name: string;
  waketum2_angkatan: string;
  waketum2_prodi: string;
  profil_photo_url: string | null;
  profil_photo_caption: string | null;
  strict_nim_whitelist: boolean;
  next_meeting_title: string | null;
  next_meeting_date: string | null;
}

/** Private superadmin-only metadata; never queried or serialized on public routes. */
export interface LeadershipPrivateMeta {
  waketum1_nim: string;
  waketum2_nim: string;
}

export interface Regulation {
  id: string;
  level: 1 | 2 | 3 | 4 | 5;
  doc_number: string;
  title: string;
  summary: string;
  status: RegulationStatus;
  enacted_at: string;
  published_at: string;
  pdf_url: string;
  supersedes_regulation_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Bill {
  id: string;
  slug: string;
  title: string;
  summary: string;
  stage: 1 | 2 | 3 | 4 | 5;
  academic_paper_url: string | null;
  draft_url: string | null;
  consult_start: string | null;
  consult_end: string | null;
  enacted_at: string | null;
  resulting_regulation_id: string | null;
  sort_order: number;
  updated_at: string;
}

export interface Consultation {
  id: string;
  bill_id: string;
  nim_hash: string;
  prodi: string;
  article_ref: string;
  feedback: string;
  created_at: string;
}

export interface MinuteRecord {
  id: string;
  type: MinutesType;
  title: string;
  meeting_date: string;
  published_at: string;
  pdf_url: string;
  is_on_time: boolean;
  created_at: string;
}

export interface AspirationRecord {
  id: string;
  ticket_code: string;
  category: AspirationCategory;
  description: string;
  attachment_url: string | null;
  is_anonymous: boolean;
  nim_hash: string;
  status: AspirationStatus;
  sla_deadline_at: string;
  verified_at: string | null;
  in_progress_at: string | null;
  resolved_at: string | null;
  first_response_at: string | null;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface AspirationTrackingResult {
  ticket_code: string;
  category: AspirationCategory;
  status: AspirationStatus;
  sla_deadline_at: string;
  verified_at: string | null;
  in_progress_at: string | null;
  resolved_at: string | null;
  first_response_at: string | null;
  resolution_note: string | null;
  created_at: string;
}

export interface KpiScore {
  id: string;
  ormawa: string;
  program: string;
  quarter: 1 | 2 | 3 | 4;
  score_gbhpk: number;
  score_budget: number;
  score_participation: number;
  score_admin: number;
  total: number;
  flag: 'lulus' | 'pembinaan';
  note: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  role: string;
  action: string;
  table_name: string;
  row_id: string | null;
  metadata: Record<string, unknown>;
  at: string;
}

export type FinancialReportKind = 'audit_triwulan' | 'keuangan_bulanan';
export type DirectorateStatus = 'diajukan' | 'dibahas' | 'diakomodasi' | 'ditunda';
export type EventCategory = 'paripurna' | 'rkd' | 'ormawa' | 'kaderisasi' | 'lainnya';
export type SelegtifStatus = 'terdaftar' | 'lulus' | 'tidak_lulus';

export interface FinancialReport {
  id: string;
  kind: FinancialReportKind;
  title: string;
  period_label: string;
  published_at: string;
  pdf_url: string;
  created_at: string;
}

export interface SkmaWave {
  id: string;
  wave_number: 1 | 2;
  title: string;
  target_pct: number;
  current_pct: number;
  survey_url: string | null;
  is_active: boolean;
  notes: string | null;
  updated_at: string;
}

export interface PolicyBrief {
  id: string;
  title: string;
  topic: string;
  recommendation_summary: string;
  directorate_status: DirectorateStatus;
  directorate_note: string | null;
  pdf_url: string | null;
  published_at: string;
  created_at: string;
}

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory;
  event_date: string;
  time_label: string;
  location: string;
  is_practicum_friendly: boolean;
  description: string | null;
  created_at: string;
}

export interface SelegtifRegistration {
  id: string;
  nim_hash: string;
  full_name_encrypted: string;
  prodi: string;
  angkatan: string;
  motivation: string;
  status: SelegtifStatus;
  created_at: string;
}
