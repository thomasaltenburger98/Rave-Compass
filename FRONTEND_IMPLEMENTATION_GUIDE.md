# Frontend Implementation Guide - Enhanced Authentication System

## Overview

This guide provides detailed implementation instructions for the React Native frontend components required for the enhanced authentication system with guest account support, secure token management, and account upgrade capabilities.

## Project Structure Updates

```
src/
├── auth/
│   ├── components/
│   │   ├── LoginForm.tsx              # Email/password login
│   │   ├── SocialLoginButton.tsx      # Social authentication buttons
│   │   ├── AccountUpgradeModal.tsx    # Account upgrade UI
│   │   └── GuestAccountBanner.tsx     # Guest account notifications
│   ├── hooks/
│   │   ├── useAuth.ts                 # Authentication hook
│   │   ├── useGuestAccount.ts         # Guest account management
│   │   └── useAccountUpgrade.ts       # Account upgrade functionality
│   ├── services/
│   │   ├── authService.ts             # API calls
│   │   ├── tokenStorage.ts            # Secure token management
│   │   └── socialAuth.ts              # Social authentication
│   └── types.ts                       # TypeScript interfaces
├── state/
│   └── useAuthStore.ts                # Enhanced authentication store
└── navigation/
    └── AuthNavigator.tsx              # Authentication flow navigation
```

## Core Implementation

### 1. Enhanced Authentication Store

