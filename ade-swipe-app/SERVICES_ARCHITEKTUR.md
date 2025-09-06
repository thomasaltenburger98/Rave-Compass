# Services-Architektur - ADE Swipe Festival App

## Übersicht

Dieses Dokument beschreibt die Service-Layer-Architektur der ADE Swipe Festival App, einschließlich Location-Service, Likes-Service und State Management.

## Inhaltsverzeichnis

1. [LocationService](#locationservice)
2. [LikesService](#likesservice)
3. [State Management](#state-management)
4. [API-Layer](#api-layer)
5. [Background Tasks](#background-tasks)
6. [Error Handling](#error-handling)

---

## LocationService

**Datei**: `src/services/LocationService.ts`

**Zweck**: Umfassender Location-Service mit Background-Updates, ETA-Berechnung und intelligenter Batterie-Optimierung

### Architektur-Übersicht

```typescript
class LocationService {
  // Singleton Pattern
  private static instance: LocationService;
  
  // Configuration
  private config: LocationServiceConfig;
  
  // State Management
  private currentLocation: LocationData | null;
  private lastKnownLocation: LocationData | null;
  
  // Background Tasks
  private locationTask: LocationTask;
  private backgroundFetchTask: BackgroundFetchTask;
  
  // Callbacks
  private onLocationChangeCallback: ((location: LocationData) => void) | null;
}
```

### Konfiguration

```typescript
export interface LocationServiceConfig {
  enableBackgroundUpdates: boolean;        // Background-Location-Updates
  coarseDistanceInterval: number;          // Distanz-Intervall für Updates
  coarseTimeIntervalMs: number;            // Zeit-Intervall für Updates
  gpsBurstTimeoutMs: number;               // GPS-Burst-Timeout
  cooldownMs: number;                      // Cooldown zwischen Updates
  hysteresisMeters: number;                // Hysterese für Updates
  mode: TravelMode;                        // Fortbewegungsart
  etaMinMinutes: number;                   // Minimale ETA-Zeit
  etaPercent: number;                      // ETA-Prozent-Schwelle
  significantChangesOnly: boolean;         // Nur signifikante Änderungen
}
```

### Travel Mode Support

```typescript
export const THRESHOLDS: Record<TravelMode, { 
  dist: number; 
  etaMin: number; 
  etaPct: number; 
  cooldownMs: number 
}> = {
  walk:   { dist: 220,  etaMin: 2, etaPct: 0.20, cooldownMs: 120_000 },
  bike:   { dist: 420,  etaMin: 3, etaPct: 0.25, cooldownMs: 120_000 },
  transit:{ dist: 520,  etaMin: 5, etaPct: 0.25, cooldownMs: 180_000 },
  car:    { dist: 1000, etaMin: 5, etaPct: 0.30, cooldownMs: 180_000 },
};
```

### Hauptfunktionalitäten

#### 1. Initialisierung

```typescript
async initialize(): Promise<boolean> {
  try {
    // Berechtigungen prüfen
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return false;
    
    // Background Tasks registrieren
    await this.registerBackgroundTasks();
    
    // Initiale Location abrufen
    const initialLocation = await this.requestLocationUpdate();
    if (initialLocation) {
      this.currentLocation = initialLocation;
      this.onLocationChangeCallback?.(initialLocation);
    }
    
    return true;
  } catch (error) {
    console.error('LocationService initialization failed:', error);
    return false;
  }
}
```

#### 2. Permission Management

```typescript
private async requestPermissions(): Promise<boolean> {
  // iOS: Granulare Berechtigungen
  if (Platform.OS === 'ios') {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return false;
    
    const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
    return backgroundStatus.status === 'granted';
  }
  
  // Android: Einheitliche Berechtigung
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}
```

#### 3. Background Location Updates

```typescript
private async startBackgroundLocationUpdates(): Promise<void> {
  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: this.config.coarseTimeIntervalMs,
    distanceInterval: this.config.coarseDistanceInterval,
    foregroundService: {
      notificationTitle: 'ADE Swipe - Location Updates',
      notificationBody: 'Tracking your location for event recommendations',
      notificationColor: '#00E6FF',
    },
  });
}
```

#### 4. ETA-Berechnung

```typescript
export function distanceMeters(a: LatLng, b: LatLng): number {
  const EARTH_RADIUS_M = 6371e3;
  const lat1Rad = a.latitude * Math.PI / 180;
  const lat2Rad = b.latitude * Math.PI / 180;
  const deltaLatRad = (b.latitude - a.latitude) * Math.PI / 180;
  const deltaLngRad = (b.longitude - a.longitude) * Math.PI / 180;
  
  const a_calc = Math.sin(deltaLatRad/2)**2 + 
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(deltaLngRad/2)**2;
  
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a_calc), Math.sqrt(1 - a_calc));
}

async calculateETA(destination: LatLng): Promise<number | null> {
  if (!this.currentLocation) return null;
  
  const distance = distanceMeters(this.currentLocation, destination);
  const threshold = THRESHOLDS[this.config.mode];
  
  // ETA basierend auf Fortbewegungsart
  const baseTime = distance / this.getSpeedForMode(this.config.mode);
  const etaMinutes = Math.max(threshold.etaMin, baseTime);
  
  return etaMinutes;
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

#### 7. GPS Burst System

```typescript
async triggerGpsBurst(): Promise<void> {
  const now = Date.now();
  const lastBurst = await this.getLastBurstTime();
  
  // Cooldown prüfen
  if (now - lastBurst < this.config.cooldownMs) {
    console.log('GPS burst on cooldown');
    return;
  }
  
  // High-accuracy Location für kurze Zeit
  const subscription = await Location.watchPositionAsync({
    accuracy: Location.Accuracy.Highest,
    timeInterval: 1000,
    distanceInterval: 0,
  }, (location) => {
    this.handleHighAccuracyLocation(location);
  });
  
  // Timeout für GPS Burst
  setTimeout(() => {
    subscription.remove();
    this.setLastBurstTime(now);
  }, this.config.gpsBurstTimeoutMs);
}
```

#### 8. Öffentliche Methoden für Backend-Integration

```typescript
/** Manually trigger retry of failed backend updates */
public async retryFailedBackendUpdates(): Promise<void> {
  await this.processFailedUpdates();
}

/** Get status of failed backend updates */
public getFailedBackendUpdatesStatus(): { count: number; oldestTimestamp?: number } {
  if (this.failedBackendUpdates.length === 0) {
    return { count: 0 };
  }
  
  const oldestTimestamp = Math.min(...this.failedBackendUpdates.map(u => u.timestamp));
  return {
    count: this.failedBackendUpdates.length,
    oldestTimestamp
  };
}

/** Clear old failed updates (older than 1 hour) */
public clearOldFailedUpdates(): void {
  const oneHourAgo = Date.now() - (60 * 60 * 1000);
  const initialCount = this.failedBackendUpdates.length;
  
  this.failedBackendUpdates = this.failedBackendUpdates.filter(
    update => update.timestamp > oneHourAgo
  );
  
  const clearedCount = initialCount - this.failedBackendUpdates.length;
  if (clearedCount > 0) {
    console.log(`[LOCATION] Cleared ${clearedCount} old failed backend updates`);
  }
}

/** Test method to manually trigger a backend update (for testing purposes) */
public async testBackendUpdate(): Promise<void> {
  if (!this.current) {
    console.warn('[LOCATION] No current location available for testing');
    return;
  }
  
  console.log('[LOCATION] Testing backend update with current location...');
  await this.updateBackendWithGpsData(this.current);
}
```

### Task Management

#### Location Task

```typescript
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('[TASK] Location error', error);
    return;
  }
  
  const svc = LocationService.getInstance();
  const { locations } = (data ?? {}) as { locations?: Location.LocationObject[] };
  
  if (locations && locations.length > 0) {
    await svc._handleBgLocation(locations[0]);
  }
});
```

#### Background Fetch Task

```typescript
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  const svc = LocationService.getInstance();
  try {
    await svc.triggerGpsBurst();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('[TASK] Background fetch error', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});
```

---

## LikesService

**Datei**: `src/services/likesService.ts`

**Zweck**: Service für Like-Management mit Haptic Feedback und API-Integration

### Architektur

```typescript
export class LikesService {
  // Statische Methoden für globale Nutzung
  static async toggleEventLike(event: Event): Promise<boolean>
  static isEventLiked(eventId: string): boolean
  static getLikedEvents(): Event[]
  static getLikedEventsCount(): number
  static async likeEvent(event: Event): Promise<void>
  static async unlikeEvent(eventId: string): Promise<void>
}
```

### Hauptfunktionalitäten

#### 1. Toggle Like

```typescript
static async toggleEventLike(event: Event): Promise<boolean> {
  try {
    // Store-Integration
    const { toggleLike } = useLikesStore.getState();
    const isNowLiked = toggleLike(event);
    
    // Haptic Feedback
    if (isNowLiked) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await likeEvent(event.id, true);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await likeEvent(event.id, false);
    }
    
    return isNowLiked;
  } catch (error) {
    console.error('Error toggling event like:', error);
    throw error;
  }
}
```

#### 2. API-Integration

```typescript
// Backend-Synchronisation (TODO: Implementierung)
private static async syncLikeWithBackend(eventId: string, isLiked: boolean): Promise<void> {
  try {
    await api.post(`/events/${eventId}/like`, { like: isLiked });
  } catch (error) {
    console.error('Failed to sync like with backend:', error);
    throw error;
  }
}
```

---

## State Management

### Zustand Stores

#### 1. Location Store (`src/state/useLocationStore.ts`)

**Zweck**: Globaler Location-State mit Service-Integration

```typescript
interface LocationState {
  // Location Data
  currentLocation: LocationData | null;
  lastKnownLocation: LocationData | null;
  
  // Service Status
  isInitialized: boolean;
  isLocationEnabled: boolean;
  hasLocationPermission: boolean;
  hasBackgroundPermission: boolean;
  
  // Configuration
  config: LocationServiceConfig;
  
  // Loading States
  isLoading: boolean;
  isUpdating: boolean;
  
  // Error Handling
  error: string | null;
  
  // Actions
  initialize: () => Promise<boolean>;
  requestLocationUpdate: () => Promise<LocationData | null>;
  updateConfig: (config: Partial<LocationServiceConfig>) => void;
  setLocation: (location: LocationData) => void;
  clearError: () => void;
  cleanup: () => Promise<void>;
}
```

**Service-Integration**:

```typescript
initialize: async () => {
  try {
    set({ isLoading: true, error: null });
    
    // Service initialisieren
    const success = await locationService.initialize();
    
    if (success) {
      // Callback für Location-Änderungen
      locationService.onLocationChange((location) => {
        get().setLocation(location);
      });
      
      // Initiale Location
      const initialLocation = await locationService.requestLocationUpdate();
      if (initialLocation) {
        get().setLocation(initialLocation);
      }
      
      set({ 
        isInitialized: true,
        isLocationEnabled: true,
        hasLocationPermission: true,
        hasBackgroundPermission: true,
        isLoading: false,
      });
      
      return true;
    }
    
    return false;
  } catch (error) {
    set({ 
      isInitialized: false,
      error: error.message,
      isLoading: false,
    });
    return false;
  }
}
```

#### 2. Likes Store (`src/state/useLikesStore.ts`)

**Zweck**: Like-State mit Persistierung

```typescript
type LikesState = {
  likedEvents: Record<string, Event>;     // Event-ID -> Event
  likedEventIds: Set<string>;            // Für schnelle Lookups
  isLiked: (eventId: string) => boolean;
  likeEvent: (event: Event) => void;
  unlikeEvent: (eventId: string) => void;
  toggleLike: (event: Event) => boolean;
  getLikedEvents: () => Event[];
  getLikedEventsCount: () => number;
};
```

**Persistierung**:

```typescript
export const useLikesStore = create<LikesState>()(
  persist(
    (set, get) => ({
      // Store-Logic
    }),
    {
      name: 'likes-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        likedEvents: state.likedEvents,
        likedEventIds: Array.from(state.likedEventIds), // Set -> Array
      }),
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.likedEventIds)) {
          state.likedEventIds = new Set(state.likedEventIds); // Array -> Set
        }
      },
    }
  )
);
```

#### 3. Player Store (`src/state/usePlayerStore.ts`)

**Zweck**: Audio-Player-State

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

**Zweck**: Axios-basierter HTTP-Client mit Konfiguration

```typescript
export const API_BASE_URL = (Constants.expoConfig?.extra as any)?.API_BASE_URL ?? 'https://dummy.api.local';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Request Interceptor
api.interceptors.request.use((config) => {
  // Auth-Token hinzufügen (TODO)
  return config;
});

