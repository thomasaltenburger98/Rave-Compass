# Konzept: Integration von Spotify Embeds & SoundCloud-Widgets auf der SwipeCard 

Grund: App hat die Funktion, dass man neue Künstler entdecken kann und diese liken sowie disliken kann. Wie bei Tinder kann man durch die Künstler swipen. Auf jeder SwipeCard sind die Informationen des Künstlers zu sehen und primär auch ein Widget, wo Musiktitel abgespielt werden können.  Um die Implementierung dieses Widgets handelt es sich hier in diesem Scope. 

Ursprünglich war angedacht Youtube-Videos von Live-Auftritten der Künstler auf Festivals in der SwipeCard anzuzeigen. Leider blockiert Youtube bei vielen Musikvideos sowie Festival-Mitschnitte das Streamen von diesen Videos eingebettet als iFrame. Nun muss eine Alternativ-Lösung her: Anzeige eines Spotify-Widgets oder, falls der Künstler kein Spotify-Profil besitzt, Anzeige des Soundcloud-Widgets mit den Top-Songs vom Künstler. User hat die Möglichkeit die Top-Songs sich anzuhören bzw. sich die Preview anzuhören. 



# Zielbild

* Anzeige des Spotify-Widgets (iFrame) oder alternativ Soundcloud-Widget (iFrame) auf der SwipeCard 
* **Ohne Spotify-Login** nutzbar (dann meist 30-Sek.-Preview im Embed) 
* **Kein** eigenes Streaming, **kein** Audio-Caching—nur offizielle Widgets/Embeds.
* Widgets bleiben **unverändert**. 
* **Verlinkung** auf Spotify-Profil oder Soundcloud-Profil soll dargestellt werden auf der SwipeCard 

---

# User Flow (high-level)

1. Nutzer sieht SwipeCard eines Künstlers 
2. iFrame Widget von Spotify oder Soundcloud ist auf der SwipeCard sichtbar, mit den Top Songs des jeweiligen Künstlers 
3. Zu jedem Eintrag wird **genau ein Embed** angezeigt (Spotify-Track/Playlist **oder** SoundCloud-Track/Set).
4. Wenn ein Dienst keine Treffer/Previews hat → **Fallback:** anderer Dienst / „Open on …“ Link. 
4a. Gibt es weder ein Soundcloud-Profil noch ein Spotify-Profil des Künstlers, wird eine Verlinkung zum Youtube-Video angezeigt 

---

# Daten 

* Derzeit in Form von Mock-Daten implementiert (in Datei "ade-swipe-app/src/mocks/seed.json") 
* Die Struktur der Mock-Daten wird ident sein mit den echten Daten vom Backend, daher bitte dich an die Mock-Daten orientieren 
* Zu verwendender Musikdienst: Ist für jeden Künstler beim Parameter `"source"`definiert. Beispiel: `"source": "youtube"`. 
Je nachdem welche `source` soll das entsprechende Widget geladen werden, oder alternativ die Verlinkung anzeigen (im Falle von "youtube"). 

---

# Architektur

## Frontend (Web & RN)

* **React Native**: `react-native-webview` einbinden; Embeds laufen im **WebView**.

  * Kein Umbau des iFrames, keine Overlays/Manipulation.
  * Autoplay-Policies respektieren (erst nach User-Geste abspielen).
  * Nach weg-wischen von SwipeCard soll Musik automatisch gestoppt werden. 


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

