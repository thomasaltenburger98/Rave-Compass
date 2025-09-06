import { ReactNode, useCallback, useMemo, useState, useEffect } from 'react';
import { View } from 'react-native';
import { SwipeCard } from './SwipeCard';
import { SwipeCardSimple } from './SwipeCardSimple';

type Item<T> = T & { key: string };

type Props<T> = {
  items: Item<T>[];
  renderCard: (item: Item<T>, isActive: boolean) => ReactNode;
  onLike: (item: Item<T>) => void;
  onSkip: (item: Item<T>) => void;
};

export function SwipeDeck<T extends object>({ items, renderCard, onLike, onSkip }: Props<T>) {
  const [stack, setStack] = useState(items);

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
        return newStack;
      });
    } catch (error) {
      console.error('Error in handleLike:', error);
    }
  }, [onLike]);

  const handleSkip = useCallback(() => {
    try {
      setStack((prev) => {
        console.log('HandleSkip: Current stack length:', prev.length);
        const newStack = prev.slice(1);
        if (prev[0]) {
          console.log('Calling onSkip for item:', prev[0].key);
          onSkip(prev[0]);
        }
        return newStack;
      });
    } catch (error) {
      console.error('Error in handleSkip:', error);
    }
  }, [onSkip]);

  const [top, second, third] = useMemo(() => {
    console.log('Stack updated, length:', stack.length, 'Top card:', stack[0]?.key);
    return [stack[0], stack[1], stack[2]];
  }, [stack]);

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
        <SwipeCardSimple key={top.key} onLike={handleLike} onSkip={handleSkip}>
          {renderCard(top, true)}
        </SwipeCardSimple>
      )}
    </View>
  );
}


