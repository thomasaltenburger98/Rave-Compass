import { ReactNode } from 'react';
import { View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';

type Props = { children: ReactNode; accentColor?: string; style?: ViewStyle };

export function GlassCard({ children, accentColor = colors.accent.techno, style }: Props) {
  return (
    <View style={[{ borderRadius: 24, overflow: 'hidden' }, style]}>
      {/* Gradient border */}
      <LinearGradient
        colors={[accentColor + '40', 'transparent', accentColor + '20']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 24,
          padding: 1,
        }}
      >
        <View style={{ flex: 1, borderRadius: 23, backgroundColor: colors.bg[1] }} />
      </LinearGradient>
      
      {/* Glass content */}
      <BlurView 
        intensity={20} 
        tint="dark" 
        style={{ 
          flex: 1,
          padding: 24, 
          backgroundColor: colors.glass.bg,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: colors.glass.border,
        }}
      >
        {children}
      </BlurView>
    </View>
  );
}


