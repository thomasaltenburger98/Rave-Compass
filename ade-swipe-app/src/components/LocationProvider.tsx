import React, { useEffect, ReactNode } from 'react';
import { useLocationStore } from '@/state/useLocationStore';
import { useQueryClient } from '@tanstack/react-query';

interface LocationProviderProps {
  children: ReactNode;
}

export const LocationProvider: React.FC<LocationProviderProps> = ({ children }) => {
  const { initialize, cleanup, isInitialized, error, currentLocation } = useLocationStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Initialize location service when component mounts
    const initLocation = async () => {
      try {
        await initialize();
      } catch (error) {
        console.error('Failed to initialize location provider:', error);
      }
    };

    initLocation();

    // Cleanup when component unmounts
    return () => {
      cleanup();
    };
  }, [initialize, cleanup]);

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
