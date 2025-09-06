import { ReactNode } from 'react';
import { View, ViewStyle } from 'react-native';
import { Canvas, Circle, BlurMask, Paint } from '@shopify/react-native-skia';

type Props = { color?: string; intensity?: number; radius?: number; style?: ViewStyle; children?: ReactNode };

export function Glow({ color = '#00E6FF', intensity = 0.6, radius = 80, style, children }: Props) {
  return (
    <View style={[{ position: 'relative' }, style]}>
      <Canvas style={{ position: 'absolute', inset: 0 }}>
        <Paint color={color} opacity={intensity} />
        <Circle cx={120} cy={120} r={radius} color={color} opacity={intensity}>
          <BlurMask blur={40} style="inner" />
        </Circle>
      </Canvas>
      {children}
    </View>
  );
}


