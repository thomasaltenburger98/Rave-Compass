import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import type { EventMapProps } from './EventMap.types';

export function EventMap({ style }: EventMapProps) {
  useEffect(() => {
    console.warn('EventMap is not available on Android. The map view has been disabled.');
  }, []);

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>Karte nicht verfügbar</Text>
      <Text style={styles.message}>
        Die Kartenansicht wird auf Android derzeit nicht unterstützt. Bitte nutze die Event-Liste,
        um Veranstaltungen zu entdecken.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  title: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 18,
    color: 'white',
    marginBottom: 12,
  },
  message: {
    fontFamily: 'SpaceGrotesk_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 20,
  },
});
