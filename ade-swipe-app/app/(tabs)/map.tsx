import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
const isAndroid = Platform.OS === 'android';
const EventMap = !isAndroid ? require('@/components/maps/EventMap').EventMap : null;
import { Event } from '@/utils/types';
import { colors } from '@/theme/tokens';
import { useEventsSearchQuery } from '@/api/hooks';
import { useFilterStore } from '@/state/useFilterStore';
import { useLikesStore } from '@/state/useLikesStore';
import { EventCountBadge, EventCountBadgeRef } from 'app/components/EventCountBadge';

export default function MapScreen() {
  const [mapType, setMapType] = useState<'normal' | 'satellite' | 'hybrid'>('normal');
  const [showUserLocation, setShowUserLocation] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showEventCountBadge, setShowEventCountBadge] = useState(true);
  const [showMyEvents, setShowMyEvents] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const eventCountBadgeRef = useRef<EventCountBadgeRef>(null);

  // Use filter store and fetch events with date filtering
  const { dateFilter, setDateFilter, selectedGenres, selectedVibes, sortBy, personalizedEvents } = useFilterStore();
  
  // Get liked events
  const { getLikedEvents } = useLikesStore();

  // Get today's date in ISO format
  const today = new Date().toISOString().split('T')[0];

  // Always fetch events fresh from API
  const { data: searchData, isLoading, error, refetch } = useEventsSearchQuery({
    genres: selectedGenres,
    vibes: selectedVibes,
    sortBy,
    personalized: personalizedEvents,
    from: dateFilter === 'today' ? today : undefined,
    to: dateFilter === 'today' ? today : undefined,
    take: 1000 // Get more events for map display
  });

  // Explicitly refetch when date filter changes
  /*useEffect(() => {
    refetch();
  }, [dateFilter, refetch]);*/

  // Show liked events or search results based on toggle
  // When both filters active (e.g., "Today" + "My Events"), use AND logic
  const apiEvents = searchData?.events || [];
  const likedEvents = getLikedEvents();
  const events = showMyEvents
    ? likedEvents.filter(event => apiEvents.some(e => e.id === event.id))
    : apiEvents;
  //const events = showMyEvents ? likedEvents : apiEvents;


  const handleEventSelected = (event: Event | null) => {
    console.log('🎪 Event selected:', event?.name);
    if (event) {
      //setShowUserLocation(false);
    } else {
      //setShowUserLocation(true);
    }
    // Navigate to event details or show event info
    // You can implement navigation here using expo-router
  };

  const toggleMapType = () => {
    const types: ('normal' | 'satellite' | 'hybrid')[] = ['normal', 'satellite', 'hybrid'];
    const currentIndex = types.indexOf(mapType);
    const nextIndex = (currentIndex + 1) % types.length;
    setMapType(types[nextIndex]);
  };

  const toggleHeatmap = () => {
    setShowHeatmap(!showHeatmap);
  };

  const toggleTodayFilter = () => {
    setDateFilter(dateFilter === 'today' ? null : 'today');
  };

  const toggleMyEvents = () => {
    setShowMyEvents(!showMyEvents);
  };

  // Handle loading overlay with delay to prevent flicker
  useEffect(() => {
    if (isLoading) {
      setShowOverlay(true);
    } else {
      // Keep overlay visible slightly longer while markers update
      // This prevents the visual flicker when markers are cleared
      const timeout = setTimeout(() => setShowOverlay(false), 150);
      return () => clearTimeout(timeout);
    }
  }, [isLoading]);

  if (isAndroid) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Map</Text>
        </View>

        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ textAlign: 'center' }}>The map will be released soon for Android</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Map</Text>
      </View>

      {/* Map Controls */}
        <View style={styles.mapControls}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {/* <TouchableOpacity
              style={[styles.controlButton, mapType !== 'normal' && styles.controlButtonActive]}
              onPress={toggleMapType}
            >
              <Ionicons
                name={mapType === 'normal' ? 'map' : mapType === 'satellite' ? 'globe' : 'layers'}
                size={16}
                color={mapType !== 'normal' ? 'white' : 'rgba(255,255,255,0.7)'}
              />
              <Text style={[styles.controlButtonText, mapType !== 'normal' && styles.controlButtonTextActive]}>
                {mapType === 'normal' ? 'Standard' : mapType === 'satellite' ? 'Satellit' : 'Hybrid'}
              </Text>
            </TouchableOpacity> */}

            {/* <TouchableOpacity
              style={[styles.controlButton, showHeatmap && styles.controlButtonActive]}
              onPress={toggleHeatmap}
            >
              <Ionicons
                name="flame"
                size={16}
                color={showHeatmap ? 'white' : 'rgba(255,255,255,0.7)'}
              />
              <Text style={[styles.controlButtonText, showHeatmap && styles.controlButtonTextActive]}>
                Heatmap
              </Text>
            </TouchableOpacity> */}

            <TouchableOpacity
              style={[styles.controlButton, dateFilter === 'today' && styles.controlButtonActive]}
              onPress={toggleTodayFilter}
            >
              <Ionicons
                name="today"
                size={16}
                color={dateFilter === 'today' ? 'white' : 'rgba(255,255,255,0.7)'}
              />
              <Text style={[styles.controlButtonText, dateFilter === 'today' && styles.controlButtonTextActive]}>
                Today
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.controlButton, showMyEvents && styles.controlButtonActive]}
              onPress={toggleMyEvents}
            >
              <Ionicons
                name="heart"
                size={16}
                color={showMyEvents ? 'white' : 'rgba(255,255,255,0.7)'}
              />
              <Text style={[styles.controlButtonText, showMyEvents && styles.controlButtonTextActive]}>
                My Events
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <EventMap
          events={events}
          onEventSelected={handleEventSelected}
          style={styles.map}
          mapType={mapType}
          showsUserLocation={showUserLocation}
          showHeatmap={showHeatmap}
          eventCountBadgeRef={eventCountBadgeRef}
        />
        
        {/* Loading Overlay - appears over map during filter updates */}
        {/* Delayed hide to prevent flicker when clearing markers */}
        {showOverlay && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.accent.techno} />
            <Text style={styles.loadingText}>Updating events...</Text>
          </View>
        )}
      </View>

      {/* Event Count Badge */}
      <EventCountBadge ref={eventCountBadgeRef} eventCount={events.length} show={showEventCountBadge} />

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg[0]
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
    zIndex: 1000,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 32,
    fontFamily: 'SpaceGrotesk_700Bold',
    textAlign: 'center',
    flex: 1,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapControls: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    zIndex: 1000,
  },
  controlButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  controlButtonActive: {
    backgroundColor: colors.accent.techno,
    borderColor: colors.accent.techno,
  },
  controlButtonText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginLeft: 6,
  },
  controlButtonTextActive: {
    color: 'white',
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 24,
    marginBottom: 24,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    fontFamily: 'Inter_400Regular',
  },
  filterSummary: {
    paddingHorizontal: 24,
    paddingBottom: 12,
    zIndex: 1000,
  },
  filterChip: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  filterChipText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
});
