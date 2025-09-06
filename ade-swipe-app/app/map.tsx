import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { EventMap } from '@/components/maps/EventMap';
import { Event } from '@/utils/types';
import { colors } from '@/theme/tokens';
import { useFeedQuery } from '@/api/hooks';

export default function MapScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch events data
  const { data: feedData, isLoading: feedLoading } = useFeedQuery();

  useEffect(() => {
    if (!feedLoading) {
      if (feedData) {
        // Extract unique events from feed data
        const uniqueEvents = feedData
          .filter(item => item.event)
          .map(item => item.event!)
          .filter((event, index, self) =>
            index === self.findIndex(e => e.id === event.id)
          );

        setEvents(uniqueEvents);
      }
      setIsLoading(false);
    }
  }, [feedData, feedLoading]);

  const handleEventSelected = (event: Event) => {
    console.log('🎪 Event selected:', event.name);
    // Navigate to event details or show event info
    // You can implement navigation here using expo-router
  };

  if (isLoading || feedLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text style={styles.loadingText}>Loading map...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <EventMap
        events={events}
        onEventSelected={handleEventSelected}
        style={styles.map}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg[0],
    padding: 50,
    paddingTop: 100
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg[0],
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.bg[2],
    fontFamily: 'Inter_400Regular',
  },
});