// Response Interceptor
api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Error Handling (TODO)
    return Promise.reject(error);
  }
);
```

### API Endpoints (`src/api/endpoints.ts`)

**Zweck**: API-Endpoint-Definitionen mit Error Handling

#### Feed-API

```typescript
export async function getFeedNext(userId?: string): Promise<FeedItem[]> {
  await new Promise((r) => setTimeout(r, 250)); // Simulierte Latenz
  return feedPool.slice(0, Math.min(3, feedPool.length));
}

export async function postFeedback(payload: {
  action: FeedbackAction;
  trackId: string;
  artistId?: string;
  eventId?: string;
}): Promise<{ ok: true }> {
  try {
    await api.post('/feedback', payload);
    return { ok: true };
  } catch (error) {
    console.error('Failed to post feedback:', error);
    return { ok: true }; // Graceful fallback
  }
}
```

#### Location-API

```typescript
export async function updateUserLocation(userId: string, location: { latitude: number; longitude: number }): Promise<void> {
  try {
    await api.post(`/user/${userId}/location`, location);
  } catch (error) {
    console.error('Failed to update user location:', error);
    throw error;
  }
}
```

#### Event-API

```typescript
export async function getAllEvents(skip?: number, take?: number): Promise<Event[]> {
  try {
    const params = new URLSearchParams();
    if (skip !== undefined) params.append('skip', skip.toString());
    if (take !== undefined) params.append('take', take.toString());
    
    const response = await api.get(`/events?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch events:', error);
    throw error;
  }
}

export async function searchEvents(params: {
  q?: string;
  city?: string;
  from?: string;
  to?: string;
  skip?: number;
  take?: number;
}): Promise<Event[]> {
  try {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });
    
    const response = await api.get(`/events/search?${searchParams.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to search events:', error);
    throw error;
  }
}
```

#### Real-time API

```typescript
export function subscribeToComments(
  eventId: string,
  handlers: {
    onComment: (comment: Comment) => void;
    onOpen?: () => void;
    onError?: (error: unknown) => void;
  }
): () => void {
  const url = `${API_BASE_URL}/events/${eventId}/comments/sse`;
  const { onComment, onOpen, onError } = handlers;

  const eventSource = new EventSource(url, {
    headers: {
      'Accept': 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  });

  eventSource.addEventListener('open', () => {
    console.log('SSE connection opened for event:', eventId);
    onOpen?.();
  });

  eventSource.addEventListener('message', (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'keepalive') return;
      
      const comment: Comment = data;
      onComment(comment);
    } catch (error) {
      console.error('Failed to parse SSE comment data:', error);
      onError?.(error);
    }
  });

  eventSource.addEventListener('error', (error) => {
    console.error('SSE connection error for event:', eventId, error);
    onError?.(error);
  });

  return () => {
    console.log('Closing SSE connection for event:', eventId);
    eventSource.close();
  };
}
```

### React Query Hooks (`src/api/hooks.ts`)

**Zweck**: React Query Integration für Caching und Synchronisation

#### Query Hooks

```typescript
export function useFeedQuery() {
  return useQuery<FeedItem[]>({ 
    queryKey: ['feed', 'next'], 
    queryFn: () => getFeedNext() 
  });
}

export function useEventsSearchQuery(params: { 
  q?: string; 
  city?: string; 
  from?: string; 
  to?: string; 
  skip?: number; 
  take?: number; 
}) {
  return useQuery<Event[]>({ 
    queryKey: ['events', 'search', params], 
    queryFn: () => searchEvents(params),
    enabled: !!(params.q || params.city || params.from || params.to)
  });
}
```

#### Mutation Hooks

```typescript
export function useLikeEventMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ eventId, like }: { eventId: string; like: boolean }) => 
      likeEvent(eventId, like),
    onSuccess: (_, { eventId }) => {
      // Cache invalidieren
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'detail', eventId] });
    },
    onError: (error, { eventId }) => {
      console.error(`Failed to like/unlike event ${eventId}:`, error);
    }
  });
}
```

---

## Background Tasks

### Task Manager Integration

**Zweck**: Background-Processing für Location-Updates und Daten-Synchronisation

#### Location Task

```typescript
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  console.log('[TASK] Location task started');
  if (error) { 
    console.warn('[TASK] Location error', error); 
    return; 
  }
  
  const svc = _singleton ?? LocationService.getInstance();
  try {
    const { locations } = (data ?? {}) as { locations?: Location.LocationObject[] };
    const hasLocations = locations && locations.length > 0;
    if (hasLocations) {
      await svc._handleBgLocation(locations[0]);
    }
  } catch (e) {
    console.warn('[TASK] Location handler failed', e);
  }
});
```

#### Background Fetch Task

```typescript
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  console.log('[TASK] Background fetch task started');
  const svc = _singleton ?? LocationService.getInstance();
  try {
    await svc.triggerGpsBurst();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('[TASK] Background fetch error', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});
