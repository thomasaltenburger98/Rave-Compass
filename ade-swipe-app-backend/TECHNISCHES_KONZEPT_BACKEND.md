# Technisches Konzept - ADE Swipe Festival App Backend

## 1. Übersicht

Das **ADE Swipe Festival App Backend** ist eine production-ready NestJS-Anwendung mit einem innovativen Genre-basierten Empfehlungssystem, speziell entwickelt für das Amsterdam Dance Event (ADE). Das System verwendet eine feingranulare Taxonomie mit SubGenres und Facets, um präzise Empfehlungen zu generieren, ohne ganze Genres zu bestrafen.

### 1.1 Hauptfunktionen
- **Feingranulare Empfehlungen**: SubGenre + Facet-basierte Empfehlungen ohne Genre-Bestrafung
- **Genre-Schutz**: Disliking von Sub Focus (DnB Neuro) schadet nicht Netsky (DnB Liquid)
- **Intelligente Nutzerprofile**: Detaillierte Profile mit SubGenres, Facets und geschützten Hauptgenres
- **Event-Management**: Vollständiges Event- und Lineup-Management mit detailliertem Artist-Tagging
- **Erweiterte Dateneingabe**: Mapping externer Daten zu SubGenres + Facets aus mehreren Quellen
- **GPT-Fallback**: KI-gestützte Klassifizierung mit strenger Schema-Validierung
- **Real-time Features**: Live-Kommentare und Echtzeit-Updates
- **ETA-Berechnung**: Standortbasierte Ankunftszeiten zu Events
- **Chat-System**: WebSocket-basiertes Echtzeit-Messaging mit Dateianhängen
- **Authentifizierung**: JWT-basierte Sicherheit mit Gast-Modus-Unterstützung

## 2. Technologie-Stack

### 2.1 Backend-Framework
- **NestJS**: Modulares REST API-Framework mit TypeScript
- **Node.js**: JavaScript-Runtime für serverseitige Entwicklung
- **TypeScript**: Typsichere Entwicklung mit modernen ES-Features
- **Socket.IO**: WebSocket-Framework für Echtzeit-Kommunikation

### 2.2 Datenbank & ORM
- **PostgreSQL**: Relationale Datenbank für persistente Datenspeicherung
- **Prisma ORM**: Type-safe Datenbankzugriff mit automatischer Migration
- **Redis**: In-Memory-Datenbank für Caching und Rate Limiting

### 2.3 Authentifizierung & Sicherheit
- **JWT**: JSON Web Tokens für sichere Authentifizierung
- **Passport**: Authentifizierungs-Middleware mit verschiedenen Strategien
- **bcrypt**: Passwort-Hashing mit Salt-Rounds
- **Zod**: Schema-Validierung für Eingabedaten
- **Multer**: Middleware für sicheren Datei-Upload

### 2.4 Externe APIs
- **OpenAI GPT**: KI-gestützte Genre-Klassifizierung
- **Last.fm API**: Artist-Tags und ähnliche Künstler
- **MusicBrainz API**: Musik-Metadaten und Tags
- **Discogs API**: Vinyl- und Musik-Release-Informationen
- **Deezer API**: Musik-Streaming-Daten

### 2.5 Testing & Development
- **Jest**: Unit- und Integration-Testing
- **Supertest**: HTTP-Assertion-Testing
- **Docker Compose**: Containerisierung für Development
- **ESLint & Prettier**: Code-Qualität und Formatierung

## 3. Architektur

### 3.1 Modulare Struktur
```
src/
├── auth/              # Authentifizierung und Autorisierung
├── artists/           # Artist-Management
├── events/            # Event-Management
├── genres/            # Genre-Taxonomie
├── feedback/          # Nutzer-Feedback und Profile
├── recommend/         # Empfehlungs-Engine
├── chat/              # Echtzeit-Chat-System
│   ├── chat.controller.ts    # REST API-Endpoints
│   ├── chat.service.ts       # Business Logic
│   ├── chat.gateway.ts       # WebSocket-Handler
│   ├── upload.service.ts     # Datei-Upload-Handler
│   └── dto/                  # Data Transfer Objects
├── ingestion/         # Externe Dateneingabe
│   └── services/
│       ├── enhanced-genre-mapper.service.ts
│       ├── lastfm.service.ts
│       ├── musicbrainz.service.ts
│       └── enhanced-gpt.service.ts
├── eta/               # ETA-Berechnung
├── config/            # App-Konfiguration
├── prisma/            # Datenbank-Service
├── common/            # Gemeinsame Utilities
└── health/            # Health Checks
```

