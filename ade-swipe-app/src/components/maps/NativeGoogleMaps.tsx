import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { View, NativeModules, NativeEventEmitter, Platform } from 'react-native';
import { requireNativeComponent, UIManager, findNodeHandle } from 'react-native';

// Define the native component names
const COMPONENT_NAME = 'GoogleMapsView';

// Define the native component props interface
interface GoogleMapsViewNativeProps {
  initialRegion?: Region;
  mapType?: 'normal' | 'satellite' | 'hybrid' | 'terrain';
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  showsCompass?: boolean;
  showsZoomControls?: boolean;
}

// Create the native view component with proper typing
const GoogleMapsViewNative = requireNativeComponent<GoogleMapsViewNativeProps>(COMPONENT_NAME);

// Define the native module
const { GoogleMapsModule } = NativeModules;

// Define the event emitter
const eventEmitter = new NativeEventEmitter(GoogleMapsModule);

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
}

export const NativeGoogleMaps = forwardRef<NativeGoogleMapsRef, NativeGoogleMapsProps>(
  (props, ref) => {
    const viewRef = useRef<any>(null);
    const eventListeners = useRef<any[]>([]);

    // Expose methods to parent components
    useImperativeHandle(ref, () => ({
      addMarker: async (marker: MarkerData) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.addMarker(marker);
        } else {
          return GoogleMapsModule.addMarker(marker);
        }
      },
      removeMarker: async (markerId: string) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.removeMarker(markerId);
        } else {
          return GoogleMapsModule.removeMarker(markerId);
        }
      },
      clearMarkers: async () => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.clearMarkers();
        } else {
          return GoogleMapsModule.clearMarkers();
        }
      },
      animateToLocation: async (latitude: number, longitude: number, zoom: number) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.animateToLocation(latitude, longitude, zoom);
        } else {
          return GoogleMapsModule.animateToLocation(latitude, longitude, zoom);
        }
      },
      setMapType: async (mapType: string) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.setMapType(mapType);
        } else {
          return GoogleMapsModule.setMapType(mapType);
        }
      },
      setMyLocationEnabled: async (enabled: boolean) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.setMyLocationEnabled(enabled);
        } else {
          return GoogleMapsModule.setMyLocationEnabled(enabled);
        }
      },
      setZoomControlsEnabled: async (enabled: boolean) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.setZoomControlsEnabled(enabled);
        } else {
          return GoogleMapsModule.setZoomControlsEnabled(enabled);
        }
      },
      setCompassEnabled: async (enabled: boolean) => {
        if (Platform.OS === 'android') {
          return GoogleMapsModule.setCompassEnabled(enabled);
        } else {
          return GoogleMapsModule.setCompassEnabled(enabled);
        }
      },
    }));

    // Set up event listeners
    useEffect(() => {
      const setupEventListeners = () => {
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

    return (
      <View style={props.style}>
        <GoogleMapsViewNative
          ref={viewRef}
          initialRegion={props.initialRegion}
          mapType={props.mapType}
          showsUserLocation={props.showsUserLocation}
          showsMyLocationButton={props.showsMyLocationButton}
          showsCompass={props.showsCompass}
          showsZoomControls={props.showsZoomControls}
        />
      </View>
    );
  }
);

NativeGoogleMaps.displayName = 'NativeGoogleMaps';
