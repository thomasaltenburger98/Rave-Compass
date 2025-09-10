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
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/auth/guest');
      const data = response.data;
      
      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });
    } catch (error: any) {
      console.error('Guest creation error:', error);
      throw new Error(error.response?.data?.message || 'Guest creation failed');
    } finally {
      set({ isLoading: false });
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
    if (!refreshToken) return false;

    try {
      const response = await apiClient.post('/auth/refresh', {}, {
        headers: { Authorization: `Bearer ${refreshToken}` }
      });
      const data = response.data;
      
      await get().setTokens(data.accessToken, data.refreshToken);
      set({ user: data.user });
      return true;
    } catch (error) {
      console.error('Token refresh error:', error);
      await get().logout();
      return false;
    }
  },

  initialize: async () => {
    try {
      const accessToken = await SecureStore.getItemAsync('accessToken');
      const refreshToken = await SecureStore.getItemAsync('refreshToken');

      if (accessToken && refreshToken) {
        set({ accessToken, refreshToken });
        
        // Try to refresh tokens to get current user
        const success = await get().refreshTokens();
        if (!success) {
          // If refresh fails, create a new guest account
          await get().createGuest();
        }
      } else {
        // No tokens found, create guest account
        await get().createGuest();
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      // Fallback to guest account
      try {
        await get().createGuest();
      } catch (guestError) {
        console.error('Guest creation fallback failed:', guestError);
      }
    } finally {
      set({ isInitialized: true });
    }
  },
}));