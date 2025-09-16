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

  // Check if we can proceed to content
  useEffect(() => {
    const canProceed = checkCanProceed(apiLoadingComplete);
    if (canProceed && !shouldShowContent) {
      setShouldShowContent(true);
      setTimeout(() => {
        onContentReady();
      }, 300); // Small delay for smooth transition
    }
  }, [apiLoadingComplete, minimumDisplayCompleted, canProceedToContent, checkCanProceed, shouldShowContent, onContentReady]);

  const handleAdComplete = () => {
    if (apiLoadingComplete) {
      setShouldShowContent(true);
      onContentReady();
    }
  };

  const handleAdError = (errorMessage: string) => {
    console.error('Ad error in wrapper:', errorMessage);

    // Create error handler to manage fallback
    const errorHandler = new AdErrorHandlerService(
      () => {
        setShouldShowContent(true);
        onContentReady();
      },
      (error) => console.error('Error handler:', error)
    );

    // Handle different error types appropriately
    if (errorMessage.includes('network') || errorMessage.includes('Network')) {
      errorHandler.handleNetworkError();
    } else if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
      errorHandler.handleTimeout();
    } else if (errorMessage.includes('video') || errorMessage.includes('Video')) {
      errorHandler.handleVideoPlaybackError();
    } else if (errorMessage.includes('No ad') || errorMessage.includes('no ad')) {
      errorHandler.handleNoAdAvailable();
    } else {
      errorHandler.handleSDKError(new Error(errorMessage));
    }
  };

  // If there's an error loading ads, show fallback loading state
  if (error) {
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