### 3.2 Datenmodell

#### 3.2.1 Enhanced Genre Taxonomy
```typescript
// Drei-stufige Taxonomie für präzise Empfehlungen
Main Genres (Protected):
├── dnb (Drum & Bass)
├── techno
├── house
├── trance
└── hard (Hard Dance)

SubGenres (Fine-Grained):
├── DnB: dnb.liquid, dnb.neuro, dnb.jumpup, dnb.dancefloor
├── Techno: techno.peak, techno.melodic, techno.hypnotic, techno.hard
├── House: house.tech, house.progressive, house.deep, house.afro
├── Trance: trance.uplifting, trance.psy, trance.progressive
└── Hard Dance: hard.euphoric, hard.raw, hard.hardcore

Facets (Cross-Genre Characteristics):
melodic, dark, energetic, vocals, anthemic, rolling, minimal, groovy, no-vocals, atmospheric, driving, uplifting
```

#### 3.2.2 Database Schema
```prisma
model User {
  id           String            @id @default(cuid())
  email        String            @unique
  passwordHash String
  profile      UserGenreProfile?
  latitude     Float?
  longitude    Float?
  feedbacks    Feedback[]
  EventComment EventComment[]
  etas         ETA[]
}

model Artist {
  id            String           @id @default(cuid())
  name          String
  genreId       String?
  subgenres     ArtistSubgenre[]
  facets        ArtistFacet[]
  songs         SongArtist[]
  lineups       Lineup[]
  feedbacks     Feedback[]
}

model ArtistSubgenre {
  artistId   String
  subgenreId String
  weight     Float // 1.0 main, 0.5 secondary, 0.25 tertiary
}

model ArtistFacet {
  artistId String
  facetId  String
  weight   Float // 1.0, 0.5, 0.25
}

model UserGenreProfile {
  userId         String   @id
  genreScores    Json     // {"dnb": 0.5, "techno": 1.2, ...}
  subgenreScores Json     // {"dnb.liquid": 2.1, "dnb.neuro": -0.8, ...}
  facetScores    Json     // {"melodic": 1.7, "dark": -1.1, ...}
}

model Chat {
  id                String    @id @default(cuid())
  participant1Id    String
  participant2Id    String
  lastMessageAt     DateTime?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  participant1      User      @relation("ChatParticipant1")
  participant2      User      @relation("ChatParticipant2")
  messages          Message[]
}

model Message {
  id            String        @id @default(cuid())
  chatId        String
  senderId      String
  content       String
  messageType   MessageType   @default(TEXT)
  attachmentUrl String?
  status        MessageStatus @default(SENT)
  readAt        DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  chat          Chat          @relation(fields: [chatId], references: [id])
  sender        User          @relation("SentMessages")
}

enum MessageType {
  TEXT
  IMAGE
  AUDIO
  FILE
}

enum MessageStatus {
  SENT
  DELIVERED
  READ
}
```

## 4. Kernfunktionalitäten

### 4.1 Enhanced Recommendation System

#### 4.1.1 Fine-Grained User Profile Building
```typescript
// LIKE Artist (z.B. Netsky - Liquid DnB)
subgenreScores["dnb.liquid"] += 1.0    // STRONG positive
facetScores["melodic"] += 1.0          // STRONG positive  
facetScores["vocals"] += 0.5           // Medium positive
genreScores["dnb"] += 0.3              // Small positive

// DISLIKE Artist (z.B. Sub Focus - Neuro DnB)  
subgenreScores["dnb.neuro"] -= 1.0     // STRONG negative
facetScores["dark"] -= 1.0             // STRONG negative
genreScores["dnb"] -= 0.1              // Minimal negative (protected!)
```

