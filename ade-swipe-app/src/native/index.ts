// Native Apple Maps Module Registration
// This file registers the native modules with React Native

import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

// Only access native module on iOS to avoid Android startup issues
export const AppleMapsModule = Platform.OS === 'ios' ? NativeModules.CustomMapsNativeModule : null;
export const AppleMapsEventEmitter = AppleMapsModule ? new NativeEventEmitter(AppleMapsModule) : null;

// Export types and components
export * from '../components/maps/NativeAppleMaps';
export * from '../components/maps/EventMap';
