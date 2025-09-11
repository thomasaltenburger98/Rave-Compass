# ADE Swipe Festival App - Technische Dokumentation für Chat- und Meetup-Systeme

## Übersicht

Dieses Dokument beschreibt die technische Implementierung der Chat- und Meetup-Features der ADE Swipe Festival App. Die Systeme wurden entwickelt, um Echtzeit-Kommunikation zwischen Nutzern und ein matchingbasiertes Meetup-System für Festival-Teilnehmer zu ermöglichen.

## Chat-System - Technische Implementierung

### Backend-Architektur (NestJS)

#### Chat Controller (`chat.controller.ts`)
Der `ChatController` verwaltet alle HTTP-basierten Chat-Operationen:

**Hauptfunktionen:**
- `getUserChats()` - Abrufen aller Chats eines Nutzers
- `findOrCreateChat(participantId)` - Chat-Erstellung oder -Suche mit automatischem ID-Mapping
- `getChatMessages(chatId, query)` - Paginierte Nachrichten-Abfrage
- `sendMessage(chatId, data)` - Textnachrichten senden
- `markMessageAsRead(messageId)` / `markChatAsRead(chatId)` - Lesebestätigungen
- `uploadFile()` - Datei-Upload für Anhänge
- `sendMessageWithAttachment()` - Nachrichten mit Dateien senden

**Besondere Features:**
- Automatisches ID-Mapping für Demo-User (1→techno.lover, 2→trance.fan, etc.)
- Validierung gegen Selbst-Chats
- Unterstützung für verschiedene Message-Typen (TEXT, IMAGE, AUDIO, FILE)
- Multipart-Upload für Dateianhänge

#### Chat Service (`chat.service.ts`)
Der `ChatService` enthält die Geschäftslogik und Datenbankoperationen:

**Kernfunktionen:**
- `findOrCreateChat(participant1Id, participant2Id)` - Chat-Management mit konsistenter ID-Sortierung
- `getUserChats(userId)` - Chats mit LastMessage und UnreadCount
- `getMessages(chatId, userId, query)` - Cursor-basierte Paginierung
- `sendMessage(chatId, senderId, data)` - Nachricht erstellen und Chat-Zeitstempel aktualisieren
- `markMessageAsRead()` / `markChatAsRead()` - Status-Management für gelesene Nachrichten
- `getUnreadMessageCount()` - Ungelesene Nachrichten zählen

**Sicherheitsfeatures:**
- Zugriffsvalidierung für alle Chat-Operationen
- Verhindert Manipulation durch nicht-teilnehmende User
- Automatische Zeitstempel-Updates

#### Chat Gateway (`chat.gateway.ts`)
WebSocket-Gateway für Echtzeit-Kommunikation:

**WebSocket-Events:**
- `joinChat` / `leaveChat` - Raum-Management
- `sendMessage` - Echtzeit-Nachrichtenübertragung
- `markMessageRead` / `markChatRead` - Live-Lesebestätigungen
- `typing` / `stopTyping` - Schreibindikatoren mit automatischem Timeout

**Verbindungsmanagement:**
- Benutzer-Socket-Mapping (`Map<string, string>`)
- Typing-User-Tracking (`Map<string, Set<string>>`)
- Automatische Cleanup bei Disconnects
- Raum-basierte Nachrichtenverteilung

**Demo-Modus:**
- Hardcodierte User-ID für Testing (`cmfd1s07d0000lwqj11czjf89`)
- Keine JWT-Authentifizierung im aktuellen Zustand

#### Upload Service (`upload.service.ts`)
Datei-Management für Chat-Anhänge:

**Funktionalitäten:**
- Dateivalidierung (Größe, Typ, Sicherheit)
- Lokale Speicherung in `/uploads`
- URL-Generierung für Frontend-Zugriff
- Unterstützte Formate: Bilder, Audio, allgemeine Dateien

### Frontend-Architektur (React Native)

#### Chat Screen (`chat/[id].tsx`)
Haupt-Chat-Interface mit dynamischem Parameter-Handling:

