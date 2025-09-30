import { Event } from '@/utils/types';
import { EventCountBadgeRef } from 'app/components/EventCountBadge';

export interface EventMapProps {
  events?: Event[];
  onEventSelected?: (event: Event | null) => void;
  style?: any;
  mapType?: 'normal' | 'satellite' | 'hybrid';
  showsUserLocation?: boolean;
  showHeatmap?: boolean;
  onCenterUserLocation?: () => void;
  eventCountBadgeRef?: React.RefObject<EventCountBadgeRef | null>;
}
