CREATE TABLE `active_students` (
	`nim_hash` text PRIMARY KEY NOT NULL,
	`prodi` text,
	`angkatan` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `admin_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`role` text NOT NULL,
	`scopes` text DEFAULT '[]' NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `admin_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_sessions_token_hash_unique` ON `admin_sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `idx_admin_sessions_token_hash` ON `admin_sessions` (`token_hash`);--> statement-breakpoint
CREATE TABLE `admin_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_unique` ON `admin_users` (`email`);--> statement-breakpoint
CREATE TABLE `aspiration_attachments` (
	`aspiration_id` text PRIMARY KEY NOT NULL,
	`mime_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`bytes` blob NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`aspiration_id`) REFERENCES `aspirations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `aspirations` (
	`id` text PRIMARY KEY NOT NULL,
	`ticket_code` text NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`attachment_url` text,
	`is_anonymous` integer DEFAULT true NOT NULL,
	`nim_hash` text NOT NULL,
	`status` text DEFAULT 'diterima' NOT NULL,
	`sla_deadline_at` text NOT NULL,
	`verified_at` text,
	`in_progress_at` text,
	`resolved_at` text,
	`first_response_at` text,
	`resolution_note` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `aspirations_ticket_code_unique` ON `aspirations` (`ticket_code`);--> statement-breakpoint
CREATE INDEX `idx_aspirations_status_created` ON `aspirations` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text,
	`role` text NOT NULL,
	`action` text NOT NULL,
	`table_name` text NOT NULL,
	`row_id` text,
	`metadata` text DEFAULT '{}' NOT NULL,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_audit_logs_at` ON `audit_logs` (`at`);--> statement-breakpoint
CREATE TABLE `bills` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`stage` integer NOT NULL,
	`academic_paper_url` text,
	`draft_url` text,
	`consult_start` text,
	`consult_end` text,
	`enacted_at` text,
	`resulting_regulation_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bills_slug_unique` ON `bills` (`slug`);--> statement-breakpoint
CREATE TABLE `consultations` (
	`id` text PRIMARY KEY NOT NULL,
	`bill_id` text NOT NULL,
	`nim_hash` text NOT NULL,
	`prodi` text NOT NULL,
	`article_ref` text NOT NULL,
	`feedback` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_consultations_bill_id` ON `consultations` (`bill_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`event_date` text NOT NULL,
	`time_label` text NOT NULL,
	`location` text NOT NULL,
	`is_practicum_friendly` integer DEFAULT false NOT NULL,
	`description` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_events_date` ON `events` (`event_date`);--> statement-breakpoint
CREATE TABLE `financial_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`period_label` text NOT NULL,
	`published_at` text NOT NULL,
	`pdf_url` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `kpi_scores` (
	`id` text PRIMARY KEY NOT NULL,
	`ormawa` text NOT NULL,
	`program` text NOT NULL,
	`quarter` integer NOT NULL,
	`score_gbhpk` real NOT NULL,
	`score_budget` real NOT NULL,
	`score_participation` real NOT NULL,
	`score_admin` real NOT NULL,
	`total` real NOT NULL,
	`flag` text NOT NULL,
	`note` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `minutes` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`meeting_date` text NOT NULL,
	`published_at` text NOT NULL,
	`pdf_url` text NOT NULL,
	`is_on_time` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_minutes_meeting_date` ON `minutes` (`meeting_date`);--> statement-breakpoint
CREATE TABLE `policy_briefs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`topic` text NOT NULL,
	`recommendation_summary` text NOT NULL,
	`directorate_status` text DEFAULT 'diajukan' NOT NULL,
	`directorate_note` text,
	`pdf_url` text,
	`published_at` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 1 NOT NULL,
	`reset_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `regulations` (
	`id` text PRIMARY KEY NOT NULL,
	`level` integer NOT NULL,
	`doc_number` text NOT NULL,
	`title` text NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'berlaku' NOT NULL,
	`enacted_at` text NOT NULL,
	`published_at` text NOT NULL,
	`pdf_url` text NOT NULL,
	`supersedes_regulation_id` text,
	`created_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_regulations_level_status` ON `regulations` (`level`,`status`);--> statement-breakpoint
CREATE INDEX `idx_regulations_enacted_at` ON `regulations` (`enacted_at`);--> statement-breakpoint
CREATE TABLE `reporter_vault` (
	`aspiration_id` text PRIMARY KEY NOT NULL,
	`nim_encrypted` text NOT NULL,
	`contact_encrypted` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`aspiration_id`) REFERENCES `aspirations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `selegtif_registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`nim_hash` text NOT NULL,
	`full_name_encrypted` text NOT NULL,
	`prodi` text NOT NULL,
	`angkatan` text NOT NULL,
	`motivation` text NOT NULL,
	`status` text DEFAULT 'terdaftar' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `selegtif_registrations_nim_hash_unique` ON `selegtif_registrations` (`nim_hash`);--> statement-breakpoint
CREATE TABLE `site_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `skma_waves` (
	`id` text PRIMARY KEY NOT NULL,
	`wave_number` integer NOT NULL,
	`title` text NOT NULL,
	`target_pct` real DEFAULT 60 NOT NULL,
	`current_pct` real DEFAULT 0 NOT NULL,
	`survey_url` text,
	`is_active` integer DEFAULT false NOT NULL,
	`notes` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ticket_counters` (
	`year` integer PRIMARY KEY NOT NULL,
	`last_seq` integer DEFAULT 0 NOT NULL
);
