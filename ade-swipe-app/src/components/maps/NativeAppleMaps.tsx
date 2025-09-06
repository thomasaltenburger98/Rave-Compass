import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import CustomMapsNativeModule, { CustomMapsNativeModuleView } from '../../../modules/custom-maps-native-module';

// Define the native component props interface
interface AppleMapsViewNativeProps {
  initialRegion?: Region;
  mapType?: 'normal' | 'satellite' | 'hybrid' | 'terrain';
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  showsCompass?: boolean;
  showsZoomControls?: boolean;
}

// Use the existing CustomMapsNativeModuleView as the native component
const AppleMapsViewNative = CustomMapsNativeModuleView;

// Define the native module - use the actual CustomMapsNativeModule
// Note: This module now uses Apple Maps (MKMapView) instead of Google Maps
const AppleMapsModule = CustomMapsNativeModule;

console.log('🗺️ AppleMapsModule loaded:', !!AppleMapsModule);
console.log('🗺️ AppleMapsViewNative loaded:', !!AppleMapsViewNative);

// Define the event emitter with null check
// Note: CustomMapsNativeModule may not have all required NativeModule methods
// We'll handle this gracefully by checking if the module exists
const eventEmitter = AppleMapsModule ? new NativeEventEmitter(AppleMapsModule as any) : null;

// Define types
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
  addMarker: (marker: MarkerData) => Promise<void>;
  removeMarker: (markerId: string) => Promise<void>;
  clearMarkers: () => Promise<void>;
  animateToLocation: (latitude: number, longitude: number, zoom: number) => Promise<void>;
  setMapType: (mapType: string) => Promise<void>;
  setMyLocationEnabled: (enabled: boolean) => Promise<void>;
  setZoomControlsEnabled: (enabled: boolean) => Promise<void>;
  setCompassEnabled: (enabled: boolean) => Promise<void>;
  addHeatmap: (heatmapData: { points: Array<{ latitude: number; longitude: number; weight: number; radius?: number }> }) => Promise<void>;
  removeHeatmap: () => Promise<void>;
}

export const NativeAppleMaps = forwardRef<NativeAppleMapsRef, NativeAppleMapsProps>(
  (props, ref) => {
    const viewRef = useRef<any>(null);
    const eventListeners = useRef<any[]>([]);
    
    console.log('🗺️ NativeAppleMaps component rendering with props:', props);

    // Expose methods to parent components
    useImperativeHandle(ref, () => ({
      addMarker: async (marker: MarkerData) => {
        if (!AppleMapsModule || !AppleMapsModule.addMarker) {
          console.warn('AppleMapsModule.addMarker not available');
          return;
        }
        return AppleMapsModule.addMarker(marker);
      },
      removeMarker: async (markerId: string) => {
        if (!AppleMapsModule || !AppleMapsModule.removeMarker) {
          console.warn('AppleMapsModule.removeMarker not available');
          return;
        }
        return AppleMapsModule.removeMarker(markerId);
      },
      clearMarkers: async () => {
        if (!AppleMapsModule || !AppleMapsModule.clearMarkers) {
          console.warn('AppleMapsModule.clearMarkers not available');
          return;
        }
        return AppleMapsModule.clearMarkers();
      },
      animateToLocation: async (latitude: number, longitude: number, zoom: number) => {
        if (!AppleMapsModule || !AppleMapsModule.animateToLocation) {
          console.warn('AppleMapsModule.animateToLocation not available');
          return;
        }
        return AppleMapsModule.animateToLocation(latitude, longitude, zoom);
      },
      setMapType: async (mapType: string) => {
        if (!AppleMapsModule || !AppleMapsModule.setMapType) {
          console.warn('AppleMapsModule.setMapType not available');
          return;
        }
        return AppleMapsModule.setMapType(mapType);
      },
      setMyLocationEnabled: async (enabled: boolean) => {
        if (!AppleMapsModule || !AppleMapsModule.setMyLocationEnabled) {
          console.warn('AppleMapsModule.setMyLocationEnabled not available');
          return;
        }
        return AppleMapsModule.setMyLocationEnabled(enabled);
      },
      setZoomControlsEnabled: async (enabled: boolean) => {
        if (!AppleMapsModule || !AppleMapsModule.setZoomControlsEnabled) {
          console.warn('AppleMapsModule.setZoomControlsEnabled not available');
          return;
        }
        return AppleMapsModule.setZoomControlsEnabled(enabled);
      },
      setCompassEnabled: async (enabled: boolean) => {
        if (!AppleMapsModule || !AppleMapsModule.setCompassEnabled) {
          console.warn('AppleMapsModule.setCompassEnabled not available');
          return;
        }
        return AppleMapsModule.setCompassEnabled(enabled);
      },
      addHeatmap: async (heatmapData: { points: Array<{ latitude: number; longitude: number; weight: number; radius?: number }> }) => {
        if (!AppleMapsModule || !AppleMapsModule.addHeatmap) {
          console.warn('AppleMapsModule.addHeatmap not available');
          return;
        }
        return AppleMapsModule.addHeatmap(heatmapData);
      },
      removeHeatmap: async () => {
        if (!AppleMapsModule || !AppleMapsModule.removeHeatmap) {
          console.warn('AppleMapsModule.removeHeatmap not available');
          return;
        }
        return AppleMapsModule.removeHeatmap();
      },
    }));

    // Set up event listeners
    useEffect(() => {
      const setupEventListeners = () => {
        // Only set up event listeners if the event emitter is available
        if (!eventEmitter) {
          console.warn('NativeEventEmitter not available - event listeners will not be set up');
          return;
        }

        // Marker pressed event
        const markerPressedListener = eventEmitter.addListener('onMarkerPressed', (event) => {
          props.onMarkerPressed?.(event);
        });

        // Map ready event
        const mapReadyListener = eventEmitter.addListener('onMapReady', () => {
          props.onMapReady?.();
        });

        // Camera changed event
        const cameraChangedListener = eventEmitter.addListener('onCameraChanged', (event) => {
          const region: Region = {
            latitude: event.latitude,
            longitude: event.longitude,
            latitudeDelta: 0.01, // Default delta
            longitudeDelta: 0.01, // Default delta
          };
          props.onCameraChanged?.(region);
        });

        eventListeners.current = [markerPressedListener, mapReadyListener, cameraChangedListener];
      };

      setupEventListeners();

      // Cleanup event listeners
      return () => {
        eventListeners.current.forEach(listener => listener.remove());
        eventListeners.current = [];
      };
    }, [props.onMarkerPressed, props.onMapReady, props.onCameraChanged]);

    console.log('🗺️ Rendering AppleMapsViewNative with style:', props.style);
    
    return (
      <AppleMapsViewNative
        ref={viewRef}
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
        onMapReady={() => {
          props.onMapReady?.();
        }}
        onCameraChanged={(event) => {
          const region: Region = {
            latitude: event.nativeEvent.latitude,
            longitude: event.nativeEvent.longitude,
            latitudeDelta: event.nativeEvent.latitudeDelta,
            longitudeDelta: event.nativeEvent.longitudeDelta,
          };
          props.onCameraChanged?.(region);
        }}
      />
    );
  }
);

NativeAppleMaps.displayName = 'NativeAppleMaps';
