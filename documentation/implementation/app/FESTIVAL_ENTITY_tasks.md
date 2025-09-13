# Festival Entity Implementation Tasks

## Overview

This document outlines the implementation tasks for the Festival Entity system and third onboarding page. The implementation will introduce Festival and UserFestivalSelection models to the existing architecture, create the backend API infrastructure, develop the frontend festival selection component, and integrate with the current onboarding flow.

## Task Priority Levels

- **P0**: Critical path, blocking other tasks
- **P1**: High priority, needed for core functionality
- **P2**: Medium priority, enhances functionality
- **P3**: Low priority, nice-to-have features

## Implementation Phases

### Phase 1: Database Foundation (P0)

#### TASK-DB-001: Update Prisma Schema
**Priority**: P0  
**Dependencies**: None  
**Estimated Effort**: 2-3 hours  

**Description**: Add Festival and UserFestivalSelection models to the Prisma schema and update the Event model to include festival relationship.

**Technical Details**:
- Add Festival model with fields: id, name, description, city, country, startDate, endDate, image, website, ticketUrl
- Add UserFestivalSelection model with user-festival relationship (one-to-one)
- Update Event model to include optional festivalId field and relation
- Update User model to include festivalSelection relation
- Add appropriate database indexes for performance

**Files to Modify**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/prisma/schema.prisma`

**Acceptance Criteria**:
- Festival model contains all required fields with proper types
- UserFestivalSelection enforces one festival per user constraint
- Event-Festival relationship is properly defined
- All indexes are created for optimal query performance
- Schema passes Prisma validation

**Testing Requirements**:
- Prisma schema validation passes
- Database migration can be generated successfully

---

#### TASK-DB-002: Create Database Migration
**Priority**: P0  
**Dependencies**: TASK-DB-001  
**Estimated Effort**: 1 hour  

**Description**: Generate and apply database migration for the new Festival schema.

**Technical Details**:
- Generate Prisma migration for schema changes
- Ensure migration is safe and reversible
- Test migration on development database

**Files to Create**:
- New migration file in `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/prisma/migrations/`

**Acceptance Criteria**:
- Migration successfully creates Festival and UserFestivalSelection tables
- Event table is updated with festivalId column
- All foreign keys and indexes are properly created
- Migration can be rolled back if needed

**Testing Requirements**:
- Migration runs successfully on clean database
- Migration runs successfully on database with existing data

---

#### TASK-DB-003: Update Database Seed
**Priority**: P0  
**Dependencies**: TASK-DB-002  
**Estimated Effort**: 2-3 hours  

**Description**: Update the database seed script to include Festival data and associate existing events with the ADE festival.

**Technical Details**:
- Create ADE festival entry with accurate information
- Add sample festivals for future expansion (Tomorrowland, Sonar, Ultra, EDC)
- Associate all existing events with ADE festival
- Ensure seed script can be run multiple times safely

**Files to Modify**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/prisma/seed.ts`

**Acceptance Criteria**:
- ADE festival is created with proper dates, location, and details
- 4-5 additional sample festivals are included
- All existing events are linked to ADE festival
- Seed script is idempotent (can run multiple times)
- Seed data includes realistic festival information

**Testing Requirements**:
- Seed script runs without errors
- Created festivals have all required fields populated
- Events are properly linked to festivals

---

### Phase 2: Backend API Implementation (P0)

#### TASK-BE-001: Create Festival DTOs
**Priority**: P0  
**Dependencies**: TASK-DB-001  
**Estimated Effort**: 1-2 hours  

**Description**: Create Data Transfer Objects for Festival API endpoints with proper validation.

**Technical Details**:
- Create FestivalDto for API responses
- Create GetFestivalsDto for query parameters
- Create FestivalSelectionDto for user selection
- Use Zod schemas for validation
- Include proper OpenAPI decorators

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/src/festivals/dto/festival.dto.ts`

**Acceptance Criteria**:
- All DTOs have proper Zod validation schemas
- DTOs include OpenAPI documentation
- Festival response includes computed fields (eventCount, topGenres)
- Selection DTO validates festivalId format

**Testing Requirements**:
- Basic validation testing during development

---

#### TASK-BE-002: Create Festivals Service
**Priority**: P0  
**Dependencies**: TASK-BE-001, TASK-DB-002  
**Estimated Effort**: 4-5 hours  

**Description**: Implement FestivalsService with methods for CRUD operations and user festival selection.

**Technical Details**:
- Implement findAll with filtering, pagination, and aggregated data
- Implement findOne with detailed festival information
- Implement getUserSelection for authenticated users
- Implement selectFestival with upsert logic
- Add proper error handling and logging
- Include computed fields like eventCount and topGenres

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/src/festivals/festivals.service.ts`

