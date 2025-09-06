# Komponenten-Referenz - ADE Swipe Festival App

## Übersicht

Diese Referenz dokumentiert alle UI-Komponenten, ihre Props, Verwendung und Beispiele.

## Inhaltsverzeichnis

1. [Swipe-Komponenten](#swipe-komponenten)
2. [UI-Komponenten](#ui-komponenten)
3. [Media-Komponenten](#media-komponenten)
4. [Layout-Komponenten](#layout-komponenten)
5. [Provider-Komponenten](#provider-komponenten)

---

## Swipe-Komponenten

### SwipeDeck

**Datei**: `src/components/swipe/SwipeDeck.tsx`

**Zweck**: Haupt-Container für das Swipe-Interface mit Karten-Stack-Management

#### Props

```typescript
type Props<T> = {
  items: Item<T>[];                    // Array von Items mit key-Property
  renderCard: (item: Item<T>, isActive: boolean) => ReactNode;  // Render-Funktion für Karten
  onLike: (item: Item<T>) => void;     // Callback für Like-Aktion
  onSkip: (item: Item<T>) => void;     // Callback für Skip-Aktion
};
```

#### Verwendung

```typescript
<SwipeDeck
  items={feedItems}
  renderCard={(item, isActive) => (
    <GlassCard>
      <Text>{item.track.title}</Text>
      <Text>{item.artist.name}</Text>
    </GlassCard>
  )}
  onLike={(item) => console.log('Liked:', item.track.title)}
  onSkip={(item) => console.log('Skipped:', item.track.title)}
/>
```

#### Features

- **Stack Management**: Verwaltet 3 Karten gleichzeitig (top, second, third)
- **Automatic Updates**: Reagiert auf Änderungen im `items`-Array
- **Gesture Delegation**: Delegiert Gesture-Handling an `SwipeCardSimple`
- **Performance**: Optimiertes Rendering mit `useMemo`

#### Stack-Logic

```typescript
const [top, second, third] = useMemo(() => {
  return [stack[0], stack[1], stack[2]];
}, [stack]);

// Rendert drei Karten mit unterschiedlichen Eigenschaften:
// - Top: 100% Skalierung, vollständig sichtbar (aktiv)
// - Second: 95% Skalierung, 80% Opazität
// - Third: 90% Skalierung, 60% Opazität
```

---

### SwipeCard

**Datei**: `src/components/swipe/SwipeCard.tsx`

**Zweck**: Erweiterte Swipe-Karte mit vollständigem Gesture-Handling

#### Props

```typescript
type Props = {
  onLike: () => void;           // Like-Callback
  onSkip: () => void;           // Skip-Callback
  children: ReactNode;          // Karten-Inhalt
  accentColor?: string;         // Akzent-Farbe (optional)
};
```

#### Verwendung

```typescript
<SwipeCard onLike={handleLike} onSkip={handleSkip}>
  <GlassCard>
    <Text>Karten-Inhalt</Text>
  </GlassCard>
</SwipeCard>
```

#### Features

- **Pan Gestures**: Erkennt horizontale Swipe-Bewegungen
- **Haptic Feedback**: Verschiedene Feedback-Typen für Like/Skip
- **Smooth Animation**: Flüssige Übergänge mit Reanimated
- **Threshold Detection**: 140px Mindest-Distanz für Swipe
- **Velocity Detection**: 500px/s Mindest-Geschwindigkeit
- **Spring Back**: Automatisches Zurückfedern bei unvollständigem Swipe

#### Gesture-Logic

```typescript
const pan = Gesture.Pan()
  .onChange((e) => {
    x.value += e.changeX;           // Horizontale Position
    rot.value = x.value / 40;       // Rotation basierend auf Position
  })
  .onEnd((e) => {
    const shouldSwipe = Math.abs(x.value) > 140 || Math.abs(velocity) > 500;
    if (shouldSwipe) {
      const direction = x.value > 0 ? 'like' : 'skip';
      fling(direction);             // Animiert zum Bildschirmrand
    } else {
      // Spring zurück zur Mitte
      x.value = withSpring(0);
      rot.value = withSpring(0);
    }
  });
```

#### Animation-Properties

```typescript
const style = useAnimatedStyle(() => ({
  transform: [
    { translateX: x.value },                    // Horizontale Position
    { rotateZ: `${rot.value}deg` },             // Rotation
    { scale: Math.max(0.8, 1 - Math.min(Math.abs(x.value) / 2000, 0.06)) }, // Skalierung
  ],
}));
```

---

### SwipeCardSimple

**Datei**: `src/components/swipe/SwipeCardSimple.tsx`

**Zweck**: Vereinfachte Swipe-Karte ohne komplexe Gesture-Logic

#### Props

```typescript
type Props = {
  onLike: () => void;           // Like-Callback
  onSkip: () => void;           // Skip-Callback
  children: ReactNode;          // Karten-Inhalt
};
```

#### Verwendung

```typescript
<SwipeCardSimple onLike={handleLike} onSkip={handleSkip}>
  <GlassCard>
    <Text>Einfacher Karten-Inhalt</Text>
  </GlassCard>
</SwipeCardSimple>
```

#### Features

- **Simplified Gestures**: Basis-Gesture-Handling
- **Performance**: Optimiert für häufige Verwendung
- **Consistent API**: Gleiche Props wie `SwipeCard`

---

## UI-Komponenten

### GlassCard

**Datei**: `src/components/ui/GlassCard.tsx`

**Zweck**: Glasmorphismus-Karte mit Gradient-Border und Blur-Effekt

#### Props

```typescript
type Props = { 
  children: ReactNode;           // Karten-Inhalt
  accentColor?: string;          // Akzent-Farbe für Border (default: colors.accent.techno)
  style?: ViewStyle;             // Zusätzliche Styles
};
```

#### Verwendung

```typescript
<GlassCard accentColor="#FF6B6B" style={{ height: 400 }}>
  <Text style={{ color: 'white' }}>Glasmorphismus-Inhalt</Text>
</GlassCard>
```

#### Features

- **Gradient Border**: Dynamischer Border basierend auf `accentColor`
- **Blur Effect**: Expo Blur für Glaseffekt
- **Customizable**: Anpassbare Akzent-Farbe und Styles
- **Performance**: Optimiertes Rendering

#### Design-Struktur

```typescript
<View style={[{ borderRadius: 24, overflow: 'hidden' }, style]}>
  {/* Gradient Border */}
  <LinearGradient
    colors={[accentColor + '40', 'transparent', accentColor + '20']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
  >
    <View style={{ flex: 1, borderRadius: 23, backgroundColor: colors.bg[1] }} />
  </LinearGradient>
  
  {/* Glass Content */}
  <BlurView intensity={20} tint="dark">
    {children}
  </BlurView>
</View>
```

---

### Waveform

**Datei**: `src/components/ui/Waveform.tsx`

**Zweck**: Audio-Visualisierung mit Skia für Performance

#### Props

```typescript
type Props = { 
  width: number;                 // Breite der Waveform
  height: number;                // Höhe der Waveform
  progress?: number;             // Fortschritt (0-1, default: 0)
};
```

#### Verwendung

```typescript
<Waveform 
  width={300} 
  height={60} 
  progress={0.3} 
/>
```

#### Features

- **48 Bars**: Realistische Audio-Visualisierung
- **Random Heights**: Zufällige Bar-Höhen für Realismus
- **Progress Visualization**: Gefüllte Bars basierend auf Fortschritt
- **Performance**: Hardware-beschleunigt mit Skia
- **Colors**: Accent-Farbe für gefüllte, transparent für leere Bars

#### Implementation

```typescript
const bars = 48;
const data = useMemo(() => 
  Array.from({ length: bars }, (_, i) => 0.3 + 0.7 * Math.random()), 
  []
);
const filled = Math.round(progress * bars);

// Rendert Rect-Komponenten mit dynamischen Farben
{data.map((v, i) => {
  const color = i <= filled ? '#00E6FF' : 'rgba(255,255,255,0.4)';
  return <Rect key={i} x={x} y={y} width={barWidth} height={h} color={color} />;
})}
```

---

### LikeBurst

**Datei**: `src/components/ui/LikeBurst.tsx`

**Zweck**: Like-Animation mit Lottie

#### Props

```typescript
type Props = {
  visible: boolean;              // Sichtbarkeit der Animation
};
```

#### Verwendung

```typescript
<LikeBurst visible={showLikeAnimation} />
```

#### Features

- **Lottie Animation**: `like-burst.json` Animation
- **Conditional Rendering**: Nur bei `visible={true}`
- **Auto-Hide**: Automatisches Ausblenden nach Animation
- **Performance**: Optimierte Lottie-Animation

---

### Tag

**Datei**: `src/components/ui/Tag.tsx`

**Zweck**: Tag-Komponente für Labels und Kategorien

#### Props

```typescript
type Props = {
  label: string;                 // Tag-Text
  color?: string;                // Tag-Farbe (optional)
  style?: ViewStyle;             // Zusätzliche Styles
};
```

#### Verwendung

```typescript
<Tag label="Techno" color="#00E6FF" />
<Tag label="House" />
```

---

### Button

**Datei**: `src/components/ui/Button.tsx`

**Zweck**: Standard-Button-Komponente

#### Props

```typescript
type Props = {
  title: string;                 // Button-Text
  onPress: () => void;           // Press-Callback
  variant?: 'primary' | 'secondary';  // Button-Variante
  disabled?: boolean;            // Deaktiviert-Status
  style?: ViewStyle;             // Zusätzliche Styles
};
```

#### Verwendung

```typescript
<Button 
  title="Like" 
  onPress={handleLike} 
  variant="primary" 
/>
```

---

### NowPlayingPill

**Datei**: `src/components/ui/NowPlayingPill.tsx`

**Zweck**: Floating Pill für aktuell spielenden Track

#### Features

- **Floating Position**: Fixed Position am unteren Bildschirmrand
- **Track Info**: Zeigt aktuellen Track und Artist
- **Auto-Hide**: Versteckt sich bei inaktivem Player
- **Smooth Animation**: Flüssige Ein-/Ausblend-Animationen

---

### LocationStatus

**Datei**: `src/components/ui/LocationStatus.tsx`

**Zweck**: Status-Anzeige für Location-Service

#### Features

- **Location State**: Zeigt aktuellen Location-Status
- **Permission Status**: Berechtigungs-Status
- **Error Display**: Fehler-Anzeige
- **Interactive**: Tappbar für Details

---

### Glow

**Datei**: `src/components/ui/Glow.tsx`

**Zweck**: Glow-Effekt-Komponente

#### Props

```typescript
type Props = {
  color: string;                 // Glow-Farbe
  intensity?: number;            // Glow-Intensität
  children: ReactNode;           // Inhalt
};
```

#### Verwendung

```typescript
<Glow color="#00E6FF" intensity={0.5}>
  <Text>Glowing Text</Text>
</Glow>
```

---

## Media-Komponenten

### AudioPlayer

**Datei**: `src/components/media/AudioPlayer.tsx`

**Zweck**: Multi-Platform Audio-Player mit automatischer Source-Erkennung

#### Props

```typescript
type Props = {
  track: Track;                  // Track-Informationen
  artist: Artist;                // Artist-Informationen
  autoPlay?: boolean;            // Auto-Play (default: true)
  onReady?: () => void;          // Ready-Callback
  onEnd?: () => void;            // End-Callback
};
```

#### Verwendung

```typescript
<AudioPlayer
  track={track}
  artist={artist}
  autoPlay={isActive}
  onReady={() => console.log('Audio ready')}
  onEnd={() => console.log('Audio ended')}
/>
```

#### Features

- **Multi-Platform**: SoundCloud, Apple Music, Spotify Support
- **Auto-Play**: Automatisches Abspielen bei Aktivierung
- **Source Detection**: Automatische Erkennung der Audio-Quelle
- **Lifecycle Management**: Cleanup beim Unmount
- **Player Store Integration**: Integration mit globalem Player-State

#### Source-Handling

```typescript
// SoundCloud
if (track.source === 'soundcloud') {
  return <SoundCloudEmbed embedHtml={embedHtml} />;
}

// Apple Music / Spotify
if ((track.source === 'apple' || track.source === 'spotify') && track.previewUrl) {
  return <ApplePreviewPlayer previewUrl={track.previewUrl} />;
}
```

---

### SoundCloudEmbed

**Datei**: `src/components/media/SoundCloudEmbed.tsx`

**Zweck**: SoundCloud-Embed-Player

#### Props

```typescript
type Props = {
  embedHtml: string;             // SoundCloud Embed HTML
  trackId: string;               // Track-ID
  onReady?: () => void;          // Ready-Callback
  onEnd?: () => void;            // End-Callback
};
```

#### Features

- **WebView Integration**: Verwendet WebView für SoundCloud-Player
- **Auto-Play**: Automatisches Abspielen
- **Event Handling**: Ready und End-Events
- **Hidden Rendering**: Unsichtbarer Player (position: absolute, off-screen)

---

### ApplePreviewPlayer

**Datei**: `src/components/media/ApplePreviewPlayer.tsx`

**Zweck**: Apple Music/Spotify Preview-Player

#### Props

```typescript
type Props = {
  previewUrl: string;            // Preview-URL
  trackId: string;               // Track-ID
  onReady?: () => void;          // Ready-Callback
  onEnd?: () => void;            // End-Callback
};
```

#### Features

- **Expo AV**: Verwendet Expo AV für Audio-Playback
- **Preview Support**: 30-Sekunden-Previews
- **Event Handling**: Ready und End-Events
- **Background Playback**: Unterstützt Background-Playback

---

## Layout-Komponenten

### LocationProvider

**Datei**: `src/components/LocationProvider.tsx`

**Zweck**: Provider-Komponente für Location-Service

#### Props

```typescript
interface LocationProviderProps {
  children: ReactNode;
}
```

#### Verwendung

```typescript
<LocationProvider>
  <App />
</LocationProvider>
```

#### Features

- **Service Initialization**: Initialisiert Location-Service beim Mount
- **Error Handling**: Behandelt Initialisierungs-Fehler
- **Cleanup**: Bereinigt Ressourcen beim Unmount
- **Non-Blocking**: App funktioniert auch ohne Location

#### Implementation

```typescript
export const LocationProvider: React.FC<LocationProviderProps> = ({ children }) => {
  const { initialize, cleanup, isInitialized, error } = useLocationStore();

  useEffect(() => {
    const initLocation = async () => {
      try {
        await initialize();
      } catch (error) {
        console.error('Failed to initialize location provider:', error);
      }
    };

    initLocation();
    return cleanup;
  }, [initialize, cleanup]);

  return <>{children}</>;
};
```

---

## Provider-Komponenten

### QueryClientProvider

**Zweck**: React Query Provider für API-Caching

#### Verwendung

```typescript
<QueryClientProvider client={new QueryClient()}>
  <App />
</QueryClientProvider>
```

#### Features

- **Global Caching**: API-Response-Caching
- **Background Updates**: Automatische Datenaktualisierung
- **Optimistic Updates**: Sofortige UI-Updates
- **Error Handling**: Globale Fehlerbehandlung

---

### GestureHandlerRootView

**Zweck**: Root-View für React Native Gesture Handler

#### Verwendung

```typescript
<GestureHandlerRootView style={{ flex: 1 }}>
  <App />
</GestureHandlerRootView>
```

#### Features

- **Gesture Support**: Ermöglicht Gesture-Handling
- **Performance**: Optimierte Gesture-Performance
- **Cross-Platform**: Funktioniert auf iOS und Android

---

## Komponenten-Hierarchie

```
App
├── GestureHandlerRootView
│   ├── QueryClientProvider
│   │   ├── LocationProvider
│   │   │   └── Stack (Expo Router)
│   │   │       ├── TabLayout
│   │   │       │   ├── SwipeScreen
│   │   │       │   │   └── SwipeDeck
│   │   │       │   │       └── SwipeCardSimple
│   │   │       │   │           └── GlassCard
│   │   │       │   │               ├── AudioPlayer
│   │   │       │   │               └── Waveform
│   │   │       │   ├── DiscoverScreen
│   │   │       │   │   └── EventCard
│   │   │       │   ├── EventsScreen
│   │   │       │   ├── FavoritesScreen
│   │   │       │   │   └── EventCard
│   │   │       │   └── ProfileScreen
│   │   │       │       └── LocationStatus
│   │   │       ├── EventDetailScreen
│   │   │       │   ├── RatingModal
│   │   │       │   └── AddCommentModal
│   │   │       └── ArtistDetailScreen
│   │   └── NowPlayingPill (Global)
```

---

## Best Practices

### 1. Komponenten-Entwicklung

- **Single Responsibility**: Jede Komponente hat eine klare Verantwortung
- **Props Interface**: Definiere klare TypeScript-Interfaces
- **Default Props**: Verwende sinnvolle Default-Werte
- **Error Boundaries**: Implementiere Fehlerbehandlung

### 2. Performance

- **useMemo**: Für teure Berechnungen
- **useCallback**: Für Event-Handler
- **React.memo**: Für reine Komponenten
- **Lazy Loading**: Für große Komponenten

### 3. Accessibility

- **Semantic Elements**: Verwende semantische Komponenten
- **Haptic Feedback**: Für wichtige Interaktionen
- **Color Contrast**: Ausreichender Kontrast
- **Screen Reader**: Unterstützung für Screen Reader

### 4. Testing

- **Unit Tests**: Für einzelne Komponenten
- **Integration Tests**: Für Komponenten-Interaktionen
- **Snapshot Tests**: Für UI-Konsistenz
- **E2E Tests**: Für komplette User Flows

---

## Troubleshooting

### Häufige Probleme

1. **Gesture nicht erkannt**: Prüfe `GestureHandlerRootView`
2. **Animation ruckelt**: Verwende `runOnJS` für Callbacks
3. **Memory Leaks**: Implementiere Cleanup in `useEffect`
4. **Performance**: Verwende `useMemo` und `useCallback`

### Debug-Tipps

- **React DevTools**: Für Komponenten-Debugging
- **Flipper**: Für Native-Debugging
- **Console Logs**: Für State-Tracking
- **Performance Monitor**: Für Performance-Analyse
