import {
  blob,
  index,
  integer,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

// ---------------------------------------------------------------------------
// 1. Admin users, sessions & profiles (replaces Supabase Auth + RLS)
// ---------------------------------------------------------------------------

export const adminUsers = sqliteTable('admin_users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

export const adminSessions = sqliteTable(
  'admin_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_admin_sessions_token_hash').on(table.tokenHash)],
);

export const adminProfiles = sqliteTable('admin_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  displayName: text('display_name').notNull(),
  role: text('role').notNull(), // 'superadmin' | 'editor' | 'bk_viewer'
  scopesJson: text('scopes').notNull().default('[]'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// ---------------------------------------------------------------------------
// 2. Site settings & active student NIM hashes (private)
// ---------------------------------------------------------------------------

export const siteSettings = sqliteTable('site_settings', {
  key: text('key').primaryKey(),
  valueJson: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const activeStudents = sqliteTable('active_students', {
  nimHash: text('nim_hash').primaryKey(),
  prodi: text('prodi'),
  angkatan: text('angkatan'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
});

// ---------------------------------------------------------------------------
// 3. JDIH: Regulations, PROLEGMAS Bills, Consultations, Minutes
// ---------------------------------------------------------------------------

export const regulations = sqliteTable(
  'regulations',
  {
    id: text('id').primaryKey(),
    level: integer('level').notNull(), // 1..5
    docNumber: text('doc_number').notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull().default(''),
    status: text('status').notNull().default('berlaku'), // 'berlaku' | 'diubah' | 'dicabut'
    enactedAt: text('enacted_at').notNull(),
    publishedAt: text('published_at').notNull(),
    pdfUrl: text('pdf_url').notNull(),
    supersedesRegulationId: text('supersedes_regulation_id'),
    createdBy: text('created_by'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('idx_regulations_level_status').on(table.level, table.status),
    index('idx_regulations_enacted_at').on(table.enactedAt),
  ],
);

export const bills = sqliteTable('bills', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull().default(''),
  stage: integer('stage').notNull(), // 1..5
  academicPaperUrl: text('academic_paper_url'),
  draftUrl: text('draft_url'),
  consultStart: text('consult_start'),
  consultEnd: text('consult_end'),
  enactedAt: text('enacted_at'),
  resultingRegulationId: text('resulting_regulation_id'),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const consultations = sqliteTable(
  'consultations',
  {
    id: text('id').primaryKey(),
    billId: text('bill_id')
      .notNull()
      .references(() => bills.id, { onDelete: 'cascade' }),
    nimHash: text('nim_hash').notNull(),
    prodi: text('prodi').notNull(),
    articleRef: text('article_ref').notNull(),
    feedback: text('feedback').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_consultations_bill_id').on(table.billId, table.createdAt)],
);

export const minutes = sqliteTable(
  'minutes',
  {
    id: text('id').primaryKey(),
    type: text('type').notNull(), // 'paripurna' | 'komisi' | 'rkd' | 'lainnya'
    title: text('title').notNull(),
    meetingDate: text('meeting_date').notNull(),
    publishedAt: text('published_at').notNull(),
    pdfUrl: text('pdf_url').notNull(),
    isOnTime: integer('is_on_time', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_minutes_meeting_date').on(table.meetingDate)],
);

// ---------------------------------------------------------------------------
// 4. Aspirations, Encrypted Reporter Vault & Private D1 Attachments (no R2)
// ---------------------------------------------------------------------------

export const aspirations = sqliteTable(
  'aspirations',
  {
    id: text('id').primaryKey(),
    ticketCode: text('ticket_code').notNull().unique(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    attachmentUrl: text('attachment_url'),
    isAnonymous: integer('is_anonymous', { mode: 'boolean' }).notNull().default(true),
    nimHash: text('nim_hash').notNull(),
    status: text('status').notNull().default('diterima'),
    slaDeadlineAt: text('sla_deadline_at').notNull(),
    verifiedAt: text('verified_at'),
    inProgressAt: text('in_progress_at'),
    resolvedAt: text('resolved_at'),
    firstResponseAt: text('first_response_at'),
    resolutionNote: text('resolution_note'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_aspirations_status_created').on(table.status, table.createdAt)],
);

export const reporterVault = sqliteTable('reporter_vault', {
  aspirationId: text('aspiration_id')
    .primaryKey()
    .references(() => aspirations.id, { onDelete: 'cascade' }),
  nimEncrypted: text('nim_encrypted').notNull(),
  contactEncrypted: text('contact_encrypted'),
  createdAt: text('created_at').notNull(),
});

export const aspirationAttachments = sqliteTable('aspiration_attachments', {
  aspirationId: text('aspiration_id')
    .primaryKey()
    .references(() => aspirations.id, { onDelete: 'cascade' }),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  bytes: blob('bytes', { mode: 'buffer' }).notNull(),
  createdAt: text('created_at').notNull(),
});

// ---------------------------------------------------------------------------
// 5. KPI Scores, Financial Reports, SKMA, Policy Briefs, Events, SELEGTIF
// ---------------------------------------------------------------------------

export const kpiScores = sqliteTable('kpi_scores', {
  id: text('id').primaryKey(),
  ormawa: text('ormawa').notNull(),
  program: text('program').notNull(),
  quarter: integer('quarter').notNull(), // 1..4
  scoreGbhpk: real('score_gbhpk').notNull(),
  scoreBudget: real('score_budget').notNull(),
  scoreParticipation: real('score_participation').notNull(),
  scoreAdmin: real('score_admin').notNull(),
  total: real('total').notNull(),
  flag: text('flag').notNull(), // 'lulus' | 'pembinaan'
  note: text('note'),
  createdAt: text('created_at').notNull(),
});

export const financialReports = sqliteTable('financial_reports', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(), // 'audit_triwulan' | 'keuangan_bulanan'
  title: text('title').notNull(),
  periodLabel: text('period_label').notNull(),
  publishedAt: text('published_at').notNull(),
  pdfUrl: text('pdf_url').notNull(),
  createdAt: text('created_at').notNull(),
});

export const skmaWaves = sqliteTable('skma_waves', {
  id: text('id').primaryKey(),
  waveNumber: integer('wave_number').notNull(), // 1 | 2
  title: text('title').notNull(),
  targetPct: real('target_pct').notNull().default(60),
  currentPct: real('current_pct').notNull().default(0),
  surveyUrl: text('survey_url'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  notes: text('notes'),
  updatedAt: text('updated_at').notNull(),
});

export const policyBriefs = sqliteTable('policy_briefs', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  topic: text('topic').notNull(),
  recommendationSummary: text('recommendation_summary').notNull(),
  directorateStatus: text('directorate_status').notNull().default('diajukan'),
  directorateNote: text('directorate_note'),
  pdfUrl: text('pdf_url'),
  publishedAt: text('published_at').notNull(),
  createdAt: text('created_at').notNull(),
});

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    eventDate: text('event_date').notNull(),
    timeLabel: text('time_label').notNull(),
    location: text('location').notNull(),
    isPracticumFriendly: integer('is_practicum_friendly', { mode: 'boolean' })
      .notNull()
      .default(false),
    description: text('description'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_events_date').on(table.eventDate)],
);

export const selegtifRegistrations = sqliteTable('selegtif_registrations', {
  id: text('id').primaryKey(),
  nimHash: text('nim_hash').notNull().unique(),
  fullNameEncrypted: text('full_name_encrypted').notNull(),
  prodi: text('prodi').notNull(),
  angkatan: text('angkatan').notNull(),
  motivation: text('motivation').notNull(),
  status: text('status').notNull().default('terdaftar'),
  createdAt: text('created_at').notNull(),
});

// ---------------------------------------------------------------------------
// 6. Audit Logs & Rate Limits
// ---------------------------------------------------------------------------

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    actorId: text('actor_id'),
    role: text('role').notNull(),
    action: text('action').notNull(),
    tableName: text('table_name').notNull(),
    rowId: text('row_id'),
    metadataJson: text('metadata').notNull().default('{}'),
    at: text('at').notNull(),
  },
  (table) => [index('idx_audit_logs_at').on(table.at)],
);

export const rateLimits = sqliteTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(1),
  resetAt: text('reset_at').notNull(),
});

export const ticketCounters = sqliteTable('ticket_counters', {
  year: integer('year').primaryKey(),
  lastSeq: integer('last_seq').notNull().default(0),
});
