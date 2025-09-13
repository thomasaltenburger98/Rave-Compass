# Festival Entity & Third Onboarding Page Technical Concept

## Component Overview

### Component Purpose and Functionality

The third onboarding page (`thirth.tsx`) serves as a festival selection interface within the user onboarding flow. This component enables new users to discover and select a primary festival they wish to attend, establishing their core festival preference that will drive personalized content recommendations throughout the application.

**App Design Context:**
The ADE Swipe Festival App is primarily designed for the ADE (Amsterdam Dance Event) festival week, but is architected to support multiple festivals in the future. The festival entity system enables expansion to include other major electronic music festivals such as Tomorrowland, Sonar, Ultra Music Festival, Electric Daisy Carnival, and others.

**Primary Functions:**
- Present a curated list of available festivals with essential information (initially focused on ADE, expandable to other festivals)
- Allow users to select one primary festival for their experience
- Save festival preference to user profile via backend API
- Provide smooth navigation to the next onboarding step

### Festival Entity Architecture

The Festival entity represents a collection of related events occurring during a specific time period and geographic location. Unlike individual events, a festival serves as an umbrella organization containing multiple events, venues, and experiences.

## Technical Implementation Details

### Database Schema Extension

**New Festival Model (Prisma Schema)**
```prisma
model Festival {
  id          String   @id @default(cuid())
  name        String
  description String?
  city        String
  country     String   @default("Netherlands")
  startDate   DateTime
  endDate     DateTime
  image       String?
  website     String?
  ticketUrl   String?
  
  // Relationship to events
  events      Event[]
  
  // User selections
  userSelections UserFestivalSelection[]
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@index([city])
  @@index([startDate])
}

model UserFestivalSelection {
  id         String   @id @default(cuid())
  userId     String   @unique // One festival per user
  festivalId String
  
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  festival   Festival @relation(fields: [festivalId], references: [id], onDelete: Cascade)
  
  selectedAt DateTime @default(now())
  
  @@index([userId])
  @@index([festivalId])
}
```

**Event Model Extension**
```prisma
model Event {
  // Existing fields...
  
  // New festival relationship
  festivalId String?
  festival   Festival? @relation(fields: [festivalId], references: [id])
  
  // Index on festival
  @@index([festivalId])
}

model User {
  // Existing fields...
  
  // New festival selection
  festivalSelection UserFestivalSelection?
}
```

### TypeScript Type Definitions

**Frontend Types (types.ts)**
```typescript
export type Festival = {
  id: string;
  name: string;
  description?: string;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  image?: string;
  website?: string;
  ticketUrl?: string;
  eventCount?: number;
  topGenres?: string[];
  estimatedAttendance?: number;
};

export type UserFestivalSelection = {
  id: string;
  userId: string;
  festivalId: string;
  festival: Festival;
  selectedAt: string;
};

export type FestivalSelectionPayload = {
  festivalId: string;
};
```

### Backend API Implementation

**Festival Service (festivals.service.ts)**
```typescript
@Injectable()
export class FestivalsService {
  constructor(private prisma: PrismaService) {}

  async findAll(params?: {
    skip?: number;
    take?: number;
    city?: string;
    upcoming?: boolean;
  }) {
    // Fetch festivals with event count and top genres
  }

  async findOne(id: string) {
    // Fetch single festival with detailed event information
  }

  async getUserSelection(userId: string) {
    // Get user's selected festival
  }

  async selectFestival(userId: string, festivalId: string) {
    // Save user's festival selection (upsert)
  }
}
```

**Festival Controller (festivals.controller.ts)**
```typescript
@Controller('festivals')
export class FestivalsController {
  constructor(private festivalsService: FestivalsService) {}

  @Get()
  async findAll(@Query() query: GetFestivalsDto) {
    // Return paginated festivals list
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    // Return detailed festival information
  }

  @Post('select')
  @UseGuards(JwtAuthGuard)
  async selectFestival(
    @Request() req,
    @Body() dto: FestivalSelectionDto
  ) {
    // Save user's festival selection
  }

  @Get('user/selection')
  @UseGuards(JwtAuthGuard)
  async getUserSelection(@Request() req) {
    // Get current user's festival selection
  }
}
```

### Component Architecture (React Native)

**OnboardingThirdPage Component Structure**
```typescript
export default function OnboardingThirdPage() {
  // State management for festival list and selection
  // API integration for fetching festivals
  // Selection handling and validation
  // Navigation to next onboarding step
  // Error handling and loading states
}
```

**Key Component Features:**
- Horizontal/vertical scrollable festival list
- Festival card components with essential information
- Single-selection interaction pattern
- Loading states and error handling
- Progress indication within onboarding flow

## Dependencies and Integrations

### Frontend Dependencies
- `@tanstack/react-query` for API data fetching and caching
- `expo-router` for navigation flow management
- `zustand` for onboarding state management
- `react-native-reanimated` for selection animations
- `expo-linear-gradient` for consistent visual design

