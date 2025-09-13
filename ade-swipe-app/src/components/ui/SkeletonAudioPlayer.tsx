import { View, StyleSheet } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withTiming,
  interpolate,
  useDerivedValue,
  cancelAnimation,
  runOnJS
} from 'react-native-reanimated';
import { useEffect } from 'react';
import type { AudioSource } from '@/utils/types';

type Props = {
  source: AudioSource;
  width?: number;
  height?: number;
  shimmerDuration?: number;
};

export function SkeletonAudioPlayer({ 
  source, 
  width = 300, 
  height,
  shimmerDuration = 1500
}: Props) {
  const shimmerValue = useSharedValue(0);

  // Set default height based on source
  const defaultHeight = (() => {
    switch (source) {
      case 'spotify': return 352;
      case 'soundcloud': return 166;
      case 'youtube': return 200;
      case 'apple': return 150;
      default: return 200;
    }
  })();

  const skeletonHeight = height || defaultHeight;

  useEffect(() => {
    // Start shimmer animation
    shimmerValue.value = withRepeat(
      withTiming(1, { duration: shimmerDuration }),
      -1,
      true
    );

    return () => {
      cancelAnimation(shimmerValue);
    };
  }, [shimmerDuration]);

  const shimmerAnimatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      shimmerValue.value,
      [0, 1],
      [-width, width]
    );

    return {
      transform: [{ translateX }],
      opacity: interpolate(
        shimmerValue.value,
        [0, 0.5, 1],
        [0.3, 0.8, 0.3]
      ),
    };
  });

  const getSkeletonContent = () => {
    switch (source) {
      case 'spotify':
        return (
          <View style={styles.spotifyContainer}>
            {/* Spotify branding area */}
            <View style={[styles.skeletonElement, { height: 40, marginBottom: 12 }]} />
            
            {/* Main content area */}
            <View style={[styles.skeletonElement, { height: 200, marginBottom: 16 }]} />
            
            {/* Controls area */}
            <View style={styles.controlsRow}>
              <View style={[styles.skeletonElement, styles.controlButton]} />
              <View style={[styles.skeletonElement, styles.controlButton]} />
              <View style={[styles.skeletonElement, styles.controlButton]} />
            </View>
            
            {/* Progress bar */}
            <View style={[styles.skeletonElement, { height: 4, marginTop: 16 }]} />
          </View>
        );

      case 'soundcloud':
        return (
          <View style={styles.soundcloudContainer}>
            {/* Waveform area */}
            <View style={[styles.skeletonElement, { height: 60, marginBottom: 12 }]} />
            
            {/* Controls and info */}
            <View style={styles.controlsRow}>
              <View style={[styles.skeletonElement, styles.playButton]} />
              <View style={styles.trackInfoColumn}>
                <View style={[styles.skeletonElement, { height: 16, marginBottom: 4 }]} />
                <View style={[styles.skeletonElement, { height: 12, width: '60%' }]} />
              </View>
              <View style={[styles.skeletonElement, styles.moreButton]} />
            </View>
          </View>
        );

      case 'youtube':
        return (
          <View style={styles.youtubeContainer}>
            {/* Thumbnail area */}
            <View style={[styles.skeletonElement, { height: 120, marginBottom: 12 }]} />
            
            {/* Title and channel */}
            <View style={[styles.skeletonElement, { height: 18, marginBottom: 6 }]} />
            <View style={[styles.skeletonElement, { height: 14, width: '70%', marginBottom: 12 }]} />
            
            {/* Action button */}
            <View style={[styles.skeletonElement, { height: 36, borderRadius: 18 }]} />
          </View>
        );

      case 'apple':
      default:
        return (
          <View style={styles.appleContainer}>
            {/* Album art */}
            <View style={[styles.skeletonElement, styles.albumArt]} />
            
            {/* Track info */}
            <View style={styles.trackInfoColumn}>
              <View style={[styles.skeletonElement, { height: 16, marginBottom: 4 }]} />
              <View style={[styles.skeletonElement, { height: 14, width: '75%', marginBottom: 8 }]} />
            </View>
            
            {/* Controls */}
            <View style={styles.controlsRow}>
              <View style={[styles.skeletonElement, styles.controlButton]} />
              <View style={[styles.skeletonElement, styles.playButton]} />
              <View style={[styles.skeletonElement, styles.controlButton]} />
            </View>
            
            {/* Progress */}
            <View style={[styles.skeletonElement, { height: 3, marginTop: 8 }]} />
          </View>
        );
    }
  };

  const getBrandColor = () => {
    switch (source) {
      case 'spotify': return '#1DB954';
      case 'soundcloud': return '#FF5500';
      case 'youtube': return '#FF0000';
      case 'apple': return '#FA57C1';
      default: return '#666666';
    }
  };

  return (
    <View style={[
      styles.container, 
      { 
        width, 
        height: skeletonHeight,
        backgroundColor: `${getBrandColor()}08` // Brand color with 8% opacity
      }
    ]}>
      {/* Shimmer overlay */}
      <Animated.View 
        style={[
          styles.shimmerOverlay, 
          shimmerAnimatedStyle,
          { backgroundColor: `${getBrandColor()}20` }
        ]} 
      />
      
      {/* Skeleton content */}
      {getSkeletonContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    padding: 16,
    position: 'relative',
  },
  shimmerOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    zIndex: 1,
  },
  skeletonElement: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 6,
  },
  spotifyContainer: {
    flex: 1,
  },
  soundcloudContainer: {
    flex: 1,
  },
  youtubeContainer: {
    flex: 1,
    alignItems: 'center',
  },
  appleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackInfoColumn: {
    flex: 1,
    marginHorizontal: 12,
  },
  controlButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  moreButton: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
  albumArt: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginBottom: 12,
  },
});