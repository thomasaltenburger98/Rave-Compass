import { View, Text, TouchableOpacity, Dimensions, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';
import { useAuthStore } from 'app/stores/authStore';

const { width } = Dimensions.get('window');

export default function OnboardingSixthPage() {
  const { setCurrentStep, stepProgress, getOnboardingData, markCompleted } = useOnboardingStore();
  const { createGuest, isLoading } = useAuthStore();

  useEffect(() => {
    setCurrentStep('completed');
  }, [setCurrentStep]);

  const handleGetStarted = async () => {
    try {
      // Mark onboarding as completed
      await AsyncStorage.setItem('onboarding_completed', 'true');

      // Get all onboarding data
      const onboardingData = getOnboardingData();
      console.log('Creating guest account with onboarding data:', onboardingData);

      // Create guest account with onboarding data in single API call
      await createGuest(onboardingData);
      await markCompleted();

      console.log('✅ Guest account created successfully with onboarding data');

      // Navigate to main app
      router.replace('/(tabs)/discover');
    } catch (error) {
      console.error('Error completing onboarding:', error);
      // Still navigate even if some steps fail
      router.replace('/(tabs)/discover');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      {/* Header with progress */}
      <OnboardingHeader stepProgress={stepProgress} />
      
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
        {/* Success Icon */}
        <View style={{ 
          width: 120, 
          height: 120, 
          borderRadius: 60, 
          backgroundColor: '#4CAF50' + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 32,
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
          marginBottom: 16
        }}>
          Your Rave Compass experience is now personalized and ready to help you discover amazing music at festivals.
        </Text>

        {/* Disclaimer */}
        <Text style={{
          color: 'rgba(255,255,255,0.5)',
          fontSize: 14,
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 20,
          marginBottom: 32,
          paddingHorizontal: 16
        }}>
          Note: Event and artist details are provided without guarantee of completeness or accuracy.
        </Text>

        {/* Summary */}
        <View style={{ 
          backgroundColor: 'rgba(255,255,255,0.05)',
          borderRadius: 20,
          padding: 24,
          width: width - 64,
          marginBottom: 32,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.1)'
        }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 18, 
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 16,
            textAlign: 'center'
          }}>
            What's Next?
          </Text>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: colors.accent.techno,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12
            }}>
              <Text style={{ color: 'white', fontSize: 12, fontFamily: 'SpaceGrotesk_700Bold' }}>1</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 14, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Start swiping to discover artists
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: colors.accent.techno,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12
            }}>
              <Text style={{ color: 'white', fontSize: 12, fontFamily: 'SpaceGrotesk_700Bold' }}>2</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 14, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Build your personalized event list
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: colors.accent.techno,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12
            }}>
              <Text style={{ color: 'white', fontSize: 12, fontFamily: 'SpaceGrotesk_700Bold' }}>3</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 14, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Explore events and venues
            </Text>
          </View>

          {/* <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: colors.accent.techno,
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12
            }}>
              <Text style={{ color: 'white', fontSize: 12, fontFamily: 'SpaceGrotesk_700Bold' }}>4</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 14, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Connect with your favorite artists
            </Text>
          </View> */}
        </View>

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
    </SafeAreaView>
  );
}
