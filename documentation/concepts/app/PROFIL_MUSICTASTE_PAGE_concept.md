# Musikprofil-Seite Konzept

Die Seite soll auf der Profil-Seite (ade-swipe-app/app/(tabs)/profile.tsx) verlinkt sein. 

## Ziel

Eine Screen-Implementierung, auf der der User

1. **Genres als Badges/Chips auswählt** (Mehrfachauswahl)
2. **Musik-Facetten über Slider** (1–10) einstellt
3. **unten eine kompakte Zusammenfassung** seiner Auswahl sieht
4. **und über „Speichern & Weiter"** die Daten persistiert (AsyncStorage) und via Callback/Navigation an den nächsten Screen übergibt

## Tech / Rahmenbedingungen

- **Expo + React Native + TypeScript**
- **State:** React state + optional Zustand oder Jotai (wenn minimalistisch, dann nur useState)
- **Persistenz:** `@react-native-async-storage/async-storage`
- **Slider:** `@react-native-community/slider` (Expo kompatibel)
- **Icons:** `@expo/vector-icons` (z. B. Ionicons/MaterialCommunityIcons)
- **Animations:** `react-native-reanimated` + `react-native-gesture-handler` (kleine Micro-Interactions)
- **Theming:** verwende selben Farben wie die restlichen Seiten/Komponenten der App
- **Navigation:** Übergabe via `onSave(...)` Prop; optional React Navigation Beispiel

## Design (an Mockup angelehnt)

### Farben
- orientiert an restliche Anwendung

### Design-Elemente
- **Formen:** abgerundete Ecken (radius 16–24), weiche Schatten (Android elevation, iOS shadow)
- **Typografie:** Headline fett (28–32), Body 16–17, Label 12–13
- **Spacing:** 16er Grid, Section-Abstände 24–32

