import { View, Text, ActivityIndicator } from 'react-native';
import { ReactNode, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme/tokens';
import { useAuthMeQuery } from '@/api/hooks';

interface ApiHealthGuardProps {
  children: ReactNode;
}

export function ApiHealthGuard({ children }: ApiHealthGuardProps) {
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      const value = await AsyncStorage.getItem('onboarding_completed');
      setHasCompletedOnboarding(value === 'true');
    };

    checkOnboardingStatus();
  }, []);

  // IMPORTANT: Call hook unconditionally, but only enable when onboarding is completed
  const { data, isLoading, error } = useAuthMeQuery({ enabled: hasCompletedOnboarding === true });

  // Still checking onboarding status
  if (hasCompletedOnboarding === null) {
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

  // If onboarding not completed, skip health check
  if (!hasCompletedOnboarding) {
    return <>{children}</>;
  }

  // Show loading state while checking API health
  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.bg[0],
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text style={{ color: 'white', marginTop: 20, fontSize: 16 }}>
          Connecting...
        </Text>
      </View>
    );
  }

  // Show maintenance screen if API call failed
  if (error) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: colors.bg[0],
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40
      }}>
        <Text style={{
          color: 'white',
          fontSize: 28,
          fontWeight: '700',
          marginBottom: 16,
          textAlign: 'center'
        }}>
          Maintenance
        </Text>

        <Text style={{
          color: 'rgba(255,255,255,0.7)',
          fontSize: 16,
          textAlign: 'center',
          lineHeight: 24
        }}>
          We're currently performing maintenance. Please try again later.
        </Text>
      </View>
    );
  }

  // API is healthy, render children
  return <>{children}</>;
}
