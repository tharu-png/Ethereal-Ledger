-- Debug: Check what's in the subscriptions table
SELECT 
    id,
    name,
    amount,
    next_billing_date,
    status,
    created_at,
    CASE 
        WHEN next_billing_date IS NULL THEN 'NULL next_billing_date'
        WHEN next_billing_date < CURRENT_DATE - INTERVAL '30 days' THEN 'Old date (before today)'
        WHEN next_billing_date > CURRENT_DATE + INTERVAL '30 days' THEN 'Future date (beyond 30 days)'
        ELSE 'Within 30 days - should show in upcoming'
    END as date_status
FROM subscriptions 
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a'
ORDER BY next_billing_date;

-- Update existing subscriptions to have upcoming renewal dates if they're missing or old
UPDATE subscriptions 
SET next_billing_date = CURRENT_DATE + INTERVAL '1 day'
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a' 
    AND (next_billing_date IS NULL 
         OR next_billing_date < CURRENT_DATE 
         OR next_billing_date > CURRENT_DATE + INTERVAL '30 days');

-- Check the result
SELECT 
    name,
    amount,
    next_billing_date::date as renewal_date,
    CURRENT_DATE::date as today,
    (next_billing_date - CURRENT_DATE) as days_until
FROM subscriptions 
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a'
    AND status = 'active'
ORDER BY next_billing_date;