```typescript
// src/state/useAuthStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TokenStorage } from '../auth/services/tokenStorage';
import { AuthService } from '../auth/services/authService';

export interface User {
  id: string;
  email?: string;
  isGuest: boolean;
  guestUuid?: string;
  emailVerified: boolean;
  socialAccounts: Array<{
    provider: string;
    displayName?: string;
    avatar?: string;
  }>;
}

export interface AuthState {
  // Authentication Status
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  
  // Token Management
  accessToken: string | null;
  refreshToken: string | null;
  tokenExpiresAt: Date | null;
  
  // Error Handling
  lastError: string | null;
  
  // Actions
  createGuestAccount: () => Promise<void>;
  upgradeToEmailAccount: (email: string, password: string) => Promise<void>;
  upgradeToSocialAccount: (provider: 'GOOGLE' | 'APPLE', token: string) => Promise<void>;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
  
  // Internal Actions
  setTokens: (accessToken: string, refreshToken: string, expiresAt: Date) => void;
  clearAuth: () => void;
  initializeAuth: () => Promise<void>;
  setError: (error: string | null) => void;
  
  // Utility
  isTokenExpired: () => boolean;
  isGuest: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial State
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      refreshToken: null,
      tokenExpiresAt: null,
      lastError: null,

      // Guest Account Creation
      createGuestAccount: async () => {
        try {
          set({ isLoading: true, lastError: null });
          
          const response = await AuthService.createGuestAccount();
          
          const expiresAt = new Date(response.expiresAt);
          
          // Store tokens securely
          await TokenStorage.storeTokens(
            response.accessToken,
            response.refreshToken,
            expiresAt
          );
          
          set({
            isAuthenticated: true,
            user: response.user,
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            tokenExpiresAt: expiresAt,
            isLoading: false
          });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create guest account';
          set({ 
            lastError: errorMessage,
            isLoading: false 
          });
          throw error;
        }
      },

      // Email Account Upgrade
      upgradeToEmailAccount: async (email: string, password: string) => {
        try {
          set({ isLoading: true, lastError: null });
          
          const response = await AuthService.upgradeToEmailAccount(email, password);
          
          const expiresAt = new Date(response.expiresAt);
          
          await TokenStorage.storeTokens(
            response.accessToken,
            response.refreshToken,
            expiresAt
          );
          
          set({
            user: response.user,
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            tokenExpiresAt: expiresAt,
            isLoading: false
          });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to upgrade account';
          set({ 
            lastError: errorMessage,
            isLoading: false 
          });
          throw error;
        }
      },

      // Social Account Upgrade
      upgradeToSocialAccount: async (provider: 'GOOGLE' | 'APPLE', token: string) => {
        try {
          set({ isLoading: true, lastError: null });
          
          const response = await AuthService.upgradeToSocialAccount(provider, token);
          
          const expiresAt = new Date(response.expiresAt);
          
          await TokenStorage.storeTokens(
            response.accessToken,
            response.refreshToken,
            expiresAt
          );
          
          set({
            user: response.user,
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            tokenExpiresAt: expiresAt,
            isLoading: false
          });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to upgrade account';
          set({ 
            lastError: errorMessage,
            isLoading: false 
          });
          throw error;
        }
      },

      // Login
      login: async (email: string, password: string, rememberMe = false) => {
        try {
          set({ isLoading: true, lastError: null });
          
          const response = await AuthService.login(email, password, rememberMe);
          
          const expiresAt = new Date(response.expiresAt);
          
          await TokenStorage.storeTokens(
            response.accessToken,
            response.refreshToken,
            expiresAt
          );
          
          set({
            isAuthenticated: true,
            user: response.user,
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            tokenExpiresAt: expiresAt,
            isLoading: false
          });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Login failed';
          set({ 
            lastError: errorMessage,
            isLoading: false 
          });
          throw error;
        }
      },

      // Logout
      logout: async () => {
        try {
          set({ isLoading: true });
          
          // Call logout endpoint if authenticated
          if (get().isAuthenticated) {
            await AuthService.logout();
          }
        } catch (error) {
          console.warn('Logout request failed:', error);
        } finally {
          // Clear tokens regardless of API call result
          await TokenStorage.clearTokens();
          
          set({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
            tokenExpiresAt: null,
            lastError: null,
            isLoading: false
          });
        }
      },

      // Token Refresh
      refreshAccessToken: async (): Promise<boolean> => {
        try {
          const { refreshToken } = get();
          
          if (!refreshToken) {
            return false;
          }
          
          const response = await AuthService.refreshToken(refreshToken);
          
          const expiresAt = new Date(response.expiresAt);
          
          await TokenStorage.storeTokens(
            response.accessToken,
            response.refreshToken,
            expiresAt
          );
          
          set({
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            tokenExpiresAt: expiresAt,
            user: response.user
          });
          
          return true;
        } catch (error) {
          console.error('Token refresh failed:', error);
          // Clear auth on refresh failure
          get().clearAuth();
          return false;
        }
      },

      // Set Tokens
      setTokens: (accessToken: string, refreshToken: string, expiresAt: Date) => {
        set({
          accessToken,
          refreshToken,
          tokenExpiresAt: expiresAt
        });
      },

      // Clear Auth
      clearAuth: () => {
        TokenStorage.clearTokens();
        set({
          isAuthenticated: false,
          user: null,
          accessToken: null,
          refreshToken: null,
          tokenExpiresAt: null,
          lastError: null
        });
      },

      // Initialize Auth
      initializeAuth: async () => {
        try {
          set({ isLoading: true });
          
          const tokens = await TokenStorage.getTokens();
          
          if (tokens.accessToken && tokens.refreshToken && tokens.expiresAt) {
            set({
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              tokenExpiresAt: tokens.expiresAt
            });
            
            // Check if token is expired and refresh if needed
            if (get().isTokenExpired()) {
              const refreshSuccess = await get().refreshAccessToken();
              if (refreshSuccess) {
                // Get user info after successful refresh
                const user = await AuthService.getCurrentUser();
                set({
                  isAuthenticated: true,
                  user,
                  isLoading: false
                });
                return;
              }
            } else {
              // Token is valid, get user info
              const user = await AuthService.getCurrentUser();
              set({
                isAuthenticated: true,
                user,
                isLoading: false
              });
              return;
            }
          }
          
          // No valid tokens found
          set({ isLoading: false });
        } catch (error) {
          console.error('Auth initialization failed:', error);
          get().clearAuth();
          set({ isLoading: false });
        }
      },

      // Set Error
      setError: (error: string | null) => {
        set({ lastError: error });
      },

      // Utility Functions
      isTokenExpired: () => {
        const { tokenExpiresAt } = get();
        if (!tokenExpiresAt) return true;
        
        // Check if token expires within 5 minutes
        return new Date().getTime() > (tokenExpiresAt.getTime() - 5 * 60 * 1000);
      },

      isGuest: () => {
        const { user } = get();
        return user?.isGuest ?? false;
      }
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist essential non-sensitive data
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user
      })
    }
  )
);
```

### 2. Secure Token Storage Service