```

### Background Task Registration

```typescript
private async registerBackgroundTasks(): Promise<void> {
  // Location Task registrieren
  const isLocationTaskDefined = TaskManager.isTaskDefined(LOCATION_TASK_NAME);
  if (!isLocationTaskDefined) {
    console.log('Location task not defined, registering...');
  }
  
  // Background Fetch Task registrieren
  const isBackgroundFetchDefined = TaskManager.isTaskDefined(BACKGROUND_FETCH_TASK);
  if (!isBackgroundFetchDefined) {
    console.log('Background fetch task not defined, registering...');
  }
  
  // Background Fetch konfigurieren
  await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
    minimumInterval: 900, // 15 Minuten
    stopOnTerminate: false,
    startOnBoot: true,
  });
}
```

---

## Error Handling

### Service-Level Error Handling

```typescript
class LocationService {
  private async handleError(error: Error, context: string): Promise<void> {
    console.error(`[LocationService] ${context}:`, error);
    
    // Error-Kategorisierung
    if (error.message.includes('permission')) {
      this.onError?.('Location permission denied');
    } else if (error.message.includes('timeout')) {
      this.onError?.('Location request timeout');
    } else {
      this.onError?.('Location service error');
    }
  }
}
```

### API-Level Error Handling

```typescript
// Axios Response Interceptor
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response) {
      // Server-Error
      console.error('API Error:', error.response.status, error.response.data);
    } else if (error.request) {
      // Network-Error
      console.error('Network Error:', error.request);
    } else {
      // Other Error
      console.error('Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);
```

### Store-Level Error Handling

```typescript
// Location Store
initialize: async () => {
  try {
    // ... Initialisierung
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    set({ 
      isInitialized: false,
      error: errorMessage,
      isLoading: false,
    });
    console.error('Failed to initialize location store:', error);
    return false;
  }
}
```

---

## Performance-Optimierungen

### 1. Location Service

- **Adaptive Updates**: Intelligente Update-Frequenz basierend auf Bewegung
- **GPS Burst**: Kurze High-Accuracy-Phasen für bessere Genauigkeit
- **Cooldown System**: Verhindert zu häufige Updates
- **Hysterese**: Vermeidet Ping-Pong-Effekte

### 2. State Management

- **Selective Updates**: Nur relevante State-Teile aktualisieren
- **Persistierung**: Intelligente Serialisierung/Deserialisierung
- **Memory Management**: Automatische Cleanup-Funktionen

### 3. API-Layer

- **Caching**: React Query für intelligentes Caching
- **Background Updates**: Automatische Datenaktualisierung
- **Optimistic Updates**: Sofortige UI-Updates
- **Error Recovery**: Graceful Fallbacks

---

## Testing-Strategie

### 1. Unit Tests

```typescript
// LocationService Tests
describe('LocationService', () => {
  it('should calculate distance correctly', () => {
    const point1 = { latitude: 52.3676, longitude: 4.9041 }; // Amsterdam
    const point2 = { latitude: 52.5200, longitude: 13.4050 }; // Berlin
    
    const distance = distanceMeters(point1, point2);
    expect(distance).toBeCloseTo(576000, -3); // ~576km
  });
  
  it('should handle permission errors gracefully', async () => {
    const service = LocationService.getInstance();
    const result = await service.initialize();
    expect(result).toBe(false);
  });
});
```

### 2. Integration Tests

```typescript
// Store Integration Tests
describe('LocationStore', () => {
  it('should update location when service changes', async () => {
    const { result } = renderHook(() => useLocationStore());
    
    await act(async () => {
      await result.current.initialize();
    });
    
    expect(result.current.isInitialized).toBe(true);
  });
});
```

### 3. E2E Tests

```typescript
// Background Task Tests
describe('Background Tasks', () => {
  it('should handle location updates in background', async () => {
    // Simuliere Background-Location-Update
    await TaskManager.executeTask(LOCATION_TASK_NAME, {
      locations: [mockLocation]
    });
    
    // Prüfe State-Update
    expect(useLocationStore.getState().currentLocation).toBeDefined();
  });
});
```

---

## Monitoring und Debugging

### 1. Logging

```typescript
// Strukturiertes Logging
console.log('[LocationService]', {
  action: 'location_update',
  timestamp: new Date().toISOString(),
  location: { lat: location.latitude, lng: location.longitude },
  accuracy: location.accuracy,
  isHighAccuracy: location.isHighAccuracy
});
```

### 2. Performance Monitoring

```typescript
// Performance-Metriken
const startTime = Date.now();
await locationService.requestLocationUpdate();
const duration = Date.now() - startTime;

console.log(`[Performance] Location update took ${duration}ms`);
```

### 3. Error Tracking

```typescript
// Error-Kategorisierung
const errorCategories = {
  PERMISSION: 'permission_denied',
  TIMEOUT: 'request_timeout',
  NETWORK: 'network_error',
  UNKNOWN: 'unknown_error'
};

function categorizeError(error: Error): string {
  if (error.message.includes('permission')) return errorCategories.PERMISSION;
  if (error.message.includes('timeout')) return errorCategories.TIMEOUT;
  if (error.message.includes('network')) return errorCategories.NETWORK;
  return errorCategories.UNKNOWN;
}
```

---

## Zusammenfassung

Die Services-Architektur der ADE Swipe Festival App bietet:

### **Stärken**:
- **Modulare Architektur**: Klare Trennung von Verantwortlichkeiten
- **Performance-Optimiert**: Intelligente Background-Updates
- **Robust**: Umfassende Fehlerbehandlung
- **Skalierbar**: Einfach erweiterbar für neue Features
- **Testbar**: Vollständig testbare Komponenten

### **Technische Highlights**:
- **Background Tasks**: Intelligente Location-Updates
- **State Management**: Effiziente Zustandsverwaltung
- **API-Layer**: Robuste Backend-Integration
- **Error Handling**: Graceful Fallbacks
- **Performance**: Optimierte Ressourcennutzung

### **Architektur-Prinzipien**:
- **Single Responsibility**: Jeder Service hat eine klare Aufgabe
- **Dependency Injection**: Lose Kopplung zwischen Komponenten
- **Error Boundaries**: Robuste Fehlerbehandlung
- **Performance First**: Optimierte Ressourcennutzung
- **Maintainability**: Einfache Wartung und Erweiterung
