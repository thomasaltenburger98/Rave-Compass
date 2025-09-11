# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

The ADE Swipe Festival App is a comprehensive festival application for the Amsterdam Dance Event (ADE). It consists of three main components:

1. **ade-swipe-app**: React Native mobile app with Expo
2. **ade-swipe-app-backend**: NestJS backend with advanced genre-based recommendation system  
3. **ade-swipe-ml**: Python-based artist similarity matcher

## Common Development Commands

### Frontend (ade-swipe-app)
```bash
cd ade-swipe-app
npm start              # Start Expo development server
npm run dev            # Same as start  
npm run android        # Run on Android device/emulator
npm run ios            # Run on iOS device/simulator
npm run web            # Run in web browser
npm run lint           # Run ESLint
npm run typecheck      # Run TypeScript type checking
npm test               # Run Jest tests
```

### Backend (ade-swipe-app-backend)
```bash
cd ade-swipe-app-backend
npm run dev                    # Start with Docker + watch mode (recommended)
npm run start:dev              # Start in development mode only
npm run build                  # Build the application
npm run start:prod             # Start in production mode
npm run lint                   # Run ESLint with auto-fix
npm run test                   # Run Jest unit tests
npm run test:e2e               # Run end-to-end tests
npm run test:cov               # Run tests with coverage

# Database commands
npm run prisma:generate        # Generate Prisma client
npm run prisma:migrate         # Run database migrations
npm run prisma:seed            # Seed database with demo data
npm run prisma:studio          # Open Prisma Studio (database GUI)

# Docker commands
npm run docker:up              # Start PostgreSQL and Redis containers
npm run docker:down            # Stop containers
```

### Machine Learning (ade-swipe-ml)
The ML component uses Python with virtual environment management.

## Architecture Overview

### Backend Architecture (NestJS)
The backend uses a modular NestJS architecture with the following key modules:

- **auth/**: JWT-based authentication with guest account support
- **artists/**: Artist management with genre classification
- **events/**: Event management and discovery
- **genres/**: Three-tier genre taxonomy (Genre → SubGenre → Facets)
- **feedback/**: User preference tracking and profile building
- **recommend/**: Fine-grained recommendation engine with genre protection
- **chat/**: Real-time messaging with WebSocket support
- **ingestion/**: External API data enrichment (Last.fm, MusicBrainz, GPT)

### Frontend Architecture (React Native + Expo)
The mobile app uses Expo Router for file-based routing:

- **app/**: Expo Router pages and navigation structure
- **src/components/**: Reusable UI components  
- **src/services/**: Business logic services
- **src/state/**: Zustand state management
- **src/api/**: Backend API integration with React Query
- **src/utils/**: Utility functions and helpers

### Key Technologies
- **Backend**: NestJS, PostgreSQL, Prisma ORM, Redis, Socket.IO, JWT
- **Frontend**: React Native, Expo Router, Zustand, React Query, NativeWind
- **Database**: PostgreSQL with comprehensive genre taxonomy and chat system
- **Real-time**: WebSocket for chat, Server-Sent Events for live comments

## Database Schema Key Points

The system uses a sophisticated genre classification:
- **Genres**: Main categories (dnb, techno, house, trance, hard)
- **SubGenres**: Fine-grained categories (dnb.liquid, dnb.neuro, techno.melodic)
- **Facets**: Cross-genre characteristics (melodic, dark, energetic, vocals)

Users have detailed profiles that track preferences at all three levels, with genre protection rules that prevent broad genre penalization.

## Development Workflow

1. **Backend Development**: 
   - Start services with `npm run dev` (includes Docker containers)
   - Database changes require migration: `npm run prisma:migrate`
   - Run tests after changes: `npm run test`

2. **Frontend Development**:
   - Use `npm start` for Expo development
   - Type checking is essential: `npm run typecheck`
   - Test on both iOS and Android when possible

3. **Integration Testing**:
   - Backend exposes API at `http://localhost:3000`
   - Frontend connects to backend for data and real-time features
   - Chat system requires WebSocket connection testing

## Authentication System

The app supports a hybrid authentication system:
- **Guest accounts**: Automatic UUID-based accounts after onboarding
- **Email accounts**: Optional upgrade from guest to email/password
- **JWT tokens**: Access tokens (15 min) + refresh tokens (7 days)
- All user data persists when upgrading from guest to registered account

## Genre Recommendation System

The core innovation is the fine-grained recommendation system:
- SubGenre-level preferences (e.g., loving liquid DnB doesn't affect neuro DnB)
- Facet-based scoring (melodic, dark, energetic characteristics)
- Genre protection rules prevent unfair penalization of entire genres
- Exploration slots introduce variety every 7th recommendation

## Real-time Features

- **Chat System**: WebSocket-based messaging with file attachments
- **Live Comments**: Server-Sent Events for event comments
- **ETA Calculations**: Location-based arrival time estimates
- **Background Location**: Optimized location tracking for mobile

## Testing Requirements

Always run both linting and type checking before committing:
```bash
# Backend
npm run lint && npm run test

# Frontend  
npm run typecheck && npm run lint && npm run test
```

The backend includes comprehensive E2E tests for the recommendation flow, especially the critical DnB genre protection scenarios.

## Environment Setup

Backend requires several API keys in `.env`:
- `OPENAI_API_KEY`: For GPT-based genre classification fallback
- `LASTFM_API_KEY`: For artist metadata enrichment
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection for caching
- `JWT_SECRET`: Must be at least 32 characters

## Code Style Notes

- Use TypeScript throughout both frontend and backend
- Follow existing patterns for new components/modules
- Database queries should use Prisma ORM exclusively
- All API endpoints require proper Zod validation schemas
- Real-time features should handle connection failures gracefully

## Key Files to Reference

- `ade-swipe-app-backend/prisma/schema.prisma`: Complete database schema
- `AUTHENTICATION_SYSTEM_DESIGN.md`: Auth system architecture
- `ade-swipe-app-backend/TECHNISCHES_KONZEPT_BACKEND.md`: Detailed backend documentation
- `ade-swipe-app/TECHNISCHES_KONZEPT.md`: Frontend architecture details

When modifying the genre system or recommendation logic, carefully test the genre protection rules to ensure disliking one subgenre doesn't unfairly impact related subgenres within the same main genre.