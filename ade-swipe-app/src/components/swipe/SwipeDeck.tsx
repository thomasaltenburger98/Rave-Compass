import { ReactNode, useCallback, useMemo, useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { View } from 'react-native';
import { SwipeCardSimple, SwipeCardRef } from './SwipeCardSimple';

type Item<T> = T & { key: string };

type Props<T> = {
  items: Item<T>[];
  renderCard: (item: Item<T>, isActive: boolean) => ReactNode;
  onLike: (item: Item<T>) => void;
  onSkip: (item: Item<T>) => void;
  onLoadMore?: () => void;
};

export interface SwipeDeckRef {
  triggerLike: () => void;
  triggerSkip: () => void;
}

export const SwipeDeck = forwardRef<SwipeDeckRef, Props<any>>(({ items, renderCard, onLike, onSkip, onLoadMore }, ref) => {
  const [stack, setStack] = useState(items);
  const swipeCardRef = useRef<SwipeCardRef>(null);

  // Update stack when items change
  useEffect(() => {
    setStack(items);
  }, [items]);

  const handleLike = useCallback(() => {
    try {
      setStack((prev) => {
        console.log('HandleLike: Current stack length:', prev.length);
        const newStack = prev.slice(1);
        if (prev[0]) {
          console.log('Calling onLike for item:', prev[0].key);
          onLike(prev[0]);
        }
        if (newStack.length === 0 && onLoadMore) {
          console.log('Stack empty, triggering load more...');
          onLoadMore();
        }
        return newStack;
      });
    } catch (error) {
      console.error('Error in handleLike:', error);
    }
  }, [onLike, onLoadMore]);

  const handleSkip = useCallback(() => {
    try {
      setStack((prev) => {
        console.log('HandleSkip: Current stack length:', prev.length);
        const newStack = prev.slice(1);
        if (prev[0]) {
          console.log('Calling onSkip for item:', prev[0].key);
          onSkip(prev[0]);
        }
        if (newStack.length === 0 && onLoadMore) {
          console.log('Stack empty, triggering load more...');
          onLoadMore();
        }
        return newStack;
      });
    } catch (error) {
      console.error('Error in handleSkip:', error);
    }
  }, [onSkip, onLoadMore]);

  const [top, second, third] = useMemo(() => {
    console.log('Stack updated, length:', stack.length, 'Top card:', stack[0]?.key);
    return [stack[0], stack[1], stack[2]];
  }, [stack]);

  // Expose methods to parent via ref
  useImperativeHandle(ref, () => ({
    triggerLike: () => swipeCardRef.current?.triggerLike(),
    triggerSkip: () => swipeCardRef.current?.triggerSkip(),
  }));

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      {/* Third card (back) */}
      {third && (
        <View style={{ 
          position: 'absolute', 
          transform: [{ scale: 0.90 }], 
          top: 32,
          opacity: 0.6
        }}>
          {renderCard(third, false)}
        </View>
      )}
      
      {/* Second card (middle) */}
      {second && (
        <View style={{ 
          position: 'absolute', 
          transform: [{ scale: 0.95 }], 
          top: 16,
          opacity: 0.8
        }}>
          {renderCard(second, false)}
        </View>
      )}
      
      {/* Top card (active) */}
      {top && (
        <SwipeCardSimple key={top.key} ref={swipeCardRef} onLike={handleLike} onSkip={handleSkip}>
          {renderCard(top, true)}
        </SwipeCardSimple>
      )}
    </View>
  );
});


