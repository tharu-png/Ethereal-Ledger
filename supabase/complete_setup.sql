-- Complete setup for notifications (run this in Supabase SQL Editor)

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create tables
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    billing_cycle TEXT NOT NULL,
    next_billing_date DATE NOT NULL,
    status TEXT DEFAULT 'active',
    category_id TEXT,
    notification_enabled BOOLEAN DEFAULT true,
    notification_days_before INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    push_token TEXT,
    email TEXT,
    name TEXT,
    avatar TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    subscription_id UUID REFERENCES public.subscriptions(id),
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_next_billing ON public.subscriptions(next_billing_date);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

-- Function to send notifications via Expo API
CREATE OR REPLACE FUNCTION public.send_expo_notifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  sub RECORD;
  push_token TEXT;
  days_until INTEGER;
  notify_date DATE;
  today DATE := CURRENT_DATE;
BEGIN
  -- Loop through active subscriptions with notifications enabled
  FOR sub IN 
    SELECT s.*, u.push_token 
    FROM public.subscriptions s
    LEFT JOIN public.users u ON s.user_id = u.id
    WHERE s.status = 'active' 
    AND s.notification_enabled = true
    AND u.push_token IS NOT NULL
  LOOP
    -- Calculate days until renewal
    days_until := sub.next_billing_date - today;
    
    -- Check if we should notify today (e.g., 3 days before)
    IF days_until = sub.notification_days_before THEN
      -- Call Expo Push API via pg_net
      PERFORM net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Accept', 'application/json'
        ),
        body := jsonb_build_array(
          jsonb_build_object(
            'to', sub.push_token,
            'title', 'Upcoming Subscription Renewal',
            'body', sub.name || ' will renew in ' || days_until || ' days for $' || sub.amount,
            'sound', 'default',
            'priority', 'high'
          )
        )
      );
      
      -- Log the notification
      INSERT INTO public.notification_logs (user_id, subscription_id, type, status)
      VALUES (sub.user_id, sub.id, 'renewal_reminder', 'sent');
    END IF;
  END LOOP;
END;
$$;

-- Schedule daily at 9:00 AM
SELECT cron.schedule(
  'daily-renewal-notifications',
  '0 9 * * *',
  'SELECT public.send_expo_notifications()'
);

-- Enable RLS for security
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Enable all access" ON public.subscriptions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access" ON public.notification_logs FOR ALL USING (true) WITH CHECK (true);

-- Verify setup
SELECT 'Tables created' as status;
SELECT * FROM cron.job WHERE jobname = 'daily-renewal-notifications';
