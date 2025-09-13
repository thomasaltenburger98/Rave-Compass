import { useState, useEffect, useRef } from 'react';
import { View, Dimensions } from 'react-native';

type LazyLoadOptions = {
  threshold?: number; // Percentage of element that needs to be visible (0-1)
  rootMargin?: number; // Additional margin in pixels
  triggerOnce?: boolean; // Only trigger once when becoming visible
  initialDelay?: number; // Delay before starting to check visibility
  checkInterval?: number; // How often to check visibility in ms
};

type LazyLoadResult = {
  isVisible: boolean;
  hasBeenVisible: boolean;
  ref: React.RefObject<View>;
  reset: () => void;
};

/**
 * Custom hook for lazy loading in React Native
 * Since React Native doesn't have Intersection Observer, we use a different approach
 * This is a simplified version that tracks visibility state
 */
export function useLazyLoading(options: LazyLoadOptions = {}): LazyLoadResult {
  const {
    threshold = 0.1,
    rootMargin = 0,
    triggerOnce = false,
    initialDelay = 0,
    checkInterval = 100
  } = options;

  const [isVisible, setIsVisible] = useState(false);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const viewRef = useRef<View>(null);
  const checkTimeoutRef = useRef<NodeJS.Timeout>();
  const measureTimeoutRef = useRef<NodeJS.Timeout>();

  const measureVisibility = () => {
    if (!viewRef.current) return;

    viewRef.current.measure((x, y, width, height, pageX, pageY) => {
      const screenHeight = Dimensions.get('window').height;
      const screenWidth = Dimensions.get('window').width;
      
      // Calculate visibility
      const elementTop = pageY;
      const elementBottom = pageY + height;
      const elementLeft = pageX;
      const elementRight = pageX + width;
      
      // Check if element is in viewport with threshold and margin
      const verticallyVisible = (
        elementBottom >= -rootMargin && 
        elementTop <= screenHeight + rootMargin
      );
      
      const horizontallyVisible = (
        elementRight >= -rootMargin && 
        elementLeft <= screenWidth + rootMargin
      );
      
      const isCurrentlyVisible = verticallyVisible && horizontallyVisible;
      
      // Apply threshold - element must be at least threshold% visible
      let finalVisibility = isCurrentlyVisible;
      if (isCurrentlyVisible && threshold > 0) {
        const visibleHeight = Math.min(elementBottom, screenHeight) - Math.max(elementTop, 0);
        const visibleWidth = Math.min(elementRight, screenWidth) - Math.max(elementLeft, 0);
        const visibleArea = Math.max(0, visibleHeight) * Math.max(0, visibleWidth);
        const totalArea = height * width;
        const visibilityRatio = totalArea > 0 ? visibleArea / totalArea : 0;
        
        finalVisibility = visibilityRatio >= threshold;
      }

      // Update state
      if (finalVisibility && !isVisible) {
        setIsVisible(true);
        if (!hasBeenVisible) {
          setHasBeenVisible(true);
        }
      } else if (!finalVisibility && isVisible && !triggerOnce) {
        setIsVisible(false);
      }
    });
  };

  const startVisibilityCheck = () => {
    const checkVisibility = () => {
      measureVisibility();
      
      if (!triggerOnce || !hasBeenVisible) {
        checkTimeoutRef.current = setTimeout(checkVisibility, checkInterval);
      }
    };

    // Start checking after initial delay
    measureTimeoutRef.current = setTimeout(checkVisibility, initialDelay);
  };

  const stopVisibilityCheck = () => {
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
      checkTimeoutRef.current = undefined;
    }
    if (measureTimeoutRef.current) {
      clearTimeout(measureTimeoutRef.current);
      measureTimeoutRef.current = undefined;
    }
  };

  const reset = () => {
    setIsVisible(false);
    setHasBeenVisible(false);
    stopVisibilityCheck();
    startVisibilityCheck();
  };

  useEffect(() => {
    startVisibilityCheck();

    return () => {
      stopVisibilityCheck();
    };
  }, [threshold, rootMargin, triggerOnce, initialDelay, checkInterval]);

  // Stop checking if triggerOnce is true and element has been visible
  useEffect(() => {
    if (triggerOnce && hasBeenVisible) {
      stopVisibilityCheck();
    }
  }, [triggerOnce, hasBeenVisible]);

  return {
    isVisible: triggerOnce ? hasBeenVisible : isVisible,
    hasBeenVisible,
    ref: viewRef,
    reset
  };
}

/**
 * Simplified hook for common lazy loading scenarios
 */
export function useSimpleLazyLoading(triggerOnce = true): LazyLoadResult {
  return useLazyLoading({
    threshold: 0.1,
    rootMargin: 50,
    triggerOnce,
    initialDelay: 100,
    checkInterval: 200
  });
}

/**
 * Hook for aggressive lazy loading (loads before fully visible)
 */
export function useAggressiveLazyLoading(): LazyLoadResult {
  return useLazyLoading({
    threshold: 0,
    rootMargin: 200, // Load when within 200px of viewport
    triggerOnce: true,
    initialDelay: 0,
    checkInterval: 150
  });
}

/**
 * Hook for conservative lazy loading (only loads when mostly visible)
 */
export function useConservativeLazyLoading(): LazyLoadResult {
  return useLazyLoading({
    threshold: 0.5, // Must be 50% visible
    rootMargin: 0,
    triggerOnce: true,
    initialDelay: 200,
    checkInterval: 300
  });
}