### Backend Dependencies
- `@nestjs/common` for service and controller structure
- `@prisma/client` for database operations
- `zod` for DTO validation
- `@nestjs/passport` and `@nestjs/jwt` for authentication

### API Integration Points
- `GET /api/festivals` - Fetch available festivals
- `POST /api/festivals/select` - Save user's festival selection
- `GET /api/festivals/user/selection` - Retrieve user's current selection
- `GET /api/festivals/:id/events` - Fetch festival-specific events

## UI/UX Considerations

### Visual Design Patterns
- Consistent with existing onboarding flow visual language
- Festival cards display: name, dates, location, hero image, event count
- Clear selection states (unselected, selected, disabled)
- Smooth animations for selection feedback
- Loading skeletons during data fetching

### Accessibility Features
- Screen reader support for festival information
- High contrast mode compatibility
- Touch target sizing conformance (minimum 44px)
- Semantic labeling for selection states

### Information Hierarchy
1. **Primary Information**: Festival name, main image
2. **Secondary Information**: Dates, location, brief description
3. **Tertiary Information**: Event count, top genres, ticket availability

### Responsive Design
- Optimized for various screen sizes (iPhone SE to iPad)
- Dynamic card sizing based on screen width
- Appropriate spacing and typography scaling

## Data Flow and State Management

### Onboarding State Management
```typescript
interface OnboardingStore {
  currentStep: number;
  selectedFestival: Festival | null;
  setSelectedFestival: (festival: Festival) => void;
  clearOnboardingData: () => void;
  completeOnboarding: () => Promise<void>;
}
```

### API Data Flow
1. **Component Mount**: Fetch available festivals from backend
2. **User Interaction**: Update local selection state
3. **Confirmation**: Submit selection to backend API
4. **Navigation**: Proceed to next onboarding step
5. **Cleanup**: Clear temporary onboarding state

### Error Handling Strategy
- Network failure fallbacks with retry mechanisms
- Validation error display with user guidance
- Graceful degradation for offline scenarios
- User feedback for successful actions

## Architectural Patterns Used

### Component Patterns
- **Container/Presentation Pattern**: Separate data fetching from UI rendering
- **Compound Components**: Festival card with multiple sub-components
- **Render Props**: Flexible loading and error state rendering

### State Management Patterns
- **Flux Pattern**: Unidirectional data flow through Zustand store
- **Optimistic Updates**: Immediate UI feedback with rollback capability
- **Cache Management**: React Query for efficient data synchronization

### API Design Patterns
- **RESTful Architecture**: Standard HTTP methods and status codes
- **DTO Pattern**: Validated data transfer objects
- **Repository Pattern**: Abstracted database operations
- **Dependency Injection**: Modular service architecture

## Implementation Considerations

### Performance Optimization
- **Image Optimization**: Lazy loading and appropriate sizing for festival images
- **List Virtualization**: Efficient rendering for large festival lists
- **API Pagination**: Chunked data loading to reduce initial load time
- **Caching Strategy**: Proper cache invalidation and refresh policies

### Security Considerations
- **Authentication Required**: Festival selection requires authenticated user
- **Input Validation**: Server-side validation of all festival selection requests
- **Data Sanitization**: Clean user inputs to prevent injection attacks

### Migration Strategy
- **Database Migration**: Add Festival and UserFestivalSelection tables
- **Data seeding**: Seed initial festivals and associate existing events. Seed is already existing, please add example data (festivals) to it and all existing events should only have a relationship to the ADE-festival. 
- **Erase existing database**: Seed all data again. The app is currently in development phase, so no data in database is needed. 

## Future Extensibility

### Multi-Festival Roadmap
The application is designed to expand from its initial ADE focus to support a comprehensive festival ecosystem:

**Planned Festival Additions:**
- **Tomorrowland** (Belgium) - Multi-stage electronic music festival
- **Sonar** (Spain) - Advanced music and multimedia art festival
- **Ultra Music Festival** (Miami/Global) - Electronic music festival series
- **Electric Daisy Carnival** (Las Vegas/Global) - Electronic dance music festival
- **Awakenings** (Netherlands) - Techno music festival
- **Time Warp** (Germany) - Techno festival series

### Potential Enhancements (in the Future!)
- **Multi-Festival Selection**: Allow users to select multiple festivals
- **Festival Recommendations**: AI-driven festival suggestions based on music preferences
- **Cross-Festival Features**: Compare lineups and travel between festivals
- **Social Features**: Friend festival selections and group planning
- **Festival Updates**: Push notifications for festival-specific updates
- **Advanced Filtering**: Filter festivals by genre, price range, venue type, location

### Technical Debt Considerations
- **Event Migration**: Gradual association of existing events with festivals

This technical concept provides a comprehensive foundation for implementing the Festival entity and third onboarding page, ensuring alignment with existing architectural patterns while establishing a scalable foundation for future feature development.