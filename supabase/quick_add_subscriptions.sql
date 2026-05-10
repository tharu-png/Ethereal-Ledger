-- Quick add 4 subscriptions for user 06fe2aa2-68b3-4056-9589-e70fb56a0b2a

INSERT INTO subscriptions (id, user_id, name, amount, billing_cycle, category_id, status, notification_enabled, notification_days_before, next_billing_date, created_at, updated_at)
VALUES 
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'Netflix Premium', 15.99, 'monthly', 'ent', 'active', true, 3, CURRENT_DATE + INTERVAL '1 day', NOW(), NOW()),
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'Spotify Family', 14.99, 'monthly', 'ent', 'active', true, 3, CURRENT_DATE + INTERVAL '2 days', NOW(), NOW()),
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'Adobe Creative Cloud', 29.99, 'monthly', 'soft', 'active', true, 3, CURRENT_DATE + INTERVAL '3 days', NOW(), NOW()),
    (gen_random_uuid(), '06fe2aa2-68b3-4056-9589-e70fb56a0b2a', 'GitHub Pro', 4.99, 'monthly', 'work', 'active', true, 3, CURRENT_DATE + INTERVAL '1 day', NOW(), NOW());

-- Verify the subscriptions
SELECT name, amount, next_billing_date::date as renewal_date 
FROM subscriptions 
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a' 
    AND next_billing_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '3 days'
ORDER BY next_billing_date;
