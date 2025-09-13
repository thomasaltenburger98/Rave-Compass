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

export default function OnboardingFifthPage() {
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const { setCurrentStep, stepProgress } = useOnboardingStore();

  useEffect(() => {
    setCurrentStep('location');
  }, [setCurrentStep]);

  const requestLocationPermission = async () => {
    setIsRequestingPermission(true);
    
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status === 'granted') {
        setPermissionGranted(true);
        console.log('Location permission granted');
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
    router.push('/onboarding/seventh');
  };

  const handleSkip = () => {
    router.push('/onboarding/seventh');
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
          marginBottom: 32
        }}>
          Allow location access to discover nearby events and venues during ADE. We'll show you what's happening around you!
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
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>🎪</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 16, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Find events and venues near you
            </Text>
          </View>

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
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>🗺️</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 16, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Get directions to venues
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
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>⏰</Text>
            </View>
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              fontSize: 16, 
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Receive location-based notifications
            </Text>
          </View>
        </View>

        {/* Enable Location Button */}
        <TouchableOpacity
          onPress={requestLocationPermission}
          disabled={isRequestingPermission || permissionGranted}
          style={{
            backgroundColor: permissionGranted ? '#4CAF50' : colors.accent.techno,
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            width: width - 64,
            alignItems: 'center',
            shadowColor: permissionGranted ? '#4CAF50' : colors.accent.techno,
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
            {isRequestingPermission 
              ? 'Requesting...' 
              : permissionGranted 
                ? 'Location Enabled ✓' 
                : 'Enable Location'}
          </Text>
        </TouchableOpacity>

        {/* Continue Button */}
        {/* <TouchableOpacity
          onPress={handleContinue}
          style={{
            backgroundColor: 'rgba(255,255,255,0.1)',
            paddingHorizontal: 48,
            paddingVertical: 16,
            borderRadius: 30,
            width: width - 64,
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            Continue
          </Text>
        </TouchableOpacity> */}

        {/* Skip */}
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
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