**Acceptance Criteria**:
- findAll returns paginated festivals with event counts
- findOne returns detailed festival with lineup information
- selectFestival creates or updates user selection (upsert)
- getUserSelection returns user's current festival selection
- Service handles all error cases gracefully
- Proper logging for all operations

**Testing Requirements**:
- Error handling tests for edge cases

---

#### TASK-BE-003: Create Festivals Controller
**Priority**: P0  
**Dependencies**: TASK-BE-002  
**Estimated Effort**: 2-3 hours  

**Description**: Implement FestivalsController with RESTful endpoints and proper authentication.

**Technical Details**:
- GET /festivals endpoint with query parameters
- GET /festivals/:id endpoint for detailed view
- POST /festivals/select endpoint with JWT authentication
- GET /festivals/user/selection endpoint with JWT authentication
- Proper HTTP status codes and error responses
- OpenAPI documentation for all endpoints

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/src/festivals/festivals.controller.ts`

**Acceptance Criteria**:
- All endpoints return proper HTTP status codes
- Authentication is enforced on protected endpoints
- Query parameters are properly validated
- Error responses follow consistent format
- OpenAPI documentation is complete

**Testing Requirements**:
- Authentication tests for protected routes
- Validation tests for request parameters

---

#### TASK-BE-004: Create Festivals Module
**Priority**: P0  
**Dependencies**: TASK-BE-003  
**Estimated Effort**: 1 hour  

**Description**: Create the NestJS module for festivals feature and integrate with app module.

**Technical Details**:
- Create festivals.module.ts with proper imports
- Export controller and service
- Import required dependencies (PrismaModule)
- Add to main app.module.ts imports

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/src/festivals/festivals.module.ts`

**Files to Modify**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend/src/app.module.ts`

**Acceptance Criteria**:
- Module properly exports all providers
- Module is correctly imported in app module
- No circular dependencies
- Module follows NestJS conventions

**Testing Requirements**:
- Basic module functionality verification

---

### Phase 3: Frontend Types and API Integration (P1)

#### TASK-FE-001: Update Frontend Types
**Priority**: P1  
**Dependencies**: TASK-BE-001  
**Estimated Effort**: 1-2 hours  

**Description**: Add Festival-related TypeScript types to the frontend types file.

**Technical Details**:
- Add Festival type matching backend DTO
- Add UserFestivalSelection type
- Add FestivalSelectionPayload type
- Update Event type to include optional festival reference
- Ensure types are compatible with existing code

**Files to Modify**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/src/utils/types.ts`

**Acceptance Criteria**:
- Festival type includes all necessary fields
- Types are compatible with backend DTOs
- No TypeScript compilation errors
- Types support both frontend needs and API responses

**Testing Requirements**:
- TypeScript compilation passes
- Type compatibility tests

---

#### TASK-FE-002: Create Festival API Client
**Priority**: P1  
**Dependencies**: TASK-FE-001, TASK-BE-004  
**Estimated Effort**: 2-3 hours  

**Description**: Create API client functions for festival-related endpoints using React Query.

**Technical Details**:
- Create festival API functions (getFestivals, getFestival, selectFestival, getUserFestivalSelection)
- Implement proper error handling and retry logic
- Add React Query hooks for data fetching
- Include proper TypeScript typing
- Add request/response logging for debugging

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/src/api/festivals.ts`

**Acceptance Criteria**:
- All API functions handle success and error cases
- React Query hooks provide proper loading/error states
- API client follows existing patterns in codebase
- Proper TypeScript typing throughout
- Authentication headers included for protected endpoints

**Testing Requirements**:
- Error handling tests

---

### Phase 4: Onboarding Store and State Management (P1)

#### TASK-FE-003: Create Onboarding Store
**Priority**: P1  
**Dependencies**: TASK-FE-001  
**Estimated Effort**: 2-3 hours  

**Description**: Create Zustand store for managing onboarding flow state including festival selection.

**Technical Details**:
- Create onboarding store with current step tracking
- Add festival selection state management
- Implement navigation between onboarding steps
- Add validation for each step completion
- Include methods to reset/clear onboarding data

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/src/state/onboardingStore.ts`

