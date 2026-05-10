import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Supabase credentials
const SUPABASE_URL = 'https://spjmqhlbiwrbmzyoionp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNwam1xaGxiaXdyYm16eW9pb25wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwMDM2MjEsImV4cCI6MjA5MTU3OTYyMX0.L7LkQucEqcCZNnjh8JGEGpAeLFmyO2mR7TB3YZJpOhA';

// Create Supabase client with AsyncStorage for auth persistence
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Sync subscription to Supabase (insert or update)
export const syncSubscriptionToSupabase = async (subscription) => {
  const { data, error } = await supabase
    .from('subscriptions')
    .upsert({
      id: subscription.id,
      user_id: subscription.userId,
      name: subscription.name,
      amount: subscription.amount,
      billing_cycle: subscription.billingCycle,
      next_billing_date: subscription.nextBillingDate,
      status: subscription.status,
      category_id: subscription.categoryId || null,
      notification_enabled: subscription.notificationSettings?.enabled ?? true,
      notification_days_before: subscription.notificationSettings?.daysBefore ?? 3,
      updated_at: new Date().toISOString(),
    });

  if (error) throw error;
  return data;
};

// Get user's subscriptions from Supabase (all statuses by default)
export const getSubscriptionsFromSupabase = async (userId, status = null) => {
  let query = supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId);

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

// Register push token in Supabase
export const registerPushTokenInSupabase = async (userId, pushToken) => {
  const { data, error } = await supabase
    .from('users')
    .upsert({
      id: userId,
      push_token: pushToken,
      updated_at: new Date().toISOString(),
    });

  if (error) throw error;
  return data;
};

// Log notification sent
export const logNotification = async (userId, subscriptionId, type, status) => {
  const { error } = await supabase
    .from('notification_logs')
    .insert({
      user_id: userId,
      subscription_id: subscriptionId,
      type,
      status,
      sent_at: new Date().toISOString(),
    });

  if (error) console.error('Failed to log notification:', error);
};
