import React, { useRef, useEffect } from 'react';
import { View, PanResponder, Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

type Props = {
  onLike: () => void;
  onSkip: () => void;
  children: React.ReactNode;
};

export function SwipeCardSimple({ onLike, onSkip, children }: Props) {
  const pan = useRef(new Animated.ValueXY()).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const isAnimating = useRef(false);

  // Reset animation state when component mounts (new card)
  useEffect(() => {
    console.log('SwipeCardSimple mounted, resetting animation state');
    pan.setValue({ x: 0, y: 0 });
    rotation.setValue(0);
    isAnimating.current = false;
  }, []);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: (evt) => {
      // Prevent pan gesture on interactive elements
      const target = evt.nativeEvent.target;
      if (target && typeof target === 'object' && 'props' in target) {
        const targetProps = target.props;
        if (targetProps?.testID?.includes('spotify') || 
            targetProps?.testID?.includes('soundcloud') ||
            targetProps?.className?.includes('webview')) {
          return false;
        }
      }
      return !isAnimating.current;
    },
    onMoveShouldSetPanResponder: () => {
      console.log('onMoveShouldSetPanResponder, isAnimating:', isAnimating.current);
      return !isAnimating.current;
    },
    onPanResponderGrant: () => {
      console.log('Pan gesture granted');
      pan.setOffset({
        x: (pan.x as any)._value,
        y: (pan.y as any)._value,
      });
    },
    onPanResponderMove: (_, gestureState) => {
      if (isAnimating.current) return;
      
      pan.setValue({ x: gestureState.dx, y: gestureState.dy });
      rotation.setValue(gestureState.dx / width * 30);
    },
    onPanResponderRelease: (_, gestureState) => {
      if (isAnimating.current) return;
      
      pan.flattenOffset();
      
      const threshold = width * 0.4;
      const velocity = gestureState.vx;
      
      if (Math.abs(gestureState.dx) > threshold || Math.abs(velocity) > 0.5) {
        isAnimating.current = true;
        
        const direction = gestureState.dx > 0 || velocity > 0 ? 'right' : 'left';
        const toValue = direction === 'right' ? width * 1.5 : -width * 1.5;
        
        // Haptics
        try {
          Haptics.impactAsync(
            direction === 'right' 
              ? Haptics.ImpactFeedbackStyle.Medium 
              : Haptics.ImpactFeedbackStyle.Light
          );
        } catch (error) {
          console.warn('Haptics failed:', error);
        }
        
        Animated.parallel([
          Animated.timing(pan.x, {
            toValue,
            duration: 200,
            useNativeDriver: false,
          }),
          Animated.timing(rotation, {
            toValue: direction === 'right' ? 30 : -30,
            duration: 200,
            useNativeDriver: false,
          }),
        ]).start(() => {
          try {
            if (direction === 'right') {
              onLike();
            } else {
              onSkip();
            }
          } catch (error) {
            console.error('Callback error:', error);
          } finally {
            isAnimating.current = false;
          }
        });
      } else {
        // Spring back
        Animated.parallel([
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }),
          Animated.spring(rotation, {
            toValue: 0,
            useNativeDriver: false,
          }),
        ]).start();
      }
    },
  });

  const animatedStyle = {
    transform: [
      { translateX: pan.x },
      { translateY: pan.y },
      {
        rotate: rotation.interpolate({
          inputRange: [-30, 0, 30],
          outputRange: ['-30deg', '0deg', '30deg'],
        }),
      },
    ],
  };

  return (
    <Animated.View
      style={[
        {
          borderRadius: 24,
          overflow: 'hidden',
        },
        animatedStyle,
      ]}
      {...panResponder.panHandlers}
    >
      {children}
    </Animated.View>
  );
}
