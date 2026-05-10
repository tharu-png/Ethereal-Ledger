import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const SUPABASE_URL = "https://spjmqhlbiwrbmzyoionp.supabase.co";
const SUPABASE_SERVICE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNwam1xaGxiaXdyYm16eW9pb25wIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjAwMzYyMSwiZXhwIjoyMDkxNTc5NjIxfQ.dVlmmdnflgSXBQgrnuHo23BAezXQpw0cBzO5iUbv8DE";

serve(async (req) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get subscriptions from Supabase
    const subsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/subscriptions?status=eq.active&notification_enabled=eq.true&select=*`,
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${SUPABASE_SERVICE_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!subsRes.ok) {
      const errorText = await subsRes.text();
      throw new Error(`Supabase error: ${subsRes.status} - ${errorText}`);
    }

    const subscriptions = await subsRes.json();
    
    if (!Array.isArray(subscriptions)) {
      throw new Error(`Expected array, got: ${typeof subscriptions}`);
    }

    const notifications = [];

    for (const sub of subscriptions) {
      const nextBilling = new Date(sub.next_billing_date);
      const daysUntil = Math.ceil((nextBilling - today) / (1000 * 60 * 60 * 24));
      
      if (daysUntil === sub.notification_days_before) {
        // Get user's push token
        const userRes = await fetch(
          `${SUPABASE_URL}/rest/v1/users?id=eq.${sub.user_id}&select=push_token`,
          {
            method: "GET",
            headers: {
              "Authorization": `Bearer ${SUPABASE_SERVICE_KEY}`,
            },
          }
        );
        
        if (!userRes.ok) continue;
        
        const users = await userRes.json();
        const pushToken = users?.[0]?.push_token;

        if (pushToken) {
          notifications.push({
            to: pushToken,
            title: "Upcoming Subscription Renewal",
            body: `${sub.name} will renew in ${daysUntil} days for $${sub.amount}`,
            sound: "default",
          });
        }
      }
    }

    // Send notifications via Expo
    if (notifications.length > 0) {
      const expoRes = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notifications),
      });

      const result = await expoRes.json();
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          sent: notifications.length, 
          result 
        }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        sent: 0, 
        message: "No notifications to send",
        subscriptionsChecked: subscriptions.length 
      }),
      { headers: { "Content-Type": "application/json" } }
    );
    
  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: error.message,
        stack: error.stack 
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
