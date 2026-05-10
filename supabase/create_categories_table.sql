-- Create categories table for the backend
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
    ('Entertainment', 'movie', '#FF6B6B'),
    ('Work', 'work', '#4ECDC4'),
    ('Software', 'developer-board', '#45B7D1'),
    ('Utility', 'bolt', '#96CEB4'),
    ('Health', 'local-hospital', '#FECA57'),
    ('Education', 'school', '#9B59B6'),
    ('Shopping', 'shopping-cart', '#E67E22'),
    ('Transport', 'directions-car', '#34495E')
ON CONFLICT DO NOTHING;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_name ON public.categories(name);

-- Select all categories to verify
SELECT * FROM public.categories ORDER BY name;
