-- First create the categories table if it doesn't exist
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
    ('util', 'bolt', '#96CEB4'),
    ('health', 'local-hospital', '#FECA57'),
    ('edu', 'school', '#9B59B6'),
    ('shop', 'shopping-cart', '#E67E22'),
    ('trans', 'directions-car', '#34495E')
ON CONFLICT DO NOTHING;

-- Categorize existing subscriptions based on name patterns
UPDATE subscriptions 
SET category_id = CASE
    -- Entertainment
    WHEN LOWER(name) LIKE ANY(ARRAY['%netflix%', '%hulu%', '%disney%', '%hbo%', '%prime%', '%apple tv%', '%youtube%', '%spotify%', '%music%', '%movie%', '%tv%', '%stream%']) THEN 'ent'
    
    -- Work/Productivity
    WHEN LOWER(name) LIKE ANY(ARRAY['%microsoft%', '%office%', '%adobe%', '%slack%', '%zoom%', '%teams%', '%github%', '%linkedin%', '%notion%', '%figma%', '%work%', '%productivity%']) THEN 'work'
    
    -- Software/Development
    WHEN LOWER(name) LIKE ANY(ARRAY['%vs code%', '%jetbrains%', '%docker%', '%aws%', '%azure%', '%cloud%', '%api%', '%code%', '%dev%', '%software%', '%programming%']) THEN 'soft'
    
    -- Utilities
    WHEN LOWER(name) LIKE ANY(ARRAY['%electric%', '%water%', '%gas%', '%internet%', '%phone%', '%mobile%', '%utility%', '%bill%', '%power%']) THEN 'util'
    
    -- Health & Fitness
    WHEN LOWER(name) LIKE ANY(ARRAY['%gym%', '%fitness%', '%health%', '%peloton%', '%fitbit%', '%apple fitness%', '%nike%', '%workout%']) THEN 'health'
    
    -- Education
    WHEN LOWER(name) LIKE ANY(ARRAY['%coursera%', '%udemy%', '%skillshare%', '%linkedin learning%', '%edu%', '%course%', '%learn%', '%school%', '%university%']) THEN 'edu'
    
    -- Shopping
    WHEN LOWER(name) LIKE ANY(ARRAY['%amazon%', '%walmart%', '%target%', '%costco%', '%shop%', '%prime%', '%membership%', '%club%']) THEN 'shop'
    
    -- Transportation
    WHEN LOWER(name) LIKE ANY(ARRAY['%uber%', '%lyft%', '%taxi%', '%transit%', '%car%', '%auto%', 'insurance%', 'parking%']) THEN 'trans'
    
    -- Default to entertainment if no match
    ELSE 'ent'
END
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a' 
AND category_id IS NULL OR category_id = '';

-- Show the categorized subscriptions
SELECT 
    s.name,
    s.amount,
    s.category_id,
    c.name as category_name,
    c.icon as category_icon,
    c.color as category_color
FROM subscriptions s
LEFT JOIN categories c ON s.category_id = c.name
WHERE s.user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a'
ORDER BY c.name, s.name;
