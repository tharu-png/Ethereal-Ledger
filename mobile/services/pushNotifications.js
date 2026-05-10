import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import client from '../api/client';

const USER_ID = 'temp-user-id';

// Configure how notifications appear
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Get Expo Push Token (works in Expo Go for testing, production needs dev build)
export const getExpoPushToken = async () => {
  // Check if physical device
  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  // Request permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permission denied');
    return null;
  }

  try {
    // Get Expo push token with projectId for Expo Go compatibility
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: '01b7958c-98b9-4868-86b6-5b39f20bd06a',
    });
    console.log('Expo Push Token:', tokenData.data);
    return tokenData.data;
  } catch (error) {
    console.error('Failed to get push token:', error);
    return null;
  }
};

// Register push token with backend
export const registerPushToken = async (token) => {
  try {
    await client.post('/notifications/register-token', {
      userId: USER_ID,
      pushToken: token,
    });
    console.log('Push token registered with backend');
    return true;
  } catch (error) {
    console.error('Failed to register push token:', error);
    return false;
  }
};

// Initialize notifications and register token
export const initializePushNotifications = async () => {
  const token = await getExpoPushToken();
  if (token) {
    await registerPushToken(token);
    return token;
  }
  return null;
};

// Send test notification via backend
export const sendTestPushNotification = async () => {
  try {
    // Ensure we have a token registered first
    await initializePushNotifications();
    
    await client.post('/notifications/test', {
      userId: USER_ID,
    });
    console.log('Test push notification sent via backend');
    return true;
  } catch (error) {
    console.error('Failed to send test notification:', error);
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to send test notification');
  }
};

// Set up notification listeners for when notifications are received
export const setupNotificationListeners = () => {
  // Notification received while app is foregrounded
  const notificationListener = Notifications.addNotificationReceivedListener(notification => {
    console.log('Push notification received:', notification);
  });

  // User tapped on notification
  const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('User tapped notification:', response);
    // Could navigate to subscription detail here
  });

  return () => {
    Notifications.removeNotificationSubscription(notificationListener);
    Notifications.removeNotificationSubscription(responseListener);
  };
};
