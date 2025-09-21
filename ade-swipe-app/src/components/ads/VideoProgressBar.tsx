import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { colors } from '@/theme/tokens';

interface VideoProgressBarProps {
  progress: number; // 0-1
  isPlaying: boolean;
  duration?: number;
  showTimeRemaining?: boolean;
  timeRemaining?: number;
}

export default function VideoProgressBar({
  progress,
  isPlaying,
  duration = 12,
  showTimeRemaining = true,
  timeRemaining,
}: VideoProgressBarProps) {
  const progressValue = useSharedValue(0);
  const glowOpacity = useSharedValue(0);

  useEffect(() => {
    progressValue.value = withTiming(Math.max(0, Math.min(1, progress)), {
      duration: 200,
    });
  }, [progress, progressValue]);

  useEffect(() => {
    glowOpacity.value = withSpring(isPlaying ? 1 : 0.3, {
      damping: 15,
      stiffness: 100,
    });
  }, [isPlaying, glowOpacity]);

  const progressBarStyle = useAnimatedStyle(() => {
    return {
      width: `${progressValue.value * 100}%`,
      opacity: glowOpacity.value,
    };
  });

  const glowStyle = useAnimatedStyle(() => {
    const scale = interpolate(glowOpacity.value, [0, 1], [1, 1.05]);
    return {
      transform: [{ scale }],
      opacity: glowOpacity.value * 0.6,
    };
  });

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={{ marginTop: 16, paddingHorizontal: 16 }}>
      {/* Progress Bar Container */}
      <View style={{ position: 'relative' }}>
        {/* Background Track */}
        <View
          style={{
            height: 4,
            backgroundColor: 'rgba(255,255,255,0.2)',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          {/* Glow Effect */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                height: '100%',
                backgroundColor: colors.accent.techno,
                borderRadius: 2,
                shadowColor: colors.accent.techno,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.8,
                shadowRadius: 4,
                elevation: 8,
              },
              glowStyle,
              progressBarStyle,
            ]}
          />

          {/* Main Progress Bar */}
          <Animated.View
            style={[
              {
                height: '100%',
                backgroundColor: colors.accent.techno,
                borderRadius: 2,
              },
              progressBarStyle,
            ]}
          />
        </View>

        {/* Progress Indicator Dot */}
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: -2,
              width: 8,
              height: 8,
              backgroundColor: colors.accent.techno,
              borderRadius: 4,
              shadowColor: colors.accent.techno,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.8,
              shadowRadius: 3,
              elevation: 5,
              left: `${progress * 100}%`,
              marginLeft: -4,
            },
            glowStyle,
          ]}
        />
      </View>

      {/* Time Information */}
      {showTimeRemaining && timeRemaining !== undefined && (
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 8,
        }}>
          <Text style={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: 12,
            fontFamily: 'SpaceGrotesk_400Regular',
          }}>
            {Math.round(progress * 100)}%
          </Text>

          {timeRemaining > 0 && (
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_400Regular',
            }}>
              {formatTime(timeRemaining)} remaining
            </Text>
          )}
        </View>
      )}

      {/* Status Text */}
      <Text style={{
        color: 'rgba(255,255,255,0.6)',
        fontSize: 11,
        fontFamily: 'SpaceGrotesk_400Regular',
        textAlign: 'center',
        marginTop: 8,
      }}>
        {isPlaying ? 'Loading your personalized recommendations...' : 'Preparing content...'}
      </Text>
    </View>
  );
}