import { NativeModule, requireNativeModule } from 'expo';

import { CustomMapsNativeModuleEvents, MarkerData } from './CustomMapsNativeModule.types';

declare class CustomMapsNativeModule extends NativeModule<CustomMapsNativeModuleEvents> {
  PI: number;
  hello(): string;
  setValueAsync(value: string): Promise<void>;
  
  // Apple Maps methods
  addMarker(marker: MarkerData): Promise<void>;
  removeMarker(markerId: string): Promise<void>;
  clearMarkers(): Promise<void>;
  animateToLocation(latitude: number, longitude: number, zoom: number): Promise<void>;
  setMapType(mapType: string): Promise<void>;
  setMyLocationEnabled(enabled: boolean): Promise<void>;
  setZoomControlsEnabled(enabled: boolean): Promise<void>;
  setCompassEnabled(enabled: boolean): Promise<void>;
  
  // Heatmap methods
  addHeatmap(heatmapData: { points: Array<{ latitude: number; longitude: number; weight: number; radius?: number }> }): Promise<void>;
  removeHeatmap(): Promise<void>;
}

// This call loads the native module object from the JSI.
export default requireNativeModule<CustomMapsNativeModule>('CustomMapsNativeModule');