**Kernfunktionen:**
- `initializeChatAndSocket()` - Chat-Initialisierung und WebSocket-Verbindung
- `handleSendText()` - Textnachrichten mit HTTP + WebSocket
- `handleSendFile()` - Datei-Upload mit FormData
- `handleTyping()` / `handleStopTyping()` - Schreibindikatoren
- Cursor-basierte Pagination für Message-History

**State Management:**
- React Query für HTTP-Cache und Synchronisation
- Lokaler State für WebSocket-Events (Typing-Indikatoren)
- FlatList mit invertierten Messages für Chat-UX

**WebSocket-Integration:**
- Automatische Verbindung bei Chat-Eintritt
- Event-Listener für newMessage, userTyping, userStoppedTyping
- Cleanup bei Component-Unmount

#### API Integration (`api/endpoints.ts`)
HTTP-Client-Funktionen für Chat-Operations:

**Chat-API-Funktionen:**
- `getUserChats()` - Alle User-Chats abrufen
- `findOrCreateChat(participantId)` - Chat-Erstellung/Suche
- `getChatMessages(chatId, params)` - Paginierte Nachrichten
- `sendMessage()`, `markMessageAsRead()`, etc.
- `uploadChatFile()`, `sendMessageWithAttachment()` - Datei-Handling

### Datenbank-Schema

#### Chat-Modell
```sql
model Chat {
  id               String    @id @default(cuid())
  participant1Id   String
  participant2Id   String
  createdAt        DateTime  @default(now())
  lastMessageAt    DateTime?
  
  participant1     User      @relation("ChatParticipant1")
  participant2     User      @relation("ChatParticipant2")
  messages         Message[]
}
```

#### Message-Modell
```sql
model Message {
  id            String         @id @default(cuid())
  chatId        String
  senderId      String
  content       String
  messageType   MessageType    @default(TEXT)
  attachmentUrl String?
  status        MessageStatus  @default(SENT)
  createdAt     DateTime       @default(now())
  readAt        DateTime?
  
  chat          Chat          @relation(...)
  sender        User          @relation("SentMessages", ...)
}
```

**Message-Typen:** TEXT, IMAGE, FILE, AUDIO
**Message-Status:** SENT, DELIVERED, READ

## Meetup-System - Technische Implementierung

### Backend-Architektur

#### Meetups Controller (`meetups.controller.ts`)
REST-API für Meetup-Verwaltung:

**Endpoints:**
- `GET /meetups` - Alle Meetup-Candidates mit optionalem Taste-Filter
- `GET /meetups/:id` - Einzelnen Meetup-User abrufen
- `POST /meetups/:id/like` - Like-Aktion für potentielle Matches

**Parameter:**
- `taste=true` - Filtert nach elektronischen Genres (Techno, House, Trance)
- Automatische `currentUserId`-Extraktion aus JWT

#### Meetups Service (`meetups.service.ts`)
Geschäftslogik für User-Matching und Empfehlungen:

**Kernalgorithmen:**
- `findAll(filterTaste, currentUserId)` - Datenbankbasierte User-Suche mit Genre-Analyse
- `calculateDistance()` - Haversine-Formel für Geo-Distanzen
- `generateMatchText()` - Dynamische Match-Beschreibungen basierend auf gemeinsamen Genres
- `generateEventHint()` - Zufällige Event-Empfehlungen für Matches

**Datenverarbeitung:**
- Feedback-Analyse für Genre-Präferenzen
- Automatische Alters- und Username-Generierung basierend auf E-Mail-Patterns
- Match-Prozentsatz-Berechnung (70-100%)
- Geo-Location-basierte Distanzen von Amsterdam-Zentrum

**Demo-Data-Mapping:**
```typescript
'techno.lover@example.com': { name: 'Anna', age: 24 }
'trance.fan@example.com': { name: 'Ben', age: 28 }
'dnb.head@example.com': { name: 'Charlie', age: 26 }
```

### MeetupUser Interface
```typescript
interface MeetupUser {
  id: string;
  username: string;
  age: number;
  image?: string;
  genres: string[];
  distance: number;      // in Metern
  match?: number;        // Prozentsatz 70-100
  matchText?: string;    // "Ihr beide mögt Techno + House"
  eventHint?: string;    // Event-Empfehlung
}
```

