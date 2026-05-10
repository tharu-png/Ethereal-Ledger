import { SupabaseStorage } from './src/services/SupabaseStorage.js';

const storage = new SupabaseStorage('subscriptions');
const toSnakeCase = storage.constructor.name === 'SupabaseStorage' ? // This is hacky, let's just test it inside a method or similar
    function (data) {
        const map = {
            userId: 'user_id',
            categoryId: 'category_id',
            billingCycle: 'billing_cycle',
            nextBillingDate: 'next_billing_date',
            startDate: 'start_date',
            planName: 'plan_name',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            notificationSettings: null,
            currency: null,
            icon: null,
            metadata: null,
        };

        const result = {};
        for (const [key, value] of Object.entries(data)) {
            if (key === 'notificationSettings' && value && typeof value === 'object') {
                if (value.enabled !== undefined) result.notification_enabled = value.enabled;
                if (value.daysBefore !== undefined) result.notification_days_before = value.daysBefore;
            } else if (map[key] !== undefined && map[key] !== null) {
                result[map[key]] = value;
            } else if (map[key] === null) {
                // skip
            } else {
                result[key] = value;
            }
        }
        return result;
    } : null;

const testData = {
    id: '123',
    userId: 'user-456',
    name: 'Test Sub',
    amount: 10,
    currency: 'USD',
    billingCycle: 'monthly',
    nextBillingDate: '2024-05-13T00:00:00Z',
    notificationSettings: { enabled: true, daysBefore: 3 }
};

console.log('Original Data:', testData);
const snakeData = toSnakeCase(testData);
console.log('Snake Case Data:', snakeData);

if (snakeData.currency) {
    console.error('ERROR: currency should have been removed!');
} else {
    console.log('SUCCESS: currency was removed.');
}

if (snakeData.user_id === 'user-456') {
    console.log('SUCCESS: userId was mapped to user_id.');
}
