-- Automate hourly sync-codes execution via pg_cron + pg_net so codes stay
-- fresh across all 5 regions with zero manual effort.
DO $$
DECLARE
  r TEXT;
  job_name TEXT;
  minute_offset INTEGER := 3;
BEGIN
  FOREACH r IN ARRAY ARRAY['GLOBAL', 'INDIA', 'BRAZIL', 'INDONESIA', 'EUROPE'] LOOP
    job_name := 'hourly-sync-' || lower(r);
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = job_name) THEN
      PERFORM cron.unschedule(job_name);
    END IF;

    PERFORM cron.schedule(
      job_name,
      minute_offset || ' * * * *',
      format(
        $sql$
        SELECT net.http_post(
          url := 'https://svgbxhbjgyjwoloxzkbz.supabase.co/functions/v1/sync-codes',
          headers := '{"Content-Type": "application/json"}'::jsonb,
          body := jsonb_build_object('region', %L)
        );
        $sql$,
        r
      )
    );
    minute_offset := minute_offset + 5;
  END LOOP;

  -- Clean up expired AI-synced rows older than 7 days (never deletes manual codes).
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-old-ai-codes') THEN
    PERFORM cron.unschedule('cleanup-old-ai-codes');
  END IF;
  PERFORM cron.schedule(
    'cleanup-old-ai-codes',
    '15 3 * * *',
    $sql$
    DELETE FROM public.synced_codes
    WHERE source = 'ai'
      AND synced_at < now() - interval '7 days';
    $sql$
  );
END $$;
