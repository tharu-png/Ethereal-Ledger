-- Add subscription tier column to users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free';

-- Add subscription status columns
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMP;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMP;

-- Update the handle_new_user function to include subscription fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (
    id, 
    email, 
    name, 
    subscription_tier,
    subscription_status,
    created_at, 
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'name',
    COALESCE(NEW.raw_user_meta_data->>'plan', 'free'),
    'active',
    NEW.created_at,
    NEW.updated_at
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    subscription_tier = EXCLUDED.subscription_tier,
    updated_at = EXCLUDED.updated_at;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- View to check subscription limits
CREATE OR REPLACE VIEW public.user_subscription_limits AS
SELECT 
  u.id as user_id,
  u.subscription_tier,
  u.subscription_status,
  CASE 
    WHEN u.subscription_tier = 'free' THEN 5
    ELSE NULL -- unlimited
  END as max_subscriptions,
  COUNT(s.id) as current_subscriptions
FROM public.users u
LEFT JOIN public.subscriptions s ON s.user_id = u.id AND s.status = 'active'
GROUP BY u.id, u.subscription_tier, u.subscription_status;
