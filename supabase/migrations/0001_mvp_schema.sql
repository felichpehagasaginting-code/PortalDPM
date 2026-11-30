-- Portal Parlemen Aksara — MVP Schema & RLS
-- DPM Politeknik Kelapa Sawit Citra Widya Edukasi

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Admin profiles & authorization helpers
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('superadmin', 'editor', 'bk_viewer')),
  scopes text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE user_id = auth.uid()
      AND is_active = true
      AND role = 'superadmin'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_scope(required_scope text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE user_id = auth.uid()
      AND is_active = true
      AND (
        role = 'superadmin'
        OR (role = 'editor' AND required_scope = ANY(scopes))
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_audit_viewer()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE user_id = auth.uid()
      AND is_active = true
      AND role IN ('superadmin', 'bk_viewer')
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Site settings & active student NIM hashes (private)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.active_students (
  nim_hash text PRIMARY KEY,
  prodi text,
  angkatan text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. JDIH: Regulations, PROLEGMAS Bills, Public Consultations, Minutes
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.regulations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 5),
  doc_number text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'berlaku' CHECK (status IN ('berlaku', 'diubah', 'dicabut')),
  enacted_at date NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  pdf_url text NOT NULL,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_regulations_level_status ON public.regulations(level, status);
CREATE INDEX IF NOT EXISTS idx_regulations_enacted_at ON public.regulations(enacted_at DESC);

CREATE TABLE IF NOT EXISTS public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  stage smallint NOT NULL CHECK (stage BETWEEN 1 AND 5),
  academic_paper_url text,
  draft_url text,
  consult_start timestamptz,
  consult_end timestamptz,
  enacted_at date,
  sort_order smallint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  nim_hash text NOT NULL,
  prodi text NOT NULL,
  article_ref text NOT NULL,
  feedback text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consultations_bill_id ON public.consultations(bill_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.minutes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('paripurna', 'komisi', 'rkd', 'lainnya')),
  title text NOT NULL,
  meeting_date date NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  pdf_url text NOT NULL,
  is_on_time boolean GENERATED ALWAYS AS (((published_at AT TIME ZONE 'Asia/Jakarta')::date - meeting_date) <= 3) STORED,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_minutes_meeting_date ON public.minutes(meeting_date DESC);

-- ---------------------------------------------------------------------------
-- 4. Aspirations & Encrypted Reporter Vault
-- ---------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS public.aspiration_ticket_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS public.aspirations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text UNIQUE NOT NULL DEFAULT (
    'ASP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.aspiration_ticket_seq')::text, 4, '0')
  ),
  category text NOT NULL CHECK (category IN ('praktikum', 'asrama', 'bpdpks', 'pkl', 'ormawa', 'lainnya')),
  description text NOT NULL,
  attachment_url text,
  is_anonymous boolean NOT NULL DEFAULT true,
  nim_hash text NOT NULL,
  status text NOT NULL DEFAULT 'diterima' CHECK (status IN ('diterima', 'diverifikasi', 'diproses', 'selesai')),
  sla_deadline_at timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
  verified_at timestamptz,
  in_progress_at timestamptz,
  resolved_at timestamptz,
  first_response_at timestamptz,
  resolution_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aspirations_status_created ON public.aspirations(status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.reporter_vault (
  aspiration_id uuid PRIMARY KEY REFERENCES public.aspirations(id) ON DELETE CASCADE,
  nim_encrypted text NOT NULL,
  contact_encrypted text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 5. KPI Scores (for Beranda summary & Phase 2 Rapor)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.kpi_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ormawa text NOT NULL,
  program text NOT NULL,
  quarter smallint NOT NULL CHECK (quarter BETWEEN 1 AND 4),
  score_gbhpk numeric(5,2) NOT NULL CHECK (score_gbhpk BETWEEN 0 AND 100),
  score_budget numeric(5,2) NOT NULL CHECK (score_budget BETWEEN 0 AND 100),
  score_participation numeric(5,2) NOT NULL CHECK (score_participation BETWEEN 0 AND 100),
  score_admin numeric(5,2) NOT NULL CHECK (score_admin BETWEEN 0 AND 100),
  total numeric(5,2) GENERATED ALWAYS AS (
    round((score_gbhpk * 0.25 + score_budget * 0.30 + score_participation * 0.25 + score_admin * 0.20)::numeric, 2)
  ) STORED,
  flag text GENERATED ALWAYS AS (
    CASE WHEN (score_gbhpk * 0.25 + score_budget * 0.30 + score_participation * 0.25 + score_admin * 0.20) >= 65
      THEN 'lulus' ELSE 'pembinaan' END
  ) STORED,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 6. Audit Logs & Rate Limits
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  role text NOT NULL,
  action text NOT NULL,
  table_name text NOT NULL,
  row_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_at ON public.audit_logs(at DESC);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 1,
  reset_at timestamptz NOT NULL
);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key text,
  p_max integer,
  p_window_seconds integer
)
RETURNS TABLE(allowed boolean, remaining integer, reset_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_count integer;
  v_reset timestamptz;
BEGIN
  INSERT INTO public.rate_limits (key, count, reset_at)
  VALUES (p_key, 1, v_now + make_interval(secs => p_window_seconds))
  ON CONFLICT (key) DO UPDATE
  SET
    count = CASE
      WHEN public.rate_limits.reset_at <= v_now THEN 1
      ELSE public.rate_limits.count + 1
    END,
    reset_at = CASE
      WHEN public.rate_limits.reset_at <= v_now THEN v_now + make_interval(secs => p_window_seconds)
      ELSE public.rate_limits.reset_at
    END
  RETURNING public.rate_limits.count, public.rate_limits.reset_at INTO v_count, v_reset;

  allowed := v_count <= p_max;
  remaining := GREATEST(0, p_max - v_count);
  reset_at := v_reset;
  RETURN NEXT;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Public Read-Only RPCs (no sensitive PII or raw aspiration leakage)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.track_aspiration(p_ticket_code text)
RETURNS TABLE(
  ticket_code text,
  category text,
  status text,
  sla_deadline_at timestamptz,
  verified_at timestamptz,
  in_progress_at timestamptz,
  resolved_at timestamptz,
  first_response_at timestamptz,
  resolution_note text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.ticket_code,
    a.category,
    a.status,
    a.sla_deadline_at,
    a.verified_at,
    a.in_progress_at,
    a.resolved_at,
    a.first_response_at,
    a.resolution_note,
    a.created_at
  FROM public.aspirations a
  WHERE upper(a.ticket_code) = upper(trim(p_ticket_code))
  LIMIT 1;
$$;

-- ---------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- ---------------------------------------------------------------------------

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.minutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aspirations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reporter_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- admin_profiles
CREATE POLICY "admin read own or superadmin" ON public.admin_profiles
  FOR SELECT USING (auth.uid() = user_id OR public.is_superadmin());
CREATE POLICY "superadmin manage admins" ON public.admin_profiles
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- site_settings (public read, superadmin write)
CREATE POLICY "public read site_settings" ON public.site_settings
  FOR SELECT USING (true);
CREATE POLICY "superadmin write site_settings" ON public.site_settings
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- active_students (superadmin only — never public)
CREATE POLICY "superadmin manage active_students" ON public.active_students
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- regulations (public read, jdih/superadmin write)
CREATE POLICY "public read regulations" ON public.regulations
  FOR SELECT USING (true);
CREATE POLICY "jdih write regulations" ON public.regulations
  FOR ALL USING (public.has_admin_scope('jdih')) WITH CHECK (public.has_admin_scope('jdih'));

-- bills (public read, legislasi/superadmin write)
CREATE POLICY "public read bills" ON public.bills
  FOR SELECT USING (true);
CREATE POLICY "legislasi write bills" ON public.bills
  FOR ALL USING (public.has_admin_scope('legislasi')) WITH CHECK (public.has_admin_scope('legislasi'));

-- consultations (legislasi/superadmin read/delete; inserts happen via validated server API)
CREATE POLICY "legislasi read consultations" ON public.consultations
  FOR SELECT USING (public.has_admin_scope('legislasi'));

-- minutes (public read, jdih/superadmin write)
CREATE POLICY "public read minutes" ON public.minutes
  FOR SELECT USING (true);
CREATE POLICY "jdih write minutes" ON public.minutes
  FOR ALL USING (public.has_admin_scope('jdih')) WITH CHECK (public.has_admin_scope('jdih'));

-- aspirations (aspirasi/superadmin read/update; public submits via validated server API)
CREATE POLICY "aspirasi admin read" ON public.aspirations
  FOR SELECT USING (public.has_admin_scope('aspirasi'));
CREATE POLICY "aspirasi admin update" ON public.aspirations
  FOR UPDATE USING (public.has_admin_scope('aspirasi')) WITH CHECK (public.has_admin_scope('aspirasi'));

-- reporter_vault (strictly Dewan Inti / superadmin & Komisi III / scope aspirasi)
CREATE POLICY "vault read authorized" ON public.reporter_vault
  FOR SELECT USING (public.has_admin_scope('aspirasi'));

-- kpi_scores (public read, kpi/superadmin write)
CREATE POLICY "public read kpi_scores" ON public.kpi_scores
  FOR SELECT USING (true);
CREATE POLICY "kpi write kpi_scores" ON public.kpi_scores
  FOR ALL USING (public.has_admin_scope('kpi')) WITH CHECK (public.has_admin_scope('kpi'));

-- audit_logs (append-only via server/authenticated admin; read by superadmin & bk_viewer)
CREATE POLICY "audit read bk and superadmin" ON public.audit_logs
  FOR SELECT USING (public.is_audit_viewer());

-- ---------------------------------------------------------------------------
-- 9. Storage Buckets & Policies
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('regulations', 'regulations', true, 15728640, ARRAY['application/pdf']),
  ('minutes', 'minutes', true, 15728640, ARRAY['application/pdf']),
  ('bills', 'bills', true, 15728640, ARRAY['application/pdf']),
  ('profil', 'profil', true, 2097152, ARRAY['image/webp', 'image/jpeg', 'image/png']),
  ('aspirations', 'aspirations', false, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "public read public buckets" ON storage.objects
  FOR SELECT USING (bucket_id IN ('regulations', 'minutes', 'bills', 'profil'));

CREATE POLICY "admin manage jdih storage" ON storage.objects
  FOR ALL USING (bucket_id IN ('regulations', 'minutes') AND public.has_admin_scope('jdih'))
  WITH CHECK (bucket_id IN ('regulations', 'minutes') AND public.has_admin_scope('jdih'));

CREATE POLICY "admin manage bills storage" ON storage.objects
  FOR ALL USING (bucket_id = 'bills' AND public.has_admin_scope('legislasi'))
  WITH CHECK (bucket_id = 'bills' AND public.has_admin_scope('legislasi'));

CREATE POLICY "superadmin manage profil storage" ON storage.objects
  FOR ALL USING (bucket_id = 'profil' AND public.is_superadmin())
  WITH CHECK (bucket_id = 'profil' AND public.is_superadmin());

CREATE POLICY "aspirasi admin read private attachments" ON storage.objects
  FOR SELECT USING (bucket_id = 'aspirations' AND public.has_admin_scope('aspirasi'));
