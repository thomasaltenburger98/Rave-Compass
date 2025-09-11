# Enhanced Fine-Grained Recommendation System

## Overview

The enhanced system prevents entire genres from being penalized by working with **SubGenres** and **Facets** instead of broad categories. This ensures that disliking Sub Focus (DnB Neuro) doesn't negatively impact Liquid DnB artists like Netsky.

## Key Features

### 🎯 **Fine-Grained Classification**
- **SubGenres**: Specific styles within main genres (e.g., `dnb.liquid`, `dnb.neuro`)
- **Facets**: Cross-genre characteristics (e.g., `melodic`, `dark`, `vocals`)
- **Genre Protection**: Main genres can't go negative if any subgenre is positive

### 💬 **Real-time Chat System**
- **WebSocket Gateway**: Real-time messaging with Socket.IO
- **JWT Authentication**: Secure chat access with token-based authentication
- **Message Types**: Support for text, images, audio, and file attachments
- **Typing Indicators**: Real-time typing status and read receipts
- **File Upload**: Secure file handling with size and type validation

### 🔒 **Genre Guard Protection**
Prevents entire genres from being penalized when user likes some subgenres:
```typescript
// If user likes Netsky (dnb.liquid) but dislikes Sub Focus (dnb.neuro)
// The main "dnb" genre score cannot go below 0
```

## Data Structure

### Enhanced Taxonomy
```
Main Genres:
├── dnb (Drum & Bass)
│   ├── dnb.liquid (Liquid DnB)
│   ├── dnb.neuro (Neurofunk) 
│   ├── dnb.jumpup (Jump Up)
│   └── dnb.dancefloor (Dancefloor DnB)
├── techno
│   ├── techno.peak (Peak Time)
│   ├── techno.melodic (Melodic)
│   ├── techno.hypnotic (Hypnotic)
│   └── techno.hard (Hard Techno)
└── ...

Facets (cross-genre):
├── melodic
├── dark
├── energetic
├── vocals / no-vocals
├── anthemic
├── minimal
├── groovy
└── atmospheric
```

### Artist Tagging Example
```javascript
// Sub Focus
{
  name: "Sub Focus",
  genreId: "dnb",
  subgenres: [
    { subgenreId: "dnb.neuro", weight: 1.0 },
    { subgenreId: "dnb.dancefloor", weight: 0.5 }
  ],
  facets: [
    { facetId: "dark", weight: 1.0 },
    { facetId: "energetic", weight: 0.5 },
    { facetId: "no-vocals", weight: 0.25 }
  ]
}

// Netsky
{
  name: "Netsky",
  genreId: "dnb",
  subgenres: [
    { subgenreId: "dnb.liquid", weight: 1.0 }
  ],
  facets: [
    { facetId: "melodic", weight: 1.0 },
    { facetId: "vocals", weight: 0.5 },
    { facetId: "anthemic", weight: 0.25 }
  ]
}
```

## Feedback Scoring Rules

### User Profile Structure
```javascript
{
  genreScores: {      // Weak impact, protected by guard
    "dnb": 0.2,
    "techno": 1.5
  },
  subgenreScores: {   // STRONG impact
    "dnb.liquid": 2.0,
    "dnb.neuro": -1.5,
    "techno.melodic": 1.8
  },
  facetScores: {      // STRONG impact
    "melodic": 2.3,
    "dark": -1.2,
    "vocals": 0.8
  }
}
```

### Scoring Algorithm

#### LIKE Artist:
- **SubGenres**: `+1.0`, `+0.5`, `+0.25` (by weight)
- **Facets**: `+1.0`, `+0.5`, `+0.25` (by weight)  
- **Main Genre**: `+0.3` (small boost)

#### DISLIKE Artist:
- **SubGenres**: `-1.0`, `-0.5`, `-0.25` (by weight)
- **Facets**: `-1.0`, `-0.5`, `-0.25` (by weight)
- **Main Genre**: `-0.1` (minimal penalty, protected by guard)

#### Genre Guard Protection:
```typescript
// If any subgenre in a main genre has positive score
// Then main genre score cannot go below 0

if (hasPositiveSubgenre('dnb') && genreScores['dnb'] < 0) {
  genreScores['dnb'] = 0; // Protected!
}
```

