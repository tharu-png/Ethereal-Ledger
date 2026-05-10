-- Complete fix for all issues v2
-- 1. Create categories table with proper structure
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL DEFAULT '06fe2aa2-68b3-4056-9589-e70fb56a0b2a',
    name TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Insert default categories with proper user_id
INSERT INTO public.categories (user_id, name, icon, color) VALUES
    ('06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'ent', 'movie', '#FF6B6B'),
    ('06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'work', 'work', '#4ECDC4'),
    ('06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'soft', 'developer-board', '#45B7D1'),
    ('06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'util', 'bolt', '#96CEB4')
ON CONFLICT DO NOTHING;

-- 3. Categorize existing subscriptions with proper category_id
UPDATE subscriptions 
SET category_id = CASE
    WHEN LOWER(name) LIKE ANY(ARRAY['%netflix%', '%hulu%', '%disney%', '%hbo%', '%prime%', '%apple tv%', '%youtube%', '%spotify%', '%music%', '%movie%', '%tv%', '%stream%']) THEN 'ent'
    WHEN LOWER(name) LIKE ANY(ARRAY['%microsoft%', '%office%', '%adobe%', '%slack%', '%zoom%', '%teams%', '%github%', '%linkedin%', '%notion%', '%figma%', '%work%', '%productivity%']) THEN 'work'
    WHEN LOWER(name) LIKE ANY(ARRAY['%vs code%', '%jetbrains%', '%docker%', '%aws%', '%azure%', '%cloud%', '%api%', '%code%', '%dev%', '%software%', '%programming%']) THEN 'soft'
    WHEN LOWER(name) LIKE ANY(ARRAY['%electric%', '%water%', '%gas%', '%internet%', '%phone%', '%mobile%', '%utility%', '%bill%', '%power%']) THEN 'util'
    ELSE 'ent'
END
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a' 
AND (category_id IS NULL OR category_id = '');

-- 4. Add test subscriptions with proper renewal dates and categories
INSERT INTO subscriptions (id, user_id, name, amount, billing_cycle, category_id, status, notification_enabled, notification_days_before, next_billing_date, created_at, updated_at)
VALUES 
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'Netflix Premium', 15.99, 'monthly', 'ent', 'active', true, 3, CURRENT_DATE + INTERVAL '1 day', NOW(), NOW()),
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'Spotify Family', 14.99, 'monthly', 'ent', 'active', true, 3, CURRENT_DATE + INTERVAL '2 days', NOW(), NOW()),
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'Adobe Creative Cloud', 29.99, 'monthly', 'soft', 'active', true, 3, CURRENT_DATE + INTERVAL '3 days', NOW(), NOW()),
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'GitHub Pro', 4.99, 'monthly', 'work', 'active', true, 3, CURRENT_DATE + INTERVAL '1 day', NOW(), NOW());

-- 5. Verify everything is working
SELECT 
    'Categories Created' as status, COUNT(*) as count FROM public.categories,
    'Subscriptions Categorized' as status, COUNT(*) as count FROM public.subscriptions WHERE category_id IS NOT NULL,
    'Test Subscriptions Added' as status, COUNT(*) as count FROM public.subscriptions WHERE name LIKE ANY(ARRAY['Netflix%', 'Spotify%', 'Adobe%', 'GitHub%']) AND user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a';