```typescript
// src/auth/services/tokenStorage.ts
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export class TokenStorage {
  private static readonly ACCESS_TOKEN_KEY = 'auth_access_token';
  private static readonly REFRESH_TOKEN_KEY = 'auth_refresh_token';
  private static readonly TOKEN_EXPIRES_KEY = 'auth_token_expires';

  static async storeTokens(
    accessToken: string,
    refreshToken: string,
    expiresAt: Date
  ): Promise<void> {
    try {
      const options = {
        keychainService: 'ade-swipe-app-keychain',
        sharedPreferencesName: 'ade-swipe-app-prefs',
        encrypt: true,
        requireAuthentication: false,
        ...(Platform.OS === 'ios' && {
          accessControl: SecureStore.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE
        })
      };

      await Promise.all([
        SecureStore.setItemAsync(this.ACCESS_TOKEN_KEY, accessToken, options),
        SecureStore.setItemAsync(this.REFRESH_TOKEN_KEY, refreshToken, options),
        SecureStore.setItemAsync(this.TOKEN_EXPIRES_KEY, expiresAt.toISOString(), options)
      ]);
    } catch (error) {
      console.error('Failed to store tokens:', error);
      throw new Error('Failed to store authentication tokens');
    }
  }

  static async getTokens(): Promise<{
    accessToken: string | null;
    refreshToken: string | null;
    expiresAt: Date | null;
  }> {
    try {
      const options = {
        keychainService: 'ade-swipe-app-keychain',
        sharedPreferencesName: 'ade-swipe-app-prefs'
      };

      const [accessToken, refreshToken, expiresAtStr] = await Promise.all([
        SecureStore.getItemAsync(this.ACCESS_TOKEN_KEY, options),
        SecureStore.getItemAsync(this.REFRESH_TOKEN_KEY, options),
        SecureStore.getItemAsync(this.TOKEN_EXPIRES_KEY, options)
      ]);

      return {
        accessToken,
        refreshToken,
        expiresAt: expiresAtStr ? new Date(expiresAtStr) : null
      };
    } catch (error) {
      console.error('Failed to retrieve tokens:', error);
      return {
        accessToken: null,
        refreshToken: null,
        expiresAt: null
      };
    }
  }

  static async clearTokens(): Promise<void> {
    try {
      const options = {
        keychainService: 'ade-swipe-app-keychain',
        sharedPreferencesName: 'ade-swipe-app-prefs'
      };

      await Promise.all([
        SecureStore.deleteItemAsync(this.ACCESS_TOKEN_KEY, options),
        SecureStore.deleteItemAsync(this.REFRESH_TOKEN_KEY, options),
        SecureStore.deleteItemAsync(this.TOKEN_EXPIRES_KEY, options)
      ]);
    } catch (error) {
      // Silently handle errors in token clearing
      console.warn('Failed to clear some tokens:', error);
    }
  }

  static async hasTokens(): Promise<boolean> {
    try {
      const tokens = await this.getTokens();
      return !!(tokens.accessToken && tokens.refreshToken);
    } catch {
      return false;
    }
  }
}
```

### 3. Authentication Service

```typescript
// src/auth/services/authService.ts
import { api } from '../../api/client';
import { User } from '../types';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: User;
}

export interface CreateGuestRequest {
  deviceInfo?: {
    platform?: string;
    version?: string;
    model?: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface UpgradeEmailRequest {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface UpgradeSocialRequest {
  provider: 'GOOGLE' | 'APPLE' | 'FACEBOOK';
  idToken: string;
  accessToken?: string;
  email?: string;
  displayName?: string;
  avatar?: string;
}

export class AuthService {
  // Create Guest Account
  static async createGuestAccount(deviceInfo?: CreateGuestRequest['deviceInfo']): Promise<AuthResponse> {
    const response = await api.post('/api/auth/guest', {
      deviceInfo
    });
    return response.data;
  }

  // Login with Email
  static async login(email: string, password: string, rememberMe = false): Promise<AuthResponse> {
    const response = await api.post('/api/auth/login', {
      email,
      password,
      rememberMe
    });
    return response.data;
  }

  // Refresh Token
  static async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const response = await api.post('/api/auth/refresh', {
      refreshToken
    });
    return response.data;
  }

  // Logout
  static async logout(): Promise<void> {
    await api.post('/api/auth/logout');
  }

  // Get Current User
  static async getCurrentUser(): Promise<User> {
    const response = await api.get('/api/auth/me');
    return response.data;
  }

  // Upgrade to Email Account
  static async upgradeToEmailAccount(email: string, password: string): Promise<AuthResponse> {
    const response = await api.post('/api/auth/upgrade/email', {
      email,
      password,
      confirmPassword: password
    });
    return response.data;
  }

  // Upgrade to Social Account
  static async upgradeToSocialAccount(provider: 'GOOGLE' | 'APPLE', idToken: string): Promise<AuthResponse> {
    const response = await api.post('/api/auth/upgrade/social', {
      provider,
      idToken
    });
    return response.data;
  }

  // Delete Account (GDPR)
  static async deleteAccount(): Promise<{ success: boolean; message: string; deletionDate: string }> {
    const response = await api.delete('/api/auth/account');
    return response.data;
  }
}
```

