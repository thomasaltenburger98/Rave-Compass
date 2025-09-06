import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { HeatmapData, HeatmapPoint } from '@/utils/heatmapData';

interface HeatmapOverlayProps {
  heatmapData: HeatmapData;
  visible: boolean;
  style?: any;
}

// For iOS, we'll create a custom overlay using circles
export const HeatmapOverlay: React.FC<HeatmapOverlayProps> = ({ 
  heatmapData, 
  visible, 
  style 
}) => {
  if (!visible || Platform.OS !== 'ios') {
    return null;
  }

  return (
    <View style={[styles.container, style]} pointerEvents="none">
      {heatmapData.points.map((point, index) => (
        <HeatmapCircle
          key={index}
          point={point}
          maxIntensity={heatmapData.maxIntensity}
          minIntensity={heatmapData.minIntensity}
        />
      ))}
    </View>
  );
};

interface HeatmapCircleProps {
  point: HeatmapPoint;
  maxIntensity: number;
  minIntensity: number;
}

const HeatmapCircle: React.FC<HeatmapCircleProps> = ({ 
  point, 
  maxIntensity, 
  minIntensity 
}) => {
  // Calculate opacity based on weight
  const normalizedWeight = (point.weight - minIntensity) / (maxIntensity - minIntensity);
  const opacity = Math.max(0.1, Math.min(0.8, normalizedWeight * 0.7 + 0.1));
  
  // Calculate size based on radius (approximate conversion to pixels)
  // This is a rough approximation - in a real implementation you'd need proper coordinate conversion
  const size = Math.max(20, Math.min(200, point.radius || 100));
  
  // Calculate color based on intensity
  const getColor = (weight: number) => {
    if (weight >= 0.7) return '#FF4444'; // Red for high intensity
    if (weight >= 0.4) return '#FF8844'; // Orange for medium-high
    if (weight >= 0.2) return '#FFAA44'; // Yellow-orange for medium
    return '#FFDD44'; // Yellow for low intensity
  };

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: getColor(point.weight),
          opacity: opacity,
          // Position would need to be calculated based on map coordinates
          // For now, we'll use a simplified approach
        }
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  circle: {
    position: 'absolute',
    // Note: In a real implementation, you'd need to convert lat/lng to screen coordinates
    // This is a simplified version for demonstration
  },
});
