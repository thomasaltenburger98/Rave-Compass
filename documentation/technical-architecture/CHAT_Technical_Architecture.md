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

## ID-Formate und Routing-Entscheidung (Wichtig)

Im Chat-Flow kommen zwei unterschiedliche ID-Typen vor, die bewusst unterschieden werden müssen, da sie andere Endpoints adressieren:

- userId
  - Format: UUID mit Bindestrichen (z. B. `b621a79f-81cf-4681-a4d3-53787a9feae9`)
  - Quelle: Prisma `User.id @default(uuid())`
  - Bedeutung: Identifiziert einen Benutzer. Wird beim Start eines neuen Chats (z. B. aus Meetups/Profil) verwendet.

- chatId
  - Format: CUID ohne Bindestriche (z. B. `cmh9p8h6m00csm5a5y1vsl7b9`)
  - Quelle: Prisma `Chat.id @default(cuid())`
  - Bedeutung: Identifiziert einen Chat-Thread. Wird für Nachrichten-/Lesestatus-Operationen verwendet.

### Warum die Unterscheidung notwendig ist
- Die Endpoints für Nachrichten und Lesestatus (z. B. `GET /api/chat/:chatId/messages`, `PUT /api/chat/:chatId/read`) erwarten strikt eine `chatId`.
- Wenn fälschlich eine `userId` an diese Endpoints übergeben wird, schlägt die Zugriffsprüfung im Backend fehl und es kommt zu `403 Forbidden (Access denied to this chat)`.

### Korrekte Reihenfolge der API-Aufrufe beim Öffnen eines Chats
1. Fall A: Navigiert wird mit einer userId (z. B. Start eines neuen Chats aus einem Profil)
   - `GET /api/chat/:userId/create-or-find` → liefert/erstellt den Chat und gibt die `chatId` zurück.
   - Anschließend: `GET /api/chat/:chatId/messages` und optional `PUT /api/chat/:chatId/read`.

2. Fall B: Navigiert wird direkt mit einer chatId (z. B. aus einer Chatliste)
   - Sofort: `GET /api/chat/:chatId/messages` und optional `PUT /api/chat/:chatId/read`.

### Heuristik zur Unterscheidung in der App
- userId erkennt man an Vorhandensein von Bindestrichen (UUID): enthält `-` → userId
- chatId erkennt man daran, dass keine Bindestriche enthalten sind (CUID): enthält kein `-` → chatId

Pseudo-Code (Vereinfachung):
```ts
const isRouteChatId = id && !String(id).includes('-');
const effectiveChatId = actualChatId || (isRouteChatId ? id : '');

if (!isRouteChatId) {
  // id ist userId → Chat suchen/erstellen und chatId bestimmen
  const chat = await GET /api/chat/:userId/create-or-find;
  router.replace(`/chat/${chat.id}`); // Danach erst Messages laden
}
```

Hinweis: Diese Heuristik ist robust, weil das Schema festlegt, dass `User.id` UUID (mit Bindestrichen) und `Chat.id` CUID (ohne Bindestriche) ist. Dadurch lassen sich die IDs eindeutig unterscheiden.

### Häufiger Fehler
- Direktes Aufrufen von `GET /api/chat/:id/messages` mit einer userId führt zu `403 Forbidden`, da es keinen Chat mit dieser ID gibt oder der Nutzer kein Teilnehmer eines solchen Chats ist. Immer zuerst die `chatId` ermitteln, wenn mit einer `userId` navigiert wurde.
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

## API Flow: User Login to Message Sending

This section documents the complete API flow from user authentication through message sending in the ADE Swipe Festival App, covering both HTTP API calls and WebSocket communications.

### Authentication System Overview

The application uses a hybrid JWT-based authentication system that supports both guest accounts and email-based registration:

- **Guest Accounts**: Automatically created with UUID-based identification
- **Email Accounts**: Optional upgrade from guest accounts with email/password
- **JWT Tokens**: Access tokens (15 minutes) + refresh tokens (7 days)
- **Secure Storage**: Tokens stored using Expo SecureStore on mobile devices

### Complete API Flow: App Startup to Message Sending

#### Phase 1: Application Initialization and Authentication

**1.1 App Launch - Token Initialization**
```typescript
// Frontend: Token retrieval during app startup
GET SecureStore.getItemAsync('accessToken')
GET SecureStore.getItemAsync('refreshToken')
```

**1.2 Guest Account Creation (First-time Users)**
```http
POST /auth/guest
Content-Type: application/json

Response: {
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
    "email": null,
    "isGuest": true
  }
}
```

**1.3 Email-based Login (Returning Users)**
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123"
}

Response: {
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
    "email": "user@example.com",
    "isGuest": false
  }
}
```

**1.4 Token Storage and API Client Setup**
```typescript
// Frontend: Store tokens securely
await SecureStore.setItemAsync('accessToken', response.accessToken);
await SecureStore.setItemAsync('refreshToken', response.refreshToken);

