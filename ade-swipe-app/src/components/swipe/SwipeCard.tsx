import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { ReactNode, useRef } from 'react';

type Props = {
  onLike: () => void;
  onSkip: () => void;
  children: ReactNode;
  accentColor?: string;
};

// deprecated
export function SwipeCard({ onLike, onSkip, children }: Props) {
  const x = useSharedValue(0);
  const rot = useSharedValue(0);
  const isAnimating = useRef(false);

  const triggerHaptics = (dir: 'like' | 'skip') => {
    try {
      Haptics.impactAsync(dir === 'like' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      console.warn('Haptics not available:', error);
    }
  };

  const executeCallback = (dir: 'like' | 'skip') => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    
    try {
      if (dir === 'like') {
        onLike();
      } else {
        onSkip();
      }
    } catch (error) {
      console.error('Error executing swipe callback:', error);
    } finally {
      isAnimating.current = false;
    }
  };

  const fling = (dir: 'like' | 'skip') => {
    triggerHaptics(dir);
    
    x.value = withSpring(
      dir === 'like' ? 800 : -800, 
      { stiffness: 160, damping: 18 }, 
      (finished) => {
        if (finished) {
          runOnJS(executeCallback)(dir);
        }
      }
    );
  };

  const pan = Gesture.Pan()
    .onChange((e) => {
      if (isAnimating.current) return;
      x.value += e.changeX;
      rot.value = x.value / 40;
    })
    .onEnd((e) => {
      if (isAnimating.current) return;
      
      const velocity = e.velocityX;
      const shouldSwipe = Math.abs(x.value) > 140 || Math.abs(velocity) > 500;
      
      if (shouldSwipe) {
        const direction = x.value > 0 || velocity > 0 ? 'like' : 'skip';
        fling(direction);
      } else {
        // Spring back to center
        x.value = withSpring(0, { damping: 15, stiffness: 180 });
        rot.value = withSpring(0, { damping: 15, stiffness: 180 });
      }
    });

  const style = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: x.value },
        { rotateZ: `${rot.value}deg` },
        { scale: Math.max(0.8, 1 - Math.min(Math.abs(x.value) / 2000, 0.06)) },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ borderRadius: 24, overflow: 'hidden' }, style]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

export const SWIPE_THRESHOLD = 140;
export function computeSwipeDecision(x: number): 'like' | 'skip' | null {
  if (x > SWIPE_THRESHOLD) return 'like';
  if (x < -SWIPE_THRESHOLD) return 'skip';
  return null;
}


