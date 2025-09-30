import React, { forwardRef, useImperativeHandle } from 'react';
import { View, Text, StyleSheet } from 'react-native';

export interface MarkerData {
  id: string;
  latitude: number;
  longitude: number;
  title?: string;
  snippet?: string;
}

export interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface NativeAppleMapsProps {
  style?: any;
  // keep prop surface for cross-platform compatibility
  initialRegion?: Region;
}

export interface NativeAppleMapsRef {
  addMarker: (marker: MarkerData) => void;
  clearMarkers: () => void;
}

export const NativeAppleMaps = forwardRef<NativeAppleMapsRef, NativeAppleMapsProps>((props, ref) => {
  useImperativeHandle(ref, () => ({
    addMarker: () => console.warn('[NativeAppleMaps.android] addMarker noop'),
    clearMarkers: () => console.warn('[NativeAppleMaps.android] clearMarkers noop'),
  }));

  return (
    <View style={[styles.container, props.style]}>
      <Text style={styles.title}>Map (iOS) deaktiviert</Text>
      <Text style={styles.message}>Diese Kartenkomponente ist nur auf iOS verfügbar.</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)'
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 8,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.7)'
  }
});

export default NativeAppleMaps;
