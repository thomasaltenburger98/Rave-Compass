import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/**
 * Debug utilities for development
 */
export const debugUtils = {
  /**
   * Reset onboarding state - user will see onboarding again on next app launch
   */
  resetOnboarding: async () => {
    try {
      await AsyncStorage.removeItem('onboarding_completed');
      await AsyncStorage.removeItem('userSwipeCount');
      await AsyncStorage.removeItem('recommendedFilterIntroShown');
      
      // Add more permission keys here as needed
      console.log('✅ Onboarding state reset - user will see onboarding on next launch');
    } catch (error) {
      console.error('❌ Error resetting onboarding:', error);
    }
  },

  /**
   * Clear all authentication data (tokens + onboarding)
   */
  clearAllAuthData: async () => {
    try {
      // Clear AsyncStorage
      await AsyncStorage.removeItem('onboarding_completed');
      await AsyncStorage.removeItem('userSwipeCount');
      await AsyncStorage.removeItem('recommendedFilterIntroShown');
      
      // Clear SecureStore tokens
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');
      
      console.log('✅ All authentication data cleared - app will behave like fresh install');
    } catch (error) {
      console.error('❌ Error clearing auth data:', error);
    }
  },

  /**
   * Check current onboarding state
   */
  checkOnboardingState: async () => {
    try {
      const value = await AsyncStorage.getItem('onboarding_completed');
      console.log('📱 Onboarding completed:', value === 'true' ? 'YES' : 'NO');
      return value === 'true';
    } catch (error) {
      console.error('❌ Error checking onboarding state:', error);
      return false;
    }
  },

  /**
   * Clear all AsyncStorage (use with caution!)
   */
  clearAllStorage: async () => {
    try {
      await AsyncStorage.clear();
      console.log('🗑️ All AsyncStorage cleared');
    } catch (error) {
      console.error('❌ Error clearing storage:', error);
    }
  }
};

// Make it globally available in development
if (__DEV__) {
  (global as any).debugUtils = debugUtils;
  
  // Auto-reset onboarding on every app start/hot-reload (development only)
  //debugUtils.resetOnboarding();
  //debugUtils.clearAllAuthData();
}
