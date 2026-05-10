import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

const USER_ID = 'temp-user-id';

// Configure how notifications appear
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const requestNotificationPermissions = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permission denied');
    return false;
  }

  return true;
};

export const registerPushToken = async (token) => {
  // Local notifications don't need push tokens
  return true;
};

export const sendTestNotification = async () => {
  try {
    // Schedule a local test notification (shows in 2 seconds)
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test Notification',
        body: 'Your notification system is working!',
        sound: true,
      },
      trigger: { seconds: 2 },
    });
    console.log('Test notification scheduled');
    return true;
  } catch (error) {
    console.error('Failed to schedule test notification:', error);
    throw new Error(error.message || 'Failed to send test notification');
  }
};

export const setupNotificationListeners = () => {
  // Notification received while app is foregrounded
  const notificationListener = Notifications.addNotificationReceivedListener(notification => {
    console.log('Notification received:', notification);
  });

  // User tapped on notification
  const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('Notification tapped:', response);
    // Navigate to subscription detail or calendar
  });

  return () => {
    Notifications.removeNotificationSubscription(notificationListener);
    Notifications.removeNotificationSubscription(responseListener);
  };
};

export const scheduleLocalNotification = async (title, body, seconds = 5) => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
    },
    trigger: {
      seconds,
    },
  });
};

// Schedule notification for subscription renewal
export const scheduleRenewalNotification = async (subscriptionName, amount, nextBillingDate, daysBefore = 3) => {
  const billingDate = new Date(nextBillingDate);
  const notifyDate = new Date(billingDate);
  notifyDate.setDate(notifyDate.getDate() - daysBefore);
  notifyDate.setHours(9, 0, 0, 0); // 9 AM

  const now = new Date();
  const secondsUntil = Math.floor((notifyDate - now) / 1000);

  if (secondsUntil <= 0) {
    console.log('Notification time already passed');
    return null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Upcoming Subscription Renewal',
      body: `${subscriptionName} will renew in ${daysBefore} days for $${amount}`,
      sound: true,
    },
    trigger: {
      seconds: secondsUntil,
    },
  });

  console.log(`Scheduled notification for ${subscriptionName} in ${Math.floor(secondsUntil / 86400)} days`);
  return id;
};

// Get all scheduled notifications
export const getScheduledNotifications = async () => {
  return await Notifications.getAllScheduledNotificationsAsync();
};

// Cancel all scheduled notifications
export const cancelAllNotifications = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};
