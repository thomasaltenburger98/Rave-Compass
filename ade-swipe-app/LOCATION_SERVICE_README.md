# 🗺️ Location Service - ADE Swipe App

## Übersicht

Der **Location Service** implementiert eine stromsparende, hybride Standortverfolgung für die ADE Swipe App. Er kombiniert passive Überwachung mit präzisen GPS-Bursts für optimale Batterieleistung und Genauigkeit.

## 🏗️ Architektur

### Hybrid-Strategie
- **Passives Monitoring**: Significant Location Change (iOS) + FusedLocation (Android)
- **GPS-Bursts**: Temporäre High-Accuracy-Updates alle 5 Minuten, sonst alle 20 Minuten 
- **Intelligente Trigger**: Adaptive Intervalle basierend auf Bewegungsmustern
- **Background-Processing**: Standort-Updates auch bei geschlossener App

### Stromsparende Features
- **Coarse Updates**: 250-500 Meter Genauigkeit für normale Updates
- **GPS-Bursts**: Nur 30 Sekunden High-Accuracy pro Zyklus
- **Hysterese**: 250m Mindestabstand zwischen Updates
- **Duty-Cycling**: 20-Minuten-Intervalle mit adaptiver Reduktion auf 5 Minuten

## 📱 Installation

### 1. Dependencies installieren
```bash
npm install expo-background-fetch expo-task-manager
```

### 2. App-Konfiguration aktualisieren
Die `app.config.ts` wurde bereits mit den notwendigen Berechtigungen aktualisiert:
- Location-Berechtigungen (Foreground + Background)
- Background-Modes für iOS
- Android-Permissions
- Expo-Location-Plugin-Konfiguration

### 3. App neu bauen
```bash
npx expo prebuild --clean
```

## 🔧 Verwendung

### Location Service initialisieren
```typescript
import { locationService } from '@/services/LocationService';

// Service initialisieren
await locationService.initialize();

// Auf Standort-Änderungen reagieren
locationService.onLocationChange((location) => {
  console.log('Neuer Standort:', location);
});
```

### Location Store verwenden
```typescript
import { useLocationStore, useCurrentLocation } from '@/state/useLocationStore';

function MyComponent() {
  const currentLocation = useCurrentLocation();
  const { requestLocationUpdate } = useLocationStore();
  
  // Standort manuell aktualisieren
  const handleRefresh = async () => {
    await requestLocationUpdate();
  };
}
```

### Location Status anzeigen
```typescript
import { LocationStatus } from '@/components/ui/LocationStatus';

function ProfileScreen() {
  return (
    <ScrollView>
      <LocationStatus />
      {/* Weitere Profile-Inhalte */}
    </ScrollView>
  );
}
```

## ⚙️ Konfiguration

### Standard-Einstellungen
```typescript
const defaultConfig = {
  enableBackgroundUpdates: true,    // Background-Updates aktivieren
  enableGPSBursts: true,           // GPS-Bursts aktivieren
  coarseUpdateInterval: 1200000,   // 20 Minuten (ms)
  gpsBurstDuration: 30000,         // 30 Sekunden (ms)
};
```

### Konfiguration anpassen
```typescript
import { useLocationStore } from '@/state/useLocationStore';

const { updateConfig } = useLocationStore();

// Update-Intervall auf 10 Minuten reduzieren
updateConfig({ coarseUpdateInterval: 600000 });

// GPS-Bursts deaktivieren
updateConfig({ enableGPSBursts: false });
```

## 📊 Location Data Format

```typescript
interface LocationData {
  latitude: number;        // Breitengrad
  longitude: number;       // Längengrad
  accuracy: number;        // Genauigkeit in Metern
  timestamp: number;       // Unix-Timestamp
  isHighAccuracy: boolean; // High-Accuracy-Flag
}
```

## 🔄 Background Processing

### iOS
- **UIBackgroundModes**: `location`, `background-fetch`, `background-processing`
- **Permissions**: `NSLocationAlwaysAndWhenInUseUsageDescription`
- **Significant Location Changes**: Automatische Updates bei relevanten Positionsänderungen

