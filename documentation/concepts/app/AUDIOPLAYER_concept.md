# Audio Player System - Multi-Platform Music Integration

## Overview

The ADE Swipe Festival App features a comprehensive audio player system that enables users to discover artists through multiple music platforms. The system provides seamless integration with Spotify, SoundCloud, YouTube, and Apple Music, allowing users to preview tracks directly within the SwipeCard interface.

## Implementation Status: COMPLETED ✅

The audio player system has been fully implemented with multi-platform support, lazy loading capabilities, centralized playback control, and enhanced user experience features. 



# System Architecture

## Core Components

### 1. AudioPlayer (Main Controller)
Central component that orchestrates multi-platform audio playback with intelligent source routing based on available artist data. Handles playback lifecycle management and integrates with centralized playback control system.

### 2. Platform-Specific Components
- **SpotifyEmbed**: WebView-based Spotify artist widget integration with full iframe embedding
- **SoundCloudEmbed**: Enhanced SoundCloud widget with oEmbed support and lazy loading
- **YouTubeLinkFallback**: Interactive YouTube video thumbnail with deep-link functionality
- **ApplePreviewPlayer**: 30-second preview player for Apple Music and Spotify tracks

### 3. Smart Hooks System
- **useLazyLoading**: Visibility-based loading optimization for media components
- **usePlaybackControl**: One-at-a-time playback management with permission system
- **useSimpleLazyLoading**: Simplified lazy loading for common scenarios

### 4. Enhanced UI Components
- **SkeletonAudioPlayer**: Platform-specific loading states with brand-appropriate styling
- **NowPlayingPill**: Global playback status indicator

## User Experience Flow

1. User views SwipeCard with artist information
2. AudioPlayer determines optimal source based on available artist data
3. Component loads lazily when visible with skeleton loading state
4. User interacts with platform-native controls within embedded widget
5. One-at-a-time playback ensures only one audio source plays simultaneously
6. External link functionality redirects to native platform apps 

## Source Routing Logic

The AudioPlayer intelligently routes to the appropriate platform component based on:

### 1. Platform Priority & Availability
- **Spotify**: Full artist widget when `spotifyId` is available
- **SoundCloud**: Widget/embed when `soundcloudUrl` or `embedHtml` is available  
- **Apple Music**: 30-second previews when `appleId` and `previewUrl` are available
- **YouTube**: Fallback with deep-link when `videoId` is available

### 2. Track Source Specification
Each track specifies its optimal source via the `source` field:
- `"spotify"`: Prefers Spotify embedding
- `"soundcloud"`: Uses SoundCloud widget
- `"apple"`: Apple Music preview player
- `"youtube"`: YouTube fallback with external link

### 3. Graceful Degradation
- Missing platform data automatically falls back to next available source
- YouTube serves as final fallback with external app integration
- Error handling maintains user experience with alternative options

## Technical Implementation

### React Native WebView Architecture
- All iframe embeds run within React Native WebView containers
- Platform-specific HTML injection with responsive design
- Cross-platform messaging for playback state management
- Preserved platform branding and native functionality

### Performance Optimizations
- **Lazy Loading**: Components load only when visible using intersection-based detection
- **One-at-a-time Playback**: Centralized permission system prevents audio conflicts
- **Memory Management**: Automatic cleanup when components unmount
- **Skeleton States**: Brand-appropriate loading indicators improve perceived performance 


---

# Einbettungsstrategie

## Spotify (Embed)

Beispiel-Code für iFrame: 

```html
<iframe data-testid="embed-iframe" style="border-radius:12px" src="https://open.spotify.com/embed/artist/[ARTIST_ID]?utm_source=generator" width="100%" height="352" frameBorder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
```

* Artist: `https://open.spotify.com/embed/artist/{id}`
* iFrame **unverändert**; `allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"`.
* Immer **sichtbar**: Cover, Titel, Künstler, „open on Spotify“. 
* Soll einen sichtbaren Bereich auf der SwipeCard einnehmen, jedoch genügend Platz lassen für andere Darstellung der Informationen. 

## SoundCloud (Widget)

Beispiel-Code für iFrame: 
```html
<iframe width="100%" height="166" scrolling="no" frameborder="no" allow="autoplay
  src="https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/293&amp;{ ADD YOUR PARAMETERS HERE }">
</iframe>
```

* Track/Set: `https://w.soundcloud.com/player/?url={encodedPermalink}&...`
* Optional: oEmbed zuerst abfragen → HTML-Block einspeisen.
* Style-Anpassung **nur** über erlaubte Parameter; keine inhaltliche Veränderung.

---

# Datenmodell (vereinheitlicht)

In ```"feed"``` enthalten für jeden Künstler-Eintrag: 
```json
{
  "artist": { 
        "id": "a7", 
        "name": "Tale Of Us",
        "source": "soundcloud",
        "videoId": "",
        "channelId": "284AKSDbso204",
        "channelName": "Tale Of Us",
        "thumbnailUrl": "https://img.youtube.com/vi/M7lc1UVf-VE/maxresdefault.jpg",
        "videoDuration": 380
      }
}
```
Mock-Daten sind unter ```ade-swipe-app/src/mocks/seed.json``` einzusehen. 

