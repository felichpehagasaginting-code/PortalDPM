-- Portal Parlemen Aksara — Query Optimizations & Rate Limit Cleanup (#6, #9)

CREATE OR REPLACE FUNCTION public.get_home_metrics()
RETURNS TABLE(
  active_regulations_count bigint,
  total_regulations_count bigint,
  passed_bills_count bigint,
  total_bills_count bigint,
  responded_within_48h_pct integer,
  avg_kpi_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (SELECT count(*) FROM public.regulations WHERE status = 'berlaku')::bigint AS active_regulations_count,
    (SELECT count(*) FROM public.regulations)::bigint AS total_regulations_count,
    (SELECT count(*) FROM public.bills WHERE stage = 5)::bigint AS passed_bills_count,
    (SELECT count(*) FROM public.bills)::bigint AS total_bills_count,
    (
      SELECT CASE
        WHEN count(*) = 0 THEN NULL
        ELSE round((count(*) FILTER (WHERE first_response_at IS NOT NULL AND first_response_at <= sla_deadline_at)::numeric / count(*)::numeric) * 100)::integer
      END
      FROM public.aspirations
    ) AS responded_within_48h_pct,
    (
      SELECT CASE
        WHEN count(*) = 0 THEN NULL
        ELSE round(avg(total), 1)
      END
      FROM public.kpi_scores
    ) AS avg_kpi_score;
$$;

CREATE OR REPLACE FUNCTION public.get_consultation_counts()
RETURNS TABLE(bill_id uuid, feedback_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.bill_id, count(*)::bigint AS feedback_count
  FROM public.consultations c
  GROUP BY c.bill_id;
$$;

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
  -- Prune expired rate-limit entries older than 1 day
  DELETE FROM public.rate_limits WHERE public.rate_limits.reset_at < v_now - interval '1 day';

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
