# Festival Backend + Genre-Recommender

Production-ready backend for a festival app with genre-based recommendation system, specifically designed for the Amsterdam Dance Event (ADE) use case.

## Features

- 🎯 **Fine-Grained Recommendation System**: SubGenre + Facet-based recommendations that never penalize entire genres
- 🔒 **Genre Protection**: Disliking Sub Focus (DnB Neuro) won't hurt Netsky (DnB Liquid) recommendations
- 👤 **Smart User Profiling**: Builds detailed profiles with SubGenres, Facets, and protected main genres
- 🎪 **Event Management**: Complete event and lineup management with detailed artist tagging
- 🔄 **Enhanced Data Ingestion**: Maps external data to SubGenres + Facets from multiple sources
- 🤖 **Precision GPT Fallback**: AI-powered classification with strict schema validation
- 🔐 **JWT Authentication**: Secure user authentication with guest mode support
- 🎲 **Exploration Slots**: Every 7th recommendation explores similar but different subgenres
- 📊 **Real-time Profile Updates**: Dynamic learning with genre protection rules
- 💬 **Real-time Chat System**: WebSocket-based messaging with file attachments
- 📱 **Message Types**: Support for text, images, audio, and file attachments
- 🔔 **Typing Indicators**: Real-time typing status and read receipts
- 📁 **File Upload**: Secure file handling for chat attachments

## Tech Stack

- **Node.js + TypeScript**
- **NestJS** (REST API framework)
- **Socket.IO** (WebSocket for real-time chat)
- **Prisma ORM** + **PostgreSQL**
- **Redis** (caching & rate limiting)
- **Zod** (schema validation)
- **JWT + Passport** (authentication)
- **Multer** (file uploads)
- **Jest** (testing)
- **Docker Compose** (containerization)

## Prerequisites

- Node.js v18+ 
- Docker & Docker Compose
- PostgreSQL (via Docker)
- Redis (via Docker)

## Quick Start

### 1. Clone and Install

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
```

### 2. Configure Environment

Edit `.env` file with your API keys:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/festival
REDIS_URL=redis://localhost:6379

# Required API Keys
OPENAI_API_KEY=your-openai-key
LASTFM_API_KEY=your-lastfm-key
MUSICBRAINZ_APP=YourApp/1.0 (your@email.com)
DISCOGS_TOKEN=your-discogs-token
DEEZER_APP_ID=your-deezer-id
DEEZER_SECRET=your-deezer-secret

JWT_SECRET=your-secret-key-min-32-chars
JWT_EXPIRATION=7d
```

### 3. Start Services

```bash
# Start PostgreSQL and Redis
docker compose up -d

# Run database migrations
npx prisma migrate dev

# Seed database with demo data
npx prisma db seed

# Start development server
npm run start:dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user

### Genres
- `GET /api/genres` - List all available genres
- `GET /api/genres/hierarchy` - Get genre taxonomy tree
- `GET /api/genres/:id` - Get specific genre

### Artists
- `GET /api/artists` - List artists (with search)
- `GET /api/artists/:id` - Get artist details
- `POST /api/artists` - Create artist
- `PATCH /api/artists/:id` - Update artist
- `DELETE /api/artists/:id` - Delete artist

### Events
- `GET /api/events` - List events
- `GET /api/events/search` - Search events (city, date range)
- `GET /api/events/upcoming` - Get upcoming events
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create event
- `PATCH /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Feedback
- `POST /api/feedback` - Submit feedback (like/dislike)
- `POST /api/feedback/batch` - Submit multiple feedbacks
- `GET /api/feedback/user/:userId` - Get user's feedback history
- `GET /api/feedback/user/:userId/stats` - Get user statistics
- `GET /api/feedback/user/:userId/profile` - Get user's genre profile
- `GET /api/feedback/user/:userId/top-genres` - Get user's top genres

### Recommendations
- `GET /api/recommend/artists` - Get artist recommendations
- `GET /api/recommend/events` - Get event recommendations
- `GET /api/recommend/score/artist/:id` - Calculate artist score for user
- `GET /api/recommend/score/event/:id` - Calculate event score for user

### Chat & Messaging
- `GET /api/chat` - Get user's chat conversations
- `GET /api/chat/:participantId/create-or-find` - Find or create chat with another user
- `GET /api/chat/:chatId/messages` - Get chat messages (paginated)
- `POST /api/chat/:chatId/messages` - Send a text message
- `POST /api/chat/:chatId/messages/attachment` - Send message with file attachment
- `PUT /api/chat/messages/:messageId/read` - Mark specific message as read
- `PUT /api/chat/:chatId/read` - Mark entire chat as read
- `GET /api/chat/:chatId/unread-count` - Get unread message count
- `DELETE /api/chat/messages/:messageId` - Delete a message
- `POST /api/chat/upload` - Upload file for chat attachments

