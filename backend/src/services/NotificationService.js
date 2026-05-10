import { Expo } from 'expo-server-sdk';
import cron from 'node-cron';
import { FileStorage } from './FileStorage.js';

const expo = new Expo();

export class NotificationService {
  constructor() {
    this.subscriptionsStorage = new FileStorage('subscriptions');
    this.usersStorage = new FileStorage('users');
    this.startCronJob();
  }

  startCronJob() {
    // Run every day at 9:00 AM
    cron.schedule('0 9 * * *', () => {
      console.log('Running daily notification check...');
      this.checkAndSendNotifications();
    });

    console.log('Notification cron job scheduled for 9:00 AM daily');
  }

  async checkAndSendNotifications() {
    try {
      const subscriptions = await this.subscriptionsStorage.findAll();
      const users = await this.usersStorage.findAll();
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const messages = [];

      for (const subscription of subscriptions) {
        if (subscription.status !== 'active') continue;
        if (!subscription.notificationSettings?.enabled) continue;

        const nextBilling = new Date(subscription.nextBillingDate);
        nextBilling.setHours(0, 0, 0, 0);

        const daysUntil = Math.ceil((nextBilling - today) / (1000 * 60 * 60 * 24));
        const daysBefore = subscription.notificationSettings.daysBefore || 3;

        if (daysUntil === daysBefore) {
          const user = users.find(u => u.id === subscription.userId);
          if (user?.pushToken) {
            messages.push({
              to: user.pushToken,
              sound: 'default',
              title: 'Upcoming Subscription Renewal',
              body: `${subscription.name} will renew in ${daysUntil} days for $${subscription.amount}`,
              data: { subscriptionId: subscription.id },
            });
          }
        }
      }

      if (messages.length > 0) {
        await this.sendPushNotifications(messages);
      }

      console.log(`Sent ${messages.length} notifications`);
    } catch (error) {
      console.error('Error checking notifications:', error);
    }
  }

  async sendPushNotifications(messages) {
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Error sending push notifications:', error);
      }
    }

    return tickets;
  }

  async sendTestNotification(pushToken, title, body) {
    if (!Expo.isExpoPushToken(pushToken)) {
      throw new Error('Invalid push token');
    }

    const message = {
      to: pushToken,
      sound: 'default',
      title,
      body,
    };

    return await expo.sendPushNotificationsAsync([message]);
  }
}

export default new NotificationService();
