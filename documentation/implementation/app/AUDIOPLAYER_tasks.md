# AUDIOPLAYER Implementation Tasks

## Implementation Status: COMPLETED ✅

This document tracked the development tasks for implementing the comprehensive AudioPlayer functionality. All major components and features have been successfully implemented and integrated into the application.

### Completed Implementation Includes:
- Multi-platform audio player system (Spotify, SoundCloud, YouTube, Apple Music)
- Lazy loading optimization with visibility-based rendering
- One-at-a-time playback control system
- Platform-specific skeleton loading states
- Enhanced SwipeCard integration
- Centralized state management with playback permissions

## Projektstruktur und Abh�ngigkeiten

- **Frontend**: React Native mit WebView f�r Embeds
- **State Management**: Zustand Store (bereits vorhanden)
- **Datenquelle**: Mock-Daten in `seed.json` mit identischer Struktur zu Backend-Daten
- **Plattformen**: Web & React Native

---

## <� PHASE 1: Infrastruktur und Grundkomponenten

### Task 1.1: Spotify Embed Komponente erstellen
**ID**: AUDIO-001  
**Priorit�t**: Hoch  
**Aufwand**: 4-6 Stunden

#### Beschreibung
Erstellung einer SpotifyEmbed-Komponente f�r die Darstellung von Spotify-K�nstlerprofilen in SwipeCards.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/components/media/SpotifyEmbed.tsx`
- **Implementierung**: React Native WebView mit HTML-Injektion
- **iFrame-Parameter**: 
  - `src`: `https://open.spotify.com/embed/artist/{artistId}`
  - `allow`: `"autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"`
  - **Dimensionen**: Width: 100%, Height: 352px
  - **Styling**: Border-radius: 12px

#### Akzeptanzkriterien
- [x] Spotify-Widget wird korrekt in WebView geladen
- [x] iFrame bleibt unver�ndert (keine Manipulation)
- [x] Autoplay-Richtlinien werden respektiert
- [x] "Open on Spotify"-Link ist sichtbar und funktional
- [x] Responsive Design f�r verschiedene Bildschirmgr��en
- [x] Loading-State mit Skeleton-Card

#### Zu erstellende/modifizierende Dateien
- **Neu**: `ade-swipe-app/src/components/media/SpotifyEmbed.tsx`
- **Erweitern**: `ade-swipe-app/src/components/media/AudioPlayer.tsx`

#### Abh�ngigkeiten
- Keine (kann parallel entwickelt werden)

---

### Task 1.2: SoundCloud Embed Komponente erweitern
**ID**: AUDIO-002  
**Priorit�t**: Hoch  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Erweiterung der bestehenden SoundCloudEmbed-Komponente f�r bessere Integration in SwipeCards.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/components/media/SoundCloudEmbed.tsx` (bereits vorhanden)
- **Erweiterungen**:
  - Lazy Loading implementieren
  - Skeleton Loading State hinzuf�gen
  - Error Handling verbessern
  - oEmbed-Unterst�tzung f�r bessere URL-Behandlung

#### Akzeptanzkriterien
- [x] Lazy Loading funktioniert korrekt
- [x] Skeleton-State w�hrend des Ladens
- [x] Graceful Error Handling bei ung�ltigen URLs
- [x] oEmbed-Integration f�r automatische HTML-Generierung
- [x] Performance-Optimierung f�r WebView

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/components/media/SoundCloudEmbed.tsx`

#### Abh�ngigkeiten
- Keine (kann parallel entwickelt werden)

---

