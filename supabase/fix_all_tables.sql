-- Fix all missing tables and columns for the backend

-- 1. Create categories table
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    name TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Fix users table - add missing columns if they don't exist
DO $$
BEGIN
    -- Add createdAt column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' 
        AND column_name = 'createdat'
    ) THEN
        ALTER TABLE public.users ADD COLUMN createdat TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add updatedAt column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' 
        AND column_name = 'updatedat'
    ) THEN
        ALTER TABLE public.users ADD COLUMN updatedat TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- 3. Insert default categories
INSERT INTO public.categories (name, icon, color) VALUES
    ('ent', 'movie', '#FF6B6B'),
    ('work', 'work', '#4ECDC4'),
    ('soft', 'developer-board', '#45B7D1'),
    ('util', 'bolt', '#96CEB4')
ON CONFLICT DO NOTHING;

-- 4. Verify tables exist
SELECT 'categories' as table_name, COUNT(*) as row_count FROM public.categories
UNION ALL
SELECT 'users' as table_name, COUNT(*) as row_count FROM public.users
UNION ALL
SELECT 'subscriptions' as table_name, COUNT(*) as row_count FROM public.subscriptions;