## Recommendation Algorithm

### Artist Scoring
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

### Exploration Slots
Every 7th recommendation is an "exploration" from the same main genre but different subgenres:
```typescript
// If user dislikes neuro but likes liquid
// Exploration might suggest: jump-up or dancefloor DnB
```

## Real-time Chat System

### Architecture Overview
The chat system combines REST API endpoints for CRUD operations with WebSocket connections for real-time messaging. All chat functionality is protected by JWT authentication.

### Chat Data Model
```typescript
model Chat {
  id                String    @id @default(cuid())
  participant1Id    String    // Smaller UUID (consistent ordering)
  participant2Id    String    // Larger UUID (consistent ordering)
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
  messageType   MessageType   @default(TEXT) // TEXT, IMAGE, AUDIO, FILE
  attachmentUrl String?
  status        MessageStatus @default(SENT) // SENT, DELIVERED, READ
  readAt        DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  chat          Chat          @relation(fields: [chatId], references: [id])
  sender        User          @relation("SentMessages")
}
```

### WebSocket Events
```typescript
// Client → Server Events
{
  "joinChat": { chatId: string },
  "leaveChat": { chatId: string },
  "sendMessage": { chatId: string, message: SendMessageDto },
  "markMessageRead": { messageId: string },
  "markChatRead": { chatId: string },
  "typing": { chatId: string },
  "stopTyping": { chatId: string }
}

// Server → Client Events
{
  "newMessage": MessageResponseDto,
  "messageRead": { messageId: string, readBy: string, readAt: Date },
  "chatRead": { chatId: string, readBy: string, readAt: Date },
  "userTyping": { userId: string, chatId: string },
  "userStoppedTyping": { userId: string, chatId: string },
  "error": { message: string }
}
```

### File Upload System
```typescript
// Supported file types and limits
const FILE_LIMITS = {
  maxSize: 10 * 1024 * 1024, // 10MB
  allowedTypes: {
    images: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    audio: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
    files: ['application/pdf', 'text/plain', 'application/zip']
  }
};

// Upload endpoint with automatic message type detection
POST /api/chat/:chatId/messages/attachment
- Validates file size and type
- Uploads to secure storage
- Automatically sets messageType based on MIME type
- Creates message with attachment URL
```

### Authentication Integration
- All chat endpoints require `Authorization: Bearer <JWT_TOKEN>` header
- WebSocket connections authenticate via token (production setup needed)
- User ID extracted from JWT payload for message ownership
- Automatic participant validation prevents unauthorized chat access

## JWT Authentication System

### Authentication Flow
```typescript
// 1. User Registration/Login
POST /api/auth/signup
{
  "email": "user@example.com",
  "password": "securepassword123"
}

// Response
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...", // 15 min expiry
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...", // 7 days expiry
  "user": {
    "id": "user_uuid",
    "email": "user@example.com",
    "isGuest": false
  }
}

// 2. Guest Mode (Anonymous Access)
POST /api/auth/guest
// Response: Same structure but isGuest: true, email: null

// 3. Token Usage in Chat
GET /api/chat
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

// 4. Token Refresh
POST /api/auth/refresh
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### JWT Payload Structure
```typescript
interface JwtPayload {
  sub: string;      // User ID (UUID)
  email?: string;   // User email (null for guests)
  isGuest: boolean; // Guest status
  iat: number;      // Issued at
  exp: number;      // Expiration time
}
```

### Authentication Middleware Integration
```typescript
// All chat endpoints protected by JwtAuthGuard
@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  @Get()
  async getUserChats(@Request() req) {
    const userId = req.user.sub; // Extracted from JWT
    return this.chatService.getUserChats(userId);
  }

  @Post(':chatId/messages')
  async sendMessage(@Request() req, @Body() data: SendMessageDto) {
    const userId = req.user.sub;
    return this.chatService.sendMessage(chatId, userId, data);
  }
}
```

### WebSocket Authentication
```typescript
// Current Implementation (Development)
async handleConnection(client: AuthenticatedSocket) {
  // TODO: Implement JWT validation for production
  client.userId = 'default_user_id'; // Temporary for testing
  this.connectedUsers.set(client.userId, client.id);
  client.join(`user_${client.userId}`);
}

