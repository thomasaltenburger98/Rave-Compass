# ADE Swipe Festival App - AI Coding Agent Instructions

This is a multi-service festival discovery app with React Native frontend, NestJS backend, and ML recommendation engine.

## Project Architecture

### Multi-Service Structure
- `ade-swipe-app/` - React Native + Expo frontend
- `ade-swipe-app-backend/` - NestJS API with PostgreSQL + Prisma
- `ade-swipe-ml/` - Python ML recommendation engine

### Key Technologies
- **Frontend**: Expo SDK 53 + Expo Router v5, NativeWind (Tailwind for RN), Zustand stores, TanStack Query v5
- **Backend**: NestJS v11, Prisma ORM, JWT auth, Redis caching, Zod validation
- **Database**: Complex music/event schema with genre taxonomy and recommendation scoring

## Development Workflows

### Frontend (`ade-swipe-app/`)
```bash
npm run dev          # Expo dev server
npm run typecheck    # TypeScript validation
npm run test         # Jest + React Testing Library
```

### Backend (`ade-swipe-app-backend/`)
```bash
npm run dev                    # Docker + NestJS dev (recommended)
npm run docker:up             # Start PostgreSQL container
npm run prisma:migrate        # Database migrations
npm run prisma:seed           # Seed with test data
npm run prisma:studio         # Database GUI
```

## Project-Specific Patterns

### State Management Architecture
Multiple Zustand stores handle domain-specific concerns:
- `useFilterStore` - Event search/filtering state (shared with Map tab)
- `useLikesStore` - User preferences with AsyncStorage persistence
- `useLocationStore` - GPS services with background updates
- `usePlayerStore` - Audio/video playback with one-at-a-time control
- `useMusicProfileStore` - Genre preferences with facet-based recommendations

### Path Aliases & Imports
Both projects use `@/*` path mapping:
```typescript
// Frontend
import { useLocationStore } from '@/state/useLocationStore';
import { EventCard } from '@/components/ui/EventCard';

// Backend  
import { AuthService } from '@/auth/auth.service';
import { EventsController } from '@/events/events.controller';
```

### Styling Conventions
NativeWind with custom theme in `tailwind.config.js`:
```tsx
// Use semantic color classes
<View className="bg-bg-1 border border-bg-2 rounded-xl">
  <Text className="text-accent-techno">Techno Event</Text>
</View>
```

### Database Schema Patterns
Complex genre taxonomy with protection rules:
- Main genres (`dnb`, `techno`, `house`) with subgenres (`dnb.liquid`, `techno.melodic`)
- Facet-based scoring (`melodic`, `dark`, `energetic`) across genres
- User feedback system that never penalizes entire main genres

### API Integration
TanStack Query with custom hooks pattern:
```typescript
// Use existing hooks from @/api/hooks
const { data: events } = useEventsSearchQuery({
  genres: selectedGenres,
  city: 'Amsterdam',
  personalized: true
});
```

### Testing Configuration
Jest configured for Expo with path mapping:
```javascript
// jest.config.js handles RN transforms and @/* aliases
transformIgnorePatterns: ['node_modules/(?!(react-native|expo)/)']
```

## Critical Integrations

### Location Services
Background location with ETA calculations:
- `LocationService` handles GPS with configurable intervals
- `useLocationStore` provides reactive location state
- Location permission flow integrated with onboarding

### Recommendation Engine
Fine-grained music preference system:
- SubGenre + Facet scoring prevents broad genre penalization
- Exploration slots (every 7th recommendation) for discovery
- Genre protection rules maintain positive scores for liked subgenres

### Native Modules
Custom Apple/Google Maps integration:
- `CustomMapsNativeModule` for native map rendering
- Platform-specific implementations in `modules/custom-maps-native-module/`
- Event markers with real-time updates

## Code Quality Rules

Follow existing CLAUDE.md guidelines:
- Edit only what's necessary to complete the task
- Prefer editing existing files over creating new ones
- Never format code unless explicitly requested
- Keep implementations simple (MVP approach)
- Ask for clarification when requirements are unclear

## Environment Setup

The backend requires PostgreSQL via Docker. Frontend uses Expo configuration in `app.config.ts` with environment-specific API URLs. Both projects support development and production builds with EAS Build.