import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/theme/tokens';
import { useAdDisplayStore } from '@/state/useAdDisplayStore';
import { AdErrorHandlerService } from '@/services/AdErrorHandler';
import adManager from '@/services/AdManagerService';
import NativeVideoAdView from './NativeVideoAdView';
import LoadingFallback from './LoadingFallback';

interface AdDisplayWrapperProps {
  apiLoadingComplete: boolean;
  onContentReady: () => void;
}

export default function AdDisplayWrapper({ apiLoadingComplete, onContentReady }: AdDisplayWrapperProps) {
  const {
    isInitialized,
    isLoading,
    isDisplaying,
    error,
    canProceedToContent,
    minimumDisplayCompleted,
    initializeAd,
    startAdDisplay,
    checkCanProceed,
    resetAdState,
  } = useAdDisplayStore();

  const [shouldShowContent, setShouldShowContent] = useState(false);

  // Initialize ad when component mounts
  useEffect(() => {
    if (!isInitialized && !isLoading && !error) {
      initializeAd();
    }
  }, [isInitialized, isLoading, error, initializeAd]);

  // Start ad display after initialization
  useEffect(() => {
    if (isInitialized && !isDisplaying && !error) {
      startAdDisplay();
    }
  }, [isInitialized, isDisplaying, error, startAdDisplay]);

  // Check if we can proceed to content
  useEffect(() => {
    const canProceed = minimumDisplayCompleted && apiLoadingComplete;
    if (canProceed && !shouldShowContent) {
      setShouldShowContent(true);
      setTimeout(() => {
        onContentReady();
      }, 300); // Small delay for smooth transition
    }
  }, [apiLoadingComplete, minimumDisplayCompleted, shouldShowContent, onContentReady]);

  const handleAdComplete = () => {
    setShouldShowContent(true);
    setTimeout(() => {
      onContentReady();
    }, 100);
  };

  const handleAdError = (errorMessage: string) => {
    console.error('Real ad error in wrapper:', errorMessage);

    // Create error handler to manage fallback
    const errorHandler = new AdErrorHandlerService(
      () => {
        setShouldShowContent(true);
        onContentReady();
      },
      (error) => console.error('Error handler:', error)
    );

    // Handle different real ad error types
    if (errorMessage.includes('network') || errorMessage.includes('Network') || errorMessage.includes('NETWORK_ERROR')) {
      errorHandler.handleNetworkError();
    } else if (errorMessage.includes('timeout') || errorMessage.includes('Timeout') || errorMessage.includes('REQUEST_TIMEOUT')) {
      errorHandler.handleTimeout();
    } else if (errorMessage.includes('No ad') || errorMessage.includes('no ad') || errorMessage.includes('NO_FILL')) {
      errorHandler.handleNoAdAvailable();
    } else if (errorMessage.includes('INVALID_REQUEST')) {
      console.warn('Invalid ad request - check ad unit ID and configuration');
      errorHandler.handleSDKError(new Error('Invalid ad configuration'));
    } else {
      errorHandler.handleSDKError(new Error(errorMessage));
    }
  };

  // If there's an error loading ads, show fallback loading state
  if (error) {
    console.log('Ad error detected, showing fallback loading state:', error);
    return (
      <LoadingFallback
        minimumDisplayTime={adManager.getConfig().minimumDisplayTime}
        onComplete={() => {
          setShouldShowContent(true);
          onContentReady();
        }}
        message="Analyzing your music taste..."
      />
    );
  }

  // Show ad if loaded and ready
  if (isInitialized && !shouldShowContent) {
    return (
      <View style={{ flex: 1 }}>
        <StatusBar style="light" />
        <NativeVideoAdView
          onCompletion={handleAdComplete}
          onError={handleAdError}
        />
      </View>
    );
  }

  // Default loading state while initializing
  return (
    <LinearGradient
      colors={[colors.bg[0], colors.bg[1]]}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
    >
      <StatusBar style="light" />
      <ActivityIndicator size="large" color={colors.accent.techno} />
      <Text style={{
        color: 'white',
        fontSize: 16,
        fontFamily: 'SpaceGrotesk_400Regular',
        marginTop: 16,
      }}>
        Analyzing your music taste...
      </Text>
    </LinearGradient>
  );
}