import { getHeatmapPoints, HeatmapPoint } from '@/api/endpoints';

export interface HeatmapData {
  points: HeatmapPoint[];
  maxIntensity: number;
  minIntensity: number;
}

// Fetch heatmap data from backend
export const getFullHeatmapData = async (): Promise<HeatmapData> => {
  try {
    const points = await getHeatmapPoints();
    const weights = points.map((p) => p.weight);
    return {
      points,
      maxIntensity: weights.length ? Math.max(...weights) : 0,
      minIntensity: weights.length ? Math.min(...weights) : 0,
    };
  } catch (error) {
    console.error('Failed to load heatmap data:', error);
    return { points: [], maxIntensity: 0, minIntensity: 0 };
  }
};

