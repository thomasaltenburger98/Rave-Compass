import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Linking, Platform, Text, TouchableOpacity, Animated, Easing, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { NativeAppleMaps, NativeAppleMapsRef, MarkerData, Region } from './NativeAppleMaps';
import { useLocationStore, useCurrentLocation } from '@/state/useLocationStore';
import { colors } from '@/theme/tokens';
//import { getFullHeatmapData } from '@/utils/heatmapData';
import { formatDate, formatTime } from '@/utils/format';
import type { Event } from '@/utils/types';
import type { EventMapProps } from './EventMap.types';

// Amsterdam coordinates as default
const AMSTERDAM_COORDINATES = {
  latitude: 52.3676,
  longitude: 4.9041,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};


export function EventMap({ events = [], onEventSelected, style, mapType = 'normal', showsUserLocation = true, showHeatmap = false, onCenterUserLocation, eventCountBadgeRef }: EventMapProps) {
  const router = useRouter();
  const mapRef = useRef<NativeAppleMapsRef>(null);
  const currentLocation = useCurrentLocation();
  const initializeLocation = useLocationStore(state => state.initialize);
  const isLocationInitialized = useLocationStore(state => state.isInitialized);
  const [isMapReady, setIsMapReady] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<Event[]>([]);
  const bottomPanelAnimation = useRef(new Animated.Value(0)).current;
  const hasInitiallyPositionedMap = useRef(false);
  
  // Calculate initial region ONCE and memoize it - never recalculate
  const initialRegion = useRef<Region | null>(null);

  // Initialize location service once on mount
  /* useEffect(() => {
    if (isLocationInitialized) {
      return;
    }

    let cancelled = false;

    const runInitialization = async () => {
      try {
        const initialized = await initializeLocation();
        if (!initialized && !cancelled) {
          console.warn('[EventMap] Location initialization was not completed');
        }
      } catch (error) {
        if (!cancelled) {
          console.error('[EventMap] Failed to initialize location services', error);
        }
      }
    };

    runInitialization();

    return () => {
      cancelled = true;
    };
  }, [initializeLocation, isLocationInitialized]); */

  // Calculate region that fits all event locations
  const calculateEventRegion = useCallback((): Region | null => {
    console.log('[EventMap] Calculating event region for', events.length, 'events');
    if (events.length === 0) {
      // Don't return a default region - let the map stay where it is
      return null;
    }

    const validCoords = events
      .map(event => ({
        latitude: typeof event.latitude === 'string' ? Number.parseFloat(event.latitude) : event.latitude,
        longitude: typeof event.longitude === 'string' ? Number.parseFloat(event.longitude) : event.longitude,
      }))
      .filter((coord): coord is { latitude: number; longitude: number } =>
        typeof coord.latitude === 'number' && !Number.isNaN(coord.latitude) &&
        typeof coord.longitude === 'number' && !Number.isNaN(coord.longitude)
      );

    if (validCoords.length === 0) {
      // No valid coordinates - don't change map position
      return null;
    }

    const latitudes = validCoords.map(c => c.latitude);
    const longitudes = validCoords.map(c => c.longitude);

    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLng = Math.min(...longitudes);
    const maxLng = Math.max(...longitudes);

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    const latDelta = Math.max((maxLat - minLat) * 1.3, 0.02); // Add 30% padding
    const lngDelta = Math.max((maxLng - minLng) * 1.3, 0.02); // Add 30% padding

    return {
      latitude: centerLat,
      longitude: centerLng,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  }, [events]);

  // Get initial region based on user location or events
  // This function is used ONLY to set the ref once, never called again
  const getInitialRegion = useCallback((): Region => {
    console.log('[EventMap] Determining initial region for map');
    console.log(initialRegion.current);
    // If already calculated, return the cached value
    if (initialRegion.current) {
      return initialRegion.current;
    }

    // Calculate only once
    const eventRegion = calculateEventRegion();
    console.log('[EventMap] Calculated event region:', eventRegion);
    if (eventRegion) {
      initialRegion.current = eventRegion;
      return eventRegion;
    }

    // If no events, try to use user location
    if (currentLocation) {
      const region = {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      initialRegion.current = region;
      return region;
    }

    // Last resort: use Amsterdam as default
    initialRegion.current = AMSTERDAM_COORDINATES;
    return AMSTERDAM_COORDINATES;
  }, [calculateEventRegion, currentLocation]);

  // Convert events to markers, grouping by exact coordinates
  const createEventMarkers = useCallback((eventList: Event[]): MarkerData[] => {
    // Group events by location
    const locationGroups = new Map<string, Event[]>();

    eventList.forEach(event => {
      const latitudeValue =
        typeof event.latitude === 'string' ? Number.parseFloat(event.latitude) : event.latitude;
      const longitudeValue =
        typeof event.longitude === 'string' ? Number.parseFloat(event.longitude) : event.longitude;

      if (
        typeof latitudeValue !== 'number' ||
        Number.isNaN(latitudeValue) ||
        typeof longitudeValue !== 'number' ||
        Number.isNaN(longitudeValue)
      ) {
        return;
      }

      const locationKey = `${latitudeValue.toFixed(6)},${longitudeValue.toFixed(6)}`;
      const existing = locationGroups.get(locationKey) || [];
      locationGroups.set(locationKey, [...existing, event]);
    });

    // Create markers from grouped events
    const markers: MarkerData[] = [];
    locationGroups.forEach((eventsAtLocation) => {
      if (eventsAtLocation.length === 0) return;

      const firstEvent = eventsAtLocation[0];
      const latitudeValue =
        typeof firstEvent.latitude === 'string' ? Number.parseFloat(firstEvent.latitude) : firstEvent.latitude;
      const longitudeValue =
        typeof firstEvent.longitude === 'string' ? Number.parseFloat(firstEvent.longitude) : firstEvent.longitude;

      const eventIds = eventsAtLocation.map(e => `${e.id}-${e.startAt}`).join('|');
      const title = eventsAtLocation.length > 1
        ? `${eventsAtLocation.length} Events`
        : firstEvent.name;
      const snippet = eventsAtLocation.length > 1
        ? firstEvent.venue?.trim() || ''
        : [firstEvent.venue?.trim(), formatDate(firstEvent.startAt, 'en-GB')]
            .filter(Boolean)
            .join(' • ');

      if (typeof latitudeValue === 'number' && typeof longitudeValue === 'number') {
        markers.push({
          id: eventIds,
          latitude: latitudeValue,
          longitude: longitudeValue,
          title,
          snippet,
        });
      }
    });

    return markers;
  }, []);

  // Update markers when events change
  useEffect(() => {
    if (!isMapReady) {
      return;
    }

    const map = mapRef.current;

    if (!map) {
      console.log('[EventMap] Map reference not yet available when updating markers');
      return;
    }

    let cancelled = false;

    const syncMarkers = async () => {
      const newMarkers = createEventMarkers(events);

      if (cancelled) {
        return;
      }

      console.log(`📍 Updating markers: ${newMarkers.length} markers for ${events.length} events`);

      try {
        await map.clearMarkers();

        if (cancelled) {
          return;
        }

        for (const marker of newMarkers) {
          if (cancelled) {
            break;
          }

          console.log(`📍 Adding marker: ${marker.id} - ${marker.title}`);
          await map.addMarker(marker);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('❌ Error clearing/adding markers:', error);
        }
      }
    };

    syncMarkers();

    return () => {
      cancelled = true;
    };
  }, [events, isMapReady, createEventMarkers]);

  // Center map on all events when ready - ONLY ONCE on initial load
  useEffect(() => {
    // Skip if already positioned or map not ready
    if (hasInitiallyPositionedMap.current || !isMapReady || !mapRef.current) {
      return;
    }

    // Only position if we have events
    if (events.length === 0) {
      return;
    }

    console.log('[EventMap] Centering map on all events');
    const region = calculateEventRegion();

    // Only animate if we have a valid region
    if (!region) {
      return;
    }

    // Convert latitudeDelta to meters (1 degree latitude ≈ 111km)
    const latitudeMeters = region.latitudeDelta * 111000;

    // animateToLocation uses: latitudinalMeters = 1000 / zoom
    // We want: latitudinalMeters = latitudeMeters
    // Therefore: zoom = 1000 / latitudeMeters
    const zoom = Math.max(0.1, Math.min(20, 1000 / latitudeMeters));

    console.log(`🗺️ Initial map positioning: center=(${region.latitude}, ${region.longitude}), latDelta=${region.latitudeDelta}, latMeters=${latitudeMeters.toFixed(0)}m, zoom=${zoom.toFixed(2)}`);

    void mapRef.current.animateToLocation(region.latitude, region.longitude, zoom);
    
    // Mark as positioned so this only happens once
    hasInitiallyPositionedMap.current = true;
  }, [events, isMapReady, calculateEventRegion]);

  // Handle heatmap display
  /* useEffect(() => {
    if (!isMapReady) {
      return;
    }

    const map = mapRef.current;

    if (!map) {
      return;
    }

    let cancelled = false;

    const updateHeatmap = async () => {
      if (showHeatmap) {
        try {
          const heatmapData = await getFullHeatmapData();

          if (cancelled) {
            return;
          }

          await map.addHeatmap?.(heatmapData);
          console.log('🔥 Heatmap added to map');
        } catch (error) {
          if (!cancelled) {
            console.error('Failed to load heatmap', error);
          }
        }
        return;
      }

      try {
        await map.removeHeatmap?.();
        if (!cancelled) {
          console.log('🔥 Heatmap removed from map');
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to remove heatmap', error);
        }
      }
    };

    updateHeatmap();

    return () => {
      cancelled = true;
    };
  }, [showHeatmap, isMapReady]); */

  const handleMapReady = useCallback(async () => {
    console.log('🗺️ Native Apple Maps is ready');
    setIsMapReady(true);

    const map = mapRef.current;

    if (!map) {
      console.log('[EventMap] Map reference missing during initialization');
      return;
    }

    // Enable user location and controls with error handling
    try {
      const tasks = [
        map.setMyLocationEnabled?.(true),
        map.setZoomControlsEnabled?.(true),
        map.setCompassEnabled?.(true),
      ].filter(Boolean) as Promise<void>[];

      if (tasks.length > 0) {
        await Promise.allSettled(tasks);
      }

      console.log('✅ Map controls enabled successfully');
    } catch (error) {
      console.error('❌ Error enabling map controls:', error);
    }
  }, []);

  const handleMarkerPressed = useCallback((marker: MarkerData) => {
    // Check if marker contains multiple event IDs (separated by '|')
    const markerEventIds = marker.id.split('|');
    const markerEvents = events.filter(e => markerEventIds.includes(`${e.id}-${e.startAt}`));

    if (markerEvents.length === 0) return;

    // Hide badge when event(s) selected
    eventCountBadgeRef?.current?.setVisibility(false);

    if (markerEvents.length === 1) {
      // Single event - show detailed view
      setSelectedEvent(markerEvents[0]);
      setSelectedEvents([]);
    } else {
      // Multiple events - show list view
      setSelectedEvent(null);
      setSelectedEvents(markerEvents);
    }

    // Animate to location
    void mapRef.current?.animateToLocation(marker.latitude, marker.longitude, 15);
  }, [events, eventCountBadgeRef]);

  // Ensure selected event(s) stay in sync with incoming data
  useEffect(() => {
    const hasSelection = selectedEvent || selectedEvents.length > 0;

    if (!hasSelection) {
      Animated.timing(bottomPanelAnimation, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
      return;
    }

    // Handle single event
    if (selectedEvent) {
      const latestEvent = events.find(
        event => event.id === selectedEvent.id && event.startAt === selectedEvent.startAt,
      );

      if (!latestEvent) {
        setSelectedEvent(null);
        return;
      }

      if (latestEvent !== selectedEvent) {
        setSelectedEvent(latestEvent);
        return;
      }
    }

    // Handle multiple events
    if (selectedEvents.length > 0) {
      const latestEvents = selectedEvents
        .map(sel => events.find(e => e.id === sel.id && e.startAt === sel.startAt))
        .filter((e): e is Event => e !== undefined);

      if (latestEvents.length === 0) {
        setSelectedEvents([]);
        return;
      }

      if (latestEvents.length !== selectedEvents.length) {
        setSelectedEvents(latestEvents);
        return;
      }
    }

    Animated.timing(bottomPanelAnimation, {
      toValue: 1,
      duration: 250,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [events, selectedEvent, selectedEvents]);

  const handleCameraChanged = useCallback((region: Region) => {
    // Optional: Handle camera changes for analytics or other purposes
    console.log('📷 Camera moved to:', region);
  }, []);

  const openDirections = useCallback(async (event: Event) => {
    if (!event) return;

    try {
      const rawAddress = `${event.venue}, ${event.venueAddress}`;
      const encoded = encodeURIComponent(rawAddress);

      // 1. Try Apple Maps (always present, but maps:// scheme gives native app)
      const appleMapsUrl = `maps://?daddr=${encoded}`; // use maps:// instead of http to prefer native
      const canOpenApple = await Linking.canOpenURL(appleMapsUrl);
      if (canOpenApple) {
        await Linking.openURL(appleMapsUrl);
        console.log(`Apple Maps opened for ${rawAddress}`);
        return;
      }

      // 2. Try Google Maps native app via URL scheme (needs LSApplicationQueriesSchemes entry)
      const googleMapsAppUrl = `comgooglemaps://?daddr=${encoded}&directionsmode=walking`;
      const canOpenGoogleApp = await Linking.canOpenURL(googleMapsAppUrl);
      if (canOpenGoogleApp) {
        await Linking.openURL(googleMapsAppUrl);
        console.log(`Google Maps app opened for ${rawAddress}`);
        return;
      }

      // 3. Fallback to web Google Maps
      const googleMapsWebUrl = `https://www.google.com/maps/dir/?api=1&destination=${encoded}`;
      await Linking.openURL(googleMapsWebUrl);
      console.log(`Google Maps web fallback opened for ${rawAddress}`);
    } catch (error) {
      console.error('Error opening navigation:', error);
    }
  }, []);

  const handleCenterOnUserLocation = useCallback(() => {
    console.log('[handleCenterOnUserLocation] Centering map on user location', currentLocation);

    if (!isMapReady) {
      console.log('[handleCenterOnUserLocation] Map is not ready yet');
      return;
    }

    const map = mapRef.current;

    if (currentLocation && map) {
      console.log('🎯 Centering map on user location:', currentLocation);
      void map.animateToLocation(currentLocation.latitude, currentLocation.longitude, 15);
      onCenterUserLocation?.();
    } else if (!currentLocation) {
      console.log('⚠️ No current location available');
      // Optionally show an alert or toast to the user
    }
  }, [currentLocation, isMapReady, onCenterUserLocation]);

  const handleCloseDetails = useCallback(() => {
    Animated.timing(bottomPanelAnimation, {
      toValue: 0,
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setSelectedEvent(null);
      setSelectedEvents([]);

      // Show badge again when details are closed
      eventCountBadgeRef?.current?.setVisibility(true);
    });
  }, [eventCountBadgeRef, bottomPanelAnimation]);

  const panelTranslateY = bottomPanelAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [320, 0],
  });

  const panelOpacity = bottomPanelAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <GestureHandlerRootView style={[styles.container, style]}>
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
      {/* <TouchableOpacity
          style={[styles.locationButton]}
          onPress={handleCenterOnUserLocation}
        >
          <Ionicons
            name="locate"
            size={20}
            color={currentLocation ? 'white' : 'rgba(255,255,255,0.7)'}
          />
        </TouchableOpacity> */}

      <Animated.View
        pointerEvents={selectedEvent || selectedEvents.length > 0 ? 'auto' : 'none'}
        style={[
          styles.bottomPanel,
          {
            transform: [{ translateY: panelTranslateY }],
            opacity: panelOpacity,
          },
        ]}
      >
        {selectedEvents.length > 1 ? (
          // Multiple events view
          <>
            <View style={styles.panelHandleContainer}>
              <View style={styles.panelHandle} />
              <TouchableOpacity onPress={handleCloseDetails} accessibilityRole="button">
                <Ionicons name="close" size={20} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
            </View>

            <Text style={styles.multiEventTitle}>{selectedEvents.length} Events at this location</Text>

            <ScrollView style={styles.eventList} showsVerticalScrollIndicator={false}>
              {selectedEvents.map((event, index) => (
                <TouchableOpacity
                  key={`${event.id}-${event.startAt}`}
                  style={styles.eventListItem}
                  onPress={() => {
                    setSelectedEvent(event);
                    setSelectedEvents([]);
                  }}
                >
                  <View style={styles.eventListItemHeader}>
                    <Text style={styles.eventListItemTitle} numberOfLines={2}>{event.name}</Text>
                    {event.matchScore && (
                      <LinearGradient
                        colors={colors.accent.gradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.eventListItemBadge}
                      >
                        <Text style={styles.eventListItemBadgeText}>{event.matchScore}%</Text>
                      </LinearGradient>
                    )}
                  </View>
                  <View style={styles.eventListItemInfo}>
                    <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.5)" />
                    <Text style={styles.eventListItemTime}>
                      {formatTime(event.startAt)}
                      {event.endAt ? ` - ${formatTime(event.endAt)}` : ''} | {formatDate(event.startAt, 'en-GB')}
                    </Text>
                  </View>
                  {index < selectedEvents.length - 1 && <View style={styles.eventListItemDivider} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : selectedEvent ? (
          // Single event detail view
          <>{selectedEvent && (
          <>
            <View style={styles.panelHandleContainer}>
              <View style={styles.panelHandle} />
              <TouchableOpacity onPress={handleCloseDetails} accessibilityRole="button">
                <Ionicons name="close" size={20} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
            </View>

            {/* Event Title & Venue */}
            <View style={styles.headerSection}>
              <View style={styles.titleRow}>
                <Text style={styles.eventTitle}>{selectedEvent.name}</Text>
                {selectedEvent.matchScore && (
                  <LinearGradient
                    colors={colors.accent.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.matchScoreBadge}
                  >
                    <Text style={styles.matchScoreText}>{selectedEvent.matchScore}% Match</Text>
                  </LinearGradient>
                )}
              </View>
              <View style={styles.venueRow}>
                <Ionicons name="location" size={16} color="rgba(255,255,255,0.6)" />
                <Text style={styles.venueText}>{selectedEvent.venue}</Text>
              </View>
            </View>

            {/* Date & Time */}
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Ionicons name="calendar-outline" size={18} color={colors.accent.techno} />
                <Text style={styles.infoText}>{formatDate(selectedEvent.startAt, 'en-GB')}</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="time-outline" size={18} color={colors.accent.techno} />
                <Text style={styles.infoText}>
                  {formatTime(selectedEvent.startAt)}
                  {selectedEvent.endAt ? ` - ${formatTime(selectedEvent.endAt)}` : ''}
                </Text>
              </View>
            </View>

            {/* Distance (if available) */}
            {selectedEvent.eta && (
              <View style={[styles.infoRow, { marginTop: 8 }]}>
                <View style={styles.infoItem}>
                  <Ionicons name="walk" size={18} color={colors.accent.techno} />
                  <Text style={styles.infoText}>{selectedEvent.eta} min walk</Text>
                </View>
              </View>
            )}

            {/* Artists Preview */}
            {selectedEvent.lineup && selectedEvent.lineup.length > 0 && (
              <View style={styles.artistsSection}>
                <Text style={styles.sectionLabel}>LINEUP</Text>
                <View style={styles.artistsRow}>
                  {selectedEvent.lineup.slice(0, 3).map((lineup, index) => (
                    <View key={index} style={styles.artistChip}>
                      <Text style={styles.artistText}>{lineup.artist.name}</Text>
                    </View>
                  ))}
                  {selectedEvent.lineup.length > 3 && (
                    <Text style={styles.moreText}>+{selectedEvent.lineup.length - 3} more</Text>
                  )}
                </View>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionButton, styles.directionsButton]}
                onPress={() => openDirections(selectedEvent)}
              >
                <Ionicons name="navigate" size={20} color="white" />
                <Text style={styles.actionButtonText}>Directions</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.detailsButton]}
                onPress={() => {
                  handleCloseDetails();
                  router.push(`/event/${selectedEvent.id}`);
                }}
              >
                <Ionicons name="information-circle" size={20} color="white" />
                <Text style={styles.actionButtonText}>Details</Text>
              </TouchableOpacity>
            </View>

            {/** Hint */}
            <View style={{ marginTop: 10, alignItems: 'center' }}>
            <Text style={[styles.moreText, { marginTop: 12, opacity: 0.7 }]}>
                Note: No guarantee of accurate venue location
            </Text>
            </View>
          </>
        )}</>
        ) : null}
      </Animated.View>
    </GestureHandlerRootView>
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
  bottomPanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg[0],
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  panelHandleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  panelHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  headerSection: {
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 12,
  },
  eventTitle: {
    fontSize: 22,
    fontFamily: 'SpaceGrotesk_700Bold',
    color: 'white',
    flex: 1,
  },
  matchScoreBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchScoreText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: 'white',
  },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  venueText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.6)',
  },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 4,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.8)',
  },
  artistsSection: {
    marginTop: 16,
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  artistsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  artistChip: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  artistText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.9)',
  },
  moreText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.5)',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 8,
  },
  directionsButton: {
    backgroundColor: colors.accent.techno,
  },
  detailsButton: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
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
  multiEventTitle: {
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
    color: 'white',
    marginBottom: 16,
    marginTop: 8,
  },
  eventList: {
    maxHeight: 280,
  },
  eventListItem: {
    paddingVertical: 12,
  },
  eventListItemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  eventListItemTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: 'white',
    flex: 1,
  },
  eventListItemBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  eventListItemBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: 'white',
  },
  eventListItemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventListItemTime: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.6)',
  },
  eventListItemDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginTop: 12,
  },
});
