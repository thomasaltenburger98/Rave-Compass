# Push Notifications Technical Concept

## 1. Architekturüberblick
- **Mobile App (React Native)**
  - Plattform: iOS/Android
  - Zuständig für: Registrierung bei Push-Diensten, Empfang der Notifications, UI-Handling (Deep Links, Aktionen)
- **Backend**
  - Services: Tokenverwaltung, Event-ETA-Check, Job-Scheduler, Push-Versand
  - Datenbank: Speicherung von Events, User-Settings, Device-Tokens, geplanten Jobs
- **Externe Dienste**
  - Google Maps API: ETA-Berechnung
  - APNs (Apple Push Notification Service) & FCM (Firebase Cloud Messaging): Versand der Push-Nachrichten

## 2. Mobile App (React Native)
### Push-Registrierung
- Nutzung der jeweiligen RN-Libraries (z. B. `@react-native-firebase/messaging` oder `react-native-push-notification`)
- Abfrage der Berechtigungen (iOS) und Token-Generierung (APNs/FCM)
- Speicherung des Tokens im Backend bei App-Start oder -Update

### User-Einstellungen
- Reminder aktivieren/deaktivieren
- Transportmodus: Auto, ÖPNV, Fuß, Fahrrad
- Puffer (Default 15 min, anpassbar)
- Speichern sowohl lokal (AsyncStorage) als auch im Backend, um serverseitig darauf zuzugreifen

### Empfang & Handling der Push
- Nutzung von Deep Links zum Öffnen des Event-Detail-Screens
- Push-Aktionen:
  - "Snooze" → lokale Notification + 10 Minuten später
  - "Route öffnen" → Launch der Maps-App mit Koordinaten/Transportmodus

## 3. Backend-Komponenten
### Token-Verwaltung
- API-Endpunkte: `POST /devices` (Token registrieren), `DELETE /devices/:id`
- Geräte-Token mit User-ID verknüpfen, OS-Type (iOS/Android) speichern

### Events/ETA-Jobs
- Scheduler (z. B. Sidekiq, Celery, Hangfire):
  - Läuft alle X Minuten (z. B. alle 5 Min.) und scannt die Datenbank nach Events, die ≤2h beginnen
  - Für jeden User mit geliktem Event:
    - User-Settings abrufen (Transportmodus, Puffer)
    - ETA über Google Maps API abrufen (alle 30 Min. re-check)
    - Push-Zeitpunkt berechnen: `start_at - eta - buffer`
    - Job planen oder aktualisieren
- Beim Re-Check (alle 30 Min.):
  - ETA neu berechnen
  - Wenn `new_push_time` ≠ aktueller geplanter Zeitpunkt → Job verschieben

### Job-Ausführung
- Zum geplanten Zeitpunkt: Push-Nachricht senden via APNs/FCM
- Enthält Titel/Text (z. B. "Zeit loszugehen für: {Event}")
- Deep Link zum Event
- Actions: "Snooze", "Route öffnen" (URL-Handler)

### Push-Versand
- iOS: Verbindung zu APNs (HTTP/2 + JWT oder Zertifikat)
- Android: FCM (REST/API-Key)
- Fehler-Handling (invalid token → Token löschen)

## 4. Datenmodelle
- **DeviceToken**: `id`, `user_id`, `token`, `os`, `updated_at`
- **UserSettings**: `user_id`, `reminders_enabled`, `transport_mode`, `buffer_minutes`
- **Event**: `id`, `start_at`, `location`, `title`
- **ReminderJob**: `id`, `user_id`, `event_id`, `push_time`, `status`

## 5. Ablaufbeispiel
1. User liked Event → Backend speichert Likes
2. Scheduler sieht, dass Event in <2h startet → ruft ETA ab
3. Push-Zeit wird berechnet (`start_at − eta − buffer`)
4. Job wird geplant
5. Alle 30 Min. prüft Scheduler erneut:
   - Neue ETA? → Job verschieben
6. Job triggern → Notification via APNs/FCM
7. User wählt "Snooze" → App plant lokale Notification in 10 Min
8. User wählt "Route öffnen" → Maps-App startet mit Zielkoordinaten/Transportmodus

## 6. Sicherheit & Skalierung
- Auth: Token-API nur für authentifizierte User
- Rate Limits: Google Maps API Keys schützen, Caching von ETAs ggf. in Redis
- Skalierung: Scheduler + Worker horizontal skalierbar
- Monitoring: Logging der Job-Status, Push-Erfolgsquote

## 7. Testing & Rollout
- Unit Tests für Job-Berechnung
- Integration Tests für Push-Versand (staging certificates, device farm)
- Feature Flags: Step-by-step Rollout (z. B. 10% der User)

## Ergebnis
Mit dieser Architektur werden Nutzer zuverlässig erinnert, rechtzeitig loszugehen. ETA-Rechecks berücksichtigen Verkehrslage, der Buffer ist anpassbar, und Push-Aktionen erhöhen die Interaktion (Snooze, Route). Die Lösung nutzt gängige Push-Infrastruktur und ist skalierbar.


--- 

## Enhancements

### 8.1 Interactive Notification Actions
- **Push-Aktionen**: "Snooze" (10 Min später), "Route öffnen" (Maps-App), "Event anzeigen" (Deep Link), "Nicht teilnehmen" (Reminder stoppen)
- **Frontend**: Notification Categories definieren, Action Response Handler implementieren
- **Backend**: Action-spezifische API-Endpunkte für Snooze/Not-Going Logic
- **Payload-Erweiterung**: Android Action Buttons + iOS Category Support in Firebase FCM
- **Technische Umsetzung**: Firebase FCM liefert Notifications mit Actions, App verarbeitet User-Responses

### 8.2 Rich Notifications
- **Media-Unterstützung**: Event-Bilder, Artist-Fotos in Push-Nachrichten
- **Erweiterte Inhalte**: Lineup-Preview, Venue-Informationen, Weather-Updates
- **Personalisierung**: User-spezifische Inhalte basierend auf Musikgeschmack
- **Platform-Features**: iOS Rich Notifications, Android BigPictureStyle

### 8.3 Advanced Scheduling
- **Dynamische ETA-Updates**: Verkehrslage-basierte Push-Zeit-Anpassung alle 15 Min
- **Multi-Event-Konflikt**: Warnung bei überschneidenden Events mit Wegzeiten
- **Weather-Integration**: Zusätzliche Vorlaufzeit bei schlechtem Wetter
- **Smart-Timing**: Machine Learning für optimale Reminder-Zeitpunkte

### 8.4 Analytics & Optimization
- **Action-Tracking**: Welche Notification-Actions werden am meisten genutzt
- **Delivery-Analytics**: Push-Zustellungsraten, Öffnungsraten, Action-Conversion
- **A/B-Testing**: Verschiedene Notification-Texte und Timing-Strategien
- **Performance-Monitoring**: ETA-Genauigkeit, User-Feedback zur Timing-Qualität

### 8.5 Smart Notifications
- **Location-Based**: Nur Events in Nähe des aktuellen Standorts
- **Genre-Filtering**: Notifications nur für präferierte Musik-Genres
- **Social-Integration**: "Freunde gehen auch hin" Benachrichtigungen
- **Adaptive-Learning**: System lernt User-Verhalten und optimiert Timing automatisch 