### Android
- **Permissions**: `ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE`
- **FusedLocation**: Intelligente Standort-Updates basierend auf Bewegungsmustern
- **Background Fetch**: Regelmäßige Updates alle 15+ Minuten

## 🔗 Backend-Integration

### Automatische Location-Updates
Der Location Service sendet automatisch GPS-Daten an das Backend:

```typescript
// Backend-Update wird automatisch bei GPS-Bursts ausgelöst
await locationService.updateBackendWithGpsData(locationData);
```

### API-Endpoint
- **URL**: `POST /user/{userId}/location`
- **Payload**: `{ latitude: number, longitude: number }`
- **User ID**: Aktuell hardcoded als "1" für Testing

### Retry-Mechanismus
- **Automatische Wiederholung**: Bis zu 3 Versuche bei Fehlern
- **Verzögerung**: 5 Sekunden zwischen Wiederholungen
- **Queue-Management**: Fehlgeschlagene Updates werden in einer Queue gespeichert
- **Cleanup**: Alte fehlgeschlagene Updates (>1 Stunde) werden automatisch gelöscht

### Status-Monitoring
```typescript
// Status der fehlgeschlagenen Updates abrufen
const status = locationService.getFailedBackendUpdatesStatus();
console.log(`Failed updates: ${status.count}`);

// Manuell fehlgeschlagene Updates wiederholen
await locationService.retryFailedBackendUpdates();
```

### Testing
- **Test-Button**: In der LocationStatus-Komponente verfügbar
- **Manuelle Updates**: `locationService.testBackendUpdate()`
- **Status-Anzeige**: Echtzeit-Anzeige der Backend-Status in der UI

## 🚀 Nächste Schritte

### Phase 1: Grundfunktionalität ✅
- [x] Location Service mit Hybrid-Strategie
- [x] Background-Processing
- [x] Stromsparende Location-Updates
- [x] UI-Integration (LocationStatus)
- [x] Backend-Integration für Location-Updates

### Phase 2: ETA-Integration (Später)
- [ ] ETA-Berechnung basierend auf Standort
- [ ] ETA-Anzeige in EventCard
- [ ] ETA-API-Integration
- [ ] Routen-Optimierung

### Phase 3: Erweiterte Features (Später)
- [ ] Externe ETA-APIs (Google Maps, Transit)
- [ ] Verkehrsinformationen
- [ ] Predictive ETA
- [ ] Offline-Support

## 🐛 Troubleshooting

### Häufige Probleme

#### 1. Location-Permission verweigert
```typescript
// Berechtigung manuell anfordern
import * as Location from 'expo-location';

const { status } = await Location.requestForegroundPermissionsAsync();
if (status !== 'granted') {
  // Benutzer über Berechtigung informieren
}
```

#### 2. Background-Updates funktionieren nicht
- iOS: `Settings > Privacy > Location Services > ADE Swipe App > Always`
- Android: `Settings > Apps > ADE Swipe App > Permissions > Location > Allow all the time`

#### 3. Hoher Batterieverbrauch
- GPS-Bursts reduzieren: `updateConfig({ enableGPSBursts: false })`
- Update-Intervall erhöhen: `updateConfig({ coarseUpdateInterval: 1800000 })` // 30 min

### Debug-Logs aktivieren
```typescript
// In der LocationStatus Component sind bereits Debug-Logs integriert
// Schauen Sie in die Konsole für detaillierte Informationen
```

## 📚 Weitere Ressourcen

- [Expo Location Documentation](https://docs.expo.dev/versions/latest/sdk/location/)
- [Expo Background Fetch](https://docs.expo.dev/versions/latest/sdk/background-fetch/)
- [Expo Task Manager](https://docs.expo.dev/versions/latest/sdk/task-manager/)
- [iOS Location Guidelines](https://developer.apple.com/design/human-interface-guidelines/location)
- [Android Location Best Practices](https://developer.android.com/guide/topics/location/strategies)

## 🤝 Support

Bei Fragen oder Problemen:
1. Debug-Logs in der Konsole prüfen
2. LocationStatus Component in der Profile-Seite überprüfen
3. Berechtigungen in den Geräteeinstellungen kontrollieren
4. App neu bauen nach Konfigurationsänderungen