// Production Implementation (Recommended)
async handleConnection(client: AuthenticatedSocket) {
  try {
    const token = client.handshake.auth.token;
    const payload = await this.jwtService.verify(token);
    client.userId = payload.sub;
    
    this.connectedUsers.set(client.userId, client.id);
    client.join(`user_${client.userId}`);
  } catch (error) {
    client.disconnect();
  }
}
```

### Security Features
- **Access Token Expiry**: Short-lived (15 minutes) for security
- **Refresh Token Rotation**: Secure token refresh mechanism
- **Guest Mode Support**: Anonymous browsing with limited features
- **User Isolation**: Each user can only access their own data
- **Participant Validation**: Chat access restricted to actual participants
- **Message Ownership**: Users can only delete their own messages

## API Endpoints

### Enhanced Feedback
```bash
# Same as before, but now updates fine-grained profile
POST /api/feedback
{
  "userId": "user123",
  "artistId": "subfocus1", 
  "action": "DISLIKE"
}
```

### Enhanced Profile Access
```bash
# Get detailed profile
GET /api/feedback/user/user123/profile
# Returns: { genreScores, subgenreScores, facetScores }

# Get top subgenres
GET /api/feedback/user/user123/top-subgenres?limit=5

# Get top facets  
GET /api/feedback/user/user123/top-facets?limit=5
```

### Enhanced Recommendations
```bash
# Get artist recommendations (now with fine-grained reasoning)
GET /api/recommend/artists?userId=user123&limit=10
# Response includes detailed reasons:
# "Matches your taste: Liquid Drum & Bass + Melodic style"
```

### Enhanced Ingestion
```bash
# Enrich artists with SubGenres + Facets
POST /api/ingestion/artist/artist123/enrich-enhanced

# Batch enrich all artists
POST /api/ingestion/artists/enrich-enhanced

# Test DnB classification
GET /api/ingestion/test/dnb
```

### Chat System API
```bash
# Get all user's chats (requires JWT token)
GET /api/chat
Authorization: Bearer <JWT_TOKEN>

# Create or find chat with another user
GET /api/chat/USER_ID/create-or-find
Authorization: Bearer <JWT_TOKEN>

# Get chat messages (paginated)
GET /api/chat/CHAT_ID/messages?page=1&limit=20
Authorization: Bearer <JWT_TOKEN>

# Send a text message
POST /api/chat/CHAT_ID/messages
Authorization: Bearer <JWT_TOKEN>
{
  "content": "Hey! Are you going to the ADE event tonight?",
  "messageType": "TEXT"
}

# Send message with file attachment
POST /api/chat/CHAT_ID/messages/attachment
Authorization: Bearer <JWT_TOKEN>
Content-Type: multipart/form-data
- file: [binary file data]
- content: "Check out this photo from the festival!"

# Mark chat as read
PUT /api/chat/CHAT_ID/read
Authorization: Bearer <JWT_TOKEN>

# Get unread message count
GET /api/chat/CHAT_ID/unread-count
Authorization: Bearer <JWT_TOKEN>

# Delete a message (only sender can delete)
DELETE /api/chat/messages/MESSAGE_ID
Authorization: Bearer <JWT_TOKEN>
```

## Testing the System

### Critical Test Case: DnB Fine-Grained Recommendations

```javascript
// 1. User likes Netsky (liquid) and LTJ Bukem (liquid)
// 2. User dislikes Sub Focus (neuro) and Noisia (neuro)
// 3. System should:
//    - Recommend other liquid artists highly
//    - Rank neuro artists low
//    - Keep main "dnb" genre protected (>= 0)
//    - Show detailed reasons mentioning specific subgenres
```

### Run Tests
```bash
# Unit tests for genre mapping
npm test enhanced-genre-mapper.service.spec

# Unit tests for feedback scoring + genre guard
npm test enhanced-feedback.service.spec  

# Integration test for full DnB flow
npm test enhanced-recommendation-flow.e2e-spec

# Chat system tests
npm test chat.service.spec
npm test chat.gateway.spec
npm test chat.e2e-spec
```

### Critical Test Case: Chat System Integration

```javascript
// 1. User authentication and chat creation
const authResponse = await login('user1@example.com', 'password');
const token = authResponse.accessToken;

