import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { NativeEventEmitter } from 'react-native';
import CustomMapsNativeModule, {
  CustomMapsNativeModuleView,
} from '../../../modules/custom-maps-native-module';

// Define the native component props interface
interface GoogleMapsViewNativeProps {
  initialRegion?: Region;
  mapType?: 'normal' | 'satellite' | 'hybrid' | 'terrain';
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  showsCompass?: boolean;
  showsZoomControls?: boolean;
}

// Native view and module exposed from the custom native module
const GoogleMapsViewNative = CustomMapsNativeModuleView;
const GoogleMapsModule = CustomMapsNativeModule;

// Event emitter to listen for native map events
const eventEmitter = GoogleMapsModule
  ? new NativeEventEmitter(GoogleMapsModule as any)
  : null;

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

export interface NativeGoogleMapsProps {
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

export interface NativeGoogleMapsRef {
  addMarker: (marker: MarkerData) => Promise<void>;
  removeMarker: (markerId: string) => Promise<void>;
  clearMarkers: () => Promise<void>;
  animateToLocation: (latitude: number, longitude: number, zoom: number) => Promise<void>;
  setMapType: (mapType: string) => Promise<void>;
  setMyLocationEnabled: (enabled: boolean) => Promise<void>;
  setZoomControlsEnabled: (enabled: boolean) => Promise<void>;
  setCompassEnabled: (enabled: boolean) => Promise<void>;
  addHeatmap: (
    heatmapData: {
      points: Array<{ latitude: number; longitude: number; weight: number; radius?: number }>;
    }
  ) => Promise<void>;
  removeHeatmap: () => Promise<void>;
}

export const NativeGoogleMaps = forwardRef<NativeGoogleMapsRef, NativeGoogleMapsProps>(
  (props, ref) => {
    const viewRef = useRef<any>(null);
    const eventListeners = useRef<any[]>([]);

    // Expose methods to parent components
    useImperativeHandle(ref, () => ({
      addMarker: async (marker: MarkerData) => {
        if (!GoogleMapsModule || !GoogleMapsModule.addMarker) {
          console.warn('GoogleMapsModule.addMarker not available');
          return;
        }
        return GoogleMapsModule.addMarker(marker);
      },
      removeMarker: async (markerId: string) => {
        if (!GoogleMapsModule || !GoogleMapsModule.removeMarker) {
          console.warn('GoogleMapsModule.removeMarker not available');
          return;
        }
        return GoogleMapsModule.removeMarker(markerId);
      },
      clearMarkers: async () => {
        if (!GoogleMapsModule || !GoogleMapsModule.clearMarkers) {
          console.warn('GoogleMapsModule.clearMarkers not available');
          return;
        }
        return GoogleMapsModule.clearMarkers();
      },
      animateToLocation: async (
        latitude: number,
        longitude: number,
        zoom: number
      ) => {
        if (!GoogleMapsModule || !GoogleMapsModule.animateToLocation) {
          console.warn('GoogleMapsModule.animateToLocation not available');
          return;
        }
        return GoogleMapsModule.animateToLocation(latitude, longitude, zoom);
      },
      setMapType: async (mapType: string) => {
        if (!GoogleMapsModule || !GoogleMapsModule.setMapType) {
          console.warn('GoogleMapsModule.setMapType not available');
          return;
        }
        return GoogleMapsModule.setMapType(mapType);
      },
      setMyLocationEnabled: async (enabled: boolean) => {
        if (!GoogleMapsModule || !GoogleMapsModule.setMyLocationEnabled) {
          console.warn('GoogleMapsModule.setMyLocationEnabled not available');
          return;
        }
        return GoogleMapsModule.setMyLocationEnabled(enabled);
      },
      setZoomControlsEnabled: async (enabled: boolean) => {
        if (!GoogleMapsModule || !GoogleMapsModule.setZoomControlsEnabled) {
          console.warn('GoogleMapsModule.setZoomControlsEnabled not available');
          return;
        }
        return GoogleMapsModule.setZoomControlsEnabled(enabled);
      },
      setCompassEnabled: async (enabled: boolean) => {
        if (!GoogleMapsModule || !GoogleMapsModule.setCompassEnabled) {
          console.warn('GoogleMapsModule.setCompassEnabled not available');
          return;
        }
        return GoogleMapsModule.setCompassEnabled(enabled);
      },
      addHeatmap: async (heatmapData: {
        points: Array<{
          latitude: number;
          longitude: number;
          weight: number;
          radius?: number;
        }>;
      }) => {
        if (!GoogleMapsModule || !GoogleMapsModule.addHeatmap) {
          console.warn('GoogleMapsModule.addHeatmap not available');
          return;
        }
        return GoogleMapsModule.addHeatmap(heatmapData);
      },
      removeHeatmap: async () => {
        if (!GoogleMapsModule || !GoogleMapsModule.removeHeatmap) {
          console.warn('GoogleMapsModule.removeHeatmap not available');
          return;
        }
        return GoogleMapsModule.removeHeatmap();
      },
    }));

    // Set up event listeners
    useEffect(() => {
      const setupEventListeners = () => {
        // Only set up event listeners if the event emitter is available
        if (!eventEmitter) {
          console.warn(
            'NativeEventEmitter not available - event listeners will not be set up'
          );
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
        const cameraChangedListener = eventEmitter.addListener(
          'onCameraChanged',
          (event) => {
            const region: Region = {
              latitude: event.latitude,
              longitude: event.longitude,
              latitudeDelta: 0.01, // Default delta
              longitudeDelta: 0.01, // Default delta
            };
            props.onCameraChanged?.(region);
          }
        );

        eventListeners.current = [
          markerPressedListener,
          mapReadyListener,
          cameraChangedListener,
        ];
      };

      setupEventListeners();

      // Cleanup event listeners
      return () => {
        eventListeners.current.forEach(listener => listener.remove());
        eventListeners.current = [];
      };
    }, [props.onMarkerPressed, props.onMapReady, props.onCameraChanged]);

    return (
      <GoogleMapsViewNative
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

NativeGoogleMaps.displayName = 'NativeGoogleMaps';
