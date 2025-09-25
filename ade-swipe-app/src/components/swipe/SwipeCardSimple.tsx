import React, { useRef, useEffect, useState, createContext, useContext, useImperativeHandle, forwardRef } from 'react';
import { View, PanResponder, Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSwipeFeedbackStore } from '@/state/useSwipeFeedbackStore';

const { width } = Dimensions.get('window');

// Context for blocking swipe gestures in interactive areas
const SwipeBlockContext = createContext<{
  blockSwipe: boolean;
  blockSwipeRef: React.MutableRefObject<boolean>;
  setBlockSwipe: (block: boolean) => void;
}>({
  blockSwipe: false,
  blockSwipeRef: { current: false },
  setBlockSwipe: () => {}
});

export const useSwipeBlock = () => useContext(SwipeBlockContext);

// Component that children can wrap around interactive areas to block swipe gestures
export function SwipeBlocker({ children }: { children: React.ReactNode }) {
  const { blockSwipeRef, setBlockSwipe } = useSwipeBlock();

  // Use capture phase to set ref immediately before parent PanResponder is called
  const touchResponder = PanResponder.create({
    onStartShouldSetPanResponderCapture: () => {
      console.log('SwipeBlocker: Capturing touch, setting ref immediately');
      blockSwipeRef.current = true; // Set ref immediately
      setBlockSwipe(true); // Also update state for consistency
      return false; // Don't capture, let children handle it
    },
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: () => false,
  });

  return (
    <View 
      {...touchResponder.panHandlers}
      onTouchEnd={() => {
        console.log('SwipeBlocker: Touch ended, unblocking swipe');
        blockSwipeRef.current = false;
        setBlockSwipe(false);
      }}
      onTouchCancel={() => {
        console.log('SwipeBlocker: Touch cancelled, unblocking swipe'); 
        blockSwipeRef.current = false;
        setBlockSwipe(false);
      }}
    >
      {children}
    </View>
  );
}

type Props = {
  onLike: () => void;
  onSkip: () => void;
  children: React.ReactNode;
};

export interface SwipeCardRef {
  triggerLike: () => void;
  triggerSkip: () => void;
}

export const SwipeCardSimple = forwardRef<SwipeCardRef, Props>(({ onLike, onSkip, children }, ref) => {
  const pan = useRef(new Animated.ValueXY()).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const isAnimating = useRef(false);
  const [blockSwipe, setBlockSwipe] = useState(false);
  const blockSwipeRef = useRef(false);
  const triggerHighlight = useSwipeFeedbackStore(state => state.triggerHighlight);
  const setPreview = useSwipeFeedbackStore(state => state.setPreview);

  // Update both state and ref when blocking changes
  const updateBlockSwipe = (block: boolean) => {
    console.log('SwipeCardSimple: Setting blockSwipe to', block);
    blockSwipeRef.current = block;
    setBlockSwipe(block);
  };

  // Function to trigger swipe animation programmatically
  const triggerSwipeAnimation = (direction: 'left' | 'right') => {
    if (isAnimating.current) return;

    isAnimating.current = true;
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
  };

  // Expose methods to parent via ref
  useImperativeHandle(ref, () => ({
    triggerLike: () => triggerSwipeAnimation('right'),
    triggerSkip: () => triggerSwipeAnimation('left'),
  }));

  // Reset animation state when component mounts (new card)
  useEffect(() => {
    console.log('SwipeCardSimple mounted, resetting animation state');
    pan.setValue({ x: 0, y: 0 });
    rotation.setValue(0);
    isAnimating.current = false;
    updateBlockSwipe(false);
  }, []);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => {
      // Don't start gesture if currently animating or if swipe is blocked by interactive elements
      // Use ref for immediate blocking without waiting for state updates
      if (isAnimating.current || blockSwipeRef.current) {
        console.log('Pan responder blocked:', { isAnimating: isAnimating.current, blockSwipe: blockSwipeRef.current });
        return false;
      }
      return true;
    },
    onMoveShouldSetPanResponder: () => {
      console.log('onMoveShouldSetPanResponder, isAnimating:', isAnimating.current, 'blockSwipe:', blockSwipeRef.current);
      return !isAnimating.current && !blockSwipeRef.current;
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

      // Preview highlight while dragging
      if (gestureState.dx < -10) {
        setPreview('dislike');
      } else if (gestureState.dx > 10) {
        setPreview('like');
      } else {
        setPreview(null);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (isAnimating.current) return;
      
      pan.flattenOffset();
      // Clear preview when releasing (will be re-set via highlight if swipe completes)
      setPreview(null);
      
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
              try { triggerHighlight('like'); } catch {}
            } else {
              // Trigger global dislike highlight before executing skip callback
              try {
                triggerHighlight('dislike');
              } catch (e) {
                console.warn('Failed to trigger dislike highlight', e);
              }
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
    <SwipeBlockContext.Provider value={{ blockSwipe, blockSwipeRef, setBlockSwipe: updateBlockSwipe }}>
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
    </SwipeBlockContext.Provider>
  );
});
