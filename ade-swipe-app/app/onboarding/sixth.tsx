import { View, Text, TouchableOpacity, Dimensions, Alert, SafeAreaView, Animated, Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

export default function OnboardingFifthPage() {
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isRequestingBackgroundPermission, setIsRequestingBackgroundPermission] = useState(false);
  const [foregroundGranted, setForegroundGranted] = useState(false);
  const [backgroundGranted, setBackgroundGranted] = useState(false);
  const [showContinue, setShowContinue] = useState(false);
  const { setCurrentStep, stepProgress, setLocationPermission } = useOnboardingStore();
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setCurrentStep('location');
  }, [setCurrentStep]);

  useEffect(() => {
    if (backgroundGranted) {
      const timer = setTimeout(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setShowContinue(true);
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();
        });
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [backgroundGranted, fadeAnim]);

  const requestLocationPermission = async () => {
    setIsRequestingPermission(true);

    try {
      // If foreground is already granted, just request background
      if (foregroundGranted) {
        const backgroundResult = await Location.requestBackgroundPermissionsAsync();
        if (backgroundResult.status === 'granted') {
          console.log('Background location permission granted');
          // Use setTimeout to ensure state update happens in next tick
          setTimeout(() => {
            setBackgroundGranted(true);
            setLocationPermission(true);
          }, 0);
        } else {
          console.log('Background location permission denied again');
          Alert.alert(
            'Background Location',
            'To get the best experience, please set location permission to "Always" in your device settings.',
            [
              { text: 'Cancel' },
              { text: 'Open App Settings', onPress: () => Linking.openSettings() }
            ]
          );
        }
        return;
      }

      // First request foreground permission
      const foregroundResult = await Location.requestForegroundPermissionsAsync();

      if (foregroundResult.status === 'granted') {
        setForegroundGranted(true);
        console.log('Foreground location permission granted');

        // Now request background permission
        try {
          setIsRequestingBackgroundPermission(true);
          const backgroundResult = await Location.requestBackgroundPermissionsAsync();
          if (backgroundResult.status === 'granted') {
            console.log('Background location permission granted');
            // Use setTimeout to ensure state update happens in next tick
            setTimeout(() => {
              setBackgroundGranted(true);
              setLocationPermission(true);
              setIsRequestingBackgroundPermission(false);
            }, 0);
          } else {
            console.log('Background location permission denied, foreground only');
            setIsRequestingBackgroundPermission(false);
          }
        } catch (bgError) {
          console.error('Error requesting background permission:', bgError);
        }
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
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>⏱️</Text>
            </View>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Get notified when it’s time to head out
            </Text>
          </View>

          {/* <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.accent.techno + '30',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 16
            }}>
              <Text style={{ color: colors.accent.techno, fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold' }}>🔥</Text>
            </View>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              flex: 1
            }}>
              Live Map: Check where the crowd is now
            </Text>
          </View> */}

          {/* Background Permission Hint */}
          {foregroundGranted && !showContinue && (
            <View style={{
              backgroundColor: 'rgba(255, 149, 0, 0.1)',
              borderLeftWidth: 3,
              borderLeftColor: '#FF9500',
              paddingHorizontal: 16,
              paddingVertical: 12,
              marginTop: 32,
              marginBottom: 0,
              borderRadius: 8
            }}>
              <Text style={{
                color: '#FF9500',
                fontSize: 14,
                fontFamily: 'Inter_400Regular',
                textAlign: 'center',
                lineHeight: 18
              }}>
                💡 Set to "Always" to enable departure alerts and Live Map
              </Text>
            </View>
          )}
        </View>

        {/* Enable Location / Continue Button */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <TouchableOpacity
            onPress={showContinue ? handleContinue : requestLocationPermission}
            disabled={isRequestingPermission}
            style={{
              backgroundColor: showContinue
                ? colors.accent.techno
                : backgroundGranted
                  ? '#4CAF50'
                  : foregroundGranted
                    ? '#FF9500'
                    : colors.accent.techno,
              paddingHorizontal: 48,
              paddingVertical: 16,
              borderRadius: 30,
              width: width - 64,
              alignItems: 'center',
              shadowColor: showContinue
                ? colors.accent.techno
                : backgroundGranted
                  ? '#4CAF50'
                  : foregroundGranted
                    ? '#FF9500'
                    : colors.accent.techno,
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
              {showContinue
                ? 'Continue'
                : backgroundGranted
                    ? 'Location Always Enabled ✓'
                    : foregroundGranted
                      ? 'Set to Always'
                      : 'Enable Location'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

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
        { !showContinue && (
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
        ) }
      </View>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
