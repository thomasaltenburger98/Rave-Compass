import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api/client';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications() {
  try {
    // Set up notification channel for Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        sound: 'default',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Push notification permission not granted');
      return null;
    }

    // Get Expo push token
    console.log('Getting Expo push token...');
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'dbf436a2-ffb8-4f6d-be71-7c20aec3594a',
    });
    const token = tokenData.data;
    console.log('Expo push token:', token);

    await api.post('/devices', { token, os: Platform.OS });
    await AsyncStorage.setItem('pushToken', token);

    console.log('✅ Push notifications registered successfully!');
    return token;
  } catch (error) {
    console.error('Error registering for push notifications:', error);
    return null;
  }
}

export async function unregisterPushNotifications() {
  try {
    const token = await AsyncStorage.getItem('pushToken');
    if (token) {
      // Remove from backend - we'll need the device ID for this
      await AsyncStorage.removeItem('pushToken');
    }
  } catch (error) {
    console.error('Error unregistering push notifications:', error);
  }
}

export function setupNotificationListeners() {
  // Listen for notifications received while app is in foreground
  const notificationListener = Notifications.addNotificationReceivedListener(notification => {
    console.log('Notification received:', notification);
  });

  // Listen for user interaction with notifications
  const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('Notification response:', response);
    // Handle navigation based on notification data
    const data = response.notification.request.content.data;
    if (data?.eventId) {
      // Navigate to event details
      console.log('Navigate to event:', data.eventId);
    }
  });

  return () => {
    notificationListener.remove();
    responseListener.remove();
  };
}