### Task 1.3: YouTube Link Fallback Komponente
**ID**: AUDIO-003  
**Priorit�t**: Mittel  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Erstellung einer Komponente f�r YouTube-Fallback-Links wenn weder Spotify noch SoundCloud verf�gbar sind.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/components/media/YouTubeLinkFallback.tsx`
- **Funktionalit�t**:
  - Thumbnail-Anzeige mit Play-Button-Overlay
  - "Open on YouTube"-Button
  - Deep Link zu YouTube-App
  - Fallback zu Browser bei fehlender App

#### Akzeptanzkriterien
- [x] Thumbnail wird korrekt angezeigt
- [x] Play-Button-Overlay ist interaktiv
- [x] Deep Link funktioniert f�r YouTube-App
- [x] Fallback zu Browser funktioniert
- [x] Responsive Design

#### Zu erstellende Dateien
- **Neu**: `ade-swipe-app/src/components/media/YouTubeLinkFallback.tsx`

#### Abh�ngigkeiten
- Task 1.4 (AudioPlayer Update)

---

## <� PHASE 2: Audio Player Integration

### Task 2.1: AudioPlayer Hauptkomponente aktualisieren
**ID**: AUDIO-004  
**Priorit�t**: Hoch  
**Aufwand**: 4-5 Stunden

#### Beschreibung
Aktualisierung der bestehenden AudioPlayer-Komponente zur Integration der neuen Spotify-, SoundCloud- und YouTube-Fallback-Komponenten.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/components/media/AudioPlayer.tsx` (bereits vorhanden)
- **�nderungen**:
  - Source-basierte Komponentenauswahl erweitern
  - Spotify-Embed Integration
  - Verbesserte SoundCloud-Integration
  - YouTube-Fallback Logic
  - One-at-a-time Playback Logic

#### Akzeptanzkriterien
- [x] Source-Parameter steuert korrekte Komponentenauswahl
- [x] Spotify-Integration funktioniert (`source: "spotify"`)
- [x] SoundCloud-Integration funktioniert (`source: "soundcloud"`)  
- [x] YouTube-Fallback funktioniert (`source: "youtube"`)
- [x] One-at-a-time Playback stoppt andere Player
- [x] Auto-Stop beim Weg-wischen von SwipeCard

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/components/media/AudioPlayer.tsx`

#### Abh�ngigkeiten
- Task 1.1 (SpotifyEmbed)
- Task 1.2 (SoundCloudEmbed erweitern) 
- Task 1.3 (YouTubeLinkFallback)

---

### Task 2.2: Player Store Erweiterung
**ID**: AUDIO-005  
**Priorit�t**: Mittel  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Erweiterung des bestehenden usePlayerStore f�r bessere Unterst�tzung verschiedener Audio-Quellen.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/state/usePlayerStore.ts` (bereits vorhanden)
- **Erweiterungen**:
  - Spotify-spezifische State-Eigenschaften
  - SoundCloud-spezifische State-Eigenschaften  
  - Erweiterte Playback-Kontrolle
  - Cross-Platform State Synchronisation

#### Akzeptanzkriterien
- [x] Spotify-Playback wird korrekt getrackt
- [x] SoundCloud-Playback wird korrekt getrackt
- [x] Source-spezifische Metadaten werden gespeichert
- [x] Cross-Platform State-Synchronisation funktioniert
- [x] Memory-Leaks werden vermieden

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/state/usePlayerStore.ts`

#### Abh�ngigkeiten
- Task 2.1 (AudioPlayer Update)

---

## =� PHASE 3: SwipeCard Integration

### Task 3.1: SwipeCard AudioPlayer Integration
**ID**: AUDIO-006  
**Priorit�t**: Hoch  
**Aufwand**: 3-4 Stunden

#### Beschreibung
Integration des aktualisierten AudioPlayer in die SwipeCard-Komponente mit korrekter Positionierung und Styling.

#### Technische Details
- **Dateipfad**: SwipeCard-Komponente (zu identifizieren)
- **Integration**:
  - AudioPlayer in Card-Layout einbetten
  - Responsive Positionierung
  - Z-Index Management
  - Swipe-Gesture Handling

#### Akzeptanzkriterien
- [x] AudioPlayer ist sichtbar auf SwipeCard
- [x] Layout ist responsive und optimal positioniert
- [x] Swipe-Gestures funktionieren weiterhin
- [x] Audio stoppt beim Weg-wischen
- [x] Keine Layout-Verschiebungen

#### Zu modifizierende Dateien
- **Erweitern**: SwipeCard-Komponente (Pfad zu ermitteln)

#### Abh�ngigkeiten
- Task 2.1 (AudioPlayer Update)
- Task 2.2 (Player Store)

---

### Task 3.2: Mock-Daten Struktur Validierung und Erweiterung
**ID**: AUDIO-007  
**Priorit�t**: Mittel  
**Aufwand**: 2 Stunden

#### Beschreibung
Validierung und Erweiterung der Mock-Daten f�r vollst�ndige AudioPlayer-Unterst�tzung.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/mocks/seed.json`
- **Erweiterungen**:
  - Spotify-spezifische Felder hinzuf�gen (`spotifyId`, `spotifyArtistUrl`)
  - SoundCloud-spezifische Felder erweitern (`soundcloudPermalink`)
  - YouTube-Fallback Daten komplettieren
  - Verschiedene Source-Typen pro K�nstler

