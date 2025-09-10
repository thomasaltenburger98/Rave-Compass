import { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function InitialScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkOnboardingStatus();
  }, []);

  const checkOnboardingStatus = async () => {
    try {
      const hasCompletedOnboarding = await AsyncStorage.getItem('onboarding_completed');
      
      if (hasCompletedOnboarding === 'true') {
        // User has completed onboarding, go to main app
        router.replace('/(tabs)/swipe');
      } else {
        // User hasn't completed onboarding, show onboarding
        router.replace('/onboarding');
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      setError('Failed to check onboarding status');
      // If there's an error, default to showing onboarding
      router.replace('/onboarding');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: '#0B0C10', 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <ActivityIndicator size="large" color="#00E6FF" />
        <Text style={{ color: 'white', marginTop: 20, fontSize: 16 }}>
          Initializing app...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: '#0B0C10', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: 20
      }}>
        <Text style={{ color: '#FF2DF0', fontSize: 18, textAlign: 'center' }}>
          {error}
        </Text>
        <Text style={{ color: 'white', marginTop: 10, textAlign: 'center' }}>
          Please restart the app
        </Text>
      </View>
    );
  }

  return null;
}
