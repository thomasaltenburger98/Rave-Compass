export interface HeatmapPoint {
  latitude: number;
  longitude: number;
  weight: number; // 0-1, represents intensity
  radius?: number; // in meters, default 100
}

export interface HeatmapData {
  points: HeatmapPoint[];
  maxIntensity: number;
  minIntensity: number;
}

// Demo heatmap data for Amsterdam area
export const demoHeatmapData: HeatmapData = {
  points: [
    // High intensity areas (popular venues)
    { latitude: 52.3676, longitude: 4.9041, weight: 0.9, radius: 200 }, // Shelter Amsterdam
    { latitude: 52.3584, longitude: 4.8811, weight: 0.8, radius: 180 }, // Paradiso
    { latitude: 52.3606, longitude: 4.8847, weight: 0.85, radius: 190 }, // Melkweg
    { latitude: 52.3547, longitude: 4.8339, weight: 0.7, radius: 150 }, // De School
    
    // Medium intensity areas
    { latitude: 52.3700, longitude: 4.8900, weight: 0.6, radius: 120 }, // Central area
    { latitude: 52.3650, longitude: 4.9000, weight: 0.5, radius: 100 }, // Near center
    { latitude: 52.3620, longitude: 4.8750, weight: 0.55, radius: 110 }, // West area
    { latitude: 52.3750, longitude: 4.9200, weight: 0.45, radius: 90 }, // East area
    
    // Lower intensity areas (smaller venues/events)
    { latitude: 52.3680, longitude: 4.8950, weight: 0.3, radius: 80 },
    { latitude: 52.3630, longitude: 4.8850, weight: 0.35, radius: 85 },
    { latitude: 52.3720, longitude: 4.9100, weight: 0.25, radius: 70 },
    { latitude: 52.3590, longitude: 4.8700, weight: 0.4, radius: 95 },
    { latitude: 52.3760, longitude: 4.9300, weight: 0.2, radius: 60 },
    { latitude: 52.3610, longitude: 4.8800, weight: 0.3, radius: 80 },
    { latitude: 52.3740, longitude: 4.9150, weight: 0.25, radius: 70 },
    { latitude: 52.3570, longitude: 4.8650, weight: 0.35, radius: 85 },
    
    // Scattered smaller events
    { latitude: 52.3690, longitude: 4.8980, weight: 0.15, radius: 50 },
    { latitude: 52.3640, longitude: 4.8880, weight: 0.2, radius: 60 },
    { latitude: 52.3710, longitude: 4.9050, weight: 0.18, radius: 55 },
    { latitude: 52.3580, longitude: 4.8750, weight: 0.22, radius: 65 },
    { latitude: 52.3730, longitude: 4.9250, weight: 0.12, radius: 45 },
    { latitude: 52.3600, longitude: 4.8850, weight: 0.16, radius: 50 },
    { latitude: 52.3750, longitude: 4.9350, weight: 0.14, radius: 48 },
    { latitude: 52.3560, longitude: 4.8600, weight: 0.19, radius: 58 },
  ],
  maxIntensity: 0.9,
  minIntensity: 0.12
};

// Generate additional random heatmap points for more realistic distribution
export const generateRandomHeatmapData = (count: number = 20): HeatmapPoint[] => {
  const points: HeatmapPoint[] = [];
  
  // Amsterdam bounds
  const minLat = 52.35;
  const maxLat = 52.38;
  const minLng = 4.85;
  const maxLng = 4.95;
  
  for (let i = 0; i < count; i++) {
    const latitude = minLat + Math.random() * (maxLat - minLat);
    const longitude = minLng + Math.random() * (maxLng - minLng);
    const weight = Math.random() * 0.4 + 0.1; // 0.1 to 0.5
    const radius = Math.random() * 60 + 40; // 40 to 100 meters
    
    points.push({ latitude, longitude, weight, radius });
  }
  
  return points;
};

// Combined demo data with random points
export const getFullHeatmapData = (): HeatmapData => {
  const randomPoints = generateRandomHeatmapData(25);
  return {
    points: [...demoHeatmapData.points, ...randomPoints],
    maxIntensity: 0.9,
    minIntensity: 0.1
  };
};
