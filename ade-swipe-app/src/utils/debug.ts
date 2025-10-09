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
  },

  /**
   * Clear all app data - makes app behave like fresh install
   * Clears AsyncStorage (including persisted Zustand stores), SecureStore tokens
   */
  clearAllAppData: async () => {
    try {
      // Clear all AsyncStorage data (includes all persisted Zustand stores):
      // - likes-storage (useLikesStore)
      // - music-profile-storage (useMusicProfileStore)
      // - onboarding_completed, userSwipeCount, recommendedFilterIntroShown
      // - pushToken (from push notifications)
      await AsyncStorage.clear();

      // Clear SecureStore authentication tokens
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');

      console.log('🔥 All app data cleared:');
      console.log('  ✓ AsyncStorage (all keys)');
      console.log('  ✓ Liked events & music profile');
      console.log('  ✓ Onboarding & swipe count');
      console.log('  ✓ Push notification token');
      console.log('  ✓ Auth tokens (access & refresh)');
      console.log('🔄 Please restart the app to see fresh install behavior');
    } catch (error) {
      console.error('❌ Error clearing all app data:', error);
    }
  }
};

// Make it globally available in development
if (__DEV__) {
  (global as any).debugUtils = debugUtils;
  
  // Auto-reset onboarding on every app start/hot-reload (development only)
  //debugUtils.resetOnboarding();
  //debugUtils.clearAllAuthData();
  //debugUtils.clearAllAppData();
  //debugUtils.clearAllStorage();
}
