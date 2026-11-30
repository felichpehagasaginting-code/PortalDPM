-- Portal Parlemen Aksara — Phase 2 Modules & Legislative Cross-References

-- 1. Cross-references between PROLEGMAS bills and JDIH regulations (#8)
ALTER TABLE public.bills
  ADD COLUMN IF NOT EXISTS resulting_regulation_id uuid REFERENCES public.regulations(id) ON DELETE SET NULL;

ALTER TABLE public.regulations
  ADD COLUMN IF NOT EXISTS supersedes_regulation_id uuid REFERENCES public.regulations(id) ON DELETE SET NULL;

-- 2. Audit & monthly financial reports (#2)
CREATE TABLE IF NOT EXISTS public.financial_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('audit_triwulan', 'keuangan_bulanan')),
  title text NOT NULL,
  period_label text NOT NULL,
  published_at date NOT NULL DEFAULT CURRENT_DATE,
  pdf_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. SKMA Survey waves & Policy Briefs (#4)
CREATE TABLE IF NOT EXISTS public.skma_waves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wave_number smallint NOT NULL CHECK (wave_number IN (1, 2)),
  title text NOT NULL,
  target_pct numeric(5,2) NOT NULL DEFAULT 60,
  current_pct numeric(5,2) NOT NULL DEFAULT 0 CHECK (current_pct BETWEEN 0 AND 100),
  survey_url text,
  is_active boolean NOT NULL DEFAULT false,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.policy_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  topic text NOT NULL,
  recommendation_summary text NOT NULL,
  directorate_status text NOT NULL DEFAULT 'diajukan' CHECK (directorate_status IN ('diajukan', 'dibahas', 'diakomodasi', 'ditunda')),
  directorate_note text,
  pdf_url text,
  published_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Unified Agenda & SELEGTIF CWE Registrations (#5)
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('paripurna', 'rkd', 'ormawa', 'kaderisasi', 'lainnya')),
  event_date date NOT NULL,
  time_label text NOT NULL,
  location text NOT NULL,
  is_practicum_friendly boolean NOT NULL DEFAULT false,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_date ON public.events(event_date ASC);

CREATE TABLE IF NOT EXISTS public.selegtif_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nim_hash text UNIQUE NOT NULL,
  full_name_encrypted text NOT NULL,
  prodi text NOT NULL,
  angkatan text NOT NULL,
  motivation text NOT NULL,
  status text NOT NULL DEFAULT 'terdaftar' CHECK (status IN ('terdaftar', 'lulus', 'tidak_lulus')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Row Level Security
ALTER TABLE public.financial_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skma_waves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.selegtif_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read financial_reports" ON public.financial_reports
  FOR SELECT USING (true);
CREATE POLICY "admin manage financial_reports" ON public.financial_reports
  FOR ALL USING (public.has_admin_scope('kpi') OR public.has_admin_scope('keuangan'))
  WITH CHECK (public.has_admin_scope('kpi') OR public.has_admin_scope('keuangan'));

CREATE POLICY "public read skma_waves" ON public.skma_waves
  FOR SELECT USING (true);
CREATE POLICY "admin manage skma_waves" ON public.skma_waves
  FOR ALL USING (public.has_admin_scope('aspirasi'))
  WITH CHECK (public.has_admin_scope('aspirasi'));

CREATE POLICY "public read policy_briefs" ON public.policy_briefs
  FOR SELECT USING (true);
CREATE POLICY "admin manage policy_briefs" ON public.policy_briefs
  FOR ALL USING (public.has_admin_scope('aspirasi'))
  WITH CHECK (public.has_admin_scope('aspirasi'));

CREATE POLICY "public read events" ON public.events
  FOR SELECT USING (true);
CREATE POLICY "admin manage events" ON public.events
  FOR ALL USING (public.has_admin_scope('kader') OR public.has_admin_scope('jdih'))
  WITH CHECK (public.has_admin_scope('kader') OR public.has_admin_scope('jdih'));

-- SELEGTIF registrations contain encrypted full name; admin kader/superadmin only
CREATE POLICY "kader read selegtif" ON public.selegtif_registrations
  FOR SELECT USING (public.has_admin_scope('kader'));
CREATE POLICY "kader update selegtif" ON public.selegtif_registrations
  FOR UPDATE USING (public.has_admin_scope('kader'))
  WITH CHECK (public.has_admin_scope('kader'));

-- Public count RPC for SELEGTIF CWE progress without leaking personal rows
CREATE OR REPLACE FUNCTION public.get_selegtif_summary()
RETURNS TABLE(total_registered bigint, total_graduated bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    count(*)::bigint AS total_registered,
    count(*) FILTER (WHERE status = 'lulus')::bigint AS total_graduated
  FROM public.selegtif_registrations;
$$;

-- Storage bucket for financial reports & policy briefs
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('reports', 'reports', true, 15728640, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "public read reports storage" ON storage.objects
  FOR SELECT USING (bucket_id = 'reports');
CREATE POLICY "admin manage reports storage" ON storage.objects
  FOR ALL USING (
    bucket_id = 'reports'
    AND (
      public.has_admin_scope('kpi')
      OR public.has_admin_scope('keuangan')
      OR public.has_admin_scope('aspirasi')
    )
  )
  WITH CHECK (
    bucket_id = 'reports'
    AND (
      public.has_admin_scope('kpi')
      OR public.has_admin_scope('keuangan')
      OR public.has_admin_scope('aspirasi')
    )
  );
