import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SWIPE_COUNT_KEY = 'userSwipeCount';

export function useSwipeData() {
  const [hasSwipedBefore, setHasSwipedBefore] = useState<boolean | null>(null); // null = loading
  const [totalSwipeCount, setTotalSwipeCount] = useState(0);

  useEffect(() => {
    const loadSwipeData = async () => {
      try {
        const swipeCountStr = await AsyncStorage.getItem(SWIPE_COUNT_KEY);
        const count = swipeCountStr ? parseInt(swipeCountStr, 10) : 0;
        setTotalSwipeCount(count);
        setHasSwipedBefore(count > 0);
      } catch (error) {
        console.warn('Failed to load swipe data:', error);
        setHasSwipedBefore(false);
        setTotalSwipeCount(0);
      }
    };

    loadSwipeData();
  }, []);

  const incrementSwipeCount = async () => {
    try {
      const newCount = totalSwipeCount + 1;
      await AsyncStorage.setItem(SWIPE_COUNT_KEY, newCount.toString());
      setTotalSwipeCount(newCount);
      setHasSwipedBefore(true);
    } catch (error) {
      console.warn('Failed to update swipe count:', error);
    }
  };

  const resetSwipeData = async () => {
    try {
      await AsyncStorage.removeItem(SWIPE_COUNT_KEY);
      setTotalSwipeCount(0);
      setHasSwipedBefore(false);
    } catch (error) {
      console.warn('Failed to reset swipe data:', error);
    }
  };

  return {
    hasSwipedBefore, // boolean | null (null = loading)
    totalSwipeCount,
    incrementSwipeCount,
    resetSwipeData,
    isLoading: hasSwipedBefore === null
  };
}