import axios from 'axios';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE_URL = (Constants.expoConfig?.extra as any)?.API_BASE_URL ?? 'https://dummy.api.local';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Add auth token to requests
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error('Failed to get auth token:', error);
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Handle 401 errors (token expired/invalid)
    if (error.response?.status === 401) {
      // Clear invalid token
      AsyncStorage.removeItem('authToken');
      // You might want to redirect to login screen here
      console.warn('Authentication failed - token may be expired');
    }
    return Promise.reject(error);
  }
);