**Acceptance Criteria**:
- Store tracks current onboarding step
- Store manages selected festival state
- Store provides navigation methods
- Store validates step completion
- Store can be reset for new users

**Testing Requirements**:
- Manual state testing during development

---

### Phase 5: UI Components Development (P1)

#### TASK-FE-004: Create Festival Card Component
**Priority**: P1  
**Dependencies**: TASK-FE-001  
**Estimated Effort**: 3-4 hours  

**Description**: Create reusable Festival Card component for displaying festival information with selection state.

**Technical Details**:
- Design card layout with festival image, name, dates, location
- Implement selection states (unselected, selected, loading)
- Add smooth animations for state changes
- Ensure accessibility compliance
- Support both light and dark themes
- Responsive design for various screen sizes

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/src/components/onboarding/FestivalCard.tsx`

**Acceptance Criteria**:
- Card displays all essential festival information
- Clear visual indication of selection state
- Smooth animations for interactions
- Accessibility labels and touch targets
- Responsive layout works on all screen sizes
- Follows app's design system



---

#### TASK-FE-005: Create Festival Selection List Component
**Priority**: P1  
**Dependencies**: TASK-FE-004, TASK-FE-002  
**Estimated Effort**: 3-4 hours  

**Description**: Create component that renders a list of Festival Cards with selection logic and data fetching.

**Technical Details**:
- Implement scrollable list of festival cards
- Add loading skeletons during data fetch
- Handle empty states and error states
- Implement single-selection logic
- Add search/filter functionality if needed
- Optimize for performance with virtualization if needed

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/src/components/onboarding/FestivalSelectionList.tsx`

**Acceptance Criteria**:
- List renders all available festivals
- Loading states are handled gracefully
- Error states provide helpful feedback
- Single selection is enforced
- Performance is optimal for large lists
- Smooth scrolling experience

**Testing Requirements**:
- Manual component testing during development
- Error handling tests

---

#### TASK-FE-006: Create Third Onboarding Page
**Priority**: P1  
**Dependencies**: TASK-FE-005, TASK-FE-003  
**Estimated Effort**: 4-5 hours  

**Description**: Create the main onboarding page component that integrates festival selection with navigation flow.

**Technical Details**:
- Integrate FestivalSelectionList component
- Add page title, description, and progress indicator
- Implement navigation to next onboarding step
- Add validation for festival selection before proceeding
- Handle API submission and loading states
- Include skip option if needed

**Files to Create**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/src/components/onboarding/ThirdOnboardingPage.tsx`

**Acceptance Criteria**:
- Page integrates seamlessly with onboarding flow
- Clear instructions and visual feedback
- Navigation is blocked until festival is selected
- API submission handles success and error cases
- Progress indicator shows current step
- Follows existing onboarding page patterns

**Testing Requirements**:
- Manual onboarding flow testing
- API submission tests

---

### Phase 6: Navigation and Routing Integration (P1)

#### TASK-FE-007: Update App Navigation Structure
**Priority**: P1  
**Dependencies**: TASK-FE-006  
**Estimated Effort**: 2-3 hours  

**Description**: Integrate the new onboarding page into the app's navigation structure and routing.

**Technical Details**:
- Add route for third onboarding page
- Update navigation flow between onboarding steps
- Ensure proper navigation guards and authentication
- Add deep linking support if needed
- Update app layout to accommodate onboarding flow

**Files to Modify**:
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/app/_layout.tsx`
- Navigation configuration files

**Files to Create** (if needed):
- `/Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app/app/onboarding/third.tsx`

**Acceptance Criteria**:
- Third onboarding page is accessible via proper route
- Navigation between onboarding steps works smoothly
- Authentication state is properly handled
- Back navigation works correctly
- Deep linking to onboarding steps works

**Testing Requirements**:
- Manual navigation testing
- Authentication integration tests

