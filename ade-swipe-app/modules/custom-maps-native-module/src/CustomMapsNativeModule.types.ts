import type { StyleProp, ViewStyle } from 'react-native';

export type OnLoadEventPayload = {
  url: string;
};

export type OnMarkerPressedEventPayload = {
  markerId: string;
  latitude: number;
  longitude: number;
  title?: string;
  snippet?: string;
};

export type OnMapReadyEventPayload = {};

export type OnCameraChangedEventPayload = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export type CustomMapsNativeModuleEvents = {
  onChange: (params: ChangeEventPayload) => void;
  onMarkerPressed: (params: OnMarkerPressedEventPayload) => void;
  onMapReady: (params: OnMapReadyEventPayload) => void;
  onCameraChanged: (params: OnCameraChangedEventPayload) => void;
};

export type ChangeEventPayload = {
  value: string;
};

export type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export type MarkerData = {
  id: string;
  latitude: number;
  longitude: number;
  title?: string;
  snippet?: string;
};

export type CustomMapsNativeModuleViewProps = {
  initialRegion?: Region;
  mapType?: 'normal' | 'satellite' | 'hybrid' | 'terrain';
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  showsCompass?: boolean;
  showsZoomControls?: boolean;
  onMarkerPressed?: (event: { nativeEvent: OnMarkerPressedEventPayload }) => void;
  onMapReady?: (event: { nativeEvent: OnMapReadyEventPayload }) => void;
  onCameraChanged?: (event: { nativeEvent: OnCameraChangedEventPayload }) => void;
  style?: StyleProp<ViewStyle>;
};
