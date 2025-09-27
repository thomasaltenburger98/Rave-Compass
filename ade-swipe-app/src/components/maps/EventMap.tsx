import React from 'react';
import { Platform } from 'react-native';

import type { EventMapProps } from './EventMap.types';

type EventMapComponent = React.ComponentType<EventMapProps>;

function loadEventMap(): EventMapComponent {
  if (Platform.OS === 'android') {
    const { EventMap: AndroidEventMap } = require('./EventMap.android');
    return AndroidEventMap as EventMapComponent;
  }

  const { EventMap: IOSEventMap } = require('./EventMap.ios');
  return IOSEventMap as EventMapComponent;
}

const EventMapComponent = loadEventMap();

export function EventMap(props: EventMapProps) {
  return <EventMapComponent {...props} />;
}

export type { EventMapProps };
