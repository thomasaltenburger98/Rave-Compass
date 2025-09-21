import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, StatusBar, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  FadeInUp, 
  FadeInDown, 
  useSharedValue, 
  useAnimatedStyle,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import { FestivalSelectionList } from './FestivalSelectionList';
import { Festival } from '@/utils/types';
import { useOnboardingStore, useOnboardingStepInfo } from '@/state/useOnboardingStore';
import { colors, radii, motion } from '@/theme/tokens';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export interface ThirdOnboardingPageProps {
  onNext?: () => void;
  onPrevious?: () => void;
  onComplete?: () => void;
}

export function ThirdOnboardingPage({ 
  onNext, 
  onPrevious, 
  onComplete 
}: ThirdOnboardingPageProps) {
  const [showValidationError, setShowValidationError] = useState(false);
  const buttonScale = useSharedValue(1);

  const { 
    selectedFestival,
    selectedFestivalId,
    canProceedToNext,
    goToNextStep,
    goToPreviousStep,
  } = useOnboardingStore();

  const { 
    stepTitle, 
    stepDescription, 
    stepProgress, 
    currentStepIndex, 
    totalSteps,
    isLastStep 
  } = useOnboardingStepInfo();

  const handleSelectionComplete = (festival: Festival) => {
    console.log('Festival selected:', festival.name);
    setShowValidationError(false);
    
    // Small delay to let the user see the selection
    setTimeout(() => {
      // Auto-proceed might be too aggressive for UX, let user control navigation
    }, 500);
  };

  const handleNext = () => {
    if (!canProceedToNext || !selectedFestivalId) {
      setShowValidationError(true);
      return;
    }

    setShowValidationError(false);
    
    // Animate button press
    buttonScale.value = withSpring(0.95, { damping: 10, stiffness: 400 }, () => {
      buttonScale.value = withSpring(1, { damping: 10, stiffness: 400 });
    });

    // Navigate to next step
    goToNextStep();
    onNext?.();
    
    // If this was the last onboarding step, call onComplete
    if (isLastStep) {
      setTimeout(() => {
        onComplete?.();
      }, 300);
    }
  };

  const handlePrevious = () => {
    goToPreviousStep();
    onPrevious?.();
  };

  const nextButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const progressWidth = useAnimatedStyle(() => ({
    width: `${stepProgress * 100}%`,
  }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg[0]} />
      
      {/* Background Gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        style={{
          position: 'absolute',
          inset: 0,
        }}
      />

      {/* Header */}
      <Animated.View 
        entering={FadeInUp.delay(200).duration(600)}
        style={{
          paddingHorizontal: 24,
          paddingTop: 40,
          paddingBottom: 30,
        }}
      >
        {/* Progress Bar */}
        <View style={{
          height: 4,
          backgroundColor: colors.glass.border,
          borderRadius: 2,
          marginBottom: 24,
          overflow: 'hidden',
        }}>
          <Animated.View
            style={[
              {
                height: '100%',
                backgroundColor: colors.accent.techno,
                borderRadius: 2,
              },
              progressWidth,
            ]}
          />
        </View>

        {/* Step Counter */}
        <Text style={{
          color: colors.accent.techno,
          fontSize: 14,
          fontWeight: '600',
          marginBottom: 8,
          textAlign: 'center',
        }}>
          Step {currentStepIndex + 1} of {totalSteps}
        </Text>

        {/* Title */}
        <Text style={{
          color: 'white', 
          fontSize: 36, 
          fontFamily: 'SpaceGrotesk_700Bold',
          textAlign: 'center',
          paddingTop: 20,
          marginBottom: 16
        }}>
          Select Your Festival
        </Text>

        {/* Description */}
        <Text style={{
          color: 'rgba(255,255,255,0.7)', 
          fontSize: 18, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 24,
          marginBottom: 0
        }}>
          Choose which festival you want to explore.
        </Text>
        <Text style={{
          color: 'rgba(255,255,255,0.5)', 
          fontSize: 16, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 24,
          marginTop: 8
        }}>
          You can change this later in your settings.
        </Text>
      </Animated.View>

      {/* Festival Selection List */}
      <Animated.View 
        entering={FadeInUp.delay(400).duration(600)}
        style={{ flex: 1 }}
      >
        <FestivalSelectionList 
          onSelectionComplete={handleSelectionComplete}
          showError={showValidationError}
          errorMessage="Please select a festival to continue"
        />
      </Animated.View>

      {/* Navigation Footer */}
      <Animated.View 
        entering={FadeInDown.delay(600).duration(600)}
        style={{
          paddingHorizontal: 24,
          paddingVertical: 24,
          paddingBottom: 34, // Safe area padding
        }}
      >
        {/* Selection Status */}
        {selectedFestival && (
          <View style={{
            backgroundColor: `${colors.accent.techno}15`,
            borderColor: `${colors.accent.techno}40`,
            borderWidth: 1,
            borderRadius: 12,
            padding: 16,
            marginBottom: 20,
          }}>
            <Text style={{
              color: colors.accent.techno,
              fontSize: 14,
              fontWeight: '600',
              textAlign: 'center',
            }}>
              Selected: {selectedFestival.name}
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 12,
              textAlign: 'center',
              marginTop: 4,
            }}>
              {selectedFestival.city}, {selectedFestival.country}
            </Text>
          </View>
        )}

        {/* Navigation Buttons */}
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 20
        }}>
          {/* Previous Button */}
          <TouchableOpacity
            onPress={handlePrevious}
            style={{
              paddingVertical: 16,
              paddingHorizontal: 24,
            }}
            activeOpacity={0.7}
          >
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontWeight: '600',
            }}>
              Back
            </Text>
          </TouchableOpacity>

          {/* Next Button */}
          <Animated.View style={nextButtonStyle}>
            <TouchableOpacity
              onPress={handleNext}
              style={{
                backgroundColor: canProceedToNext ? colors.accent.techno : colors.glass.border,
                paddingVertical: 16,
                paddingHorizontal: 32,
                borderRadius: radii.xl,
                minWidth: 120,
              }}
              activeOpacity={0.8}
            >
              <Text style={{
                color: canProceedToNext ? colors.bg[0] : 'rgba(255,255,255,0.5)',
                fontSize: 16,
                fontWeight: 'bold',
                textAlign: 'center',
              }}>
                {isLastStep ? 'Complete' : 'Next'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}