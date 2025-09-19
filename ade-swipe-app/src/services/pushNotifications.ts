import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api/client';

export async function registerForPushNotifications(userId: string) {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') {
    return null;
  }
  const tokenData = await Notifications.getDevicePushTokenAsync();
  const token = tokenData.data;
  await api.post('/devices', { userId, token, os: Platform.OS });
  await AsyncStorage.setItem('pushToken', token);
  return token;
}