### 4. Enhanced HTTP Client with Auto-Refresh

```typescript
// src/api/client.ts (Enhanced version)
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';
import { useAuthStore } from '../state/useAuthStore';

export const API_BASE_URL = (Constants.expoConfig?.extra as any)?.API_BASE_URL ?? 'https://api.ade-swipe.com';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add authentication tokens
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const { accessToken, refreshAccessToken, isTokenExpired, isAuthenticated } = useAuthStore.getState();
    
    if (isAuthenticated && accessToken) {
      // Check if token is expired and refresh if needed
      if (isTokenExpired()) {
        try {
          const refreshSuccess = await refreshAccessToken();
          if (refreshSuccess) {
            const { accessToken: newToken } = useAuthStore.getState();
            config.headers.Authorization = `Bearer ${newToken}`;
          } else {
            // Refresh failed, remove any existing auth header
            delete config.headers.Authorization;
          }
        } catch (error) {
          console.error('Token refresh failed in interceptor:', error);
          delete config.headers.Authorization;
        }
      } else {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling authentication errors
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const { refreshAccessToken, logout, isAuthenticated } = useAuthStore.getState();
      
      if (isAuthenticated) {
        try {
          const refreshSuccess = await refreshAccessToken();
          
          if (refreshSuccess) {
            const { accessToken } = useAuthStore.getState();
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return api.request(originalRequest);
          } else {
            // Refresh failed, logout user
            await logout();
          }
        } catch (refreshError) {
          console.error('Token refresh failed in response interceptor:', refreshError);
          await logout();
        }
      }
    }
    
    return Promise.reject(error);
  }
);
```

### 5. Social Authentication Service

```typescript
// src/auth/services/socialAuth.ts
import * as Google from 'expo-auth-session/providers/google';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

export interface SocialAuthResult {
  provider: 'GOOGLE' | 'APPLE';
  idToken: string;
  accessToken?: string;
  user?: {
    email?: string;
    name?: string;
    picture?: string;
  };
}

export class SocialAuthService {
  // Google Authentication
  static async signInWithGoogle(): Promise<SocialAuthResult> {
    const [request, response, promptAsync] = Google.useAuthRequest({
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
      androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
    });

    const result = await promptAsync();

    if (result.type !== 'success') {
      throw new Error('Google sign-in was cancelled or failed');
    }

    if (!result.params.id_token) {
      throw new Error('No ID token received from Google');
    }

    return {
      provider: 'GOOGLE',
      idToken: result.params.id_token,
      accessToken: result.params.access_token,
    };
  }

  // Apple Authentication
  static async signInWithApple(): Promise<SocialAuthResult> {
    if (Platform.OS !== 'ios') {
      throw new Error('Apple Sign-In is only available on iOS');
    }

    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        throw new Error('No identity token received from Apple');
      }

      return {
        provider: 'APPLE',
        idToken: credential.identityToken,
        user: {
          email: credential.email || undefined,
          name: credential.fullName 
            ? `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim()
            : undefined
        }
      };
    } catch (error) {
      if (error.code === 'ERR_CANCELED') {
        throw new Error('Apple Sign-In was cancelled');
      }
      throw error;
    }
  }

  // Check Apple Sign-In availability
  static async isAppleSignInAvailable(): Promise<boolean> {
    if (Platform.OS !== 'ios') return false;
    
    try {
      return await AppleAuthentication.isAvailableAsync();
    } catch {
      return false;
    }
  }
}
```

### 6. Authentication Components

```typescript
// src/auth/components/AccountUpgradeModal.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  SafeAreaView,
  ActivityIndicator
} from 'react-native';
import { useAuthStore } from '../../state/useAuthStore';
import { SocialAuthService } from '../services/socialAuth';
import { colors } from '../../theme/tokens';