---

### Phase 8: Basic Testing and Verification (P2)

#### TASK-QA-001: Critical Path Testing
**Priority**: P2  
**Dependencies**: TASK-BE-004, TASK-FE-006  
**Estimated Effort**: 1-2 hours  

**Description**: Manual testing of critical festival selection functionality for MVP.

**Technical Details**:
- Manual API testing with Postman/curl
- Manual UI flow testing on device/simulator
- Basic error scenario verification
- Data persistence verification

**Testing Scope**:
- Festival list loading
- Festival selection and submission
- Navigation between onboarding steps
- Basic error handling

**Acceptance Criteria**:
- User can complete festival selection flow
- Selected festival persists in database
- Basic error states display properly
- Navigation works as expected

---

### Phase 9: Documentation and Deployment (P2)

#### TASK-DOC-001: API Documentation
**Priority**: P2  
**Dependencies**: TASK-BE-004  
**Estimated Effort**: 2 hours  

**Description**: Complete API documentation for festival endpoints.

**Technical Details**:
- Ensure OpenAPI/Swagger documentation is complete
- Add example requests and responses
- Document error codes and scenarios
- Add authentication requirements

**Files to Modify**:
- OpenAPI documentation
- README files
- Markdown files

**Acceptance Criteria**:
- All endpoints documented with examples
- Error responses documented
- Authentication clearly explained
- Examples work in Swagger UI

---

#### TASK-DOC-002: Component Documentation
**Priority**: P3  
**Dependencies**: TASK-FE-006  
**Estimated Effort**: 2 hours  

**Description**: Document festival components and their usage.

**Technical Details**:
- Add JSDoc comments to components
- Create usage examples
- Document props and interfaces
- Add Storybook stories if applicable

**Files to Modify or Create**:
- Markdown files

**Acceptance Criteria**:
- All components properly documented
- Usage examples provided
- Props and interfaces documented
- Storybook integration (if applicable)

---

#### TASK-DEPLOY-001: Database Migration Deployment
**Priority**: P1  
**Dependencies**: TASK-DB-002, TASK-QA-001  
**Estimated Effort**: 1-2 hours  

**Description**: Deploy database migrations to staging and production environments.

**Technical Details**:
- Run migrations on staging environment
- Verify data integrity after migration

**Acceptance Criteria**:
- Migrations run successfully on staging
- Data integrity maintained

---

## Task Dependencies Graph

```
TASK-DB-001 (Schema)
    �
TASK-DB-002 (Migration)
    �
TASK-DB-003 (Seed)

TASK-DB-001 � TASK-BE-001 (DTOs)
    �
TASK-BE-002 (Service)
    �
TASK-BE-003 (Controller)
    �
TASK-BE-004 (Module)

TASK-BE-001 � TASK-FE-001 (Types)
    �
TASK-FE-002 (API Client)

TASK-FE-001 � TASK-FE-003 (Store)

TASK-FE-001 � TASK-FE-004 (Card Component)
    �
TASK-FE-005 (List Component)
    �
TASK-FE-006 (Main Page)
    �
TASK-FE-007 (Navigation)

TASK-BE-004 + TASK-FE-006 � TASK-QA-001 (Critical Path Testing)
```


## Risk Mitigation

### Technical Risks
1. **Database Migration Issues**: Test thoroughly on staging, have rollback plan
2. **API Performance**: Monitor query performance, add caching if needed
3. **Mobile Platform Differences**: Test on both iOS and Android early
4. **User Experience**: Conduct usability testing with target users


## Success Criteria

1. **Functional Requirements**:
   - Users can select a festival during onboarding
   - Festival selection is persisted and retrievable
   - Festival information displays throughout the app
   - API endpoints perform within acceptable limits

2. **Quality Requirements (MVP)**:
   - Manual testing covers critical user paths
   - Basic accessibility features implemented
   - Acceptable performance for MVP usage
   - No critical security vulnerabilities

3. **User Experience**:
   - Onboarding completion rate maintained or improved
   - Festival selection completion rate > 85%
   - User satisfaction scores maintained
   - No increase in support tickets related to onboarding

This implementation plan provides a comprehensive roadmap for delivering the Festival Entity feature while maintaining code quality and user experience standards.