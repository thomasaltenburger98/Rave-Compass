import React, { useRef, useState } from 'react';
import { View, StyleSheet, Button, Alert, Text, Platform } from 'react-native';
import {
  NativeAppleMaps,
  NativeAppleMapsRef,
  MarkerData,
} from './NativeAppleMaps';
import { NativeGoogleMaps, NativeGoogleMapsRef } from './NativeGoogleMaps';
import { colors } from '@/theme/tokens';

// Test coordinates for Amsterdam
const TEST_COORDINATES = {
  latitude: 52.3676,
  longitude: 4.9041,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

const TEST_MARKERS: MarkerData[] = [
  {
    id: 'test1',
    latitude: 52.3676,
    longitude: 4.9041,
    title: 'Test Marker 1',
    snippet: 'This is a test marker',
  },
  {
    id: 'test2',
    latitude: 52.3584,
    longitude: 4.8811,
    title: 'Test Marker 2',
    snippet: 'Another test marker',
  },
];

export function MapTestComponent() {
  const mapRef = useRef<NativeAppleMapsRef | NativeGoogleMapsRef>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  const handleMapReady = () => {
    console.log('🗺️ Test map is ready');
    setIsMapReady(true);
  };

  const handleMarkerPressed = (marker: MarkerData) => {
    Alert.alert('Marker Pressed', `You pressed: ${marker.title}`);
  };

  const addTestMarkers = () => {
    if (!isMapReady || !mapRef.current) {
      Alert.alert('Error', 'Map is not ready yet');
      return;
    }

    TEST_MARKERS.forEach(marker => {
      mapRef.current?.addMarker(marker);
    });
  };

  const clearMarkers = () => {
    if (!isMapReady || !mapRef.current) {
      Alert.alert('Error', 'Map is not ready yet');
      return;
    }

    mapRef.current.clearMarkers();
  };

  const animateToLocation = () => {
    if (!isMapReady || !mapRef.current) {
      Alert.alert('Error', 'Map is not ready yet');
      return;
    }

    mapRef.current.animateToLocation(
      TEST_COORDINATES.latitude,
      TEST_COORDINATES.longitude,
      15
    );
  };

  const changeMapType = () => {
    if (!isMapReady || !mapRef.current) {
      Alert.alert('Error', 'Map is not ready yet');
      return;
    }

    mapRef.current.setMapType('satellite');
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapContainer}>
        {Platform.OS === 'ios' ? (
          <NativeAppleMaps
            ref={mapRef}
            style={styles.map}
            initialRegion={TEST_COORDINATES}
            mapType="normal"
            showsUserLocation={true}
            showsMyLocationButton={true}
            showsCompass={true}
            showsZoomControls={true}
            onMapReady={handleMapReady}
            onMarkerPressed={handleMarkerPressed}
          />
        ) : Platform.OS === 'android' ? (
          <NativeGoogleMaps
            ref={mapRef}
            style={styles.map}
            initialRegion={TEST_COORDINATES}
            mapType="normal"
            showsUserLocation={true}
            showsMyLocationButton={true}
            showsCompass={true}
            showsZoomControls={true}
            onMapReady={handleMapReady}
            onMarkerPressed={handleMarkerPressed}
          />
        ) : (
          <View
            style={[
              styles.map,
              { justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg[1] },
            ]}
          >
            <Text style={{ color: colors.bg[2], fontSize: 16, textAlign: 'center' }}>
              Maps are not supported on this platform.
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.controlsContainer}>
        <Text style={styles.statusText}>
          Map Status: {isMapReady ? 'Ready' : 'Loading...'}
        </Text>
        
        <View style={styles.buttonRow}>
          <Button title="Add Markers" onPress={addTestMarkers} />
          <Button title="Clear Markers" onPress={clearMarkers} />
        </View>
        
        <View style={styles.buttonRow}>
          <Button title="Go to Amsterdam" onPress={animateToLocation} />
          <Button title="Satellite View" onPress={changeMapType} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg[0],
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  controlsContainer: {
    padding: 16,
    backgroundColor: colors.bg[1],
  },
  statusText: {
    fontSize: 16,
    color: colors.bg[2],
    marginBottom: 16,
    textAlign: 'center',
    fontFamily: 'Inter_400Regular',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
});
