import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Alert, Linking, Platform, Text } from 'react-native';
import {
  NativeAppleMaps,
  NativeAppleMapsRef,
  MarkerData,
  Region,
} from './NativeAppleMaps';
import { NativeGoogleMaps, NativeGoogleMapsRef } from './NativeGoogleMaps';
import { useLocationStore, useCurrentLocation } from '@/state/useLocationStore';
import { Event } from '@/utils/types';
import { colors } from '@/theme/tokens';
import { getFullHeatmapData } from '@/utils/heatmapData';

interface EventMapProps {
  events?: Event[];
  onEventSelected?: (event: Event) => void;
  style?: any;
  mapType?: 'normal' | 'satellite' | 'hybrid';
  showsUserLocation?: boolean;
  showHeatmap?: boolean;
}

// Amsterdam coordinates as default
const AMSTERDAM_COORDINATES = {
  latitude: 52.3676,
  longitude: 4.9041,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

// Sample venue coordinates for Amsterdam events
const VENUE_COORDINATES: Record<string, { latitude: number; longitude: number }> = {
  'Warehouse': { latitude: 52.3676, longitude: 4.9041 },
  'Paradiso': { latitude: 52.3584, longitude: 4.8811 },
  'Melkweg': { latitude: 52.3606, longitude: 4.8847 },
  'TivoliVredenburg': { latitude: 52.0880, longitude: 5.1102 },
  'De School': { latitude: 52.3547, longitude: 4.8339 },
  'Shelter': { latitude: 52.3676, longitude: 4.9041 },
  'Club Up': { latitude: 52.3606, longitude: 4.8847 },
  'Canvas': { latitude: 52.3547, longitude: 4.8339 },
};

export function EventMap({ events = [], onEventSelected, style, mapType = 'normal', showsUserLocation = true, showHeatmap = false }: EventMapProps) {
  const mapRef = useRef<NativeAppleMapsRef | NativeGoogleMapsRef>(null);
  const currentLocation = useCurrentLocation();
  const { initialize: initializeLocation } = useLocationStore();
  const [isMapReady, setIsMapReady] = useState(false);
  const [markers, setMarkers] = useState<MarkerData[]>([]);

  // Initialize location service
  useEffect(() => {
    initializeLocation();
  }, [initializeLocation]);

  // Get initial region based on user location or default to Amsterdam
  const getInitialRegion = useCallback((): Region => {
    if (currentLocation) {
      return {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }
    return AMSTERDAM_COORDINATES;
  }, [currentLocation]);

  // Convert events to markers
  const createEventMarkers = useCallback((eventList: Event[]): MarkerData[] => {
    return eventList
      .filter(event => event.venue && VENUE_COORDINATES[event.venue])
      .map(event => {
        const venueCoords = VENUE_COORDINATES[event.venue!];
        return {
          id: event.id,
          latitude: venueCoords.latitude,
          longitude: venueCoords.longitude,
          title: event.name,
          snippet: `${event.venue} • ${new Date(event.startAt).toLocaleDateString()}`,
        };
      });
  }, []);

  // Update markers when events change
  useEffect(() => {
    if (isMapReady && mapRef.current) {
      const newMarkers = createEventMarkers(events);
      setMarkers(newMarkers);
      
      console.log(`📍 Updating markers: ${newMarkers.length} markers for ${events.length} events`);
      
      // Clear existing markers and add new ones
      mapRef.current.clearMarkers().then(() => {
        newMarkers.forEach(marker => {
          console.log(`📍 Adding marker: ${marker.id} - ${marker.title}`);
          mapRef.current?.addMarker(marker);
        });
      }).catch(error => {
        console.error('❌ Error clearing/adding markers:', error);
      });
    } else {
      console.log(`📍 Map not ready or ref not available. Ready: ${isMapReady}, Ref: ${!!mapRef.current}`);
    }
  }, [events, isMapReady, createEventMarkers]);

  // Center map on user location when available
  useEffect(() => {
    if (isMapReady && currentLocation && mapRef.current) {
      mapRef.current.animateToLocation(
        currentLocation.latitude,
        currentLocation.longitude,
        15
      );
    }
  }, [currentLocation, isMapReady]);

  // Handle heatmap display
  useEffect(() => {
    if (isMapReady && mapRef.current) {
      if (showHeatmap) {
        const heatmapData = getFullHeatmapData();
        mapRef.current.addHeatmap(heatmapData);
        console.log('🔥 Heatmap added to map');
      } else {
        mapRef.current.removeHeatmap();
        console.log('🔥 Heatmap removed from map');
      }
    }
  }, [showHeatmap, isMapReady]);

  const handleMapReady = useCallback(() => {
    console.log('🗺️ Native Apple Maps is ready');
    setIsMapReady(true);
    
    // Enable user location and controls with error handling
    try {
      mapRef.current?.setMyLocationEnabled(true);
      mapRef.current?.setZoomControlsEnabled(true);
      mapRef.current?.setCompassEnabled(true);
      console.log('✅ Map controls enabled successfully');
    } catch (error) {
      console.error('❌ Error enabling map controls:', error);
    }
  }, []);

  const handleMarkerPressed = useCallback((marker: MarkerData) => {
    const event = events.find(e => e.id === marker.id);
    if (event) {
      onEventSelected?.(event);
      
      // Show event details alert
      Alert.alert(
        event.name,
        `${event.venue}\n${new Date(event.startAt).toLocaleString()}`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Get Directions', 
            onPress: () => openDirections(event)
          },
          { 
            text: 'View Details', 
            onPress: () => onEventSelected?.(event)
          }
        ]
      );
    }
  }, [events, onEventSelected]);

  const handleCameraChanged = useCallback((region: Region) => {
    // Optional: Handle camera changes for analytics or other purposes
    console.log('📷 Camera moved to:', region);
  }, []);

  const openDirections = useCallback((event: Event) => {
    if (!event.venue || !VENUE_COORDINATES[event.venue]) {
      Alert.alert('Error', 'Venue location not available');
      return;
    }

    const venueCoords = VENUE_COORDINATES[event.venue];
    const url = Platform.select({
      ios: `maps://?daddr=${venueCoords.latitude},${venueCoords.longitude}`,
      android: `google.navigation:q=${venueCoords.latitude},${venueCoords.longitude}`,
    });

    if (url) {
      Linking.openURL(url).catch(() => {
        // Fallback to web maps
        const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${venueCoords.latitude},${venueCoords.longitude}`;
        Linking.openURL(webUrl);
      });
    }
  }, []);

  return (
    <View style={[styles.container, style]}>
      {Platform.OS === 'ios' ? (
        <NativeAppleMaps
          ref={mapRef}
          style={styles.map}
          initialRegion={getInitialRegion()}
          mapType={mapType}
          showsUserLocation={showsUserLocation}
          showsMyLocationButton
          showsCompass
          showsZoomControls
          onMapReady={handleMapReady}
          onMarkerPressed={handleMarkerPressed}
          onCameraChanged={handleCameraChanged}
        />
      ) : Platform.OS === 'android' ? (
        <NativeGoogleMaps
          ref={mapRef}
          style={styles.map}
          initialRegion={getInitialRegion()}
          mapType={mapType}
          showsUserLocation={showsUserLocation}
          showsMyLocationButton
          showsCompass
          showsZoomControls
          onMapReady={handleMapReady}
          onMarkerPressed={handleMarkerPressed}
          onCameraChanged={handleCameraChanged}
        />
      ) : (
        <View
          style={[
            styles.map,
            {
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: colors.bg[1],
            },
          ]}
        >
          <Text style={{ color: colors.bg[2], fontSize: 16, textAlign: 'center' }}>
            Maps are not supported on this platform.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg[0],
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
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg[0],
    zIndex: 1000,
  },
  loadingText: {
    color: colors.bg[2],
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
});