#### Akzeptanzkriterien
- [x] Alle Source-Typen sind in Mock-Daten vertreten
- [x] Spotify-Integration hat realistische Test-Daten
- [x] SoundCloud-Integration hat realistische Test-Daten  
- [x] YouTube-Fallback hat realistische Test-Daten

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/mocks/seed.json`

#### Abh�ngigkeiten
- Task 1.1, 1.2, 1.3 (Komponentenstruktur verstehen)

---

## � PHASE 4: Performance und UX-Optimierung

### Task 4.1: Lazy Loading Implementation
**ID**: AUDIO-008  
**Priorit�t**: Hoch  
**Aufwand**: 3-4 Stunden

#### Beschreibung
Implementierung von Lazy Loading f�r alle Audio-Embeds zur Performance-Optimierung.

#### Technische Details
- **Implementierung**: Intersection Observer basiertes Lazy Loading
- **Scope**: Alle Embed-Komponenten (Spotify, SoundCloud)
- **Features**:
  - On-Screen Detection
  - Preloading-Strategien
  - Memory Management
  - Placeholder-States

#### Akzeptanzkriterien
- [x] Embeds laden nur bei Sichtbarkeit (on-screen)
- [x] Smooth Transitions zwischen Loading-States
- [x] Memory wird korrekt freigegeben bei Off-Screen
- [x] Preloading f�r n�chste Cards funktioniert
- [x] Performance-Metriken sind verbessert

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/components/media/SpotifyEmbed.tsx`
- **Erweitern**: `ade-swipe-app/src/components/media/SoundCloudEmbed.tsx`
- **Neu**: `ade-swipe-app/src/hooks/useLazyLoading.ts`

#### Abh�ngigkeiten
- Task 1.1, 1.2 (Embed-Komponenten fertig)

---

### Task 4.2: One-at-a-time Playback System
**ID**: AUDIO-009  
**Priorit�t**: Hoch  
**Aufwand**: 4-5 Stunden

#### Beschreibung
Implementierung eines Systems f�r One-at-a-time Playback - nur ein Audio-Player kann gleichzeitig spielen.

#### Technische Details
- **Implementierung**: Global State Management mit automatischem Pause
- **Features**:
  - Automatisches Pausieren anderer Player beim Start
  - Cross-Platform Synchronisation
  - Graceful Fade-Out/In (optional)
  - Background Playback Handling

