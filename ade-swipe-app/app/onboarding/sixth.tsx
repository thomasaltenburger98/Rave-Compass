import { View, Text, TouchableOpacity, Dimensions, Alert, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

export default function OnboardingSixthPage() {
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [foregroundGranted, setForegroundGranted] = useState(false);
  const { setCurrentStep, stepProgress, setLocationPermission } = useOnboardingStore();

  useEffect(() => {
    setCurrentStep('location');
  }, [setCurrentStep]);

  useEffect(() => {
    // Check if foreground permission is already granted
    const checkPermission = async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') {
        setForegroundGranted(true);
        setLocationPermission(true);
      }
    };
    checkPermission();
  }, []);

  const requestLocationPermission = async () => {
    setIsRequestingPermission(true);

    try {
      const foregroundResult = await Location.requestForegroundPermissionsAsync();

      if (foregroundResult.status === 'granted') {
        setForegroundGranted(true);
        setLocationPermission(true);
        console.log('Foreground location permission granted');
      } else {
        Alert.alert(
          'Location Permission',
          'Location permission is needed to show nearby events and venues.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      Alert.alert('Error', 'Failed to request location permission');
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const handleContinue = () => {
    if (foregroundGranted) {
      router.push('/onboarding/seventh');
    } else {
      router.push('/onboarding/eighth');
    }
  };

  const handleSkip = () => {
    router.push('/onboarding/eighth');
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
        {/* Location Icon */}
        <View style={{ 
          width: 120, 
          height: 120, 
          borderRadius: 60, 
          backgroundColor: colors.accent.techno + '20',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 28,
          borderWidth: 2,
          borderColor: colors.accent.techno + '40'
        }}>
          <Text style={{ 
            color: colors.accent.techno, 
            fontSize: 48, 
            fontFamily: 'SpaceGrotesk_700Bold' 
          }}>
            📍
          </Text>
        </View>

        {/* Title */}
        <Text style={{ 
          color: 'white', 
          fontSize: 32, 
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          marginBottom: 16
        }}>
          Enable Location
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
          Unlock smart location features to make your festival experience even better!
        </Text>

        {/* Benefits List */}
        <View style={{ marginBottom: 48, alignSelf: 'stretch' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.accent.techno + '30',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 16
            }}>
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>🎯</Text>
            </View>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Discover nearby events & venues
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.accent.techno + '30',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 16
            }}>
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>📏</Text>
            </View>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              See accurate distances to venues
            </Text>
          </View>
        </View>

        {/* Enable Location / Continue Button */}
        <TouchableOpacity
          onPress={foregroundGranted ? handleContinue : requestLocationPermission}
          disabled={isRequestingPermission}
          style={{
            backgroundColor: foregroundGranted ? '#4CAF50' : colors.accent.techno,
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            width: width - 64,
            alignItems: 'center',
            shadowColor: foregroundGranted ? '#4CAF50' : colors.accent.techno,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 8,
            marginBottom: 16,
            opacity: isRequestingPermission ? 0.7 : 1,
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            {foregroundGranted ? 'Continue' : 'Enable Location'}
          </Text>
        </TouchableOpacity>

        {/* Skip */}
        {!foregroundGranted && (
          <TouchableOpacity
            onPress={handleSkip}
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
              Skip for now
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