#### 4.1.2 Genre Protection Guard
```typescript
// Wenn ein Subgenre in einem Hauptgenre positiv ist, 
// kann das Hauptgenre nicht unter 0 gehen
if (hasPositiveSubgenre('dnb') && genreScores['dnb'] < 0) {
  genreScores['dnb'] = 0; // Protected!
}
```

#### 4.1.3 Artist Scoring Algorithm
```typescript
function calculateArtistScore(artist, userProfile) {
  let score = 0;
  
  // SubGenre impact (STRONG)
  for (subgenre of artist.subgenres) {
    score += subgenre.weight * userProfile.subgenreScores[subgenre.id];
  }
  
  // Facet impact (STRONG)  
  for (facet of artist.facets) {
    score += facet.weight * userProfile.facetScores[facet.id];
  }
  
  // Genre bonus (WEAK)
  score += userProfile.genreScores[artist.genreId] * 0.2;
  
  return score;
}
```

### 4.2 Data Ingestion System

#### 4.2.1 Multi-Source Enrichment
```typescript
export enum IngestionSource {
  MUSICBRAINZ = 'musicbrainz',
  LASTFM = 'lastfm',
  DISCOGS = 'discogs',
  DEEZER = 'deezer',
  GPT = 'gpt',
  ALL = 'all',
}
```

#### 4.2.2 Enhanced Genre Mapping
```typescript
// MusicBrainz → SubGenres + Facets
// Last.fm → Artist Tags + Similar Artists
// GPT Fallback → Strict Schema Validation
// Aggregation → Multiple Sources, Average Weights
```

### 4.3 Real-time Chat System

#### 4.3.1 WebSocket-Gateway für Echtzeit-Messaging
```typescript
@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/chat',
})
export class ChatGateway {
  @SubscribeMessage('joinChat')
  handleJoinChat(client: Socket, data: { chatId: string }) {
    client.join(`chat_${data.chatId}`);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(client: Socket, data: SendMessageDto) {
    const message = await this.chatService.sendMessage(data);
    this.server.to(`chat_${data.chatId}`).emit('newMessage', message);
  }

  @SubscribeMessage('typing')
  handleTyping(client: Socket, data: { chatId: string }) {
    client.to(`chat_${data.chatId}`).emit('userTyping', {
      userId: client.userId,
      chatId: data.chatId,
    });
  }
}
```

#### 4.3.2 Datei-Upload für Chat-Anhänge
```typescript
@Post(':chatId/messages/attachment')
@UseInterceptors(FileInterceptor('file'))
async sendMessageWithAttachment(
  @UploadedFile() file: Express.Multer.File,
  @Body('content') content?: string,
) {
  const uploadResult = await this.uploadService.uploadFile(file);
  
  let messageType: MessageType = MessageType.FILE;
  if (file.mimetype.startsWith('image/')) messageType = MessageType.IMAGE;
  if (file.mimetype.startsWith('audio/')) messageType = MessageType.AUDIO;

  return this.chatService.sendMessage({
    content: content || file.originalname,
    messageType,
    attachmentUrl: uploadResult.url,
  });
}
```

#### 4.3.3 Server-Sent Events für Live-Kommentare
```typescript
commentStream(eventId: string) {
  const heartbeat$ = interval(15000).pipe(
    map(() => ({ data: JSON.stringify({ type: 'keepalive' }) }))
  );
  
  const comments$ = this.commentSubject.pipe(
    filter((e) => e.eventId === eventId),
    map((e) => ({ data: JSON.stringify(e.comment) }))
  );
  
  return merge(heartbeat$, comments$);
}
```

#### 4.3.4 ETA-Berechnung
```typescript
model ETA {
  id                String   @id @default(cuid())
  userId            String
  eventId           String
  estimatedMinutes  Int
  distanceKm        Float?
  transportMode     String   @default("walking")
  lastUpdated       DateTime @default(now())
}
```

