import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter, useRootNavigationState } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme/tokens';
import { useOnboardingStore } from '@/state/useOnboardingStore';

export default function InitialScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const rootNavigation = useRootNavigationState();
  const { setCurrentStep, stepProgress, getOnboardingData, markCompleted, setLocationPermission } = useOnboardingStore();

  useEffect(() => {
    // Wait until the root navigation is mounted before navigating
    if (!rootNavigation?.key) return;

    let cancelled = false;

    const checkOnboardingStatus = async () => {
      try {
        const hasCompletedOnboarding = await AsyncStorage.getItem('onboarding_completed');
        if (cancelled) return;

        console.log(hasCompletedOnboarding);
        if (hasCompletedOnboarding === 'true') {
          await markCompleted();
          setLocationPermission(true);
          router.replace('/(tabs)/discover');
        } else {
          router.replace('/onboarding');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        if (!cancelled) router.replace('/onboarding');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    checkOnboardingStatus();
    return () => {
      cancelled = true;
    };
  }, [rootNavigation?.key]);

  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg[0], 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <ActivityIndicator size="large" color={colors.accent.techno} />
      </View>
    );
  }

  return null;
}
