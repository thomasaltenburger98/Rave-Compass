import React, { useEffect, ReactNode, useRef } from 'react';
import { useLocationStore } from '@/state/useLocationStore';
import { useQueryClient } from '@tanstack/react-query';
import { useOnboardingStore } from '@/state/useOnboardingStore';

interface LocationProviderProps {
  children: ReactNode;
}

export const LocationProvider: React.FC<LocationProviderProps> = ({ children }) => {
  const { initialize, cleanup, isInitialized, error, currentLocation } = useLocationStore();
  const { locationPermissionGranted } = useOnboardingStore();
  const queryClient = useQueryClient();
  const initializingRef = useRef(false);

  useEffect(() => {
    const handleLocationInit = async () => {
      console.log('handleLocationInit: locationPermissionGranted: ', locationPermissionGranted);
      console.log('handleLocationInit: isInitialized: ', isInitialized);
      
      // Initialize location service as soon as permission is granted (no need to wait for onboarding completion)
      if (locationPermissionGranted && !isInitialized && !initializingRef.current) {
        initializingRef.current = true;

        try {
          console.log('LocationProvider: Initializing location service after permission granted');
          const success = await initialize();
          if (success) {
            console.log('LocationProvider: Location service initialized successfully');
          } else {
            console.warn('LocationProvider: Location service initialization failed');
          }
        } catch (error) {
          console.error('LocationProvider: Location service initialization error:', error);
        } finally {
          initializingRef.current = false;
        }
      }
    };

    handleLocationInit();
  }, [locationPermissionGranted, isInitialized]);

  // Separate cleanup effect that only runs on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  // Log initialization status
  useEffect(() => {
    if (isInitialized) {
      console.log('LocationProvider: Location service initialized successfully');
    }
  }, [isInitialized]);

  // Log errors
  useEffect(() => {
    if (error) {
      console.error('LocationProvider: Location service error:', error);
    }
  }, [error]);

  // Invalidate event queries when location changes (for ETA recalculation)
  useEffect(() => {
    if (currentLocation && isInitialized) {
      console.log('LocationProvider: Location changed, invalidating event queries for ETA recalculation');
      queryClient.invalidateQueries({ queryKey: ['events'] });
    }
  }, [currentLocation, isInitialized, queryClient]);

  // Render children regardless of location status
  // The app can continue to function even if location is not available
  return <>{children}</>;
};
