-- Restrict consume_rate_limit strictly to service_role and add explicit policy on rate_limits

REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM anon;
REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) TO service_role;

CREATE POLICY "service role manage rate_limits" ON public.rate_limits
  FOR ALL TO service_role USING (true) WITH CHECK (true);