### WebSocket Events (Chat Gateway)
**Connection:** `ws://localhost:3000/chat`

**Client Events:**
- `joinChat` - Join a specific chat room
- `leaveChat` - Leave a chat room
- `sendMessage` - Send a message via WebSocket
- `markMessageRead` - Mark message as read
- `markChatRead` - Mark entire chat as read
- `typing` - Indicate user is typing
- `stopTyping` - Stop typing indicator

**Server Events:**
- `newMessage` - New message received
- `messageRead` - Message marked as read
- `chatRead` - Chat marked as read
- `userTyping` - User started typing
- `userStoppedTyping` - User stopped typing
- `error` - Error occurred

### Data Ingestion
- `POST /api/ingestion/artist/:id/enrich` - Enrich artist with genres
- `POST /api/ingestion/artists/enrich` - Batch enrich artists
- `GET /api/ingestion/stats` - Get enrichment statistics

### Health
- `GET /health` - Health check
- `GET /health/stats` - Database statistics

## Usage Example

### 1. Register User
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

### 2. Submit Feedback
```bash
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{
    "userId":"USER_ID",
    "artistId":"ARTIST_ID",
    "action":"LIKE"
  }'
```

### 3. Get Recommendations
```bash
curl "http://localhost:3000/api/recommend/artists?userId=USER_ID&limit=10"

curl "http://localhost:3000/api/recommend/events?userId=USER_ID&city=Amsterdam&limit=10"
```

### 4. Chat System Usage
```bash
# Create or find a chat with another user (requires JWT token)
curl -X GET "http://localhost:3000/api/chat/USER_ID/create-or-find" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Send a message
curl -X POST "http://localhost:3000/api/chat/CHAT_ID/messages" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Hey! Are you going to the ADE event tonight?",
    "messageType": "TEXT"
  }'

# Get chat messages (paginated)
curl "http://localhost:3000/api/chat/CHAT_ID/messages?page=1&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Upload file and send as attachment
curl -X POST "http://localhost:3000/api/chat/CHAT_ID/messages/attachment" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@photo.jpg" \
  -F "content=Check out this photo from the festival!"

# Mark chat as read
curl -X PUT "http://localhost:3000/api/chat/CHAT_ID/read" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Enhanced Genre Taxonomy

The system uses a three-tier taxonomy for precise recommendations:

### Main Genres (Protected)
- **dnb** (Drum & Bass)
- **techno** 
- **house**
- **trance**
- **hard** (Hard Dance)

### SubGenres (Fine-Grained)
- **DnB**: `dnb.liquid`, `dnb.neuro`, `dnb.jumpup`, `dnb.dancefloor`
- **Techno**: `techno.peak`, `techno.melodic`, `techno.hypnotic`, `techno.hard`
- **House**: `house.tech`, `house.progressive`, `house.deep`, `house.afro`
- **Trance**: `trance.uplifting`, `trance.psy`, `trance.progressive`
- **Hard Dance**: `hard.euphoric`, `hard.raw`, `hard.hardcore`

### Facets (Cross-Genre Characteristics)
`melodic`, `dark`, `energetic`, `vocals`, `anthemic`, `rolling`, `minimal`, `groovy`, `no-vocals`, `atmospheric`, `driving`, `uplifting`

## Enhanced Recommendation Algorithm

### 1. Fine-Grained User Profile Building
```javascript
// LIKE Artist (e.g., Netsky - Liquid DnB)
subgenreScores["dnb.liquid"] += 1.0    // STRONG positive
facetScores["melodic"] += 1.0          // STRONG positive  
facetScores["vocals"] += 0.5           // Medium positive
genreScores["dnb"] += 0.3              // Small positive

// DISLIKE Artist (e.g., Sub Focus - Neuro DnB)  
subgenreScores["dnb.neuro"] -= 1.0     // STRONG negative
facetScores["dark"] -= 1.0             // STRONG negative
genreScores["dnb"] -= 0.1              // Minimal negative (protected!)
```

### 2. Genre Protection Guard
```javascript
// If any subgenre in main genre is positive, main genre can't go below 0
if (subgenreScores["dnb.liquid"] > 0 && genreScores["dnb"] < 0) {
  genreScores["dnb"] = 0; // Protected!
}
```

### 3. Artist Scoring (No Broad Penalization)
```javascript
score = 0;
// SubGenre impact (STRONG)
score += Σ(artist.subgenres[i].weight × user.subgenreScores[i])
// Facet impact (STRONG)  
score += Σ(artist.facets[i].weight × user.facetScores[i])
// Genre bonus (WEAK)
score += user.genreScores[artist.genre] × 0.2
```

### 4. Exploration Slots
Every 7th recommendation explores same main genre but different subgenres to discover new preferences.

## Testing

```bash
# Run unit tests
npm test

