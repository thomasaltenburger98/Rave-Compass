import React from 'react';
import { View, Text } from 'react-native';
import Animated, { useAnimatedStyle, FadeInUp } from 'react-native-reanimated';
import { colors } from '@/theme/tokens';
import { useOnboardingStepInfo } from '@/state/useOnboardingStore';

interface OnboardingHeaderProps {
  stepProgress: number;
}

export function OnboardingHeader({ stepProgress }: OnboardingHeaderProps) {
  const { currentStepIndex, totalSteps } = useOnboardingStepInfo();

  const progressWidth = useAnimatedStyle(() => ({
    width: `${stepProgress * 100}%`,
  }));

  return (
    <Animated.View 
      entering={FadeInUp.delay(200).duration(600)}
      style={{
        paddingHorizontal: 24,
        paddingTop: 20,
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
        fontFamily: 'SpaceGrotesk_700Bold',
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        textAlign: 'center',
      }}>
        Step {currentStepIndex + 1} of {totalSteps}
      </Text>
    </Animated.View>
  );
}