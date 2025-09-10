import React, { useEffect, useRef } from 'react';
import { View, Text, Animated } from 'react-native';
import { colors } from '@/theme/tokens';

interface TypingIndicatorProps {
  visible: boolean;
  userName?: string;
}

export function TypingIndicator({ visible, userName = 'Someone' }: TypingIndicatorProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // Fade in
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      // Animate dots
      const animateDots = () => {
        const createDotAnimation = (dot: Animated.Value, delay: number) => {
          return Animated.sequence([
            Animated.delay(delay),
            Animated.timing(dot, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(dot, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]);
        };

        Animated.loop(
          Animated.stagger(200, [
            createDotAnimation(dot1, 0),
            createDotAnimation(dot2, 0),
            createDotAnimation(dot3, 0),
          ])
        ).start();
      };

      animateDots();
    } else {
      // Fade out
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      style={{
        opacity,
        alignSelf: 'flex-start',
        maxWidth: '80%',
        marginVertical: 4,
        marginHorizontal: 16,
      }}
    >
      <View
        style={{
          backgroundColor: colors.bg[1],
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderRadius: 16,
          borderBottomLeftRadius: 4,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Text style={{ color: colors.text.dim, fontSize: 14, marginRight: 8 }}>
          {userName} is typing
        </Text>
        
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Animated.View
            style={{
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.text.dim,
              marginHorizontal: 1,
              opacity: dot1,
            }}
          />
          <Animated.View
            style={{
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.text.dim,
              marginHorizontal: 1,
              opacity: dot2,
            }}
          />
          <Animated.View
            style={{
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.text.dim,
              marginHorizontal: 1,
              opacity: dot3,
            }}
          />
        </View>
      </View>
    </Animated.View>
  );
}