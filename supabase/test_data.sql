-- SQL to populate test data for notifications

-- Insert test user (update push_token with your actual device token from app logs)
INSERT INTO public.users (id, push_token, email, name, avatar, created_at, updated_at)
VALUES (
    'temp-user-id',
    'ExponentPushToken[YOUR_DEVICE_TOKEN_HERE]',  -- Replace this after checking app logs
    'user@example.com',
    'Test User',
    null,
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE SET
    push_token = EXCLUDED.push_token,
    updated_at = NOW();

-- Insert test subscription (renewal in 3 days - should trigger notification)
INSERT INTO public.subscriptions (
    user_id,
    name,
    amount,
    billing_cycle,
    next_billing_date,
    status,
    category_id,
    notification_enabled,
    notification_days_before,
    created_at,
    updated_at
)
VALUES (
    'temp-user-id',
    'Netflix',
    15.99,
    'monthly',
    CURRENT_DATE + INTERVAL '3 days',  -- 3 days from today
    'active',
    'ent',
    true,
    3,
    NOW(),
    NOW()
)
ON CONFLICT DO NOTHING;

-- Insert another test subscription (renewal tomorrow)
INSERT INTO public.subscriptions (
    user_id,
    name,
    amount,
    billing_cycle,
    next_billing_date,
    status,
    category_id,
    notification_enabled,
    notification_days_before,
    created_at,
    updated_at
)
VALUES (
    'temp-user-id',
    'Spotify',
    9.99,
    'monthly',
    CURRENT_DATE + INTERVAL '1 day',  -- Tomorrow
    'active',
    'ent',
    true,
    1,  -- Notify 1 day before
    NOW(),
    NOW()
)
ON CONFLICT DO NOTHING;

-- Insert subscription that won't notify (disabled notifications)
INSERT INTO public.subscriptions (
    user_id,
    name,
    amount,
    billing_cycle,
    next_billing_date,
    status,
    category_id,
    notification_enabled,
    notification_days_before,
    created_at,
    updated_at
)
VALUES (
    'temp-user-id',
    'Adobe',
    29.99,
    'monthly',
    CURRENT_DATE + INTERVAL '3 days',
    'active',
    'work',
    false,  -- Notifications disabled
    3,
    NOW(),
    NOW()
)
ON CONFLICT DO NOTHING;

-- Verify data
SELECT 'Users:' as info;
SELECT * FROM public.users WHERE id = 'temp-user-id';

SELECT 'Subscriptions (should trigger notification in 3 days):' as info;
SELECT 
    s.name,
    s.amount,
    s.next_billing_date,
    s.next_billing_date - CURRENT_DATE as days_until,
    s.notification_days_before,
    s.notification_enabled,
    u.push_token
FROM public.subscriptions s
LEFT JOIN public.users u ON s.user_id = u.id
WHERE s.user_id = 'temp-user-id';

SELECT 'Notification logs (should be empty initially):' as info;
SELECT * FROM public.notification_logs WHERE user_id = 'temp-user-id';
