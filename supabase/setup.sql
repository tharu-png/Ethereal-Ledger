-- Enable RLS (Row Level Security)
alter table if exists public.subscriptions enable row level security;
alter table if exists public.users enable row level security;
alter table if exists public.notification_logs enable row level security;

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- Create users table (for push tokens)
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    push_token TEXT,
    email TEXT,
    name TEXT,
    avatar TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notification logs table
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL,
    subscription_id UUID REFERENCES public.subscriptions(id),
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_next_billing ON public.subscriptions(next_billing_date);
CREATE INDEX IF NOT EXISTS idx_notification_logs_user_id ON public.notification_logs(user_id);

-- RLS Policies (optional - for security)
CREATE POLICY "Enable read access for own subscriptions" ON public.subscriptions
    FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "Enable write access for own subscriptions" ON public.subscriptions
    FOR ALL USING (auth.uid()::text = user_id);