interface AccountUpgradeModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AccountUpgradeModal: React.FC<AccountUpgradeModalProps> = ({
  visible,
  onClose
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [upgradeMethod, setUpgradeMethod] = useState<'email' | 'social' | null>(null);
  
  const { upgradeToEmailAccount, upgradeToSocialAccount, lastError } = useAuthStore();

  const handleEmailUpgrade = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long');
      return;
    }

    setIsLoading(true);
    try {
      await upgradeToEmailAccount(email, password);
      Alert.alert(
        'Success',
        'Your account has been upgraded! Please check your email for verification.',
        [{ text: 'OK', onPress: onClose }]
      );
    } catch (error) {
      Alert.alert('Error', lastError || 'Failed to upgrade account');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialUpgrade = async (provider: 'GOOGLE' | 'APPLE') => {
    setIsLoading(true);
    try {
      let socialResult;
      
      if (provider === 'GOOGLE') {
        socialResult = await SocialAuthService.signInWithGoogle();
      } else {
        socialResult = await SocialAuthService.signInWithApple();
      }
      
      await upgradeToSocialAccount(provider, socialResult.idToken);
      
      Alert.alert(
        'Success',
        'Your account has been upgraded successfully!',
        [{ text: 'OK', onPress: onClose }]
      );
    } catch (error) {
      Alert.alert('Error', lastError || `Failed to upgrade with ${provider}`);
    } finally {
      setIsLoading(false);
    }
  };

  const resetModal = () => {
    setUpgradeMethod(null);
    setEmail('');
    setPassword('');
    setIsLoading(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <View style={{ 
          flexDirection: 'row', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.1)'
        }}>
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            Upgrade Your Account
          </Text>
          <TouchableOpacity onPress={handleClose}>
            <Text style={{ color: colors.accent.techno, fontSize: 16 }}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1, padding: 16 }}>
          {!upgradeMethod ? (
            // Method Selection
            <View>
              <Text style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: 16,
                marginBottom: 24,
                lineHeight: 24
              }}>
                Upgrade your guest account to save your preferences and sync across devices.
              </Text>

              <TouchableOpacity
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 12
                }}
                onPress={() => setUpgradeMethod('email')}
              >
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginBottom: 4
                }}>
                  Email & Password
                </Text>
                <Text style={{
                  color: 'rgba(255,255,255,0.6)',
                  fontSize: 14
                }}>
                  Create an account with your email address
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 12
                }}
                onPress={() => handleSocialUpgrade('GOOGLE')}
                disabled={isLoading}
              >
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginBottom: 4
                }}>
                  Continue with Google
                </Text>
                <Text style={{
                  color: 'rgba(255,255,255,0.6)',
                  fontSize: 14
                }}>
                  Quick upgrade with your Google account
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 16
                }}
                onPress={() => handleSocialUpgrade('APPLE')}
                disabled={isLoading}
              >
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginBottom: 4
                }}>
                  Continue with Apple
                </Text>
                <Text style={{
                  color: 'rgba(255,255,255,0.6)',
                  fontSize: 14
                }}>
                  Secure upgrade with Apple ID
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            // Email Form
            <View>
              <TouchableOpacity
                style={{ marginBottom: 20 }}
                onPress={() => setUpgradeMethod(null)}
              >
                <Text style={{ color: colors.accent.techno, fontSize: 16 }}>← Back</Text>
              </TouchableOpacity>

              <TextInput
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 16,
                  color: 'white',
                  fontSize: 16,
                  marginBottom: 16
                }}
                placeholder="Email address"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />

              <TextInput
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: 16,
                  color: 'white',
                  fontSize: 16,
                  marginBottom: 24
                }}
                placeholder="Password (min. 8 characters)"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />

              <TouchableOpacity
                style={{
                  backgroundColor: colors.accent.techno,
                  borderRadius: 12,
                  padding: 16,
                  alignItems: 'center',
                  opacity: isLoading ? 0.7 : 1
                }}
                onPress={handleEmailUpgrade}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={{
                    color: 'white',
                    fontSize: 16,
                    fontFamily: 'SpaceGrotesk_700Bold'
                  }}>
                    Create Account
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};
```

### 7. Guest Account Banner Component

```typescript
// src/auth/components/GuestAccountBanner.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAuthStore } from '../../state/useAuthStore';
import { AccountUpgradeModal } from './AccountUpgradeModal';
import { colors } from '../../theme/tokens';