## 5. API-Endpoints

### 5.1 Authentication
```typescript
POST /api/auth/signup    // Benutzer registrieren
POST /api/auth/login     // Benutzer anmelden
```

### 5.2 Genres
```typescript
GET /api/genres                    // Alle verfügbaren Genres
GET /api/genres/hierarchy          // Genre-Taxonomie-Baum
GET /api/genres/:id                // Spezifisches Genre
```

### 5.3 Artists
```typescript
GET /api/artists                   // Artists auflisten (mit Suche)
GET /api/artists/:id               // Artist-Details
POST /api/artists                  // Artist erstellen
PATCH /api/artists/:id             // Artist aktualisieren
DELETE /api/artists/:id            // Artist löschen
```

### 5.4 Events
```typescript
GET /api/events                    // Events auflisten
GET /api/events/search             // Events suchen (Stadt, Datum)
GET /api/events/upcoming           // Kommende Events
GET /api/events/:id                // Event-Details
POST /api/events                   // Event erstellen
PATCH /api/events/:id              // Event aktualisieren
DELETE /api/events/:id             // Event löschen
POST /api/events/:id/like          // Event liken
POST /api/events/:id/rate          // Event bewerten
POST /api/events/:id/comment       // Kommentar hinzufügen
GET /api/events/:id/comments/sse   // Live-Kommentare (SSE)
```

### 5.5 Feedback & Recommendations
```typescript
POST /api/feedback                 // Feedback einreichen
POST /api/feedback/batch           // Mehrere Feedbacks
GET /api/feedback/user/:userId     // Nutzer-Feedback-Historie
GET /api/feedback/user/:userId/stats // Nutzer-Statistiken
GET /api/feedback/user/:userId/profile // Nutzer-Genre-Profil
GET /api/feedback/user/:userId/top-genres // Top-Genres

GET /api/recommend/artists         // Artist-Empfehlungen
GET /api/recommend/events          // Event-Empfehlungen
GET /api/recommend/score/artist/:id // Artist-Score berechnen
GET /api/recommend/score/event/:id  // Event-Score berechnen
```

### 5.6 Data Ingestion
```typescript
POST /api/ingestion/artist/:id/enrich // Artist mit Genres anreichern
POST /api/ingestion/artists/enrich     // Batch-Anreicherung
GET /api/ingestion/stats               // Anreicherungs-Statistiken
```

### 5.7 Chat & Messaging
```typescript
GET /api/chat                       // Alle Chats des Benutzers
GET /api/chat/:participantId/create-or-find // Chat erstellen oder finden
GET /api/chat/:chatId/messages      // Nachrichten abrufen (paginiert)
POST /api/chat/:chatId/messages     // Textnachricht senden
POST /api/chat/:chatId/messages/attachment // Nachricht mit Anhang senden
PUT /api/chat/messages/:messageId/read // Nachricht als gelesen markieren
PUT /api/chat/:chatId/read          // Ganzen Chat als gelesen markieren
GET /api/chat/:chatId/unread-count  // Anzahl ungelesener Nachrichten
DELETE /api/chat/messages/:messageId // Nachricht löschen
POST /api/chat/upload               // Datei für Chat-Anhänge hochladen
```

### 5.8 WebSocket Events (Chat Gateway)
```typescript
// Client Events
joinChat         // Chat-Raum beitreten
leaveChat        // Chat-Raum verlassen
sendMessage      // Nachricht über WebSocket senden
markMessageRead  // Nachricht als gelesen markieren
markChatRead     // Chat als gelesen markieren
typing           // Tipp-Indikator senden
stopTyping       // Tipp-Indikator stoppen

// Server Events
newMessage       // Neue Nachricht empfangen
messageRead      // Nachricht als gelesen markiert
chatRead         // Chat als gelesen markiert
userTyping       // Benutzer tippt
userStoppedTyping // Benutzer hat aufgehört zu tippen
error            // Fehler aufgetreten
```

### 5.9 ETA
```typescript
GET /api/eta/:userId/:eventId      // ETA für Event berechnen
POST /api/eta                       // ETA aktualisieren
```

