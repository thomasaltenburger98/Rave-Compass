# Code-Dokumentation - ADE Swipe Festival App

## Übersicht

Dieses Dokument beschreibt detailliert die einzelnen Code-Teile der ADE Swipe Festival App, einschließlich Komponenten, Pages, Services und State Management.

## Inhaltsverzeichnis

1. [App-Struktur](#app-struktur)
2. [Pages (Screens)](#pages-screens)
3. [UI-Komponenten](#ui-komponenten)
4. [Services](#services)
5. [State Management](#state-management)
6. [API-Layer](#api-layer)
7. [Utilities](#utilities)

---

## App-Struktur

### Root Layout (`app/_layout.tsx`)

**Zweck**: Haupt-Layout der App mit globalen Providern und Konfiguration

**Wichtige Features**:
- **Font Loading**: Inter und Space Grotesk Fonts
- **Provider Setup**: QueryClient, LocationProvider
- **Gesture Handler**: React Native Gesture Handler Root
- **Reanimated**: React Native Reanimated Initialisierung

**Code-Struktur**:
```typescript
export default function RootLayout() {
  const [interLoaded] = useInter({ Inter_400Regular, Inter_500Medium });
  const [spaceLoaded] = useSpace({ SpaceGrotesk_400Regular, SpaceGrotesk_700Bold });
  
  return (
    <GestureHandlerRootView style={{ flex:1 }}>
      <QueryClientProvider client={new QueryClient()}>
        <LocationProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </LocationProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
```

### Tab Layout (`app/(tabs)/_layout.tsx`)

**Zweck**: Tab-Navigation mit 5 Haupt-Bereichen

**Tab-Struktur**:
- **Swipe**: Haupt-Swipe-Interface (shuffle icon)
- **Discover**: Event-Discovery (compass icon)
- **Events**: Event-Liste (calendar icon)
- **Favorites**: Favorisierte Events (heart icon)
- **Profile**: Nutzer-Profil (person icon)

**Design-Features**:
- Dunkles Theme mit Glasmorphismus
- Aktive Tab-Farbe: `#FF6B6B`
- Inaktive Tab-Farbe: `rgba(255,255,255,0.5)`

---

## Pages (Screens)

### 1. Swipe Screen (`app/(tabs)/swipe.tsx`)

**Zweck**: Haupt-Swipe-Interface für Musik-Entdeckung

**Funktionalitäten**:
- **Feed Loading**: Lädt Musik-Feed über `useFeedQuery()`
- **Swipe Deck**: Rendert `SwipeDeck` mit Audio-Player
- **Auto-Play**: Automatisches Abspielen der aktiven Karte
- **Error Handling**: Loading- und Error-States

**Wichtige Komponenten**:
```typescript
<SwipeDeck
  items={items}
  onLike={handleLike}
  onSkip={handleSkip}
  renderCard={(item, isActive) => (
    <View>
      <AudioPlayer
        track={item.track}
        artist={item.artist}
        autoPlay={isActive}
      />
      <GlassCard>
        {/* Track und Artist Info */}
        {/* Event Info */}
        {/* Album Art Placeholder */}
        {/* Waveform */}
      </GlassCard>
    </View>
  )}
/>
```

### 2. Discover Screen (`app/(tabs)/discover.tsx`)

**Zweck**: Event-Discovery mit Filter- und Suchfunktionen

**Funktionalitäten**:
- **Suchfunktion**: Volltext-Suche in Event-Namen
- **Filter**: Genre, Vibe, Entfernung, Personalisierung
- **Sortierung**: Nach Likes, Zeit oder Entfernung
- **Real-time Updates**: Live-Kommentare und Like-Updates
- **Haptic Feedback**: Bei Like-Aktionen

**Filter-System**:
```typescript
const FilterButton = ({ title, active, onPress, icon, bgColorGradient }) => {
  // Dynamische Filter-Buttons mit Gradient-Support
  // Haptic Feedback bei Interaktion
  // Visueller Active-State
};
```

**API-Integration**:
- `useUpcomingEventsQuery()`: Lädt kommende Events
- `useEventsSearchQuery()`: Sucht Events basierend auf Parametern
- `useLikeEventMutation()`: Like/Unlike-Funktionalität

### 3. Events Screen (`app/(tabs)/events.tsx`)

**Zweck**: Einfache Event-Liste (aktuell "Coming soon")

**Status**: Placeholder-Implementierung für zukünftige Features

### 4. Favorites Screen (`app/(tabs)/favorites.tsx`)

**Zweck**: Anzeige aller favorisierten Events

**Funktionalitäten**:
- **Likes Store Integration**: Verwendet `useLikesStore`
- **Event Cards**: Rendert `EventCard` für jedes favorisierte Event
- **Like Toggle**: Kann Events aus Favoriten entfernen
- **ScrollView**: Scrollbare Liste der Favoriten

**Code-Struktur**:
```typescript
const likedEvents = LikesService.getLikedEvents();
const likedEventsCount = LikesService.getLikedEventsCount();

// Rendert EventCard für jedes favorisierte Event
{likedEvents.map((event) => (
  <EventCard 
    key={event.id} 
    event={event} 
    showLikeAnimation={false}
    onLikePress={handleLikePress} 
  />
))}
```

### 5. Profile Screen (`app/(tabs)/profile.tsx`)

**Zweck**: Nutzer-Profil und Einstellungen

**Funktionalitäten**:
- **Location Status**: Zeigt Standort-Status über `LocationStatus`-Komponente
- **Settings Placeholder**: Vorbereitet für zukünftige Einstellungen

### 6. Event Detail Screen (`app/event/[id].tsx`)

**Zweck**: Detaillierte Event-Ansicht mit Interaktionsmöglichkeiten

**Funktionalitäten**:
- **Event Information**: Name, Venue, Zeit, Stadt
- **Lineup**: Artist-Liste mit Personalisierungs-Badges
- **Event Stats**: Auslastung, Stimmung, Vibes
- **Rating System**: Bewertung von Stimmung und Auslastung
- **Comments**: Live-Kommentare via Server-Sent Events
- **Actions**: Like, Ticket-Kauf, Kommentar hinzufügen

**Rating Modal**:
```typescript
const RatingSlider = ({ value, onValueChange, title, icon, colors, minLabel, maxLabel }) => {
  // Interaktive Slider für Bewertungen
  // Haptic Feedback bei Änderungen
  // Gradient-basierte Visualisierung
};
```

**Comments System**:
- **Real-time**: Server-Sent Events für Live-Updates
- **Interactive**: Like-Funktionalität für Kommentare
- **Modal**: Add-Comment-Modal mit Validierung

---

## UI-Komponenten

### Swipe-Komponenten

#### SwipeDeck (`src/components/swipe/SwipeDeck.tsx`)

**Zweck**: Haupt-Container für Swipe-Interface

**Funktionalitäten**:
- **Stack Management**: Verwaltet Karten-Stack (top, second, third)
- **Gesture Handling**: Delegiert an `SwipeCardSimple`
- **Callbacks**: `onLike` und `onSkip` für Aktionen
- **Render Props**: Flexible Karten-Darstellung

**Stack-Logic**:
```typescript
const [top, second, third] = useMemo(() => {
  return [stack[0], stack[1], stack[2]];
}, [stack]);

// Rendert drei Karten mit unterschiedlichen Skalierungen
// Top: 100% (aktiv)
// Second: 95% (0.8 opacity)
// Third: 90% (0.6 opacity)
```

#### SwipeCard (`src/components/swipe/SwipeCard.tsx`)

**Zweck**: Erweiterte Swipe-Karte mit Gesture-Handling

**Funktionalitäten**:
- **Pan Gestures**: Erkennt Swipe-Bewegungen
- **Haptic Feedback**: Verschiedene Feedback-Typen
- **Animation**: Smooth-Transitions mit Reanimated
- **Threshold**: 140px für Swipe-Entscheidung

**Gesture Logic**:
```typescript
const pan = Gesture.Pan()
  .onChange((e) => {
    x.value += e.changeX;
    rot.value = x.value / 40; // Rotation basierend auf Position
  })
  .onEnd((e) => {
    const shouldSwipe = Math.abs(x.value) > 140 || Math.abs(velocity) > 500;
    if (shouldSwipe) {
      const direction = x.value > 0 ? 'like' : 'skip';
      fling(direction);
    }
  });
```

### UI-Komponenten

#### GlassCard (`src/components/ui/GlassCard.tsx`)

**Zweck**: Glasmorphismus-Karte mit Gradient-Border

**Design-Features**:
- **Gradient Border**: Dynamische Accent-Farbe
- **Blur Effect**: Expo Blur für Glaseffekt
- **Customizable**: Accent-Farbe und Style-Props

**Struktur**:
```typescript
<View style={[{ borderRadius: 24, overflow: 'hidden' }, style]}>
  <LinearGradient colors={[accentColor + '40', 'transparent', accentColor + '20']}>
    <View style={{ flex: 1, borderRadius: 23, backgroundColor: colors.bg[1] }} />
  </LinearGradient>
  <BlurView intensity={20} tint="dark">
    {children}
  </BlurView>
</View>
```

#### Waveform (`src/components/ui/Waveform.tsx`)

**Zweck**: Audio-Visualisierung mit Skia

**Funktionalitäten**:
- **48 Bars**: Zufällige Höhen für Realismus
- **Progress**: Gefüllte Bars basierend auf Fortschritt
- **Colors**: Accent-Farbe für gefüllte, transparent für leere
- **Performance**: Optimiert mit `useMemo`

**Implementation**:
```typescript
const bars = 48;
const data = useMemo(() => Array.from({ length: bars }, (_, i) => 0.3 + 0.7 * Math.random()), []);
const filled = Math.round(progress * bars);

// Rendert Rect-Komponenten mit dynamischen Farben
```

#### LikeBurst (`src/components/ui/LikeBurst.tsx`)

**Zweck**: Like-Animation mit Lottie

**Funktionalitäten**:
- **Lottie Animation**: `like-burst.json` Animation
- **Conditional Rendering**: Nur bei `visible={true}`
- **Auto-Hide**: Automatisches Ausblenden nach Animation

### Media-Komponenten

#### AudioPlayer (`src/components/media/AudioPlayer.tsx`)

**Zweck**: Multi-Platform Audio-Player

**Funktionalitäten**:
- **Source Detection**: Automatische Erkennung der Audio-Quelle
- **SoundCloud**: Embed-Integration
- **Apple/Spotify**: Preview-URL-Support
- **Auto-Play**: Automatisches Abspielen bei Aktivierung
- **Lifecycle**: Cleanup beim Unmount

**Source-Handling**:
```typescript
if (track.source === 'soundcloud') {
  return <SoundCloudEmbed embedHtml={embedHtml} />;
}

if ((track.source === 'apple' || track.source === 'spotify') && track.previewUrl) {
  return <ApplePreviewPlayer previewUrl={track.previewUrl} />;
}
```

#### LocationStatus (`src/components/ui/LocationStatus.tsx`)

**Zweck**: UI-Komponente für Location-Service-Status und Backend-Integration

**Funktionalitäten**:
- **Location Status**: Zeigt aktuellen Standort und Service-Status
- **Configuration**: Toggle für Background-Updates und GPS-Bursts
- **Backend Status**: Echtzeit-Anzeige der Backend-Update-Status
- **Retry Functionality**: Manuelle Wiederholung fehlgeschlagener Updates
- **Testing**: Test-Button für manuelle Backend-Updates

**Backend-Integration Features**:
```typescript
// Backend status tracking
const [backendStatus, setBackendStatus] = useState<{ count: number; oldestTimestamp?: number }>({ count: 0 });

// Update backend status periodically
useEffect(() => {
  const updateBackendStatus = () => {
    const status = locationService.getFailedBackendUpdatesStatus();
    setBackendStatus(status);
  };

  updateBackendStatus();
  const interval = setInterval(updateBackendStatus, 5000);
  return () => clearInterval(interval);
}, []);

// Retry failed updates
const handleRetryFailedUpdates = async () => {
  await locationService.retryFailedBackendUpdates();
  const status = locationService.getFailedBackendUpdatesStatus();
  setBackendStatus(status);
};

// Test backend update
const handleTestBackendUpdate = async () => {
  await locationService.testBackendUpdate();
  const status = locationService.getFailedBackendUpdatesStatus();
  setBackendStatus(status);
};
```

**UI-Elemente**:
- **Status-Anzeige**: Aktueller Standort, Genauigkeit, Zeitstempel
- **Configuration Toggles**: Background-Updates, GPS-Bursts
- **Backend Status**: Anzahl fehlgeschlagener Updates
- **Action Buttons**: Refresh Location, Retry Failed Updates, Test Backend Update
- **User ID Display**: Zeigt "1 (Testing)" für Test-Zwecke

---

## Services

### LocationService (`src/services/LocationService.ts`)

**Zweck**: Umfassender Location-Service mit Background-Updates

**Hauptfunktionalitäten**:

#### 1. Background Location Tracking
```typescript
export interface LocationServiceConfig {
  enableBackgroundUpdates: boolean;
  coarseDistanceInterval: number;
  coarseTimeIntervalMs: number;
  gpsBurstTimeoutMs: number;
  cooldownMs: number;
  hysteresisMeters: number;
  mode: TravelMode;
  etaMinMinutes: number;
  etaPercent: number;
  significantChangesOnly: boolean;
}
```

#### 2. Travel Mode Support
```typescript
export const THRESHOLDS: Record<TravelMode, { dist: number; etaMin: number; etaPct: number; cooldownMs: number }> = {
  walk:   { dist: 220,  etaMin: 2, etaPct: 0.20, cooldownMs: 120_000 },
  bike:   { dist: 420,  etaMin: 3, etaPct: 0.25, cooldownMs: 120_000 },
  transit:{ dist: 520,  etaMin: 5, etaPct: 0.25, cooldownMs: 180_000 },
  car:    { dist: 1000, etaMin: 5, etaPct: 0.30, cooldownMs: 180_000 },
};
```

#### 3. Task Management
- **Location Task**: Background-Location-Updates
- **Background Fetch**: Periodische GPS-Bursts
- **Permission Handling**: Granulare Berechtigungen

#### 4. ETA-Berechnung
```typescript
export function distanceMeters(a: LatLng, b: LatLng): number {
  // Haversine-Formel für Distanz-Berechnung
  const EARTH_RADIUS_M = 6371e3;
  // ... Berechnung
}
```

#### 5. Backend-Integration
```typescript
/** Update ETA using high-accuracy GPS data */
private async updateBackendWithGpsData(data: LocationData) {
  try {
    const userId = "1"; // For testing
    
    await updateUserLocation(userId, {
      latitude: data.latitude,
      longitude: data.longitude
    });
    
    this.lastBackendUpdate = new Date();
    console.log(`[LOCATION] Backend updated with GPS data for user ${userId}`);
  } catch (error) {
    console.error(`[LOCATION] Failed to update backend with GPS data:`, error);
    
    // Add to failed updates queue for retry
    this.failedBackendUpdates.push({
      data,
      timestamp: Date.now(),
      retryCount: 0
    });
  }
}
```

#### 6. Retry-Mechanismus
```typescript
/** Process failed backend updates with retry logic */
private async processFailedUpdates() {
  const updatesToRetry = this.failedBackendUpdates.filter(
    update => now - update.timestamp > this.retryDelayMs && update.retryCount < this.maxRetries
  );
  
  for (const update of updatesToRetry) {
    try {
      await updateUserLocation("1", {
        latitude: update.data.latitude,
        longitude: update.data.longitude
      });
      
      // Remove from failed updates
      this.failedBackendUpdates = this.failedBackendUpdates.filter(u => u !== update);
    } catch (error) {
      update.retryCount++;
      if (update.retryCount >= this.maxRetries) {
        // Remove if max retries reached
        this.failedBackendUpdates = this.failedBackendUpdates.filter(u => u !== update);
      }
    }
  }
}
```

#### 7. Öffentliche Methoden
```typescript
// Manually trigger retry of failed backend updates
public async retryFailedBackendUpdates(): Promise<void>

// Get status of failed backend updates
public getFailedBackendUpdatesStatus(): { count: number; oldestTimestamp?: number }

// Clear old failed updates (older than 1 hour)
public clearOldFailedUpdates(): void

// Test method to manually trigger a backend update
public async testBackendUpdate(): Promise<void>
```

### LikesService (`src/services/likesService.ts`)

**Zweck**: Service für Like-Management

**Funktionalitäten**:
- **Toggle Like**: Ein/Aus-Schalten von Likes
- **Haptic Feedback**: Verschiedene Feedback-Typen
- **API Integration**: Backend-Synchronisation
- **Error Handling**: Robuste Fehlerbehandlung

**API-Methoden**:
```typescript
static async toggleEventLike(event: Event): Promise<boolean>
static isEventLiked(eventId: string): boolean
static getLikedEvents(): Event[]
static getLikedEventsCount(): number
static async likeEvent(event: Event): Promise<void>
static async unlikeEvent(eventId: string): Promise<void>
```

---

## State Management

### Zustand Stores

#### 1. Location Store (`src/state/useLocationStore.ts`)

**Zweck**: Globaler Location-State

**State-Struktur**:
```typescript
interface LocationState {
  currentLocation: LocationData | null;
  lastKnownLocation: LocationData | null;
  isInitialized: boolean;
  isLocationEnabled: boolean;
  hasLocationPermission: boolean;
  hasBackgroundPermission: boolean;
  config: LocationServiceConfig;
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
}
```

**Actions**:
- `initialize()`: Initialisiert Location-Service
- `requestLocationUpdate()`: Fordert Location-Update an
- `updateConfig()`: Aktualisiert Konfiguration
- `setLocation()`: Setzt neue Location
- `clearError()`: Löscht Fehler
- `cleanup()`: Bereinigt Ressourcen

#### 2. Likes Store (`src/state/useLikesStore.ts`)

**Zweck**: Like-State mit Persistierung

**Features**:
- **AsyncStorage**: Persistierung über App-Restarts
- **Set Management**: Effiziente ID-Lookups
- **Serialization**: Automatische Set/Array-Konvertierung

**State-Struktur**:
```typescript
type LikesState = {
  likedEvents: Record<string, Event>;
  likedEventIds: Set<string>;
  isLiked: (eventId: string) => boolean;
  likeEvent: (event: Event) => void;
  unlikeEvent: (eventId: string) => void;
  toggleLike: (event: Event) => boolean;
  getLikedEvents: () => Event[];
  getLikedEventsCount: () => number;
};
```

#### 3. Player Store (`src/state/usePlayerStore.ts`)

**Zweck**: Audio-Player-State

**State-Struktur**:
```typescript
type PlayerState = {
  current?: { 
    trackId: string; 
    artistId?: string; 
    trackTitle?: string; 
    artistName?: string; 
  };
  isPlaying: boolean;
  progress: number;
  duration: number;
  source: PlayerSource;
  play: (item) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setProgress: (p: number, d?: number) => void;
};
```

#### 4. UI Store (`src/state/useUIStore.ts`)

**Zweck**: UI-State für Modals und Theme

**State-Struktur**:
```typescript
type UIState = {
  theme: 'dark';
  modals: Record<string, boolean>;
  setModal: (key: string, open: boolean) => void;
};
```

---

## API-Layer

### API Client (`src/api/client.ts`)

**Zweck**: Axios-basierter HTTP-Client

**Konfiguration**:
```typescript
export const API_BASE_URL = (Constants.expoConfig?.extra as any)?.API_BASE_URL ?? 'https://dummy.api.local';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});
```

### API Endpoints (`src/api/endpoints.ts`)

**Zweck**: API-Endpoint-Definitionen

**Feed-API**:
```typescript
export async function getFeedNext(userId?: string): Promise<FeedItem[]>
export async function postFeedback(payload): Promise<{ ok: true }>
```

**Location-API**:
```typescript
export async function updateUserLocation(userId: string, location: { latitude: number; longitude: number }): Promise<void>
```

**Event-API**:
```typescript
export async function getAllEvents(skip?: number, take?: number): Promise<Event[]>
export async function searchEvents(params): Promise<Event[]>
export async function getUpcomingEvents(city?: string, limit?: number, skip?: number): Promise<Event[]>
export async function getEventById(id: string): Promise<Event>
export async function likeEvent(id: string, like: boolean): Promise<void>
export async function rateEvent(id: string, ratings): Promise<void>
```

**Real-time API**:
```typescript
export function subscribeToComments(eventId: string, handlers): () => void
export async function getComments(eventId: string): Promise<Comment[]>
export async function postComment(eventId: string, comment: string): Promise<void>
```

### React Query Hooks (`src/api/hooks.ts`)

**Zweck**: React Query Integration für Caching und Synchronisation

**Query Hooks**:
```typescript
export function useFeedQuery()
export function useAllEventsQuery(params?)
export function useEventsSearchQuery(params)
export function useUpcomingEventsQuery(params?)
export function useEventQuery(id: string)
export function useCommentsQuery(eventId?: string)
```

**Mutation Hooks**:
```typescript
export function useFeedbackMutation()
export function useLikeEventMutation()
export function useRateEventMutation()
export function usePostCommentMutation()
```

**Features**:
- **Automatic Caching**: React Query Caching
- **Background Updates**: Automatische Datenaktualisierung
- **Optimistic Updates**: Sofortige UI-Updates
- **Error Handling**: Robuste Fehlerbehandlung
- **Invalidation**: Intelligente Cache-Invalidierung

---

## Utilities

### Types (`src/utils/types.ts`)

**Zweck**: TypeScript-Typdefinitionen

**Core Types**:
```typescript
export type Artist = {
  id: string;
  name: string;
  image?: string;
  aliases?: string[];
  soundcloudUrl?: string;
  appleId?: string;
  spotifyId?: string;
  genre?: Genre;
  subgenres?: Subgenre[];
  facets?: Facet[];
  personalized?: boolean;
};

export type Event = {
  id: string;
  name: string;
  venue?: string;
  startAt: string;
  endAt?: string;
  city: string;
  image?: string;
  ticketUrl?: string;
  sourceUrl?: string;
  lineup?: Lineup[];
  likes?: number;
  capacity?: number;
  mood?: number;
  facets?: EventFacet[] | string[];
};

export type Track = {
  id: string;
  artistId: string;
  title: string;
  source: 'apple' | 'soundcloud' | 'spotify' | 'youtube';
  previewUrl?: string;
  embedHtml?: string;
  releaseDate?: string;
  popularity?: number;
  bpm?: number;
  loudness?: number;
};
```

### Theme (`src/theme/tokens.ts`)

**Zweck**: Design-System-Tokens

**Color Palette**:
```typescript
export const colors = {
  bg: {
    0: '#0B0C10',
    1: '#0F1115',
    2: '#111827',
  },
  accent: {
    techno: '#00E6FF',
    hard: '#FF2DF0',
    dnb: '#B6FF2E',
  },
  glass: {
    bg: 'rgba(255,255,255,0.05)',
    border: 'rgba(255,255,255,0.1)',
  },
};
```

### Format Utils (`src/utils/format.ts`)

**Zweck**: Formatierungs-Hilfsfunktionen

**Funktionen**:
- Datum-Formatierung
- Zeit-Formatierung
- Relative Zeit-Berechnung
- Text-Formatierung

---

## Zusammenfassung

Die ADE Swipe Festival App verwendet eine moderne, modulare Architektur mit:

### **Stärken**:
- **Modulare Komponenten**: Wiederverwendbare UI-Komponenten
- **Type Safety**: Vollständige TypeScript-Integration
- **Performance**: Optimierte Rendering und Caching
- **Real-time**: Server-Sent Events für Live-Updates
- **Offline-First**: Lokale State-Persistierung
- **Accessibility**: Haptic Feedback und intuitive Gesten

### **Technische Highlights**:
- **React Query**: Intelligentes Caching und Synchronisation
- **Zustand**: Einfaches und performantes State Management
- **Reanimated**: Flüssige Animationen und Gesten
- **Skia**: Hardware-beschleunigte Grafiken
- **Expo**: Cross-Platform-Entwicklung
- **Background Tasks**: Intelligente Location-Updates

### **Architektur-Prinzipien**:
- **Separation of Concerns**: Klare Trennung von UI, Logic und Data
- **Composition over Inheritance**: Komponenten-basierte Architektur
- **Performance First**: Optimierte Rendering-Performance
- **Developer Experience**: Type Safety und IntelliSense
- **Maintainability**: Modulare und testbare Struktur

Diese Dokumentation dient als Referenz für Entwickler, die an der App arbeiten oder sie erweitern möchten.
