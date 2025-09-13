import { View, Text, TouchableOpacity, Dimensions, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

export default function OnboardingFirstPage() {
  //const { setCurrentStep, stepProgress } = useOnboardingStore();

  /* useEffect(() => {
    setCurrentStep('welcome');
  }, [setCurrentStep]); */

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
        {/* Logo/Icon */}
        <View style={{ 
          width: 120, 
          height: 120, 
          borderRadius: 60, 
          backgroundColor: colors.accent.techno + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 48,
          borderWidth: 2,
          borderColor: colors.accent.techno + '40'
        }}>
          <Text style={{ 
            color: colors.accent.techno, 
            fontSize: 48, 
            fontFamily: 'SpaceGrotesk_700Bold' 
          }}>
            ♫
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
          Welcome to ADE Swipe
        </Text>

        {/* Description */}
        <Text style={{ 
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 18, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 24,
          marginBottom: 64
        }}>
          Discover amazing electronic music from Amsterdam Dance Event. Swipe to find your next favorite track!
        </Text>

        {/* Next Button */}
        <TouchableOpacity
          onPress={() => router.push('/onboarding/second')}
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
            Next
          </Text>
        </TouchableOpacity>
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
