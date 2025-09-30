import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface EventCountBadgeProps {
  eventCount: number;
  show?: boolean;
}

export interface EventCountBadgeRef {
  setVisibility: (visible: boolean) => void;
}

export const EventCountBadge = forwardRef<EventCountBadgeRef, EventCountBadgeProps>(
  ({ eventCount, show = true }, ref) => {
    const [isVisible, setIsVisible] = useState(show);

    useImperativeHandle(ref, () => ({
      setVisibility: (visible: boolean) => {
        setIsVisible(visible);
      },
    }));

    if (!isVisible) return null;

    return (
      <View style={styles.eventCountBadge}>
        <Text style={styles.eventCountText}>
          {eventCount > 0
            ? `${eventCount} Event${eventCount !== 1 ? 's' : ''}`
            : 'Heute leider keine Events'}
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  eventCountBadge: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    zIndex: 1000,
  },
  eventCountText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
  },
});
