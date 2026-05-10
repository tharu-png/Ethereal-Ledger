-- Quick fix: Create categories table
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    name TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO public.categories (name, icon, color) VALUES
    ('ent', 'movie', '#FF6B6B'),
    ('work', 'work', '#4ECDC4'),
    ('soft', 'developer-board', '#45B7D1'),
    ('util', 'bolt', '#96CEB4')
ON CONFLICT DO NOTHING;