### Komponenten-Styling
- **Badges:** Pill-Form, aktive Badges mit Accent-Farben
- **Slider:** Track-Farbe (Accent-Farbe) links vom Thumb, graue rechts; Labels links/rechts (z. B. „Energetisch ↔ Chillig")
- **Zusammenfassung:** kleiner Card-Block mit ausgewählten Genres (Badges) und kompakten Sliderwerten (z. B. „Energetisch 8/10")
- **Buttons:** Secondary „Zurücksetzen" (Text-Button), Primary „Speichern & Weiter" (Accent-Farben)



### Weitere Features
- **„Speichern & Weiter":** speichert ins AsyncStorage und ruft `onSave(payload)` auf
- **Fehler-Handling:** try/catch, UI-Feedback (Toast/Snackbar) bei Persistenz
- **Performance:** Verwendung von FlatList für Badges, memoization von Badge-Komponenten
- **Haptik:** leichte Scale/Shadow-Animation beim Badge-Tap und Button-Press
- **Leichte Glow-Illusionen** (kein übertriebener Neon)

## Technische Spezifikationen

### Dependencies und Setup
```json
{
  "@react-native-community/slider": "^4.5.2",
  "expo-haptics": "~15.0.7",
  "react-native-reanimated": "~4.1.0"
}
```

### Zustand Store Integration
Basierend auf bestehender App-Architektur mit Zustand + AsyncStorage persistence:

```typescript
// useMusicProfileStore.ts
interface MusicProfileState {
  selectedGenres: string[];
  facets: Record<string, number>;
  isLoading: boolean;
  lastSaved: Date | null;
  // Actions
  toggleGenre: (genreId: string) => void;
  setFacet: (facetId: string, value: number) => void;
  resetProfile: () => void;
  saveProfile: () => Promise<void>;
  loadProfile: () => Promise<void>;
}
```

### Datenvalidierung & Schemas
```typescript
// schemas/musicProfile.ts
import { z } from 'zod';

export const MusicProfileSchema = z.object({
  selectedGenres: z.array(z.string()).min(1, "Mindestens ein Genre erforderlich").max(10, "Maximal 10 Genres"),
  facets: z.record(z.string(), z.number().min(1).max(10)),
  timestamp: z.date().optional()
});

export type MusicProfile = z.infer<typeof MusicProfileSchema>;
```

### Error Handling & Toast System
```typescript
// hooks/useToast.ts
export const useToast = () => {
  const showError = (message: string) => {
    // Integration mit bestehender UI-Feedback-Architektur
    ToastAndroid.show(message, ToastAndroid.SHORT); // Android
    Alert.alert("Fehler", message); // iOS Fallback
  };

  const showSuccess = (message: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    ToastAndroid.show(message, ToastAndroid.SHORT);
  };
};
```

### Performance Optimierungen
```typescript
// Memoized Badge Component
const Badge = React.memo(({ label, active, onPress }: BadgeProps) => {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(active ? 1.05 : 1) }]
  }));

  return (
    <Animated.View style={animatedStyle}>
      {/* Badge content */}
    </Animated.View>
  );
});

// FlatList für Genre-Badges
const GenreList = () => {
  const renderBadge = useCallback(({ item }: { item: Genre }) => (
    <Badge key={item.id} {...item} />
  ), []);

  return (
    <FlatList
      data={genres}
      renderItem={renderBadge}
      numColumns={3}
      getItemLayout={(data, index) => ({ length: 60, offset: 60 * index, index })}
      removeClippedSubviews={true}
    />
  );
};
```


### Sicherheitsaspekte
- **Input Sanitization**: Alle User-Inputs durch Zod-Schemas validiert
- **AsyncStorage Encryption**: Sensible Daten verschlüsselt speichern (falls erforderlich)
- **API Validation**: Backend-Validierung für alle Profil-Updates
- **Rate Limiting**: Beschränkung der Save-Operationen (max. 1x pro Sekunde)

## Implementierungsdetails

### MusicProfileScreen
- **useEffect:** beim Mount `loadProfile()` aus AsyncStorage, State initialisieren
- **Handler:** `toggleGenre(g)`, `setFacet(name, value)`, `resetAll()`, `onSave()`
- **onSave():** `saveProfile(payload)`, onSave Prop aufrufen, optional `navigate('Next')`
- **Laden der Daten:** Die Werte der Genres sowie Facetten des Users werden vom Backend geladen (GET /api/user/:userId/genre-profile)

### Badge
- **Props:** `label`, `active`, `onPress`, `testID`
- **Anim:** bei Press kurz scale auf 0.98 + Shadow-Intensität ändern

### FacetSlider
- **Props:** `labelLeft`, `labelRight`, `value` (1–10), `onChange`, `iconName?`
- **Zeigt aktuellen Wert** rechts als kleine Pille „8/10"

## API

### Musikprofil-Management

Die API-Endpunkte für das Musikprofil basieren auf der bestehenden Backend-Architektur und erweitern die User- und Feedback-Services um spezifische Funktionalitäten für das Musikprofil.

#### User Genre Profile Endpoints

```typescript
// Aktuelles Musikprofil des Users abrufen
GET /api/user/:userId/genre-profile
Response: {
  genreScores: Record<string, number>;     // Genre-ID -> Score (z.B. {"techno": 0.8, "dnb": 0.6}, ...)
  subgenreScores: Record<string, number>;  // Subgenre-ID -> Score
  facetScores: Record<string, number>;     // Facet-ID -> Score (z.B. {"energetic": 8, "melodic": 6}, ...)
  updatedAt: string;
}

// Musikprofil des Users aktualisieren/setzen
PUT /api/user/:userId/genre-profile
Body: {
  selectedGenres: string[];                // Array von Genre-IDs
  facets: {
    energetic: number;    // 1-10
    mainstream: number;   // 1-10
    melodic: number;      // 1-10
    vocals: number;       // 1-10
    ... // alle anderen Facetten
  };
}
Response: { success: boolean; message: string; }
```

#### Genre & Facet Metadata Endpoints

```typescript
// Alle verfügbaren Genres für Badge-Auswahl abrufen
GET /api/genres
Response: {
  id: string;
  label: string;
  subgenres?: { id: string; label: string; }[];
}[]

// Alle verfügbaren Facets für Slider abrufen
GET /api/facets
Response: {
  id: string;
  label: string;
  description?: string;
}[]
```

#### User Preference Analytics

```typescript
// Top-Genres des Users basierend auf Feedback
GET /api/feedback/user/:userId/top-genres?limit=10
Response: {
  genreId: string;
  label: string;
  score: number;
  feedbackCount: number;
}[]

// Top-Facets des Users basierend auf Feedback
GET /api/feedback/user/:userId/top-facets?limit=10
Response: {
  facetId: string;
  label: string;
  avgRating: number;
  feedbackCount: number;
}[]

// Feedback-Statistiken des Users
GET /api/feedback/user/:userId/stats
Response: {
  totalLikes: number;
  totalDislikes: number;
  topGenres: string[];
  diversityScore: number;    // 0-1, Vielfalt der gelikten Genres
  activityLevel: string;     // "low" | "medium" | "high"
}
``` 

## Datenmodell

Das Datenmodell für das Musikprofil basiert auf der bestehenden Prisma-Schema-Struktur und nutzt die bereits implementierten Empfehlungs- und Feedback-Tabellen.

### Zentrale Entitäten

#### UserGenreProfile
Persistierung der Nutzer-Musikpräferenzen als JSON-Maps für flexible Scoring:

```typescript
{
  userId: string;           // Primärschlüssel, Referenz auf User
  genreScores: Json;        // {"techno": 0.8, "dnb": 0.6, "house": 0.4, ...}
  subgenreScores: Json;     // {"techno.melodic": 0.9, "dnb.liquid": 0.7, ...}
  facetScores: Json;        // {"energetic": 8, "melodic": 6, "vocals": 3, ...}
  updatedAt: DateTime;      // Automatische Aktualisierung
}
```

#### Genre & Facet Referenztabellen
Bestehende Strukturen für Musikklassifikation, in DB abgebildet (DB-Tabelle: Genre, Facet):

- **Genre**: Hauptkategorien (id: "techno", "dnb", "house", ...)
- **SubGenre**: Unterkategorien (id: "techno.melodic", "dnb.liquid", ...)
- **Facet**: Musikeigenschaften (id: "energetic", "melodic", "vocals", "mainstream", ...)


### Datenkonsistenz und Synchronisation

#### Offline-First Architektur
- **AsyncStorage**: Primäre Datenhaltung für Offline-Verfügbarkeit
- **API Sync**: Periodische Synchronisation mit Backend
- **Conflict Resolution**: Last-write-wins bei Konflikten

#### Datenvalidierung
- **Frontend**: Zod-Schemas für Typsicherheit und Validierung
- **Backend**: NestJS DTOs mit Zod-Integration
- **Constraints**: Genre-IDs müssen in Genre-Tabelle existieren, Facet-Werte 1-10

#### Performance-Optimierungen
- **Lazy Loading**: Genre/Facet-Metadaten nur bei Bedarf laden
- **Batch Updates**: Mehrere Profiländerungen in einem API-Call
- **Caching**: TanStack Query für intelligente Daten-Caching

### Integration mit Empfehlungssystem

Das Musikprofil integriert sich nahtlos in das bestehende Empfehlungssystem:

- **UserGenreProfile** → ML-Service für personalisierte Event-Empfehlungen
- **EventGenre/EventFacet** → Matching zwischen User-Präferenzen und Events

API sowie vollständige Datenmodell-Details sind dokumentiert unter: `/documentation/concepts/backend/Recommendation_Database_Extension_concept.md` 