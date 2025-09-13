import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';
import { usePlayerStore } from '@/state/usePlayerStore';
import { Ionicons } from '@expo/vector-icons';

export function NowPlayingPill() {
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

  // Don't show pill if no current track
  if (!current) return null;
  
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 30 }}>
      <Pressable 
        onPress={handlePlayPause} 
        accessibilityRole="button" 
        accessibilityLabel={isPlaying ? "Pause" : "Play"}
      >
        <LinearGradient
          colors={[sourceColor + '40', 'transparent', sourceColor + '20']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 999,
            padding: 1,
          }}
        >
          <BlurView 
            intensity={40} 
            tint="dark" 
            style={{ 
              flexDirection: 'row', 
              alignItems: 'center', 
              paddingVertical: 12,
              paddingHorizontal: 16, 
              backgroundColor: 'rgba(0,0,0,0.6)',
              borderRadius: 999,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)'
            }}
          >
            {/* Like button */}
            <View style={{ width: size, height: size, marginRight: 12 }}>
              <Pressable
                style={{
                  position: 'absolute',
                  top: 5,
                  left: 0,
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  shadowColor: '#000',
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 2,
                }}
                accessibilityRole="button"
                accessibilityLabel="Like"
                hitSlop={8}
                onPress={() => {
                  // TODO: handle like action
                }}
              >
                {/* Heart icon from icon library */}
                <Ionicons name="heart-outline" size={28} color="#90ee90" />
              </Pressable>
              {/* <Canvas style={{ flex: 1 }}>
                <Circle cx={cx} cy={cy} r={r} color="rgba(255,255,255,0.2)" style="stroke" strokeWidth={2} />
                <Path 
                  path={path} 
                  color={sourceColor} 
                  style="stroke" 
                  strokeWidth={3} 
                  strokeCap="round" 
                  strokeJoin="round" 
                  start={0}
                  end={progress}
                />
              </Canvas> */}
              
              {/* Play icon */}
              {/* <View style={{ 
                position: 'absolute',
                inset: 0,
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <Text style={{ 
                  color: sourceColor, 
                  fontSize: 16, 
                  fontFamily: 'SpaceGrotesk_700Bold' 
                }}>
                  {isPlaying ? '⏸' : getSourceIcon()}
                </Text>
              </View> */}
            </View>
            
            
            {/* Track info */}
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
                <Text 
                  style={{ 
                    color: 'white', 
                    fontFamily: 'SpaceGrotesk_700Bold',
                    fontSize: 14,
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
                      marginRight: 10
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

            <View style={{ width: size, height: size, marginRight: 12 }}>
              <Pressable
                style={{
                  position: 'absolute',
                  top: 5,
                  right: 0,
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  justifyContent: 'center',
                  alignItems: 'center',
                  shadowColor: '#000',
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 2,
                }}
                accessibilityRole="button"
                accessibilityLabel="Like"
                hitSlop={8}
                onPress={() => {
                  // TODO: handle like action
                }}
              >
                {/* Heart icon from icon library */}
                <Ionicons name="heart-dislike-outline" size={28} color="#ff6b6b" />
              </Pressable>
            </View>

          </BlurView>
        </LinearGradient>
      </Pressable>
    </View>
  );
}


