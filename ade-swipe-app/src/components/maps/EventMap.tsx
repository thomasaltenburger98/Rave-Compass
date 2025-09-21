import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Alert, Linking, Platform, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeAppleMaps, NativeAppleMapsRef, MarkerData, Region } from './NativeAppleMaps';
import { useLocationStore, useCurrentLocation } from '@/state/useLocationStore';
import { Event } from '@/utils/types';
import { colors } from '@/theme/tokens';
import { getFullHeatmapData } from '@/utils/heatmapData';
import { formatDate } from '@/utils/format';

interface EventMapProps {
  events?: Event[];
  onEventSelected?: (event: Event) => void;
  style?: any;
  mapType?: 'normal' | 'satellite' | 'hybrid';
  showsUserLocation?: boolean;
  showHeatmap?: boolean;
  onCenterUserLocation?: () => void;
}

// Amsterdam coordinates as default
const AMSTERDAM_COORDINATES = {
  latitude: 52.3676,
  longitude: 4.9041,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};


export function EventMap({ events = [], onEventSelected, style, mapType = 'normal', showsUserLocation = true, showHeatmap = false }: EventMapProps) {
  const mapRef = useRef<NativeAppleMapsRef>(null);
  const currentLocation = useCurrentLocation();
  const { initialize: initializeLocation } = useLocationStore();
  const [isMapReady, setIsMapReady] = useState(false);
  const [markers, setMarkers] = useState<MarkerData[]>([]);

  // Initialize location service
  /* useEffect(() => {
    initializeLocation();
  }, [initializeLocation]); */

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
      .filter(event => event.venue && event.latitude && event.longitude)
      .map(event => {
        return {
          id: `${event.id}-${event.startAt}`,
          latitude: event.latitude!,
          longitude: event.longitude!,
          title: event.name,
          snippet: `${event.venue} • ${formatDate(event.startAt, 'en-GB')}`,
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
    let cancelled = false;
    if (isMapReady && mapRef.current) {
      if (showHeatmap) {
        getFullHeatmapData().then((heatmapData) => {
          if (!cancelled) {
            mapRef.current?.addHeatmap(heatmapData);
            console.log('🔥 Heatmap added to map');
          }
        }).catch((error) => {
          console.error('Failed to load heatmap', error);
        });
      } else {
        mapRef.current.removeHeatmap();
        console.log('🔥 Heatmap removed from map');
      }
    }
    return () => { cancelled = true; };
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
    if (!event.latitude || !event.longitude) {
      Alert.alert('Error', 'Venue location not available');
      return;
    }

    const url = Platform.select({
      ios: `maps://?daddr=${event.latitude},${event.longitude}`,
      android: `google.navigation:q=${event.latitude},${event.longitude}`,
    });

    if (url) {
      Linking.openURL(url).catch(() => {
        // Fallback to web maps
        const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${event.latitude},${event.longitude}`;
        Linking.openURL(webUrl);
      });
    }
  }, []);

  const handleCenterOnUserLocation = useCallback(() => {
    debugger;
    console.log('[handleCenterOnUserLocation] Centering map on user location', currentLocation);
    if (currentLocation && mapRef.current) {
      console.log('🎯 Centering map on user location:', currentLocation);
      mapRef.current.animateToLocation(
        currentLocation.latitude,
        currentLocation.longitude,
        15
      );
    } else if (!currentLocation) {
      console.log('⚠️ No current location available');
      // Optionally show an alert or toast to the user
    }
  }, [currentLocation]);

  return (
    <View style={[styles.container, style]}>
      {Platform.OS === 'ios' ? (
        <NativeAppleMaps
          ref={mapRef}
          style={styles.map}
          initialRegion={getInitialRegion()}
          mapType={mapType}
          showsUserLocation={showsUserLocation}
          showsMyLocationButton={false}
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
            { justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg[1] },
          ]}
        >
          <Text style={{ color: colors.bg[2], fontSize: 16, textAlign: 'center' }}>
            Maps are currently only available on iOS.{'\n'}
            Android support coming soon!
          </Text>
        </View>
      )}
      
      {/* Location Button - Top Right */}
      <TouchableOpacity
          style={[styles.locationButton]}
          onPress={handleCenterOnUserLocation}
        >
          <Ionicons 
            name="locate" 
            size={20} 
            color={currentLocation ? 'white' : 'rgba(255,255,255,0.7)'} 
          />
        </TouchableOpacity>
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
  locationButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 44,
    height: 44,
    backgroundColor: colors.glass['bg-opacity-25'],
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.glass['border-opacity-50'],
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 4,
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
