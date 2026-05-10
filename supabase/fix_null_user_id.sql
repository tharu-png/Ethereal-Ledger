-- Fix user_id null in categories table
UPDATE categories 
SET user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a' 
WHERE user_id IS NULL;

-- Show the fix
SELECT 'Fixed user_id in categories' as status, COUNT(*) as count
FROM categories 
WHERE user_id = '06fe2aa2-68b3-4056-9589-e70fb56a0b2a';
