-- Enable Email Auth in Supabase
-- This sets up the users table for Supabase Auth

-- Users table is automatically created by Supabase Auth
-- We just need to add our custom fields via a trigger

-- Create a trigger to sync auth.users to our public.users table
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'name',
    NEW.created_at,
    NEW.updated_at
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    updated_at = EXCLUDED.updated_at;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable row level security for auth users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own data
CREATE POLICY "Users can only access own data" ON public.users
  FOR ALL USING (auth.uid() = id);

-- Update subscriptions policy to check auth
CREATE POLICY "Users can only access own subscriptions" ON public.subscriptions
  FOR ALL USING (auth.uid()::text = user_id);

-- Policy for notification logs
CREATE POLICY "Users can only access own logs" ON public.notification_logs
  FOR ALL USING (auth.uid()::text = user_id);
