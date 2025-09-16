import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '@/theme/tokens';
import { useAdDisplayStore } from '@/state/useAdDisplayStore';
import VideoProgressBar from './VideoProgressBar';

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

  // Setup progress tracker for mock ad
  const setupProgressTracker = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    let elapsedTime = 0;
    const duration = 12; // 12 seconds
    const interval = 100; // Update every 100ms

    progressIntervalRef.current = setInterval(() => {
      elapsedTime += interval / 1000;
      const progressValue = Math.min(elapsedTime / duration, 1);
      updateProgress(elapsedTime, duration);

      if (progressValue >= 1) {
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = null;
        }
        handleAdCompletion();
        onCompletion?.();
      }
    }, interval);
  };

  // Start ad display when ad is loaded
  useEffect(() => {
    if (currentAd && !isDisplaying && !adStartedRef.current) {
      adStartedRef.current = true;
      startAdDisplay();
      setupProgressTracker();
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

  return (
    <View style={styles.container}>
      {/* Ad Content Area */}
      <View style={styles.adContent}>
        <LinearGradient
          colors={colors.accent.gradient as any}
          style={styles.mediaPlaceholder}
        >
          <Ionicons name="play-circle" size={64} color="white" />
          <Text style={styles.videoText}>Sample Video Ad</Text>
        </LinearGradient>

        {/* Ad Text Content */}
        <View style={styles.adTextContent}>
          <Text style={styles.headline}>
            {currentAd.headline || 'Discover Amazing Music Events'}
          </Text>
          <Text style={styles.body}>
            {currentAd.body || 'Join thousands of music lovers at the best festivals and events.'}
          </Text>
          <Text style={styles.advertiser}>
            {currentAd.advertiser || 'Festival Network'}
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <VideoProgressBar
        progress={progress}
        isPlaying={isDisplaying}
        showTimeRemaining={true}
      />

      {/* Ad Label */}
      <View style={styles.adLabel}>
        <Text style={styles.adLabelText}>Ad</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  adContent: {
    backgroundColor: colors.glass.bg,
    borderColor: colors.glass.border,
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: 20,
    marginBottom: 16,
  },
  mediaPlaceholder: {
    height: 200,
    borderRadius: radii.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  videoText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_600SemiBold',
    marginTop: 8,
  },
  adTextContent: {
    gap: 8,
  },
  headline: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
    lineHeight: 24,
  },
  body: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_400Regular',
    lineHeight: 20,
  },
  advertiser: {
    color: colors.accent.techno,
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_500Medium',
  },
  adLabel: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  adLabelText: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'SpaceGrotesk_600SemiBold',
  },
});

export default NativeVideoAdView;