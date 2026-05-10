-- Enable pg_cron extension (run this first in Supabase SQL Editor)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a function that calls the edge function via HTTP
CREATE OR REPLACE FUNCTION public.trigger_notification_check()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  project_url TEXT := 'https://spjmqhlbiwrbmzyoionp.supabase.co';
  service_key TEXT := 'YOUR_SERVICE_ROLE_KEY'; -- Replace with actual service role key
BEGIN
  PERFORM
    net.http_post(
      url := project_url || '/functions/v1/send-notifications',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || service_key,
        'Content-Type', 'application/json'
      ),
      body := '{}'::jsonb
    );
END;
$$;

-- Schedule the job to run daily at 9:00 AM
SELECT cron.schedule(
  'daily-renewal-notifications',  -- job name
  '0 9 * * *',                    -- cron: 9:00 AM every day
  'SELECT public.trigger_notification_check()'
);

-- To verify the job is scheduled:
-- SELECT * FROM cron.job;

-- To unschedule if needed:
-- SELECT cron.unschedule('daily-renewal-notifications');