export const GuestAccountBanner: React.FC = () => {
  const { isGuest, user } = useAuthStore();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  if (!isGuest() || !user) {
    return null;
  }

  return (
    <>
      <View style={{
        backgroundColor: 'rgba(255, 193, 7, 0.1)',
        borderLeftWidth: 4,
        borderLeftColor: '#FFC107',
        padding: 12,
        marginHorizontal: 16,
        marginVertical: 8,
        borderRadius: 8
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{
              color: '#FFC107',
              fontSize: 14,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginBottom: 4
            }}>
              Guest Account
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 12,
              lineHeight: 16
            }}>
              Upgrade to save your preferences and sync across devices
            </Text>
          </View>
          <TouchableOpacity
            style={{
              backgroundColor: colors.accent.techno,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 6,
              marginLeft: 12
            }}
            onPress={() => setShowUpgradeModal(true)}
          >
            <Text style={{
              color: 'white',
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_700Bold'
            }}>
              Upgrade
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <AccountUpgradeModal
        visible={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
      />
    </>
  );
};
```

### 8. Updated App Layout with Authentication

```typescript
// app/_layout.tsx (Enhanced version)
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import 'react-native-screens';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts as useInter, Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { useFonts as useSpace, SpaceGrotesk_400Regular, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LocationProvider } from '@/components/LocationProvider';
import { useAuthStore } from '@/state/useAuthStore';
import '@/utils/debug';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
    },
  },
});

export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium });
  const [spaceLoaded] = useSpace({ SpaceGrotesk_400Regular, SpaceGrotesk_700Bold });
  const loaded = interLoaded && spaceLoaded;
  
  const { initializeAuth, isLoading } = useAuthStore();

  useEffect(() => {
    // Initialize authentication state on app start
    initializeAuth();
  }, [initializeAuth]);

  if (!loaded || isLoading) return null;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <LocationProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </LocationProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
```

### 9. Enhanced Onboarding Completion

```typescript
// app/onboarding/sixth.tsx (Enhanced version)
import { View, Text, TouchableOpacity, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '@/state/useAuthStore';
import { colors } from '@/theme/tokens';

const { width } = Dimensions.get('window');

export default function OnboardingSixthPage() {
  const { createGuestAccount } = useAuthStore();

  const handleGetStarted = async () => {
    try {
      // Mark onboarding as completed
      await AsyncStorage.setItem('onboarding_completed', 'true');
      
      // Create guest account
      await createGuestAccount();
      
      // Navigate to main app
      router.replace('/(tabs)/swipe');
    } catch (error) {
      console.error('Error completing onboarding:', error);
      // Still navigate even if guest account creation fails
      router.replace('/(tabs)/swipe');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
        {/* Success Icon */}
        <View style={{ 
          width: 120, 
          height: 120, 
          borderRadius: 60, 
          backgroundColor: '#4CAF50' + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 48,
          borderWidth: 2,
          borderColor: '#4CAF50' + '40'
        }}>
          <Text style={{ 
            color: '#4CAF50', 
            fontSize: 48, 
            fontFamily: 'SpaceGrotesk_700Bold' 
          }}>
            ✓
          </Text>
        </View>

        {/* Title */}
        <Text style={{ 
          color: 'white', 
          fontSize: 36, 
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          marginBottom: 16
        }}>
          You're All Set!
        </Text>

        {/* Description */}
        <Text style={{ 
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 18, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 24,
          marginBottom: 48
        }}>
          Your ADE Swipe experience is now personalized and ready. We've created a guest account for you - you can upgrade it later to save your preferences across devices.
        </Text>

        {/* Get Started Button */}
        <TouchableOpacity
          onPress={handleGetStarted}
          style={{
            backgroundColor: colors.accent.techno,
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            width: width - 64,
            alignItems: 'center',
            shadowColor: colors.accent.techno,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 8,
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            Get Started
          </Text>
        </TouchableOpacity>
      </View>

      <StatusBar style="light" />
    </View>
  );
}
```

This comprehensive frontend implementation provides all the necessary components for the enhanced authentication system with proper state management, secure token storage, and user-friendly upgrade flows.