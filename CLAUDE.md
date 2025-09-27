# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

- Clarification Protocol: If there is any uncertainty regarding anything within the document, it is imperative to ASK FOR CLARIFICATION before proceeding.
- Code Modification Principles: When editing code, DO NOT edit more than is absolutely necessary to complete the task.
- Token Efficiency Mandate: DO NOT WASTE TOKENS. All outputs and operations should be succinct and concise.

## Project Overview

**ADE Swipe Festival App** is a multi-component mobile application for festival discovery and music recommendations consisting of:
- **Frontend**: React Native + Expo app (`/ade-swipe-app/`)
- **Backend**: NestJS API server (`/ade-swipe-app-backend/`)
- **ML Component**: Python recommendation engine (`/ade-swipe-ml/`)

## Key Technologies

### Frontend Stack
- React Native + Expo SDK 53 with Expo Router v5
- NativeWind (Tailwind CSS for React Native) 
- Zustand for state management (multiple stores)
- TanStack React Query v5 for data fetching
- React Native Reanimated + Lottie for animations
- Expo AV + YouTube integration for media

### Backend Stack
- NestJS v11 with PostgreSQL + Prisma ORM
- Redis caching with IORedis
- JWT authentication with Passport.js
- Zod schemas for validation
- OpenAPI/Swagger integration
- External APIs: OpenAI, Last.fm, MusicBrainz, Discogs, Deezer

## Development Commands

### Frontend (`ade-swipe-app/`)
```bash
npm run dev         # Start Expo dev server
npm run lint        # ESLint
npm run typecheck   # TypeScript checking
npm run test        # Jest tests
npm run build       # Production build
```

### Backend (`ade-swipe-app-backend/`)
```bash
npm run dev                 # Start Docker services + dev server
npm run start:dev          # NestJS development mode
npm run docker:up          # Start PostgreSQL + Redis containers
npm run prisma:migrate     # Run database migrations
npm run prisma:seed        # Seed database with test data
npm run prisma:studio      # Open Prisma database GUI
npm run lint              # ESLint + Prettier
npm run test              # Unit tests
npm run test:e2e          # End-to-end tests
```

## Architecture

### State Management
Multiple Zustand stores handle different concerns:
- `useFilterStore`: Event filtering and search state
- `useLikesStore`: User preferences and likes
- `useLocationStore`: GPS and location services
- `usePlayerStore`: Audio/video player state
- `useUIStore`: General UI state

### Database Schema
Complex music/event relational schema with:
- Guest-first authentication (UUID-based accounts with optional email upgrade)
- Events with location, lineup, ratings
- Artists with genre/subgenre taxonomy
- Weighted music facets and recommendation scoring
- User feedback and social features

### API Structure
Backend follows NestJS module architecture:
- `auth/` - JWT authentication system
- `events/` - Festival event management
- `artists/` - Music artist data
- `recommend/` - ML recommendation engine
- `ingestion/` - External API data ingestion
- `heatmap/` - Event popularity tracking

## Configuration

### Environment Setup
- Frontend uses Expo configuration in `app.json`
- Backend requires PostgreSQL + Redis (provided via Docker Compose)
- Environment variables template in `.env.example`
- Database schema in `prisma/schema.prisma`

### Path Aliases
Both projects use `@/*` import aliases:
- Frontend: `@/components`, `@/state`, `@/api`, etc.
- Backend: `@/auth`, `@/events`, `@/artists`, etc.

## Testing
- Frontend: Jest + React Testing Library + Expo testing utilities
- Backend: Jest + Supertest for API testing
- Coverage reporting configured for both projects

## External Integrations
- Music data from Last.fm, MusicBrainz, Discogs, Deezer
- OpenAI for content generation
- YouTube for artist media content
- Location services for event mapping

## Deployment Commands

### OTA Updates
```bash
# Make sure you're logged in to Expo
eas login

# Configure project for OTA updates (if not already)
eas update:configure

# Publish an update to the default branch (e.g. "production")
eas update --branch production --message "Fix event list pagination and add new artists"

# Publish to a specific branch (e.g. "preview")
eas update --branch preview --message "Testing new UI changes"

# (Optional) Publish a development build update
eas update --branch development --message "Debug build fixes"
```

### Native Updates (iOS)
```bash
# Make sure you're logged in
eas login

# Create a build for iOS (App Store / TestFlight)
eas build --platform ios --profile production

# Create a build for iOS but for internal distribution (ad-hoc/TestFlight beta)
eas build --platform ios --profile preview

# Submit build to App Store Connect (after build completes)
eas submit --platform ios

# (Optional) Directly build and submit in one step
eas build --platform ios --profile production --auto-submit
```

# important-instruction-reminders
Do what has been asked; nothing more, nothing less.
NEVER create files unless they're absolutely necessary for achieving your goal.
ALWAYS prefer editing an existing file to creating a new one.
NEVER proactively create documentation files (*.md) or README files. Only create documentation files if explicitly requested by the User.
- Clarification Protocol: If there is any uncertainty regarding anything within the document, it is imperative to ASK FOR CLARIFICATION before proceeding.
- Code Modification Principles: When editing code, DO NOT edit more than is absolutely necessary to complete the task.
- Token Efficiency Mandate: DO NOT WASTE TOKENS. All outputs and operations should be succinct and concise.
- Many recently made changes, who have been commited, are listed in file CHANGELOG.md. But also remember that not all changes might be listed in CHANGELOG.md, because sometimes changelogs will be updated later.
This project should be a MVP (Minimum Viable Product), so it is important to implement the core functionalities and keep it simple as possible. 
Do NOT format code if not asked! 