// 2. Create chat with another user
const chat = await createChat(token, 'user2_id');
console.log('Chat created:', chat.id);

// 3. Send text message
const message1 = await sendMessage(token, chat.id, {
  content: "Hey! Going to the techno event tonight?",
  messageType: "TEXT"
});

// 4. Send image attachment
const message2 = await sendMessageWithAttachment(token, chat.id, {
  file: imageFile,
  content: "Check out this lineup!"
});

// 5. WebSocket real-time testing
const socket = io('ws://localhost:3000/chat', {
  auth: { token }
});

socket.emit('joinChat', { chatId: chat.id });
socket.emit('typing', { chatId: chat.id });

socket.on('newMessage', (message) => {
  console.log('Real-time message received:', message);
});

socket.on('userTyping', (data) => {
  console.log('User is typing:', data.userId);
});

// 6. Message read status
await markChatAsRead(token, chat.id);
const unreadCount = await getUnreadCount(token, chat.id);
console.log('Unread messages:', unreadCount);
```

## Migration from Old System

### Database Migration
```bash
# The new schema extends the old one
# Old ArtistGenre table is replaced by ArtistSubgenre + ArtistFacet
# Old UserGenreProfile.scores becomes three separate JSON fields

npx prisma migrate dev --name extend-genre-system
```

### Backward Compatibility
- Old recommendation endpoints still work
- Enhanced endpoints provide more detailed results
- Gradual migration possible via dual endpoints

## Configuration

### Whitelist Control
All SubGenres and Facets are controlled via whitelists in:
- `EnhancedGenreMapperService` (mapping rules)
- `EnhancedGptService` (GPT schema validation)
- Seed scripts (taxonomy creation)

### External API Integration
- **MusicBrainz**: Maps tags to SubGenres + Facets
- **Last.fm**: Uses artist tags + similar artists
- **GPT Fallback**: Strict schema validation, only allowed IDs
- **Aggregation**: Combines multiple sources, averages weights

## Performance Considerations

- **Caching**: Redis cache for artist profiles
- **Batch Updates**: Profile updates every 5 feedbacks
- **Rate Limiting**: External API calls throttled
- **Indexing**: Database indexes on subgenreId, facetId

## Production Deployment

1. **Run Migration**: `npx prisma migrate deploy`
2. **Seed Taxonomy**: `npx prisma db seed`
3. **Enrich Artists**: `POST /api/ingestion/artists/enrich-enhanced`
4. **Monitor**: Check `/api/ingestion/stats/enhanced` for coverage
5. **Test**: Use `/api/ingestion/test/dnb` to verify DnB classification

## Limitations

- **Fixed Taxonomy**: SubGenres/Facets are controlled, not dynamic
- **Weight Limits**: Max 3 SubGenres, 3 Facets per artist
- **Language**: English-only tags currently supported
- **Complexity**: More complex than simple genre system

## Success Metrics

✅ **No Genre Punishment**: Liking liquid DnB doesn't penalize all DnB  
✅ **Fine-Grained Control**: Neuro vs Liquid treated separately  
✅ **Protection Rules**: Genre guard prevents over-penalization  
✅ **Detailed Reasons**: Users understand why artists are recommended  
✅ **Exploration**: System suggests alternatives within same genre  

## Example Flow

```bash
# 1. User dislikes Sub Focus
curl -X POST /api/feedback -d '{"userId":"user1","artistId":"subfocus","action":"DISLIKE"}'

# 2. User likes Netsky  
curl -X POST /api/feedback -d '{"userId":"user1","artistId":"netsky","action":"LIKE"}'

# 3. Check profile - dnb.neuro negative, dnb.liquid positive, main dnb protected
curl /api/feedback/user/user1/profile

# 4. Get recommendations - liquid artists ranked high, neuro artists low
curl '/api/recommend/artists?userId=user1&limit=10'

# 5. Verify reason mentions specific subgenres
# Response: "Matches your taste: Liquid Drum & Bass + Melodic style"
```

This enhanced system ensures **precise, fair recommendations** that respect user preferences at the subgenre level while protecting broader musical categories from unfair penalization.
