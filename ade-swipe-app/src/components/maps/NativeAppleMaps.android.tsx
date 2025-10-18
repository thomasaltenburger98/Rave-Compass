import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { NativeEventEmitter } from 'react-native';
import CustomMapsNativeModule, { CustomMapsNativeModuleView } from '../../../modules/custom-maps-native-module';

// Re-exported types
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
  initialRegion?: Region;
  mapType?: 'normal' | 'satellite' | 'hybrid' | 'terrain';
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  showsCompass?: boolean;
  showsZoomControls?: boolean;
  onMarkerPressed?: (marker: MarkerData) => void;
  onMapReady?: () => void;
  onCameraChanged?: (region: Region) => void;
}

export interface NativeAppleMapsRef {
  addMarker: (marker: MarkerData) => Promise<void> | void;
  addMarkers: (markers: MarkerData[]) => Promise<void> | void;
  removeMarker: (markerId: string) => Promise<void> | void;
  clearMarkers: () => Promise<void> | void;
  animateToLocation: (latitude: number, longitude: number, zoom: number) => Promise<void> | void;
  setMapType: (mapType: string) => Promise<void> | void;
  setMyLocationEnabled: (enabled: boolean) => Promise<void> | void;
  setZoomControlsEnabled: (enabled: boolean) => Promise<void> | void;
  setCompassEnabled: (enabled: boolean) => Promise<void> | void;
  addHeatmap?: (heatmapData: { points: Array<{ latitude: number; longitude: number; weight: number; radius?: number }> }) => Promise<void> | void;
  removeHeatmap?: () => Promise<void> | void;
}

const GoogleMapsViewNative = CustomMapsNativeModuleView;
const GoogleMapsModule: any = CustomMapsNativeModule;
const eventEmitter = GoogleMapsModule ? new NativeEventEmitter(GoogleMapsModule) : null;

export const NativeAppleMaps = forwardRef<NativeAppleMapsRef, NativeAppleMapsProps>((props, ref) => {
  const viewRef = useRef<any>(null);
  const eventListeners = useRef<any[]>([]);

  useImperativeHandle(ref, () => ({
    addMarker: (marker) => GoogleMapsModule?.addMarker?.(marker),
    addMarkers: (markers) => GoogleMapsModule?.addMarkers?.(markers),
    removeMarker: (id: string) => GoogleMapsModule?.removeMarker?.(id),
    clearMarkers: () => GoogleMapsModule?.clearMarkers?.(),
    animateToLocation: (lat, lng, zoom) => GoogleMapsModule?.animateToLocation?.(lat, lng, zoom),
    setMapType: (type: string) => GoogleMapsModule?.setMapType?.(type),
    setMyLocationEnabled: (enabled: boolean) => GoogleMapsModule?.setMyLocationEnabled?.(enabled),
    setZoomControlsEnabled: (enabled: boolean) => GoogleMapsModule?.setZoomControlsEnabled?.(enabled),
    setCompassEnabled: (enabled: boolean) => GoogleMapsModule?.setCompassEnabled?.(enabled),
    // Heatmap not implemented on Android
    addHeatmap: () => console.warn('[NativeAppleMaps.android] Heatmap not implemented'),
    removeHeatmap: () => console.warn('[NativeAppleMaps.android] Heatmap not implemented'),
  }));

  useEffect(() => {
    if (!eventEmitter) return;
    const subs = [
      eventEmitter.addListener('onMarkerPressed', (event) => {
        props.onMarkerPressed?.(event);
      }),
      eventEmitter.addListener('onMapReady', () => props.onMapReady?.()),
      eventEmitter.addListener('onCameraChanged', (event) => {
        props.onCameraChanged?.({
          latitude: event.latitude,
          longitude: event.longitude,
          latitudeDelta: event.latitudeDelta || 0.01,
          longitudeDelta: event.longitudeDelta || 0.01,
        });
      }),
    ];
    eventListeners.current = subs;
    return () => {
      subs.forEach(s => s.remove());
      eventListeners.current = [];
    };
  }, [props.onMarkerPressed, props.onMapReady, props.onCameraChanged]);

  return (
    <GoogleMapsViewNative
      // @ts-ignore - native component may not have proper ref typing
      ref={viewRef as any}
      style={props.style}
      initialRegion={props.initialRegion}
      mapType={props.mapType}
      showsUserLocation={props.showsUserLocation}
      showsMyLocationButton={props.showsMyLocationButton}
      showsCompass={props.showsCompass}
      showsZoomControls={props.showsZoomControls}
      onMarkerPressed={(event) => {
        const marker: MarkerData = {
          id: event.nativeEvent.markerId,
          latitude: event.nativeEvent.latitude,
          longitude: event.nativeEvent.longitude,
          title: event.nativeEvent.title,
          snippet: event.nativeEvent.snippet,
        };
        props.onMarkerPressed?.(marker);
      }}
      onMapReady={() => props.onMapReady?.()}
      onCameraChanged={(event) => {
        props.onCameraChanged?.({
          latitude: event.nativeEvent.latitude,
          longitude: event.nativeEvent.longitude,
          latitudeDelta: event.nativeEvent.latitudeDelta || 0.01,
          longitudeDelta: event.nativeEvent.longitudeDelta || 0.01,
        });
      }}
    />
  );
});

NativeAppleMaps.displayName = 'NativeAppleMaps';

export default NativeAppleMaps;