## 6. Performance-Optimierungen

### 6.1 Caching-Strategien
- **Redis Cache**: Artist-Profile und Genre-Mappings
- **Batch Updates**: Profil-Updates alle 5 Feedbacks
- **Rate Limiting**: Externe API-Aufrufe gedrosselt
- **Database Indexing**: Indizes auf subgenreId, facetId

### 6.2 Database-Optimierungen
```sql
-- Indizes für Performance
CREATE INDEX idx_artist_subgenre ON "ArtistSubgenre"("subgenreId");
CREATE INDEX idx_artist_facet ON "ArtistFacet"("facetId");
CREATE INDEX idx_feedback_user_created ON "Feedback"("userId", "createdAt");
CREATE INDEX idx_event_start_city ON "Event"("startAt", "city");
```

### 6.3 API-Rate-Limiting
```typescript
// Externe API-Rate-Limits
MusicBrainz: 1 request/second
Last.fm: 5 requests/second
OpenAI: Basierend auf Plan
Discogs: 60 requests/minute
```

## 7. Sicherheit & Datenschutz

### 7.1 Authentifizierung
- **JWT Tokens**: 7-Tage-Ablauf (konfigurierbar)
- **Passwort-Hashing**: bcrypt mit 10 Runden
- **Environment Variables**: Sensible Daten in Umgebungsvariablen

### 7.2 Input-Validierung
- **Zod Schemas**: Umfassende Eingabevalidierung
- **SQL Injection Protection**: Prisma ORM-Schutz
- **CORS**: Konfiguriert für Frontend-Domain

### 7.3 Datenschutz
- **Minimale Datensammlung**: Nur notwendige Daten
- **Verschlüsselte Speicherung**: Passwörter gehashed
- **Audit-Logs**: Feedback- und Aktivitäts-Tracking

## 8. Testing-Strategie

### 8.1 Unit Tests
```typescript
// Genre-Mapping-Tests
npm test enhanced-genre-mapper.service.spec

// Feedback-System-Tests
npm test enhanced-feedback.service.spec

// Empfehlungs-Engine-Tests
npm test recommend.service.spec
```

### 8.2 Integration Tests
```typescript
// Vollständiger DnB-Empfehlungsflow
npm test enhanced-recommendation-flow.e2e-spec

// Feedback-Empfehlungs-Integration
npm test feedback-recommend.e2e-spec
```

### 8.3 E2E Tests
```bash
npm run test:e2e
```

## 9. Deployment & DevOps

### 9.1 Docker-Containerisierung
```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: festival
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
  
  redis:
    image: redis:7-alpine
```

### 9.2 Environment-Konfiguration
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/festival
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=your-openai-key
LASTFM_API_KEY=your-lastfm-key
JWT_SECRET=your-secret-key-min-32-chars
JWT_EXPIRATION=7d
```

### 9.3 Production-Deployment
1. **Environment Setup**: `NODE_ENV=production`
2. **Database Migration**: `npx prisma migrate deploy`
3. **Seed Database**: `npx prisma db seed`
4. **Redis Configuration**: Caching und Rate Limiting
5. **Monitoring**: Health Checks und Logging
6. **Rate Limiting**: API-Schutz konfigurieren

## 10. Enhanced System Beispiel

### 10.1 Kritischer Testfall: DnB Fine-Grained Empfehlungen

```bash
# 1. User likes Netsky (Liquid DnB)
curl -X POST /api/feedback \
  -d '{"userId":"user123","artistId":"netsky_id","action":"LIKE"}'

# 2. User dislikes Sub Focus (Neuro DnB)  
curl -X POST /api/feedback \
  -d '{"userId":"user123","artistId":"subfocus_id","action":"DISLIKE"}'

# 3. Check fine-grained profile
curl /api/feedback/user/user123/profile
# Returns:
# {
#   "genreScores": {"dnb": 0},           // Protected (not negative!)
#   "subgenreScores": {
#     "dnb.liquid": 1.0,                 // Positive from Netsky like
#     "dnb.neuro": -1.0                  // Negative from Sub Focus dislike
#   },
#   "facetScores": {
#     "melodic": 1.0,                    // Positive from Netsky
#     "dark": -1.0                       // Negative from Sub Focus
#   }
# }

