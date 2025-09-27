import { Event } from '@/utils/types';

export interface EventMapProps {
  events?: Event[];
  onEventSelected?: (event: Event) => void;
  style?: any;
  mapType?: 'normal' | 'satellite' | 'hybrid';
  showsUserLocation?: boolean;
  showHeatmap?: boolean;
  onCenterUserLocation?: () => void;
}
