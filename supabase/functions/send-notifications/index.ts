import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

serve(async (req) => {
  try {
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find subscriptions that need notifications
    const { data: subscriptions, error } = await supabaseClient
      .from('subscriptions')
      .select(`
        *,
        users:user_id (push_token)
      `)
      .eq('status', 'active')
      .eq('notification_enabled', true);

    if (error) throw error;

    const notifications = [];
    const logs = [];

    for (const sub of subscriptions || []) {
      const nextBilling = new Date(sub.next_billing_date);
      nextBilling.setHours(0, 0, 0, 0);

      const daysUntil = Math.ceil((nextBilling - today) / (1000 * 60 * 60 * 24));
      const daysBefore = sub.notification_days_before || 3;

      // Check if notification should be sent today
      if (daysUntil === daysBefore && sub.users?.push_token) {
        notifications.push({
          to: sub.users.push_token,
          title: 'Upcoming Subscription Renewal',
          body: `${sub.name} will renew in ${daysUntil} days for $${sub.amount}`,
          data: { subscriptionId: sub.id },
        });

        logs.push({
          user_id: sub.user_id,
          subscription_id: sub.id,
          type: 'renewal_reminder',
          status: 'pending',
        });
      }
    }

    // Send notifications via Expo
    if (notifications.length > 0) {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(notifications),
      });

      const result = await response.json();

      // Log results
      for (let i = 0; i < logs.length; i++) {
        logs[i].status = result.data?.[i]?.status === 'ok' ? 'sent' : 'failed';
      }

      await supabaseClient.from('notification_logs').insert(logs);

      return new Response(
        JSON.stringify({ 
          success: true, 
          sent: notifications.length,
          result 
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, sent: 0 }),
      { headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
