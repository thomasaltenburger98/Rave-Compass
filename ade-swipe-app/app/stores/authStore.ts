import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import apiClient from 'app/services/api';

interface User {
  id: string;
  email?: string;
  isGuest: boolean;
}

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
  createGuest: () => Promise<void>;
  upgradeAccount: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokens: () => Promise<boolean>;
  initialize: () => Promise<void>;
}

const API_BASE_URL = 'http://localhost:3000/api';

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

  createGuest: async () => {
    console.log('🆕 Creating guest account...');
    set({ isLoading: true });
    try {
      console.log('📡 Making guest creation request to /auth/guest...');
      const response = await apiClient.post('/auth/guest');
      const data = response.data;
      console.log('✅ Guest account created successfully:', { userId: data.user?.id, hasTokens: !!(data.accessToken && data.refreshToken) });
      
      if (!data.accessToken || !data.refreshToken || !data.user) {
        throw new Error('Invalid guest creation response: missing tokens or user data');
      }
      
      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });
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

  refreshTokens: async (): Promise<boolean> => {
    const { refreshToken } = get();
    console.log('🔄 Starting token refresh, hasRefreshToken:', !!refreshToken);
    if (!refreshToken) {
      console.log('❌ No refresh token available');
      return false;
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
      return true;
    } catch (error: any) {
      console.error('❌ Token refresh error:', error.message);
      if (error.name === 'AbortError') {
        console.log('⏱️ Refresh request timed out');
      } else if (error.message.includes('401')) {
        console.log('🔒 401 error - refresh token expired or invalid, clearing tokens...');
      }
      console.log('🔄 Clearing tokens due to refresh failure...');
      // Clear tokens from secure storage but don't call logout (to avoid circular calls)
      try {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
      } catch (secureStoreError) {
        console.error('Error clearing secure storage:', secureStoreError);
      }
      set({ user: null, accessToken: null, refreshToken: null });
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
        
        try {
          // Try to refresh tokens to get current user
          const success = await get().refreshTokens();
          if (!success) {
            console.log('❌ Token refresh returned false, clearing tokens and creating guest account...');
            // Clear the invalid tokens
            await SecureStore.deleteItemAsync('accessToken');
            await SecureStore.deleteItemAsync('refreshToken');
            set({ accessToken: null, refreshToken: null, user: null });
            await get().createGuest();
          } else {
            console.log('✅ Token refresh successful');
          }
        } catch (refreshError) {
          console.error('❌ Token refresh threw error:', refreshError);
          console.log('🔄 Clearing invalid tokens and creating guest account...');
          // Clear the invalid tokens
          await SecureStore.deleteItemAsync('accessToken');
          await SecureStore.deleteItemAsync('refreshToken');
          set({ accessToken: null, refreshToken: null, user: null });
          await get().createGuest();
        }
      } else {
        console.log('🆕 No tokens found, creating guest account...');
        await get().createGuest();
      }
    } catch (error) {
      console.error('❌ Auth initialization error:', error);
      // Fallback to guest account
      try {
        console.log('🔄 Attempting guest creation fallback...');
        await get().createGuest();
      } catch (guestError) {
        console.error('❌ Guest creation fallback failed:', guestError);
        // If even guest creation fails, we still need to set initialized to true
        // so the app doesn't stay on loading screen forever
      }
    } finally {
      console.log('✅ Auth initialization complete, setting isInitialized to true');
      set({ isInitialized: true, isInitializing: false });
    }
  },
}));