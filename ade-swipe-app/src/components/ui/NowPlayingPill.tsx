import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';
import { usePlayerStore } from '@/state/usePlayerStore';

export function NowPlayingPill() {
  const [expanded, setExpanded] = useState(false);
  const { isPlaying, progress, current, play, pause, resume } = usePlayerStore();
  const size = 56;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;
  const circumference = 2 * Math.PI * r;
  const dash = circumference * Math.max(0, Math.min(1, progress));
  const path = Skia.Path.Make();
  path.addCircle(cx, cy, r);

  const displayTitle = current?.trackTitle || '—';
  const displayArtist = current?.artistName || '—';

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
          colors={[colors.accent.techno + '40', 'transparent', colors.accent.techno + '20']}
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
            {/* Progress circle */}
            <View style={{ width: size, height: size, marginRight: 12 }}>
              <Canvas style={{ flex: 1 }}>
                <Circle cx={cx} cy={cy} r={r} color="rgba(255,255,255,0.2)" style="stroke" strokeWidth={2} />
                <Path 
                  path={path} 
                  color={colors.accent.techno} 
                  style="stroke" 
                  strokeWidth={3} 
                  strokeCap="round" 
                  strokeJoin="round" 
                  start={0}
                  end={progress}
                />
              </Canvas>
              
              {/* Play icon */}
              <View style={{ 
                position: 'absolute',
                inset: 0,
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <Text style={{ 
                  color: colors.accent.techno, 
                  fontSize: 16, 
                  fontFamily: 'SpaceGrotesk_700Bold' 
                }}>
                  {isPlaying ? '⏸' : '▶'}
                </Text>
              </View>
            </View>
            
            {/* Track info */}
            <View style={{ flex: 1 }}>
              <Text 
                style={{ 
                  color: 'white', 
                  fontFamily: 'SpaceGrotesk_700Bold',
                  fontSize: 14,
                  marginBottom: 2
                }} 
                numberOfLines={1}
              >
                {displayTitle}
              </Text>
              <Text 
                style={{ 
                  color: 'rgba(255,255,255,0.7)', 
                  fontFamily: 'Inter_400Regular',
                  fontSize: 12
                }} 
                numberOfLines={1}
              >
                {displayArtist}
              </Text>
            </View>
            
            {/* Expand indicator */}
            <Text style={{ 
              color: 'rgba(255,255,255,0.6)', 
              fontSize: 12,
              marginLeft: 8
            }}>
              {expanded ? '▾' : '▸'}
            </Text>
          </BlurView>
        </LinearGradient>
      </Pressable>
    </View>
  );
}


