import React, { useEffect, ReactNode, useRef, use, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useLocationStore } from '@/state/useLocationStore';
import { useQueryClient } from '@tanstack/react-query';
import { useOnboardingStore } from '@/state/useOnboardingStore';
import { colors } from '@/theme/tokens';

interface LocationProviderProps {
  children: ReactNode;
}

export const LocationProvider: React.FC<LocationProviderProps> = ({ children }) => {
  const { initialize, forceBackendUpdate, cleanup, isInitialized, error, currentLocation } = useLocationStore();
  const { locationPermissionGranted, isCompleted, currentStep } = useOnboardingStore();
  const queryClient = useQueryClient();
  const initializingRef = useRef(false);

  useEffect(() => {
    const handleOnboarding = async () => {
     // console.log('handleOnboarding: ONBOARDING isCompleted: ', isCompleted);
      console.log('handleOnboarding: ONBOARDING locationPermissionGranted: ', locationPermissionGranted);
      console.log('handleOnboarding: ONBOARDING isInitialized: ', isInitialized);
      // const onboardingCompleted = isCompleted; 
      // Initialize location service when permissions are granted through onboarding
      if (locationPermissionGranted && !isInitialized && !initializingRef.current && currentStep === 'completed') {
        initializingRef.current = true;

        const initLocation = async () => {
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
        };

        initLocation();
      }
    };

    handleOnboarding();
  }, [locationPermissionGranted, isInitialized, currentStep]);

  useEffect(() => {
    const onboardingCompleted = isCompleted; 
    console.log('LocationProvider: useEffect - locationPermissionGranted:', locationPermissionGranted, 'isInitialized:', isInitialized, 'onboardingCompleted:', onboardingCompleted);
    if (locationPermissionGranted && isInitialized && onboardingCompleted) {
      forceBackendUpdate().then(() => {
      }).catch((error) => {
        console.error('LocationProvider: Error forcing backend update:', error);
      });
    }
  }, [locationPermissionGranted, isInitialized, isCompleted]);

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
