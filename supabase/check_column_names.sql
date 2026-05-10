-- Check the exact column names in the subscriptions table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'subscriptions' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check a sample subscription to see the actual data
SELECT * FROM subscriptions 
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a' 
LIMIT 1;
