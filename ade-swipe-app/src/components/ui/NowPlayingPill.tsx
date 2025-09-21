import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { colors } from '@/theme/tokens';
import { usePlayerStore } from '@/state/usePlayerStore';
import { Ionicons } from '@expo/vector-icons';

interface NowPlayingPillProps {
  onLike?: (item: any) => void;
  onSkip?: (item: any) => void;
  onTriggerLike?: () => void;
  onTriggerSkip?: () => void;
}

export function NowPlayingPill({ onLike, onSkip, onTriggerLike, onTriggerSkip }: NowPlayingPillProps = {}) {
  const [expanded, setExpanded] = useState(false);
  const { isPlaying, current, source, play, pause, resume } = usePlayerStore();
  const size = 56;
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
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 30 }}>
      {/* Track Info Container */}
      <Pressable
        onPress={handlePlayPause}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? "Pause" : "Play"}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 16,
          paddingHorizontal: 20,
          backgroundColor: colors.glass.border,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.08)',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
          width: '60%',
          marginLeft: '20%'
        }}
      >
        {/* Track info */}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
            <Text
              style={{
                color: 'white',
                fontFamily: 'SpaceGrotesk_700Bold',
                fontSize: 15,
                flex: 1
              }}
              numberOfLines={1}
            >
              {displayArtist}
            </Text>
            {source && (
              <Text
                style={{
                  color: sourceColor,
                  fontSize: 10,
                  fontFamily: 'Inter_500Medium',
                  textTransform: 'uppercase',
                  marginLeft: 8,
                }}
              >
                {source}
              </Text>
            )}
          </View>
          {current.genre && (
          <Text
              style={{
                color: 'rgba(255,255,255,0.7)',
                fontFamily: 'Inter_400Regular',
                fontSize: 12
              }}
              numberOfLines={1}>
              Genre: { current.genre }
          </Text>
          )}
        </View>
      </Pressable>

      {/* Dislike Button - Left */}
      <Pressable
        style={({ pressed }) => ({
          position: 'absolute',
          left: 8,
          top: 8,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: pressed ? 'rgba(255, 107, 107, 0.9)' : colors.glass.border,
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
            onSkip?.(currentItem);
            onTriggerSkip?.();
          }
        }}
      >
        <Ionicons name="heart-dislike" size={24} color="white" />
      </Pressable>

      {/* Like Button - Right */}
      <Pressable
        style={({ pressed }) => ({
          position: 'absolute',
          right: 8,
          top: 8,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: pressed ? 'rgba(144, 238, 144, 0.9)' : colors.glass.border,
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
            onLike?.(currentItem);
            onTriggerLike?.();
          }
        }}
      >
        <Ionicons name="heart" size={24} color="white" />
      </Pressable>
    </View>
  );
}