# Test enhanced genre mapping
npm test enhanced-genre-mapper.service.spec

# Test fine-grained feedback system  
npm test enhanced-feedback.service.spec

# Test full DnB recommendation flow
npm test enhanced-recommendation-flow.e2e-spec

# Run with coverage
npm run test:cov

# Run e2e tests (includes enhanced system tests)
npm run test:e2e
```

## Development Scripts

```bash
# Start with Docker
npm run dev

# Database management
npm run prisma:generate    # Generate Prisma client
npm run prisma:migrate    # Run migrations
npm run prisma:seed       # Seed database
npm run prisma:studio     # Open Prisma Studio

# Docker management
npm run docker:up          # Start containers
npm run docker:down        # Stop containers
```

## API Rate Limits

External API rate limits:
- **MusicBrainz**: 1 request/second
- **Last.fm**: 5 requests/second
- **OpenAI**: Based on your plan
- **Discogs**: 60 requests/minute

## Security Considerations

### Authentication & Authorization
- **JWT Tokens**: Access tokens (15 min) + Refresh tokens (7 days)
- **Guest Mode**: Anonymous users can browse without full registration
- **Password Security**: bcrypt hashing with 12 rounds for registered users
- **Token Validation**: All protected endpoints validate JWT tokens via Passport middleware
- **Chat Security**: All chat endpoints require valid JWT authentication
- **WebSocket Auth**: Socket.IO connections authenticated via JWT tokens
- **User Isolation**: Users can only access their own chats and messages

### Data Protection
- Environment variables for sensitive data (JWT secrets, API keys)
- Input validation with Zod schemas on all endpoints
- SQL injection protection via Prisma ORM
- File upload validation (size, type, malware scanning)
- CORS configuration for frontend domain restrictions
- Rate limiting on API endpoints to prevent abuse

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT secret (min 32 chars)
3. Configure production database
4. Set up Redis for caching
5. Use environment variables for all API keys
6. Enable CORS for your frontend domain
7. Set up monitoring and logging
8. Configure rate limiting

## Limitations

- GPT fallback requires OpenAI API key
- External API enrichment depends on API availability
- Genre taxonomy is fixed (not dynamically expandable)
- Recommendation quality improves with more feedback

## Architecture

```
src/
├── auth/          # Authentication module (JWT + Passport)
├── artists/       # Artist management
├── events/        # Event management
├── genres/        # Genre taxonomy
├── feedback/      # User feedback & profiles
├── recommend/     # Recommendation engine
├── chat/          # Real-time chat system
│   ├── chat.controller.ts    # REST API endpoints
│   ├── chat.service.ts       # Business logic
│   ├── chat.gateway.ts       # WebSocket handlers
│   ├── upload.service.ts     # File upload handling
│   └── dto/                  # Data transfer objects
├── ingestion/     # External data ingestion
│   └── services/
│       ├── genre-mapper.service.ts
│       ├── lastfm.service.ts
│       ├── musicbrainz.service.ts
│       └── gpt.service.ts
├── config/        # App configuration
├── prisma/        # Database service
├── common/        # Shared utilities
└── health/        # Health checks
```

## Enhanced System Example

### Critical Test Case: DnB Fine-Grained Recommendations

```bash
# 1. User likes Netsky (Liquid DnB)
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{"userId":"user123","artistId":"netsky_id","action":"LIKE"}'

# 2. User dislikes Sub Focus (Neuro DnB)  
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{"userId":"user123","artistId":"subfocus_id","action":"DISLIKE"}'

# 3. Check fine-grained profile
curl "http://localhost:3000/api/feedback/user/user123/profile"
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

# 4. Get recommendations - Liquid artists ranked high, Neuro artists low
curl "http://localhost:3000/api/recommend/artists?userId=user123&limit=10"
# Response includes:
# - High: LTJ Bukem, Calibre (other Liquid artists)  
# - Low: Noisia, Black Sun Empire (Neuro artists)
# - Reason: "Matches your taste: Liquid Drum & Bass + Melodic style"

# 5. Test enhanced ingestion
curl -X POST "http://localhost:3000/api/ingestion/artists/enrich-enhanced"

# 6. Get enhanced stats
curl "http://localhost:3000/api/ingestion/stats/enhanced"
```

### Key Benefits Demonstrated

✅ **No Genre Punishment**: Disliking Sub Focus doesn't hurt other DnB artists  
✅ **Fine-Grained Control**: Liquid vs Neuro treated as completely separate  
✅ **Protection Rules**: Main DnB genre stays at 0, not negative  
✅ **Detailed Reasons**: User understands why each artist is recommended  
✅ **Exploration**: System suggests Jump-Up or Dancefloor DnB as alternatives  

## License

MIT