import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { colors } from '@/theme/tokens';
import { usePlayerStore } from '@/state/usePlayerStore';
import { Ionicons } from '@expo/vector-icons';
import { useSwipeFeedbackStore } from '@/state/useSwipeFeedbackStore';

interface NowPlayingPillProps {
  onTriggerLike?: () => void;
  onTriggerSkip?: () => void;
}

export function NowPlayingPill({ onTriggerLike, onTriggerSkip }: NowPlayingPillProps = {}) {
  const [expanded, setExpanded] = useState(false);
  const { isPlaying, current, source, play, pause, resume } = usePlayerStore();
  const highlightDislike = useSwipeFeedbackStore(state => state.highlightDislike);
  const previewDislike = useSwipeFeedbackStore(state => state.previewDislike);
  const hightlightLike = useSwipeFeedbackStore(state => state.highlightLike);
  const previewLike = useSwipeFeedbackStore(state => state.previewLike);

  const size = 70;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;
  const circumference = 2 * Math.PI * r;
  //const dash = circumference * Math.max(0, Math.min(1, progress));
  const path = Skia.Path.Make();
  path.addCircle(cx, cy, r);

  const displayTitle = current?.trackTitle || '—';
  const displayArtist = current?.artistName || '—';
  
  // Get source-specific accent color
  const getSourceColor = () => {
    switch (source) {
      case 'spotify': return '#1DB954'; // Spotify Green
      case 'soundcloud': return '#FF5500'; // SoundCloud Orange
      case 'youtube': return '#FF0000'; // YouTube Red
      case 'apple': return '#FA243C'; // Apple Music Red
      default: return colors.accent.techno; // Default
    }
  };
  
  const sourceColor = getSourceColor();
  
  // Get source icon
  const getSourceIcon = () => {
    switch (source) {
      case 'spotify': return '♫'; // Spotify
      case 'soundcloud': return '♪'; // SoundCloud
      case 'youtube': return '▶'; // YouTube
      case 'apple': return '🎵'; // Apple Music
      default: return '♫'; // Default
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
    } else {
      resume();
    }
  };

  // Create item object compatible with callback functions
  const currentItem = current ? {
    artist: { id: current.artistId },
    track: { title: current.trackTitle }
  } : null;

  // Don't show pill if no current track
  if (!current) return null;
  
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 105 }}>
      {/* Dislike Button - Left */}
      <Pressable
        style={({ pressed }) => ({
          position: 'absolute',
          left: 32,
          top: 8,
          width: 70,
          height: 70,
          borderRadius: 35,
          backgroundColor: (highlightDislike || previewDislike)
            ? 'rgba(255, 107, 107, 0.95)'
            : (pressed ? 'rgba(255, 107, 107, 0.9)' : colors.glass.border),
          justifyContent: 'center',
          alignItems: 'center',
/*           shadowColor: '#ff6b6b',
          shadowOpacity: 0.4,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 }, */
          elevation: 12,
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.1)',
          transform: [{ scale: pressed ? 0.95 : 1 }],
        })}
        accessibilityRole="button"
        accessibilityLabel="Dislike"
        onPress={() => {
          if (currentItem) {
            onTriggerSkip?.();
          }
        }}
      >
        <Ionicons name="heart-dislike" size={32} color="white" />
      </Pressable>

      {/* Like Button - Right */}
      <Pressable
        style={({ pressed }) => ({
          position: 'absolute',
          right: 32,
          top: 8,
          width: 70,
          height: 70,
          borderRadius: 35,
          backgroundColor: (hightlightLike || previewLike) ? 'rgba(144, 238, 144, 0.9)' : (pressed ? 'rgba(144, 238, 144, 0.9)' : colors.glass.border),
          justifyContent: 'center',
          alignItems: 'center',
/*           shadowColor: '#90ee90',
          shadowOpacity: 0.4,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 }, */
          elevation: 12,
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.1)',
          transform: [{ scale: pressed ? 0.95 : 1 }],
        })}
        accessibilityRole="button"
        accessibilityLabel="Like"
        onPress={() => {
          if (currentItem) {
            onTriggerLike?.();
          }
        }}
      >
        <Ionicons name="heart" size={32} color="white" />
      </Pressable>
    </View>
  );
}


