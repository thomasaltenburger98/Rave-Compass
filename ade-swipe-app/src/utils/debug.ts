import AsyncStorage from '@react-native-async-storage/async-storage';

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
      
      // Add more permission keys here as needed
      console.log('✅ Onboarding state reset - user will see onboarding on next launch');
    } catch (error) {
      console.error('❌ Error resetting onboarding:', error);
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
  debugUtils.resetOnboarding();
}