// API client automatically attaches token to all requests
config.headers.Authorization = `Bearer ${token}`;
```

#### Phase 2: User Profile Verification and Token Validation

**2.1 Get Current User Profile**
```http
GET /auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response: {
  "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
  "email": "user@example.com",
  "isGuest": false,
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

**2.2 Token Refresh (when access token expires)**
```http
POST /auth/refresh
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (refresh token)

Response: {
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
    "email": "user@example.com",
    "isGuest": false
  }
}
```

#### Phase 3: Chat System Initialization

**3.1 User Navigates to Chat (with participant ID)**
```typescript
// Frontend: User clicks on meetup user or chat from list
router.push('/chat/2'); // Simple user ID
// or
router.push('/chat/cm5x6y7z8a9b0c1d2e3f4g5h'); // Existing chat ID
```

**3.2 Find or Create Chat with Participant**
```http
GET /chat/2/create-or-find
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

// Backend performs ID mapping for demo users:
// '1' → techno.lover@example.com user ID
// '2' → trance.fan@example.com user ID
// '3' → dnb.head@example.com user ID

Response: {
  "id": "chat_cm1x2y3z4a5b6c7d8e9f0g1h",
  "participant1Id": "cm1a2b3c4d5e6f7g8h9i0j1k",
  "participant2Id": "cm2b3c4d5e6f7g8h9i0j1k2l",
  "participant1": {
    "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
    "email": "user@example.com"
  },
  "participant2": {
    "id": "cm2b3c4d5e6f7g8h9i0j1k2l", 
    "email": "trance.fan@example.com"
  },
  "createdAt": "2024-01-15T10:30:00.000Z",
  "lastMessageAt": "2024-01-15T11:15:30.000Z",
  "lastMessage": {
    "id": "msg_cm3c4d5e6f7g8h9i0j1k2l3m",
    "content": "Hey! Looking forward to the festival!",
    "messageType": "TEXT",
    "createdAt": "2024-01-15T11:15:30.000Z",
    "sender": {
      "id": "cm2b3c4d5e6f7g8h9i0j1k2l",
      "email": "trance.fan@example.com"
    }
  },
  "unreadCount": 3
}
```

**3.3 Load Chat Message History**
```http
GET /chat/chat_cm1x2y3z4a5b6c7d8e9f0g1h/messages?page=1&limit=50
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response: {
  "messages": [
    {
      "id": "msg_cm3c4d5e6f7g8h9i0j1k2l3m",
      "chatId": "chat_cm1x2y3z4a5b6c7d8e9f0g1h",
      "senderId": "cm2b3c4d5e6f7g8h9i0j1k2l",
      "content": "Hey! Looking forward to the festival!",
      "messageType": "TEXT",
      "attachmentUrl": null,
      "status": "READ",
      "createdAt": "2024-01-15T11:15:30.000Z",
      "readAt": "2024-01-15T11:16:00.000Z",
      "sender": {
        "id": "cm2b3c4d5e6f7g8h9i0j1k2l",
        "email": "trance.fan@example.com"
      }
    }
  ],
  "hasMore": false,
  "nextCursor": null,
  "totalCount": 1
}
```

#### Phase 4: WebSocket Connection Establishment

**4.1 Initialize WebSocket Connection**
```typescript
// Frontend: Connect to WebSocket namespace
const socket = io('http://localhost:3000/chat', {
  auth: {
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  },
  transports: ['websocket']
});

// Backend: Handle connection (currently hardcoded for demo)
client.userId = 'cmfd1s07d0000lwqj11czjf89'; // Demo user ID
this.connectedUsers.set(client.userId, client.id);
client.join(`user_${client.userId}`);
```

**4.2 Join Chat Room**
```typescript
// Frontend: Join specific chat room
socket.emit('joinChat', { 
  chatId: 'chat_cm1x2y3z4a5b6c7d8e9f0g1h' 
});

// Backend: Add user to chat room
client.join(`chat_${data.chatId}`);
```

#### Phase 5: Real-time Chat Operations

**5.1 Mark Chat as Read**
```http
PUT /chat/chat_cm1x2y3z4a5b6c7d8e9f0g1h/read
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response: { "success": true }

// Also via WebSocket
socket.emit('markChatRead', { 
  chatId: 'chat_cm1x2y3z4a5b6c7d8e9f0g1h' 
});
```

**5.2 Send Text Message - Dual Channel Approach**

**HTTP API Call (for persistence):**
```http
POST /chat/chat_cm1x2y3z4a5b6c7d8e9f0g1h/messages
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "content": "Can't wait for the techno stage!",
  "messageType": "TEXT"
}

Response: {
  "id": "msg_cm4d5e6f7g8h9i0j1k2l3m4n",
  "chatId": "chat_cm1x2y3z4a5b6c7d8e9f0g1h",
  "senderId": "cm1a2b3c4d5e6f7g8h9i0j1k",
  "content": "Can't wait for the techno stage!",
  "messageType": "TEXT",
  "attachmentUrl": null,
  "status": "SENT",
  "createdAt": "2024-01-15T11:20:15.000Z",
  "readAt": null,
  "sender": {
    "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
    "email": "user@example.com"
  }
}
```

**WebSocket Event (for real-time delivery):**
```typescript
// Frontend: Send via WebSocket simultaneously
socket.emit('sendMessage', {
  chatId: 'chat_cm1x2y3z4a5b6c7d8e9f0g1h',
  message: {
    content: "Can't wait for the techno stage!",
    messageType: 'TEXT'
  }
});

// Backend: Broadcast to all chat participants
this.server.to(`chat_${chatId}`).emit('newMessage', message);
```

**5.3 Real-time Message Reception**
```typescript
// Frontend: Listen for incoming messages
socket.on('newMessage', (message) => {
  // Message automatically appears in UI
  console.log('New message received:', message);
  // React Query cache is updated automatically
});
```

#### Phase 6: Advanced Chat Features

**6.1 Typing Indicators**
```typescript
// Frontend: User starts typing
socket.emit('typing', { 
  chatId: 'chat_cm1x2y3z4a5b6c7d8e9f0g1h' 
});

// Backend: Notify other participants
client.to(`chat_${chatId}`).emit('userTyping', {
  userId: client.userId,
  chatId: data.chatId
});

// Frontend: User stops typing (auto after 3 seconds)
socket.emit('stopTyping', { 
  chatId: 'chat_cm1x2y3z4a5b6c7d8e9f0g1h' 
});
```

**6.2 File/Image Sharing**
```http
POST /chat/chat_cm1x2y3z4a5b6c7d8e9f0g1h/messages/attachment
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: multipart/form-data

file: [Binary file data]
content: "Check out this lineup!"

Response: {
  "id": "msg_cm5e6f7g8h9i0j1k2l3m4n5o",
  "chatId": "chat_cm1x2y3z4a5b6c7d8e9f0g1h",
  "senderId": "cm1a2b3c4d5e6f7g8h9i0j1k",
  "content": "Check out this lineup!",
  "messageType": "IMAGE",
  "attachmentUrl": "http://localhost:3000/uploads/1705312815123-lineup.jpg",
  "status": "SENT",
  "createdAt": "2024-01-15T11:25:00.000Z",
  "sender": {
    "id": "cm1a2b3c4d5e6f7g8h9i0j1k",
    "email": "user@example.com"
  }
}
```

**6.3 Message Read Receipts**
```http
PUT /chat/messages/msg_cm4d5e6f7g8h9i0j1k2l3m4n/read
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response: { "success": true }

// WebSocket notification to sender
socket.on('messageRead', {
  messageId: 'msg_cm4d5e6f7g8h9i0j1k2l3m4n',
  readBy: 'cm2b3c4d5e6f7g8h9i0j1k2l',
  readAt: '2024-01-15T11:21:00.000Z'
});
```

### Error Handling and Edge Cases

#### Authentication Errors
```http
// Expired access token
Response: 401 Unauthorized
// Frontend automatically attempts token refresh

POST /auth/refresh
Authorization: Bearer [refresh_token]

// If refresh fails, clear tokens and redirect to login
```

#### Chat Access Validation
```http
// User tries to access unauthorized chat
GET /chat/unauthorized_chat_id/messages
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Response: 403 Forbidden
{
  "statusCode": 403,
  "message": "Access denied to this chat"
}
```

#### WebSocket Connection Failures
```typescript
// Frontend: Graceful fallback when WebSocket fails
socket.on('connect_error', (error) => {
  console.error('WebSocket connection error:', error);
  // Messages still work via HTTP API
  // Retry connection after delay
});
```

### Security Considerations

1. **JWT Validation**: All chat endpoints require valid JWT tokens
2. **User Authorization**: Users can only access chats they participate in
3. **Message Ownership**: Only message senders can delete their messages
4. **File Upload Validation**: File type, size, and content validation
5. **Rate Limiting**: WebSocket events have built-in timeouts (typing indicators)

### Performance Optimizations

1. **Dual Channel Architecture**: HTTP for persistence + WebSocket for real-time
2. **Cursor-based Pagination**: Efficient loading of message history
3. **React Query Caching**: Automatic cache management and background updates
4. **Message Deduplication**: Prevents duplicate messages from HTTP/WebSocket
5. **Connection Pooling**: Single WebSocket connection per user session

### Key Technical Details

- **Access Token Lifetime**: 15 minutes
- **Refresh Token Lifetime**: 7 days
- **WebSocket Namespace**: `/chat`
- **Typing Timeout**: 3 seconds auto-stop
- **Message Pagination**: 50 messages per page
- **File Upload Limit**: Configured per file type
- **Room Naming**: `chat_{chatId}` and `user_{userId}`

This comprehensive flow ensures reliable message delivery through both persistent HTTP APIs and real-time WebSocket connections, with robust authentication and error handling throughout the entire user journey.
