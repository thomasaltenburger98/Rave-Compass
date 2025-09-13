import { View, Text, TouchableOpacity, Dimensions, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

export default function OnboardingSecondPage() {
  const { setCurrentStep, stepProgress } = useOnboardingStore();

  useEffect(() => {
    setCurrentStep('spotify');
  }, [setCurrentStep]);

  const handleSpotifyConnect = () => {
    // TODO: Implement Spotify connection
    console.log('Connecting to Spotify...');
    router.push('/onboarding/third');
  };

  const handleContinueWithoutSpotify = () => {
    router.push('/onboarding/third');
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
        {/* Spotify Icon */}
        <View style={{ 
          width: 120, 
          height: 120, 
          borderRadius: 60, 
          backgroundColor: '#1DB954' + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 48,
          borderWidth: 2,
          borderColor: '#1DB954' + '40'
        }}>
          <Text style={{ 
            color: '#1DB954', 
            fontSize: 48, 
            fontFamily: 'SpaceGrotesk_700Bold' 
          }}>
            ♪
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
          Connect with Spotify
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
          Connect your Spotify account to get personalized recommendations based on your music taste.
        </Text>

        {/* Spotify Connect Button */}
        <TouchableOpacity
          onPress={handleSpotifyConnect}
          style={{
            backgroundColor: '#1DB954',
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            width: width - 64,
            alignItems: 'center',
            shadowColor: '#1DB954',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 8,
            marginBottom: 16,
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            Connect with Spotify
          </Text>
        </TouchableOpacity>

        {/* Continue without Spotify */}
        <TouchableOpacity
          onPress={handleContinueWithoutSpotify}
          style={{
            paddingVertical: 12,
          }}
        >
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 16,
            fontFamily: 'Inter_400Regular',
            textDecorationLine: 'underline'
          }}>
            Continue without Spotify
          </Text>
        </TouchableOpacity>
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