## Echtzeit-Kommunikation

### WebSocket-Architektur
- **Namespace**: `/chat` für Chat-spezifische Verbindungen
- **Room-System**: `user_{userId}` für persönliche Benachrichtigungen, `chat_{chatId}` für Gruppen-Messages
- **Event-Types**: newMessage, userTyping, userStoppedTyping, messageRead, chatRead

### Server-Sent Events (SSE)
- Live-Comments für Events (separate von Chat-System)
- Heartbeat-System für Verbindungsmonitoring
- Fallback für WebSocket-inkompatible Umgebungen

## Datenflusss und Architektur

### Chat-Message-Flow
1. **Frontend**: User tippt Message → `handleSendText()`
2. **HTTP**: POST `/chat/{chatId}/messages` → ChatController → ChatService
3. **WebSocket**: Gleichzeitige Übertragung für Echtzeit-Update
4. **Database**: Message wird persistiert, Chat-Timestamp aktualisiert
5. **Broadcast**: WebSocket notifiziert alle Chat-Teilnehmer
6. **Frontend**: React Query Cache wird aktualisiert

### Meetup-Discovery-Flow
1. **Frontend**: Meetup-Tab öffnen → `getMeetups()`
2. **Backend**: Service analysiert User-Feedbacks für Genre-Präferenzen
3. **Matching**: Algorithmus berechnet Kompatibilität basierend auf Musik-Vorlieben
4. **Geo-Data**: Distanz-Berechnung zu anderen Usern
5. **Response**: Sortierte Liste kompatibler User mit Match-Scores

## Sicherheit und Authentifizierung

### JWT-basierte Authentifizierung
- Alle Chat- und Meetup-Endpoints erfordern gültiges JWT
- User-ID-Extraktion aus Token für Autorisierung
- Schutz vor Cross-User-Datenaccess

### Chat-Sicherheit
- Zugriffsvalidierung für jede Chat-Operation
- Participant-Verification vor Message-Zugriff
- Schutz vor Message-Manipulation durch Dritte

### Datenschutz
- Geo-Daten optional und User-kontrolliert
- Chat-Messages nur für Teilnehmer sichtbar
- Automatic Cleanup von Typing-Indikatoren

## Performance-Optimierungen

### Database-Indizes
```sql
@@index([chatId, createdAt])  -- Messages by Chat + Time
@@index([senderId])           -- Messages by Sender
@@index([status])             -- Unread Message Queries
@@index([lastMessageAt])      -- Chat Sorting
```

### Frontend-Optimierungen
- React Query für HTTP-Cache und Background-Updates
- Cursor-basierte Pagination für große Chat-Historien
- Virtualized Lists für Performance bei vielen Messages
- WebSocket-Reconnection-Logic für Netzwerkstabilität

### Backend-Optimierungen
- Prisma-basierte Relationenoptimierung
- N+1-Problem-Vermeidung durch include-Strategien
- Bulk-Updates für Read-Status-Changes

## Fehlerbehandlung

### Frontend-Fehlerbehandlung
- Graceful Fallbacks bei WebSocket-Verbindungsfehlern
- User-freundliche Error-Messages für API-Failures
- Automatic Retry-Logic für kritische Operationen

### Backend-Fehlerbehandlung
- Detaillierte Logging für Debugging
- Graceful Error-Responses mit spezifischen HTTP-Codes
- Transaktionale Operationen für Datenintegrität

## Entwicklungs- und Test-Setup

### Demo-Daten
- Automatische User-Generierung durch Seed-Scripts
- Vordefinierte Chat-Szenarien für Testing
- Mock-Data für Meetup-Algorithmus-Validation

### WebSocket-Testing
- Socket.io-Client für Unit-Tests
- Integration-Tests für Message-Flow
- Connection-Stability-Tests

Diese Implementierung bietet eine solide Grundlage für Echtzeit-Chat und soziales Matching im ADE-Festival-Kontext, mit Fokus auf Performance, Sicherheit und User-Experience.