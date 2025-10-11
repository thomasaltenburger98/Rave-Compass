import { create } from 'zustand';
import { LocationData, LocationServiceConfig, locationService } from '@/services/LocationService';
import { AppState, AppStateStatus } from 'react-native';
import * as Location from 'expo-location';

interface LocationState {
  // Location data
  currentLocation: LocationData | null;
  lastKnownLocation: LocationData | null;
  
  // Service status
  isInitialized: boolean;
  isLocationEnabled: boolean;
  hasLocationPermission: boolean;
  hasBackgroundPermission: boolean;
  
  // Configuration
  config: LocationServiceConfig;
  
  // Loading states
  isLoading: boolean;
  isUpdating: boolean;
  
  // Error handling
  error: string | null;
  
  // Actions
  initialize: () => Promise<boolean>;
  requestLocationUpdate: () => Promise<LocationData | null>;
  forceBackendUpdate: () => Promise<void>;
  updateConfig: (config: Partial<LocationServiceConfig>) => void;
  setLocation: (location: LocationData) => void;
  clearError: () => void;
  cleanup: () => Promise<void>;
  checkPermissions: () => Promise<void>;
}

// AppState listener to check permissions when app comes to foreground
let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

export const useLocationStore = create<LocationState>((set, get) => {
  // Set up AppState listener
  /* if (!appStateSubscription) {
    appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // Check permissions when app comes to foreground
        get().checkPermissions();
      }
    });
  } */

  return {
    // Initial state
    currentLocation: null,
    lastKnownLocation: null,
    isInitialized: false,
    isLocationEnabled: false,
    hasLocationPermission: false,
    hasBackgroundPermission: false,
    config: {
      enableBackgroundUpdates: true,
      coarseDistanceInterval: 2000,
      cooldownMs: 120000,
      hysteresisMeters: 100,
      mode: 'walk',
      etaMinMinutes: 2,
      etaPercent: 0.2,
      significantChangesOnly: true,
      //enableGPSBursts: true,
      coarseTimeIntervalMs: 20 * 60 * 1000, // 20 minutes
      gpsBurstTimeoutMs: 30 * 1000, // 30 seconds
    },
    isLoading: false,
    isUpdating: false,
    error: null,

  // Initialize location service
  initialize: async () => {
    // DISABLED: LocationService completely disabled
    console.log('[LocationService] DISABLED - Skipping initialization');
    set({ 
      isInitialized: false,
      isLocationEnabled: false,
      hasLocationPermission: false,
      hasBackgroundPermission: false,
      isLoading: false,
    });
    return false;
    
    /* ORIGINAL CODE - uncomment to re-enable LocationService
    try {
      set({ isLoading: true, error: null });
      
      // Initialize the location service
      const success = await locationService.initialize();
      
      if (success.foreground) {
        // Set up location change callback
        locationService.onLocationChange((location) => {
          get().setLocation(location);
        });
        
        // Get initial location
        const initialLocation = await locationService.requestLocationUpdate();
        console.log('[initialize] Initial location obtained:', initialLocation);
        if (initialLocation) {
          get().setLocation(initialLocation);
        }
        
        set({ 
          isInitialized: true,
          isLocationEnabled: true,
          hasLocationPermission: true,
          hasBackgroundPermission: success.background,
          isLoading: false,
        });
        
        console.log('Location store initialized successfully');
        return true;
      } else {
        // Permission denied - cleanup and terminate service
        await locationService.cleanup();
        set({
          isInitialized: false,
          isLocationEnabled: false,
          hasLocationPermission: false,
          hasBackgroundPermission: false,
          isLoading: false,
          error: 'Location permission denied',
        });
        return false;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      // Cleanup on error
      await locationService.cleanup();
      set({
        isInitialized: false,
        isLocationEnabled: false,
        hasLocationPermission: false,
        hasBackgroundPermission: false,
        isLoading: false,
        error: errorMessage,
      });
      console.error('Failed to initialize location store:', error);
      return false;
    }
    */
  },

  // Request a location update
  requestLocationUpdate: async () => {
    try {
      set({ isUpdating: true, error: null });
      
      const location = await locationService.requestLocationUpdate();
      
      if (location) {
        get().setLocation(location);
        set({ isUpdating: false });
        return location;
      } else {
        set({ 
          isUpdating: false,
          error: 'Failed to get location update',
        });
        return null;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      set({ 
        isUpdating: false,
        error: errorMessage,
      });
      console.error('Failed to request location update:', error);
      return null;
    }
  },

  // Force backend update with current location
  forceBackendUpdate: async () => {
    try {
      set({ isUpdating: true, error: null });
      await locationService.forceBackendUpdate();
      console.log('Backend location update forced successfully');
    } catch (error) {
      console.error('Failed to force backend update:', error);
    } finally {
      set({ isUpdating: false });
    }
  },

  // Update configuration
  updateConfig: (newConfig: Partial<LocationServiceConfig>) => {
    const currentConfig = get().config;
    const updatedConfig = { ...currentConfig, ...newConfig };
    
    set({ config: updatedConfig });
    
    // Update the service configuration
    locationService.updateConfig(updatedConfig);
    
    console.log('Location configuration updated:', updatedConfig);
  },

  // Set location data
  setLocation: (location: LocationData) => {
    const currentLocation = get().currentLocation;
    
    set({ 
      currentLocation: location,
      lastKnownLocation: currentLocation || location,
      isLocationEnabled: true,
    });
    
    console.log('Location updated:', {
      lat: location.latitude,
      lng: location.longitude,
      accuracy: location.accuracy,
      isHighAccuracy: location.isHighAccuracy,
    });
  },

  // Clear error
  clearError: () => {
    set({ error: null });
  },

  // Cleanup resources
  cleanup: async () => {
    try {
      await locationService.cleanup();
      set({
        isInitialized: false,
        isLocationEnabled: false,
        currentLocation: null,
        lastKnownLocation: null,
      });
      console.log('Location store cleaned up');
    } catch (error) {
      console.error('Failed to cleanup location store:', error);
    }
  },

  // Check permissions (for detecting revoked permissions)
  checkPermissions: async () => {
    // DISABLED: LocationService completely disabled
    console.log('[LocationService] DISABLED - Skipping permission check');
    return;
    
    /* ORIGINAL CODE - uncomment to re-enable LocationService
    try {
      const { status } = await Location.getForegroundPermissionsAsync();

      if (status !== 'granted' && get().isInitialized) {
        console.log('[PERMISSION-CHECK] Location permission revoked - cleaning up service');
        await get().cleanup();
        set({
          hasLocationPermission: false,
          error: 'Location permission was revoked',
        });
      } else if (status === 'granted' && !get().isInitialized) {
        console.log('[PERMISSION-CHECK] Location permission granted - initializing service');
        await get().initialize();
      }
    } catch (error) {
      console.error('Failed to check location permissions:', error);
    }
    */
  },
  };
});

// Stable selectors to prevent infinite loops
export const useCurrentLocation = () => useLocationStore((state) => state.currentLocation);
export const useLocationStatus = () => useLocationStore((state) => state.isInitialized);
export const useLocationConfig = () => useLocationStore((state) => state.config);
export const useLocationLoading = () => useLocationStore((state) => state.isLoading);
export const useLocationUpdating = () => useLocationStore((state) => state.isUpdating);
export const useLocationError = () => useLocationStore((state) => state.error);
export const useLocationEnabled = () => useLocationStore((state) => state.isLocationEnabled);
export const useLocationPermission = () => useLocationStore((state) => state.hasLocationPermission);
export const useBackgroundPermission = () => useLocationStore((state) => state.hasBackgroundPermission);
