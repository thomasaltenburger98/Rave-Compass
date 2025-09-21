import React, { memo } from 'react';
import { Text, Pressable, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors } from '@/theme/tokens';

interface BadgeProps {
  label: string;
  active: boolean;
  onPress: () => void;
  testID?: string;
  style?: ViewStyle;
  accentColor?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const Badge = memo(({
  label,
  active,
  onPress,
  testID,
  style,
  accentColor = colors.accent.techno
}: BadgeProps) => {
  const animatedStyle = useAnimatedStyle(() => {
    const scale = withSpring(active ? 1.05 : 1, {
      damping: 15,
      stiffness: 300,
    });

    const backgroundColor = interpolateColor(
      active ? 1 : 0,
      [0, 1],
      [colors.glass.bg, accentColor + '20']
    );

    const borderColor = interpolateColor(
      active ? 1 : 0,
      [0, 1],
      [colors.glass.border, accentColor + '60']
    );

    return {
      transform: [{ scale }],
      backgroundColor,
      borderColor,
    };
  });

  const textAnimatedStyle = useAnimatedStyle(() => {
    const textColor = interpolateColor(
      active ? 1 : 0,
      [0, 1],
      ['rgba(255,255,255,0.7)', accentColor]
    );

    return {
      color: textColor,
    };
  });

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <AnimatedPressable
      testID={testID}
      onPress={handlePress}
      style={[
        {
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderRadius: 20,
          borderWidth: 1,
          margin: 4,
          minWidth: 80,
          alignItems: 'center',
          justifyContent: 'center',
        },
        animatedStyle,
        style,
      ]}
    >
      <Animated.Text
        style={[
          {
            fontSize: 12,
            fontFamily: 'Inter_500Medium',
            textAlign: 'center',
            numberOfLines: 1,
            ellipsizeMode: 'tail',
          },
          textAnimatedStyle,
        ]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {label}
      </Animated.Text>
    </AnimatedPressable>
  );
});

Badge.displayName = 'Badge';