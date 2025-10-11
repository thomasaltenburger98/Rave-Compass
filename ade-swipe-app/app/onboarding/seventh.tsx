import { View, Text, TouchableOpacity, Dimensions, Alert, SafeAreaView, Animated, Linking, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { colors } from '@/theme/tokens';
import { OnboardingHeader } from '@/components/onboarding';
import { useOnboardingStore } from '@/state/useOnboardingStore';

const { width } = Dimensions.get('window');

export default function OnboardingSeventhPage() {
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [backgroundGranted, setBackgroundGranted] = useState(false);
  const [showContinue, setShowContinue] = useState(false);
  const { setCurrentStep, stepProgress, setLocationPermission } = useOnboardingStore();
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    //setCurrentStep('background-location');
  }, [setCurrentStep]);

  useEffect(() => {
    // Check if background permission is already granted
    const checkPermission = async () => {
      const { status } = await Location.getBackgroundPermissionsAsync();
      if (status === 'granted') {
        setBackgroundGranted(true);
        setShowContinue(true);
      }
    };
    checkPermission();
  }, []);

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

  const requestBackgroundLocationPermission = async () => {
    setIsRequestingPermission(true);

    try {
      const backgroundResult = await Location.requestBackgroundPermissionsAsync();

      if (backgroundResult.status === 'granted') {
        console.log('Background location permission granted');
        setTimeout(() => {
          setBackgroundGranted(true);
          setLocationPermission(true);
        }, 0);
      } else {
        console.log('Background location permission denied');
        Alert.alert(
          'Background Location',
          'To receive smart departure alerts and event notifications, please set location permission to "Always" in your device settings.',
          [
            { text: 'Maybe Later', onPress: () => router.push('/onboarding/eighth') },
            { text: 'Open Settings', onPress: () => Linking.openSettings() }
          ]
        );
      }
    } catch (error) {
      console.error('Error requesting background location permission:', error);
      Alert.alert('Error', 'Failed to request background location permission');
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const handleContinue = () => {
    router.push('/onboarding/eighth');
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

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, paddingVertical: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Background Location Icon */}
        <View style={{
          width: 110,
          height: 110,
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
            fontSize: 38,
            fontFamily: 'SpaceGrotesk_700Bold'
          }}>
            🔔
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
          Enable Background Location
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
          Get smarter notifications even when the app is closed
        </Text>

        {/* Benefits List */}
        <View style={{ marginBottom: 48, alignSelf: 'stretch' }}>
          {/* Smart Departure Alerts */}
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)'
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.accent.techno + '30',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 16
              }}>
                <Text style={{ color: colors.accent.techno, fontSize: 20, fontFamily: 'SpaceGrotesk_700Bold' }}>🚀</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  color: 'white',
                  fontSize: 17,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginBottom: 6
                }}>
                  Smart Departure Alerts
                </Text>
                <Text style={{
                  color: 'rgba(255,255,255,0.7)',
                  fontSize: 15,
                  fontFamily: 'Inter_400Regular',
                  lineHeight: 21
                }}>
                  Get notified exactly when to leave based on real-time traffic conditions to arrive at your event on time
                </Text>
              </View>
            </View>
          </View>

          {/* Event Discovery Near You */}
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)'
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.accent.techno + '30',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 16
              }}>
                <Text style={{ color: colors.accent.techno, fontSize: 20, fontFamily: 'SpaceGrotesk_700Bold' }}>🎵</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{
                  color: 'white',
                  fontSize: 17,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginBottom: 6
                }}>
                  Discover Events Near You
                </Text>
                <Text style={{
                  color: 'rgba(255,255,255,0.7)',
                  fontSize: 15,
                  fontFamily: 'Inter_400Regular',
                  lineHeight: 21
                }}>
                  Receive notifications about recommended events happening nearby based on your music taste
                </Text>
              </View>
            </View>
          </View>

          {/* Privacy Note */}
          <View style={{
            backgroundColor: 'rgba(147, 51, 234, 0.1)',
            borderLeftWidth: 3,
            borderLeftColor: colors.accent.techno,
            paddingHorizontal: 16,
            paddingVertical: 12,
            marginTop: 8,
            borderRadius: 8
          }}>
            <Text style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 13,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              lineHeight: 18
            }}>
              🔒 Your location data is only used for these features and never shared with third parties
            </Text>
          </View>

          {/* Battery Note */}
          <View style={{
            backgroundColor: 'rgba(147, 51, 234, 0.1)',
            borderLeftWidth: 3,
            borderLeftColor: colors.accent.techno,
            paddingHorizontal: 16,
            paddingVertical: 12,
            marginTop: 20,
            borderRadius: 8
          }}>
            <Text style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 13,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              lineHeight: 18
            }}>
              🔋 Optimized for minimal battery usage
            </Text>
          </View>

        </View>

        {/* Enable Background Location / Continue Button */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <TouchableOpacity
            onPress={showContinue ? handleContinue : requestBackgroundLocationPermission}
            disabled={isRequestingPermission}
            style={{
              backgroundColor: showContinue
                ? colors.accent.techno
                : backgroundGranted
                  ? '#4CAF50'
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
                  ? 'Background Location Enabled ✓'
                  : 'Enable Always-On Location'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Skip */}
        {!showContinue && (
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
      </ScrollView>

      <StatusBar style="light" />
    </SafeAreaView>
  );
}