---

# Fallback-Logik

* Fall A: Künstler auf Spotify verfügbar (```"source"="spotify"```) -> Anzeige von Spotify-Widget
* Fall B: Künstler auf Soundcloud verfügbar (```"source"="soundcloud"```) -> Anzeige von Soundcloud-Widget 
* Fall C: (```"source"="youtube"```) -> Anzeige von Youtube-Link 


# Compliance-Check (Kurz)

**Spotify Embeds/Widgets**

* iFrame **unverändert** einbetten (keine Obfuskation, kein Overlay).
* **Kein Caching**/Download/„Ripping“.
* **Branding** & Attribution beibehalten.
* Kein Eindruck einer offiziellen Partnerschaft.
* Monetarisierung: **App-Werbung ok**, Widget selbst **nicht** als eigenes, kostenpflichtiges Feature verkaufen.

**SoundCloud**

* Terms/Branding respektieren.
* Keine Manipulation des Players; keine re-gehosteten Audios.

**Allgemein**

* Keine Audio-Synchronisation mit Video/Ads.
* Keine Misch-/Crossfade-Funktion zwischen Embeds.
* Datenschutzhinweis: Embeds setzen Cookies der Anbieter (Third-Party Cookies) → in der **Privacy Policy** erklären; Consent-Mechanismus für Web.

---

# Performance & UX

* **Lazy Load** der iFrames (nur on-screen).
* **Skeleton Cards** vor dem Laden.
* **One-at-a-time Playback** (Stop anderer Embeds beim Start eines neuen).
* **Tab-Facetten**: „Highlights“ (kuratiert), „Neu“, „Beliebt“, „Mixe“.
* **Deep Links**: Buttons „In Spotify öffnen“ / „Auf SoundCloud öffnen“.

---

# Analytics (vorsichtig)

* Nur **UI-Events** tracken (Card View, Play Click, Pause), **ohne** Inhaltsanalyse.
* Keine Profilbildung basierend auf Spotify/SoundCloud Content → Policies respektieren.

---

# Monetarisierung (Non-Streaming)

* **App-Werbung**, **Sponsoring**, **Ticket/ Merch-Links** sind ok.
* Kein Paywalling der Widgets selbst.

---

# Beispiel: React (Web)

```tsx
export function SpotifyEmbed({ id, kind = "track" }) {
  const src = `https://open.spotify.com/embed/${kind}/${id}`;
  return (
    <iframe
      style={{ borderRadius: 12, width: "100%", height: 152 }}
      src={src}
      frameBorder="0"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
    />
  );
}

export function SoundCloudEmbed({ permalink }) {
  const src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(permalink)}&auto_play=false&show_user=true`;
  return (
    <iframe
      style={{ width: "100%", height: 166 }}
      scrolling="no"
      frameBorder="no"
      allow="autoplay"
      src={src}
      loading="lazy"
    />
  );
}
```

# Beispiel: React Native (WebView)

```tsx
import { WebView } from 'react-native-webview';

export const SpotifyEmbedView = ({ id, kind = 'track' }) => {
  const html = `
  <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <iframe style="border-radius:12px;width:100%;height:152px" frameborder="0"
    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    src="https://open.spotify.com/embed/${kind}/${id}">
  </iframe>`;
  return <WebView originWhitelist={['*']} source={{ html }} allowsInlineMediaPlayback />;
};

export const SoundCloudEmbedView = ({ permalink }) => {
  const html = `
  <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <iframe style="width:100%;height:166px" scrolling="no" frameborder="no" allow="autoplay"
    src="https://w.soundcloud.com/player/?url=${encodeURIComponent(permalink)}&auto_play=false&show_user=true">
  </iframe>`;
  return <WebView originWhitelist={['*']} source={{ html }} allowsInlineMediaPlayback />;
};
```

---

# Betriebsdetails

* **CORS/Headers**: iFrames laden von spotify.com/soundcloud.com; keine eigenen Proxys.
* **Consent (Web)**: Wenn nötig, Embeds erst nach Cookie-Consent laden („Klicken zum Laden“).
* **Regionen**: Für Spotify-Listen (nicht fürs Embed selbst) `market`-Filter serverseitig anwenden, um tote Einträge zu vermeiden.
* **Rate Limits**: Backend-Cache für Metadaten (kurze TTL, z. B. 5–15 min).
* **Content-Kuratierung**: Labels/Artists können **offizielle Permalinks** liefern → höchste Qualität, weniger False Positives.

---

# Start-Checkliste

* [ ] Künstler-Basisdaten + Mapping Spotify IDs / SoundCloud Permalinks gepflegt
* [ ] Komponenten (Web & RN WebView) integriert
* [ ] Lazy-Load & One-At-A-Time Playback implementiert
* [ ] Datenschutztexte (Embeds, Cookies, Drittanbieter) aktualisiert
* [ ] Policy-Check (Spotify Widgets/Embeds & SoundCloud ToS) bestanden
* [ ] Fallbacks (Links / alternative Dienste) vorhanden