# 4. Get recommendations - liquid artists ranked high, neuro artists low
curl '/api/recommend/artists?userId=user123&limit=10'
# Response includes:
# - High: LTJ Bukem, Calibre (other Liquid artists)  
# - Low: Noisia, Black Sun Empire (Neuro artists)
# - Reason: "Matches your taste: Liquid Drum & Bass + Melodic style"
```

### 10.2 Demonstrierte Vorteile

✅ **No Genre Punishment**: Disliking Sub Focus schadet nicht anderen DnB-Artists  
✅ **Fine-Grained Control**: Liquid vs Neuro werden getrennt behandelt  
✅ **Protection Rules**: Haupt-DnB-Genre bleibt bei 0, nicht negativ  
✅ **Detailed Reasons**: User versteht, warum jeder Artist empfohlen wird  
✅ **Exploration**: System schlägt Jump-Up oder Dancefloor DnB als Alternativen vor  

## 11. Monitoring & Analytics

### 11.1 Health Checks
```typescript
GET /health              // Basic health check
GET /health/stats        // Database statistics
```

### 11.2 Performance-Metriken
- **Response Times**: API-Endpoint-Performance
- **Database Queries**: Query-Performance und Optimierung
- **Cache Hit Rates**: Redis-Cache-Effizienz
- **External API Usage**: Rate-Limit-Monitoring

### 11.3 Business-Metriken
- **User Engagement**: Feedback-Rate und Empfehlungsqualität
- **Genre Distribution**: Beliebte Genres und SubGenres
- **Event Popularity**: Like-Rate und Kommentar-Aktivität
- **Recommendation Accuracy**: User-Satisfaction mit Empfehlungen

## 12. Zukünftige Erweiterungen

### 12.1 Geplante Features
- **Social Features**: Nutzer-Profile und Freundeslisten
- **Advanced Analytics**: Machine Learning für bessere Empfehlungen
- **Real-time Notifications**: Push-Benachrichtigungen für Events
- **Multi-Language Support**: Internationale Genre-Klassifizierung

### 12.2 Technische Verbesserungen
- **GraphQL API**: Flexiblere Datenabfrage
- **Microservices**: Aufspaltung in spezialisierte Services
- **Event Sourcing**: Vollständige Audit-Trails
- **Advanced Caching**: Multi-Level-Caching-Strategien

## 13. Fazit

Das ADE Swipe Festival App Backend stellt eine innovative Lösung für Festival-Event-Empfehlungen dar, die moderne Backend-Technologien mit einem intelligenten Genre-basierten Empfehlungssystem kombiniert. Die Architektur ist skalierbar, performant und zukunftssicher konzipiert, um den wachsenden Anforderungen der Festival-Community gerecht zu werden.

### 13.1 Technische Highlights
- **Enhanced Genre System**: Feingranulare SubGenre + Facet-basierte Empfehlungen
- **Genre Protection**: Intelligente Schutzregeln verhindern Genre-Bestrafung
- **Multi-Source Ingestion**: Aggregation von Daten aus mehreren externen APIs
- **Real-time Features**: Server-Sent Events für Live-Kommentare
- **Performance-Optimiert**: Redis-Caching und intelligente Database-Indizierung

### 13.2 Business Value
- **Precise Recommendations**: Nutzer erhalten relevante, personalisierte Empfehlungen
- **Genre Fairness**: Keine unfaire Bestrafung ganzer Musikgenres
- **User Engagement**: Detaillierte Feedback-Systeme für bessere Profile
- **Scalable Architecture**: Vorbereitet für zukünftiges Wachstum und Features
- **Data-Driven Insights**: Umfassende Analytics für bessere Empfehlungen

---

*Dokument erstellt am: $(date)*
*Version: 1.0*
*Autor: Technisches Team - ADE Swipe Festival App Backend*