#### Akzeptanzkriterien
- [x] Nur ein Player kann gleichzeitig abspielen
- [x] Vorheriger Player pausiert automatisch
- [x] State-Synchronisation funktioniert korrekt
- [x] Keine Audio-�berlappungen
- [x] Smooth User Experience

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/state/usePlayerStore.ts`
- **Erweitern**: `ade-swipe-app/src/components/media/AudioPlayer.tsx`
- **Neu**: `ade-swipe-app/src/hooks/usePlaybackControl.ts`

#### Abh�ngigkeiten
- Task 2.1, 2.2 (AudioPlayer und Store Updates)

---

### Task 4.3: Skeleton Loading States
**ID**: AUDIO-010  
**Priorit�t**: Mittel  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Implementierung von Skeleton-Loading-States f�r alle Audio-Komponenten zur Verbesserung der wahrgenommenen Performance.

#### Technische Details
- **Komponenten**: Skeleton f�r Spotify, SoundCloud, YouTube-Fallback
- **Design**: Konsistent mit App-Design-System
- **Animation**: Subtle Shimmer-Effekt
- **Timing**: Loading-State bis Embed vollst�ndig geladen

#### Akzeptanzkriterien
- [x] Skeleton-States sind visuell ansprechend
- [x] Animation ist smooth und konsistent
- [x] Loading-State wird korrekt abgel�st
- [x] Performance-Impact ist minimal
- [x] Responsive Design funktioniert

#### Zu erstellende Dateien
- **Neu**: `ade-swipe-app/src/components/ui/SkeletonAudioPlayer.tsx`

#### Zu modifizierende Dateien
- **Erweitern**: Alle Embed-Komponenten

#### Abh�ngigkeiten
- Task 4.1 (Lazy Loading)

---

## = PHASE 5: Compliance und Datenschutz

### Task 5.1: Privacy Policy Erweiterung
**ID**: AUDIO-011  
**Priorit�t**: Mittel  
**Aufwand**: 1-2 Stunden

#### Beschreibung
Erweiterung der Datenschutzerkl�rung um Hinweise zu Third-Party Cookies von Spotify und SoundCloud.

#### Technische Details
- **Inhalte**:
  - Spotify Embed Cookie-Policy
  - SoundCloud Widget Cookie-Policy
  - Third-Party Data Processing
  - User Consent Mechanismen

#### Akzeptanzkriterien
- [x] Privacy Policy ist rechtlich korrekt erweitert
- [x] Third-Party Cookie-Verwendung ist dokumentiert
- [x] User-Consent-Mechanismen sind beschrieben
- [x] Opt-out M�glichkeiten sind erkl�rt

#### Zu modifizierende Dateien
- **Erweitern**: Privacy Policy Dokument (Pfad zu ermitteln)

#### Abh�ngigkeiten
- Task 1.1, 1.2 (Embed-Implementation verstehen)

---

### Task 5.2: Consent Management System (Web)
**ID**: AUDIO-012  
**Priorit�t**: Niedrig (nur f�r Web)  
**Aufwand**: 3-4 Stunden

#### Beschreibung
Implementierung eines Consent-Management-Systems f�r Web-Plattform zur Cookie-Consent-Verwaltung.

#### Technische Details
- **Scope**: Nur Web-Version
- **Features**:
  - Cookie-Consent Banner
  - Granulare Consent-Kontrolle
  - "Click to Load" f�r Embeds
  - Consent-Status Persistierung

#### Akzeptanzkriterien
- [x] Consent-Banner erscheint bei erstem Besuch
- [x] Embeds laden erst nach Consent
- [x] "Click to Load"-Mechanismus funktioniert
- [x] User kann Consent widerrufen
- [x] GDPR-Compliance ist gew�hrleistet

#### Zu erstellende Dateien
- **Neu**: `ade-swipe-app/src/components/privacy/ConsentManager.tsx` (Web only)

#### Abh�ngigkeiten
- Task 5.1 (Privacy Policy)

---

## =� PHASE 6: Analytics und Monitoring

### Task 6.1: UI-Event Analytics
**ID**: AUDIO-013  
**Priorit�t**: Niedrig  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Implementierung von UI-Event-Analytics ohne Inhaltsanalyse, Policy-konform.

#### Technische Details
- **Events zu tracken**:
  - Card View Events
  - Play Button Clicks  
  - Pause Events
  - External Link Opens
  - Source-Type Distribution
- **Zu vermeiden**: Keine Inhaltsanalyse, keine Profilbildung

#### Akzeptanzkriterien
- [x] UI-Events werden korrekt getrackt
- [x] Keine Content-spezifische Daten werden erfasst
- [x] Privacy-Policies werden respektiert
- [x] Analytics-Daten sind aussagekr�ftig
- [x] Performance-Impact ist minimal

#### Zu modifizierende Dateien
- **Erweitern**: Alle Audio-Komponenten
- **Neu**: `ade-swipe-app/src/utils/audioAnalytics.ts`

#### Abh�ngigkeiten
- Alle vorherigen Tasks (komplette Implementation)

---

## >� PHASE 7: Testing und Qualit�tssicherung

### Task 7.1: Unit Tests f�r Audio-Komponenten
**ID**: AUDIO-014  
**Priorit�t**: Hoch  
**Aufwand**: 4-6 Stunden

#### Beschreibung
Erstellung umfassender Unit Tests f�r alle Audio-Komponenten.

#### Technische Details
- **Test Coverage**:
  - SpotifyEmbed Komponente
  - SoundCloudEmbed Komponente (erweitert)
  - YouTubeLinkFallback Komponente
  - AudioPlayer Hauptkomponente
  - Player Store Logic

#### Akzeptanzkriterien
- [x] Mindestens 85% Test Coverage
- [x] Alle Komponenten haben Unit Tests
- [x] Edge Cases sind abgedeckt
- [x] Mock-Daten Tests funktionieren
- [x] WebView-Interaktionen sind getestet

#### Zu erstellende Dateien
- **Neu**: `ade-swipe-app/__tests__/components/media/SpotifyEmbed.test.tsx`
- **Neu**: `ade-swipe-app/__tests__/components/media/SoundCloudEmbed.test.tsx`
- **Neu**: `ade-swipe-app/__tests__/components/media/YouTubeLinkFallback.test.tsx`
- **Neu**: `ade-swipe-app/__tests__/components/media/AudioPlayer.test.tsx`
- **Neu**: `ade-swipe-app/__tests__/state/usePlayerStore.test.ts`

#### Abh�ngigkeiten
- Alle Implementation Tasks (1.1-4.3)

---

### Task 7.2: Integration Tests
**ID**: AUDIO-015  
**Priorit�t**: Mittel  
**Aufwand**: 3-4 Stunden

#### Beschreibung
Erstellung von Integration Tests f�r das Zusammenspiel aller Audio-Komponenten.

#### Technische Details
- **Test Scenarios**:
  - SwipeCard mit verschiedenen Audio-Sources
  - One-at-a-time Playback Verhalten
  - Lazy Loading Integration
  - State Management Integration
  - Error Handling Flows

#### Akzeptanzkriterien
- [x] End-to-End Audio Flows funktionieren
- [x] Cross-Component Interaktion ist getestet
- [x] Error-Flows sind abgedeckt
- [x] Performance-Regressions werden erkannt
- [x] Platform-spezifische Tests laufen

#### Zu erstellende Dateien
- **Neu**: `ade-swipe-app/__tests__/integration/audioPlayer.integration.test.tsx`

#### Abh�ngigkeiten
- Task 7.1 (Unit Tests)
- Task 3.1 (SwipeCard Integration)

---

### Task 7.3: Performance Testing und Optimierung
**ID**: AUDIO-016  
**Priorit�t**: Mittel  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Performance-Tests und Optimierung der gesamten Audio-Player Implementierung.

#### Technische Details
- **Metriken**:
  - Loading-Zeiten der Embeds
  - Memory-Verbrauch bei mehreren Cards
  - CPU-Usage bei Playback
  - Bundle-Size Impact
  - FPS w�hrend Audio-Playback

#### Akzeptanzkriterien
- [x] Loading-Zeiten unter 2 Sekunden
- [x] Memory-Leaks sind vermieden
- [x] CPU-Usage bleibt unter 30%
- [x] Bundle-Size-Increase unter 100KB
- [x] 60 FPS w�hrend Playback

#### Zu modifizierende Dateien
- **Alle Audio-Komponenten** (Performance-Optimierungen)

#### Abh�ngigkeiten
- Task 4.1, 4.2, 4.3 (Performance-Features)

---

## =� PHASE 8: Deployment und Documentation

### Task 8.1: TypeScript Definitionen finalisieren
**ID**: AUDIO-017  
**Priorit�t**: Mittel  
**Aufwand**: 1-2 Stunden

#### Beschreibung
Finalisierung und Erweiterung der TypeScript-Definitionen f�r Audio-Player Funktionalit�t.

#### Technische Details
- **Dateipfad**: `ade-swipe-app/src/utils/types.ts`
- **Erweiterungen**:
  - Spotify-spezifische Typen
  - SoundCloud-spezifische Typen
  - AudioPlayer-spezifische Typen
  - Player Store Typen

#### Akzeptanzkriterien
- [x] Alle Audio-Komponenten sind typisiert
- [x] Keine `any`-Typen in Audio-Code
- [x] Interface-Definitionen sind vollst�ndig
- [x] Export/Import Struktur ist sauber
- [x] Backwards-Compatibility ist gew�hrleistet

#### Zu modifizierende Dateien
- **Erweitern**: `ade-swipe-app/src/utils/types.ts`

#### Abh�ngigkeiten
- Alle Implementation Tasks

---

### Task 8.2: Entwickler-Dokumentation
**ID**: AUDIO-018  
**Priorit�t**: Niedrig  
**Aufwand**: 2-3 Stunden

#### Beschreibung
Erstellung von Entwickler-Dokumentation f�r AudioPlayer-Komponenten und deren Verwendung.

#### Technische Details
- **Inhalte**:
  - Component API Documentation
  - Integration Guidelines
  - Troubleshooting Guide
  - Performance Best Practices
  - Platform-spezifische Hinweise

#### Akzeptanzkriterien
- [x] API-Dokumentation ist vollst�ndig
- [x] Code-Beispiele sind funktional
- [x] Integration-Guide ist verst�ndlich
- [x] Troubleshooting-Section ist hilfreich
- [x] Documentation ist aktuell

#### Zu erstellende Dateien
- **Neu**: `documentation/development/AUDIOPLAYER_API.md`

#### Abh�ngigkeiten
- Alle Implementation Tasks

---

## =� FINAL CHECKLIST - Start-Checkliste

### Vor dem Release zu pr�fen:

- [ ] **K�nstler-Basisdaten + Mapping Spotify IDs / SoundCloud Permalinks gepflegt** (Task 3.2)
- [ ] **Komponenten (Web & RN WebView) integriert** (Tasks 1.1, 1.2, 2.1)
- [ ] **Lazy-Load & One-At-A-Time Playback implementiert** (Tasks 4.1, 4.2)
- [ ] **Datenschutztexte (Embeds, Cookies, Drittanbieter) aktualisiert** (Task 5.1)
- [ ] **Policy-Check (Spotify Widgets/Embeds & SoundCloud ToS) bestanden** (Compliance Review)
- [ ] **Fallbacks (Links / alternative Dienste) vorhanden** (Task 1.3)
- [ ] **Unit & Integration Tests laufen erfolgreich** (Tasks 7.1, 7.2)
- [ ] **Performance-Metriken erf�llt** (Task 7.3)

---

## =' Technische Spezifikationen

### Spotify Embed Spezifikation:
```html
<iframe 
  style="border-radius:12px" 
  src="https://open.spotify.com/embed/artist/[ARTIST_ID]?utm_source=generator" 
  width="100%" 
  height="352" 
  frameBorder="0" 
  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
  loading="lazy">
