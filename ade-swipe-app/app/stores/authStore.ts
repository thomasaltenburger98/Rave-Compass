import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import apiClient from 'app/services/api';
import { API_BASE_URL } from '@/api/client';

const TOKEN_BACKUP_KEY = 'auth_token_backup';
const BACKUP_EXPIRY_DAYS = 10;

interface User {
  id: string;
  email?: string;
  isGuest: boolean;
}

type RefreshResult =
  | { success: true }
  | { success: false; reason: 'auth-error' | 'network-error' | 'unknown' };

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  isInitializing: boolean;

  // Actions
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  setUser: (user: User) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  createGuest: (onboardingData?: any) => Promise<void>;
  upgradeAccount: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokens: () => Promise<RefreshResult>;
  recoverSession: () => Promise<boolean>;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: false,
  isInitialized: false,
  isInitializing: false,

  setTokens: async (accessToken: string, refreshToken: string) => {
    await SecureStore.setItemAsync('accessToken', accessToken);
    await SecureStore.setItemAsync('refreshToken', refreshToken);

    // Backup tokens in AsyncStorage for recovery
    try {
      const backup = {
        accessToken,
        refreshToken,
        userId: get().user?.id,
        timestamp: Date.now(),
      };
      await AsyncStorage.setItem(TOKEN_BACKUP_KEY, JSON.stringify(backup));
    } catch (error) {
      console.warn('Failed to backup tokens:', error);
    }

    set({ accessToken, refreshToken });
  },

  setUser: (user: User) => {
    set({ user });
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      const data = response.data;
      
      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });
    } catch (error: any) {
      console.error('Login error:', error);
      throw new Error(error.response?.data?.message || 'Login failed');
    } finally {
      set({ isLoading: false });
    }
  },

  signup: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/auth/signup', { email, password });
      const data = response.data;
      
      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });
    } catch (error: any) {
      console.error('Signup error:', error);
      throw new Error(error.response?.data?.message || 'Signup failed');
    } finally {
      set({ isLoading: false });
    }
  },

  createGuest: async (onboardingData?: any) => {
    console.log('🆕 Creating guest account...');
    set({ isLoading: true });
    try {
      console.log('📡 Making guest creation request to /auth/guest...');
      console.log('🌐 API Base URL:', apiClient.defaults.baseURL);

      // Include onboarding data in the request if provided
      const requestBody = onboardingData ? { onboardingData } : {};

      const response = await apiClient.post('/auth/guest', requestBody);
      const data = response.data;
      console.log('✅ Guest account created successfully:', {
        userId: data.user?.id,
        hasTokens: !!(data.accessToken && data.refreshToken),
        withOnboardingData: !!onboardingData
      });

      if (!data.accessToken || !data.refreshToken || !data.user) {
        throw new Error('Invalid guest creation response: missing tokens or user data');
      }

      await get().setTokens(data.accessToken, data.refreshToken);
      get().setUser(data.user)
      //set({ user: data.user });
      console.log('✅ Guest tokens stored and user set');
    } catch (error: any) {
      console.error('❌ Guest creation error:', error.response?.status, error.response?.data || error.message);
      console.error('❌ Full error object:', error);
      throw new Error(error.response?.data?.message || error.message || 'Guest creation failed');
    } finally {
      set({ isLoading: false });
      console.log('🔄 createGuest completed, isLoading set to false');
    }
  },

  upgradeAccount: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      await apiClient.post('/auth/upgrade', { email, password });
      
      // Update user to non-guest
      const currentUser = get().user;
      if (currentUser) {
        set({ user: { ...currentUser, email, isGuest: false } });
      }
    } catch (error: any) {
      console.error('Account upgrade error:', error);
      throw new Error(error.response?.data?.message || 'Account upgrade failed');
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    }

    // Clear tokens from secure storage
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    
    set({ user: null, accessToken: null, refreshToken: null });
  },

  refreshTokens: async (): Promise<RefreshResult> => {
    const { refreshToken } = get();
    console.log('🔄 Starting token refresh, hasRefreshToken:', !!refreshToken);
    if (!refreshToken) {
      console.log('❌ No refresh token available');
      return { success: false, reason: 'unknown' };
    }

    try {
      console.log('📡 Making refresh request to /auth/refresh...');

      // Use fetch instead of apiClient to avoid interceptor loops during initialization
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${refreshToken}`
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ Refresh successful, setting new tokens and user');

      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });
      return { success: true };
    } catch (error: any) {
      console.error('❌ Token refresh error:', error.message);

      // Differentiate between network errors and auth errors
      const isNetworkError = error.name === 'AbortError' ||
                             error.message.includes('Network') ||
                             error.message.includes('Failed to fetch') ||
                             error.message.includes('timeout') ||
                             error.message.includes('500') ||
                             error.message.includes('502') ||
                             error.message.includes('503') ||
                             error.message.includes('504');

      const isAuthError = error.message.includes('401') || error.message.includes('403');

      if (isNetworkError) {
        console.log('🌐 Network error detected - keeping tokens for retry');
        return { success: false, reason: 'network-error' };
      }

      if (isAuthError) {
        console.log('🔒 Auth error - tokens invalid, clearing...');
        // Only clear tokens for real auth errors
        try {
          await SecureStore.deleteItemAsync('accessToken');
          await SecureStore.deleteItemAsync('refreshToken');
        } catch (secureStoreError) {
          console.error('Error clearing secure storage:', secureStoreError);
        }
        set({ user: null, accessToken: null, refreshToken: null });
        return { success: false, reason: 'auth-error' };
      }

      // Unknown error - don't clear tokens, but don't proceed either
      console.log('⚠️ Unknown error - keeping tokens');
      return { success: false, reason: 'unknown' };
    }
  },

  recoverSession: async (): Promise<boolean> => {
    console.log('🔄 Attempting session recovery...');

    try {
      // Try to get backup from AsyncStorage
      const backupStr = await AsyncStorage.getItem(TOKEN_BACKUP_KEY);

      let previousUserId: string | undefined = undefined;

      if (backupStr) {
        const backup = JSON.parse(backupStr);
        const backupAge = Date.now() - backup.timestamp;
        const maxAge = BACKUP_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

        if (backupAge <= maxAge) {
          console.log('✅ Found valid token backup, attempting refresh...');
          set({ accessToken: backup.accessToken, refreshToken: backup.refreshToken });

          const refreshResult = await get().refreshTokens();

          if (refreshResult.success) {
            console.log('✅ Session recovered successfully via backup tokens');
            return true;
          }

          // Only create new account for auth errors, not network errors
          if (!refreshResult.success) {
            const reason = (refreshResult as { success: false; reason: string }).reason;
            if (reason === 'auth-error') {
              console.log('❌ Backup tokens invalid, will create new guest account...');
              previousUserId = backup.userId;
            } else {
              console.log(`⚠️ Backup token refresh failed (${reason}), aborting recovery`);
              return false;
            }
          }
        } else {
          console.log('⏱️ Token backup expired');
          await AsyncStorage.removeItem(TOKEN_BACKUP_KEY);
        }
      } else {
        console.log('❌ No token backup found');
      }

      // Create new guest account (either no backup, or backup refresh failed)
      console.log('🆕 Creating new guest account via recovery endpoint...');

      // Reset swipe count from AsyncStorage
      try {
        await AsyncStorage.removeItem('userSwipeCount');
        console.log('🔄 Swipe count reset');
      } catch (error) {
        console.warn('Failed to reset swipe count:', error);
      }

      // Call recovery endpoint to create new guest account
      const response = await fetch(`${API_BASE_URL}/auth/guest-recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ previousUserId }),
      });

      if (!response.ok) {
        throw new Error('Guest recovery failed');
      }

      const data = await response.json();
      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });

      console.log('✅ New guest account created, session recovered');

      // Transfer push token if user had previously granted permission
      try {
        const pushToken = await AsyncStorage.getItem('pushToken');
        if (pushToken) {
          console.log('📱 Found existing push token, transferring to new account...');
          await apiClient.post('/devices', {
            token: pushToken,
            os: Platform.OS,
          });
          console.log('✅ Push token transferred successfully');
        } else {
          console.log('📱 No push token found, skipping transfer');
        }
      } catch (pushError) {
        console.warn('⚠️ Failed to transfer push token (non-critical):', pushError);
      }

      return true;
    } catch (error) {
      console.error('❌ Session recovery failed:', error);
      return false;
    }
  },

  initialize: async () => {
    const { isInitializing, isInitialized } = get();
    if (isInitializing) {
      console.log('⏸️ Auth initialization already in progress, skipping...');
      return;
    }
    if (isInitialized) {
      console.log('✅ Auth already initialized, skipping...');
      return;
    }

    console.log('🔄 Starting auth initialization...');
    set({ isInitialized: false, isInitializing: true });

    try {
      const accessToken = await SecureStore.getItemAsync('accessToken');
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      console.log('🔑 Found stored tokens:', { hasAccessToken: !!accessToken, hasRefreshToken: !!refreshToken });

      if (accessToken && refreshToken) {
        set({ accessToken, refreshToken });
        console.log('🔄 Attempting to refresh tokens...');

        const refreshResult = await get().refreshTokens();

        if (refreshResult.success) {
          console.log('✅ Token refresh successful');
        } else {
          const reason = (refreshResult as { success: false; reason: string }).reason;
          if (reason === 'auth-error') {
            console.log('❌ Token refresh failed (auth error), attempting recovery...');
            const recovered = await get().recoverSession();
            if (!recovered) {
              console.log('❌ Recovery failed, clearing tokens...');
              await SecureStore.deleteItemAsync('accessToken');
              await SecureStore.deleteItemAsync('refreshToken');
              set({ accessToken: null, refreshToken: null, user: null });
            }
          } else {
            console.log(`⚠️ Token refresh failed (${reason}), keeping tokens for retry`);
            // Keep tokens for later retry on network/unknown errors
          }
        }
      } else {
        console.log('🔑 No tokens in SecureStore, attempting recovery...');
        const recovered = await get().recoverSession();
        if (!recovered) {
          console.log('🔑 No recovery possible, user needs to go through onboarding');
        }
      }
    } catch (error) {
      console.error('❌ Auth initialization error:', error);
    } finally {
      console.log('✅ Auth initialization complete, setting isInitialized to true');
      set({ isInitialized: true, isInitializing: false });
    }
  },
}));