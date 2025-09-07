import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { EventMap } from '@/components/maps/EventMap';
import { Event } from '@/utils/types';
import { colors } from '@/theme/tokens';
import { useEventsSearchQuery } from '@/api/hooks';
import { useFilterStore } from '@/state/useFilterStore';

export default function MapScreen() {
  const [mapType, setMapType] = useState<'normal' | 'satellite' | 'hybrid'>('normal');
  const [showUserLocation, setShowUserLocation] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);

  // Use shared filter store
  const {
    searchQuery,
    selectedGenres,
    selectedVibes,
    distanceFilter,
    personalizedEvents,
  } = useFilterStore();

  // Fetch events using the same query as Discover page
  const { data: searchData, isLoading, error } = useEventsSearchQuery({
    q: searchQuery || undefined,
    genres: selectedGenres,
    vibes: selectedVibes,
    take: 20, // Get more events for map view
    skip: 0,
  });

  console.log('--------------------------------');
  console.log('MapScreen: useEventsSearchQuery called with params:', {
    q: searchQuery || undefined,
    genres: selectedGenres,
    vibes: selectedVibes,
    take: 20,
    skip: 0,
  });
  console.log('MapScreen: isLoading:', isLoading, 'data:', searchData);
  console.log('--------------------------------');

  const events = searchData?.events || [];


  const handleEventSelected = (event: Event) => {
    console.log('🎪 Event selected:', event.name);
    // Navigate to event details or show event info
    // You can implement navigation here using expo-router
  };

  const toggleMapType = () => {
    const types: ('normal' | 'satellite' | 'hybrid')[] = ['normal', 'satellite', 'hybrid'];
    const currentIndex = types.indexOf(mapType);
    const nextIndex = (currentIndex + 1) % types.length;
    setMapType(types[nextIndex]);
  };

  const toggleUserLocation = () => {
    setShowUserLocation(!showUserLocation);
  };

  const toggleHeatmap = () => {
    setShowHeatmap(!showHeatmap);
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent.techno} />
          <Text style={styles.loadingText}>Karte wird geladen...</Text>
        </View>
        <StatusBar style="light" />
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
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Karte</Text>
        
        <TouchableOpacity 
          style={styles.settingsButton}
          onPress={() => {
            // Add settings functionality here
          }}
        >
          <Ionicons name="settings-outline" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Map Controls */}
      <View style={styles.mapControls}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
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
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, showUserLocation && styles.controlButtonActive]}
            onPress={toggleUserLocation}
          >
            <Ionicons 
              name="location" 
              size={16} 
              color={showUserLocation ? 'white' : 'rgba(255,255,255,0.7)'} 
            />
            <Text style={[styles.controlButtonText, showUserLocation && styles.controlButtonTextActive]}>
              Meine Position
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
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
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => {
              // Add filter functionality here
            }}
          >
            <Ionicons name="filter" size={16} color="rgba(255,255,255,0.7)" />
            <Text style={styles.controlButtonText}>Filter</Text>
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
        />
      </View>

      {/* Event Count Badge */}
      {events.length > 0 && (
        <View style={styles.eventCountBadge}>
          <Text style={styles.eventCountText}>
            {events.length} Event{events.length !== 1 ? 's' : ''} in der Nähe
          </Text>
        </View>
      )}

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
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
