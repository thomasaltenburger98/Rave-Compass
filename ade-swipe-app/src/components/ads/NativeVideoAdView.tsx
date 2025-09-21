import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  NativeAdView,
  NativeMediaView,
  NativeAsset,
  NativeAssetType
} from 'react-native-google-mobile-ads';
import { colors, radii } from '@/theme/tokens';
import { useAdDisplayStore } from '@/state/useAdDisplayStore';
import VideoProgressBar from './VideoProgressBar';
import adManager from '@/services/AdManagerService';

interface NativeVideoAdViewProps {
  onError?: (error: string) => void;
  onCompletion?: () => void;
}

const NativeVideoAdView: React.FC<NativeVideoAdViewProps> = ({ onError, onCompletion }) => {
  const {
    currentAd,
    isDisplaying,
    progress,
    startAdDisplay,
    updateProgress,
    handleAdCompletion,
  } = useAdDisplayStore();

  const adStartedRef = useRef(false);
  const progressIntervalRef = useRef<any>(null);
  const spinValue = useRef(new Animated.Value(0)).current;

  // Setup real video lifecycle tracking
  const setupVideoLifecycle = () => {
    if (currentAd) {
      adManager.handleVideoLifecycle(currentAd, {
        onVideoStart: () => {
          console.log('Real video started');
        },
        onVideoPause: () => {
          console.log('Real video paused');
        },
        onVideoEnd: () => {
          console.log('Real video ended');
          handleAdCompletion();
          onCompletion?.();
        },
        onVideoMute: () => {
          console.log('Real video muted');
        },
        onVideoProgress: (currentTime: number, duration: number) => {
          updateProgress(currentTime, duration);
        }
      });
    }
  };

  // Start spinning animation
  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    );
    spin.start();

    return () => spin.stop();
  }, [spinValue]);

  // Start ad display when ad is loaded
  useEffect(() => {
    if (currentAd && !isDisplaying && !adStartedRef.current) {
      adStartedRef.current = true;
      startAdDisplay();
      setupVideoLifecycle();
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [currentAd, isDisplaying, startAdDisplay]);

  if (!currentAd || !isDisplaying) {
    return null;
  }

  // Clamp progress for UI elements to avoid values like 101%
  const clampedProgress = Math.max(0, Math.min(1, progress ?? 0));

  // Create spinning animation style
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      {/* Real Google AdMob Native Ad */}
      <NativeAdView nativeAd={currentAd} style={styles.adContent}>
        {/* Ad attribution inside native ad view */}
        <Text style={styles.adAttribution}>Ad</Text>
  {/* Video/Media Content */}
  <NativeMediaView style={styles.mediaView} />

        {/* Ad Content Layout */}
        <View style={styles.adTextContent}>
          {/* Headline */}
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={styles.headline}>{currentAd.headline}</Text>
          </NativeAsset>

          {/* Body/Tagline */}
          {currentAd.body && (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body}>{currentAd.body}</Text>
            </NativeAsset>
          )}

          {/* Advertiser */}
          {currentAd.advertiser && (
            <NativeAsset assetType={NativeAssetType.ADVERTISER}>
              <Text style={styles.advertiser}>{currentAd.advertiser}</Text>
            </NativeAsset>
          )}

          {/* Call to Action Button (asset view must be a direct child) */}
          <View style={styles.ctaButtonContainer}>
            <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
              <Text style={styles.ctaButtonText}>{currentAd.callToAction || 'Learn More'}</Text>
            </NativeAsset>
          </View>

          {/* Store and Star Rating (if available) */}
          <View style={styles.metaRow}>
            {currentAd.store && (
              <NativeAsset assetType={NativeAssetType.STORE}>
                <Text style={styles.store}>{currentAd.store}</Text>
              </NativeAsset>
            )}
            {currentAd.starRating && (
              <NativeAsset assetType={NativeAssetType.STAR_RATING}>
                <Text style={styles.starRating}>⭐ {currentAd.starRating}</Text>
              </NativeAsset>
            )}
            {currentAd.price && (
              <NativeAsset assetType={NativeAssetType.PRICE}>
                <Text style={styles.price}>{currentAd.price}</Text>
              </NativeAsset>
            )}
          </View>
        </View>
      </NativeAdView>

      {/* Loading icon */}
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.techno} />
        <Text style={styles.loadingText}>Loading your personalized recommendations...</Text>
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.bg[1],
  },
  adContent: {
    backgroundColor: colors.bg[0],
    borderColor: colors.glass.border,
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: 16,
    marginBottom: 16,
    minHeight: 400,
    alignSelf: 'stretch',
    width: '100%',
  },
  mediaView: {
    height: 200,
    marginBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  adTextContent: {
    // Use explicit margins on children instead of gap to avoid layout quirks
  },
  headline: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
    lineHeight: 24,
    marginBottom: 4,
  },
  body: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_400Regular',
    lineHeight: 20,
    marginBottom: 8,
  },
  adIcon: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginRight: 8,
  },
  advertiser: {
    color: colors.accent.techno,
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_500Medium',
    marginBottom: 12,
  },
  ctaButton: {
    backgroundColor: colors.accent.techno,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  ctaButtonContainer: {
    backgroundColor: colors.accent.techno,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  ctaButtonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_600SemiBold',
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // Use per-child margins instead of gap
  },
  store: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_400Regular',
    marginRight: 12,
  },
  starRating: {
    color: '#FFD700',
    fontSize: 12,
    marginRight: 12,
  },
  price: {
    color: colors.accent.techno,
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_600SemiBold',
    marginRight: 12,
  },
  adBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  adAttribution: {
    position: 'absolute',
    top: 8,
    left: 8,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 10,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  loadingIcon: {
    marginBottom: 8,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_400Regular',
    textAlign: 'center',
    marginTop: 16
  },
});

export default NativeVideoAdView;