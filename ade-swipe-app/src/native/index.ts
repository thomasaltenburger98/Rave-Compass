// Native Apple Maps Module Registration
// This file registers the native modules with React Native

import { NativeModules, NativeEventEmitter } from 'react-native';

// Export the native modules
export const AppleMapsModule = NativeModules.CustomMapsNativeModule;

// Export the event emitter
export const AppleMapsEventEmitter = new NativeEventEmitter(AppleMapsModule);

// Export types and components
export * from '../components/maps/NativeAppleMaps';
export * from '../components/maps/NativeGoogleMaps';
export * from '../components/maps/EventMap';
