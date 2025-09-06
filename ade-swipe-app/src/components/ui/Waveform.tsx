import { useMemo } from 'react';
import { Canvas, Rect } from '@shopify/react-native-skia';

type Props = { width: number; height: number; progress?: number };

export function Waveform({ width, height, progress = 0 }: Props) {
  const bars = 48;
  const data = useMemo(() => Array.from({ length: bars }, (_, i) => 0.3 + 0.7 * Math.random()), []);
  const filled = Math.round(progress * bars);
  const gap = 3;
  const barWidth = (width - gap * (bars - 1)) / bars;
  return (
    <Canvas style={{ width, height }}>
      {data.map((v, i) => {
        const h = Math.max(4, v * height);
        const x = i * (barWidth + gap);
        const y = (height - h) / 2;
        const color = i <= filled ? '#00E6FF' : 'rgba(255,255,255,0.4)';
        return <Rect key={i} x={x} y={y} width={barWidth} height={h} color={color} r={barWidth / 2} />;
      })}
    </Canvas>
  );
}


