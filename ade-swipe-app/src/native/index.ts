// Native Google Maps Module Registration
// This file registers the native modules with React Native

import { NativeModules, NativeEventEmitter } from 'react-native';

// Export the native modules
export const GoogleMapsModule = NativeModules.GoogleMapsModule;

// Export the event emitter
export const GoogleMapsEventEmitter = new NativeEventEmitter(GoogleMapsModule);

// Export types and components
export * from '../components/maps/NativeGoogleMaps';
export * from '../components/maps/EventMap';
