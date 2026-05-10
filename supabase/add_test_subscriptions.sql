-- Add 4 test subscriptions for user 06fe2aa2-68b3-4056-9589-e70fb56a0b2a
-- Renewing tomorrow, day after tomorrow, and next day

-- Get current date
DO $$
DECLARE
    current_date DATE := CURRENT_DATE;
    user_id TEXT := '06fe2aa2-68b3-4056-9589-e70fb56a0b2a';
BEGIN
    -- Insert subscription renewing TOMORROW
    INSERT INTO subscriptions (
        id,
        user_id,
        name,
        amount,
        billing_cycle,
        category_id,
        status,
        notification_enabled,
        notification_days_before,
        next_billing_date,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        user_id,
        'Netflix Premium',
        15.99,
        'monthly',
        'ent',
        'active',
        true,
        3,
        current_date + INTERVAL '1 day',
        NOW(),
        NOW()
    ) ON CONFLICT (id) DO NOTHING;

    -- Insert subscription renewing DAY AFTER TOMORROW
    INSERT INTO subscriptions (
        id,
        user_id,
        name,
        amount,
        billing_cycle,
        category_id,
        status,
        notification_enabled,
        notification_days_before,
        next_billing_date,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        user_id,
        'Spotify Family',
        14.99,
        'monthly',
        'ent',
        'active',
        true,
        3,
        current_date + INTERVAL '2 days',
        NOW(),
        NOW()
    ) ON CONFLICT (id) DO NOTHING;

    -- Insert subscription renewing NEXT DAY (3 days from now)
    INSERT INTO subscriptions (
        id,
        user_id,
        name,
        amount,
        billing_cycle,
        category_id,
        status,
        notification_enabled,
        notification_days_before,
        next_billing_date,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        user_id,
        'Adobe Creative Cloud',
        29.99,
        'monthly',
        'soft',
        'active',
        true,
        3,
        current_date + INTERVAL '3 days',
        NOW(),
        NOW()
    ) ON CONFLICT (id) DO NOTHING;

    -- Insert another subscription renewing TOMORROW (for testing multiple notifications same day)
    INSERT INTO subscriptions (
        id,
        user_id,
        name,
        amount,
        billing_cycle,
        category_id,
        status,
        notification_enabled,
        notification_days_before,
        next_billing_date,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        user_id,
        'GitHub Pro',
        4.99,
        'monthly',
        'work',
        'active',
        true,
        3,
        current_date + INTERVAL '1 day',
        NOW(),
        NOW()
    ) ON CONFLICT (id) DO NOTHING;

    RAISE NOTICE 'Successfully added 4 test subscriptions for user %', user_id;
    RAISE NOTICE 'Renewal dates: tomorrow (2 subscriptions), day after tomorrow (1), next day (1)';
END $$;

-- Verify the subscriptions were added
SELECT 
    name,
    amount,
    next_billing_date::date as renewal_date,
    CASE 
        WHEN next_billing_date::date = CURRENT_DATE + INTERVAL '1 day' THEN 'Tomorrow'
        WHEN next_billing_date::date = CURRENT_DATE + INTERVAL '2 days' THEN 'Day After Tomorrow'
        WHEN next_billing_date::date = CURRENT_DATE + INTERVAL '3 days' THEN 'Next Day'
        ELSE 'Other'
    END as renewal_timing
FROM subscriptions 
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a'
    AND next_billing_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '3 days'
ORDER BY next_billing_date;
