-- Stage 2 Production Hardening Migration:
-- Distributed sliding-window rate limiting table and atomic RPC

BEGIN;

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  timestamps bigint[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rate_limits FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key text,
  p_max_requests integer,
  p_window_ms integer
)
RETURNS TABLE(allowed boolean, retry_after_seconds integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now bigint;
  v_cutoff bigint;
  v_existing bigint[];
  v_filtered bigint[];
  v_oldest bigint;
BEGIN
  v_now := (EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::bigint;
  v_cutoff := v_now - p_window_ms;

  INSERT INTO public.rate_limits (key, timestamps, updated_at)
  VALUES (p_key, '{}', NOW())
  ON CONFLICT (key) DO NOTHING;

  SELECT timestamps
  INTO v_existing
  FROM public.rate_limits
  WHERE key = p_key
  FOR UPDATE;

  SELECT COALESCE(array_agg(t ORDER BY t), '{}')
  INTO v_filtered
  FROM unnest(COALESCE(v_existing, '{}')) AS t
  WHERE t > v_cutoff;

  IF COALESCE(array_length(v_filtered, 1), 0) >= p_max_requests THEN
    v_oldest := v_filtered[1];
    UPDATE public.rate_limits
    SET timestamps = v_filtered, updated_at = NOW()
    WHERE key = p_key;
    RETURN QUERY SELECT false, GREATEST(1, CEIL((v_oldest + p_window_ms - v_now)::numeric / 1000.0)::integer);
    RETURN;
  END IF;

  UPDATE public.rate_limits
  SET timestamps = array_append(v_filtered, v_now), updated_at = NOW()
  WHERE key = p_key;

  RETURN QUERY SELECT true, 0;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO service_role;

COMMIT;