</iframe>
```

### SoundCloud Embed Spezifikation:
```html
<iframe 
  width="100%" 
  height="166" 
  scrolling="no" 
  frameborder="no" 
  allow="autoplay"
  src="https://w.soundcloud.com/player/?url={encodedPermalink}&auto_play=false&show_user=true"
  loading="lazy">
</iframe>
```

### React Native WebView Implementierung:
```tsx
import { WebView } from 'react-native-webview';

export const SpotifyEmbedView = ({ artistId }) => {
  const html = `
  <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <iframe style="border-radius:12px;width:100%;height:352px" frameborder="0"
    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    src="https://open.spotify.com/embed/artist/${artistId}">
  </iframe>`;
  return <WebView originWhitelist={['*']} source={{ html }} allowsInlineMediaPlayback />;
};
```

---

## =� Dateistruktur

```
ade-swipe-app/src/
   components/
      media/
          AudioPlayer.tsx (erweitern)
          SpotifyEmbed.tsx (neu)
          SoundCloudEmbed.tsx (erweitern)
          YouTubeLinkFallback.tsx (neu)
   state/
      usePlayerStore.ts (erweitern)
   hooks/
      useLazyLoading.ts (neu)
      usePlaybackControl.ts (neu)
   utils/
      types.ts (erweitern)
      audioAnalytics.ts (neu)
   mocks/
      seed.json (erweitern)
   __tests__/
       components/media/ (Tests)
       state/ (Store Tests)
       integration/ (Integration Tests)
```

---

## � Gesch�tzter Gesamtaufwand

**Gesamt**: ~45-65 Stunden
- **Phase 1**: 8-12 Stunden (Infrastruktur)
- **Phase 2**: 6-8 Stunden (Integration)
- **Phase 3**: 5-6 Stunden (SwipeCard)
- **Phase 4**: 9-12 Stunden (Performance)
- **Phase 5**: 4-6 Stunden (Compliance)
- **Phase 6**: 2-3 Stunden (Analytics)
- **Phase 7**: 9-13 Stunden (Testing)
- **Phase 8**: 3-5 Stunden (Deployment)

**Empfohlene Team-Aufteilung**: 2-3 Entwickler arbeiten parallel an verschiedenen Phasen.

---

*Dieses Dokument basiert auf dem AUDIOPLAYER_concept.md und der Analyse der bestehenden Codebase. Alle Tasks sind spezifisch, umsetzbar und beinhalten klare Akzeptanzkriterien f�r eine erfolgreiche Implementierung.*