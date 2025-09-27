# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2025-09-27 - ADE Artist Expansion & Feed Pagination

### Added
- **ADE Artist Catalog Expansion**: Added 18 new ADE techno/house/progressive artists with detailed music profiles
- **ADE Event Venues**: Added 6 new ADE events across Amsterdam venues
- **Feed Pagination System**: Implemented skip/take parameters for infinite scroll functionality
- **Festival-Based Filtering**: Enhanced feed filtering by user's selected festival
- **Pagination End Detection**: Added lastPagination detection for proper infinite swipe termination
- **Push Notification System**: Complete push notification implementation with Firebase Cloud Messaging
- **Device Management**: Device token registration and push notification preferences
- **iOS Push Notifications**: Apple Push Notification service integration with proper entitlements
- **Graz Festival Data**: Added comprehensive seed data for Graz festival events and venues
- **iOS App Certificates**: Added Apple Developer certificates and provisioning profiles for distribution

### Changed
- **Recommendation Feed Service**: Enhanced with pagination support (skip/take parameters) and festival-specific filtering
- **Frontend API Integration**: Updated endpoints and hooks to support new pagination system for feed swipe 
- **SwipeDeck Component**: Enhanced feed handling with improved infinite scroll support
- **EventMap & EventCard**: Updated components for better integration with new artist data
- **Location Store**: Enhanced functionality for better location-based features
- **Type Definitions**: Updated frontend types to support new pagination and artist data structures
- **Events Service**: Enhanced event filtering by selected festival with improved query performance
- **Location Service**: Fixed location initialization issues and improved GPS accuracy
- **Swipe Screen**: Enhanced swipe functionality with better error handling and state management
- **Discovery Screen**: Fixed personalized events toggle data fetching and improved UI responsiveness
- **Feedback System**: Enhanced artist feedback collection with improved validation
- **Spotify Integration**: Added Spotify seed data for selected artists in database
- **Custom Maps Module**: Improved native iOS map component with better location handling

### Fixed
- **Event Discovery**: Fixed multiple bugs in event search and filtering functionality
- **Location Initialization**: Resolved GPS initialization issues on app startup
- **Swipe Results**: Fixed display issues in swipe results screen
- **API Hooks**: Improved error handling in data fetching hooks
- **NowPlaying Component**: Fixed playback controls and state synchronization

### Backend
- **Recommendation Controller**: Added pagination parameters (skip/take) to feed endpoint for infinite scroll
- **Recommendation Service**: Enhanced getFeed method with festival-based filtering and pagination logic
- **Database Seed Data**: Massive expansion with 18 new ADE artists, 6 new events, and 56 new tracks
- **Event Lineups**: Created comprehensive lineups for new ADE events across Amsterdam venues
- **Track Integration**: Added multi-platform track support (Spotify, YouTube, SoundCloud) for new artists
- **Push Notifications**: Added Firebase integration for push notification delivery
- **Device Management**: New devices controller and service for token management
- **Events API**: Enhanced with festival-specific filtering and improved pagination
- **User Service**: Updated location handling and push notification preferences
- **Database Schema**: Added push notification tables and device management models

### Technical
- **Feed Pagination Logic**: Implemented skip/take pagination with end-of-feed detection for infinite scroll
- **Festival-Based Queries**: Enhanced database queries to filter by user's selected festival
- **Lineup-Based Feed**: Restructured feed query: get lineups directly instead of events for better performance
- **Artist Data Integration**: Comprehensive artist profile system with genre/subgenre/facet classifications
- **Multi-Platform Track Support**: Added Spotify, YouTube, and SoundCloud integration for new artists
- **iOS Configuration**: Updated Xcode project with push notification capabilities
- **Package Dependencies**: Added Firebase and push notification libraries
- **Database Migrations**: Schema updates for push notification system
- **Prisma Seed**: Enhanced with massive ADE artist catalog and event data

### Git Commits
- [Current]: ADE artist catalog expansion and feed pagination implementation
- de6a182: Bug fixes in events service, discovery screen, swipe results, and API hooks
- 5b0bf91: Added iOS certificates and app configuration updates
- 147cd96: Swipe functionality fixes and Spotify seed data for artists
- 5ff549d: Festival-specific event filtering and Graz festival seed data
- 29a4024: Fixed personalized events toggle data fetching
- 7b66533: Push notification merge conflict resolution
- 862051c: Complete push notification system implementation

## [Previous] - Personalized Discovery & Event Management

### Added
- **Personalized Events Discovery**: Toggle for AI-powered personalized event recommendations with temporary random implementation
- **Event Clash Detection**: Visual warnings and conflict detection for overlapping liked events
- **Pagination System**: Load more functionality for event discovery with incremental loading
- **Location-Based Filtering**: Smart filter availability based on user location status
- **Enhanced NowPlayingPill**: Added like/skip controls with SwipeDeck integration
- **SwipeDeck Ref System**: Programmatic control for swipe actions from external components

### Changed
- **JWT Authentication Strategy**: Enhanced to include userId field for consistency across services
- **Event Search API**: Updated endpoints to support personalized search with user authentication
- **Discover Screen UI**: Major redesign with filter state management and disabled states for unavailable features
- **Event Card Component**: Enhanced with clash warnings and improved styling
- **User Location Service**: Modified ETA handling and location-based feature availability
- **Development Environment**: Switched from Railway to localhost for development

### Backend
- **Event Search Enhancement**: Added personalized parameter support with user-authenticated endpoints
- **User Service Updates**: Modified location handling and ETA management
- **Database Seed Improvements**: Updated artist data with better SoundCloud URLs
- **Code Quality**: Formatting improvements and consistent styling

### Frontend
- **State Management**: Enhanced filter store with personalized events and displayed events tracking
- **API Integration**: Updated endpoints and hooks for personalized search support
- **User Experience**: Improved loading states and error handling for event discovery
- **Navigation**: Better integration between swipe and discovery features

## [Previous] - Music Profile Feature & UI Enhancements
## [Unreleased] - AdMob Integration & Music Profile Features

### Added
- **Google AdMob Native Video Ads**: Native video advertisement integration in swipe_results.tsx during ML analysis loading
- **AdManagerService**: Singleton service for Google Mobile Ads SDK initialization, ad loading, and lifecycle management
- **Ad Display Components**: NativeVideoAdView, VideoProgressBar, AdDisplayWrapper, and LoadingFallback components
- **Ad State Management**: useAdDisplayStore Zustand store for ad display state with progress tracking and timing coordination
- **Ad Configuration System**: Environment-specific ad unit management with production AdMob app IDs
- **Ad Progress Tracking**: 12-second minimum display time with animated progress bar using React Native Reanimated
- **Ad Error Handling**: Comprehensive error handling with graceful fallbacks to original loading states
- **useSwipeResultsWithAds Hook**: Custom hook coordinating existing API queries with ad display state
- **react-native-google-mobile-ads**: Native ads dependency with expo-build-properties for development builds
- **Music Profile Feature**: Comprehensive user music preference system with genre selection and facet sliders
- **Facets Backend Module**: New facets controller, service, and module for music preference management
- **MusicProfileScreen Component**: Full-screen music profile configuration with genre badges and preference sliders
- **Badge UI Component**: Reusable badge component for genre selection with active/inactive states
- **FacetSlider UI Component**: Custom slider component for music preference adjustment
- **Music Profile Store**: Zustand store for music profile state management with validation and persistence
- **Toast Hook**: useToast hook for user feedback notifications
- **Music Profile Navigation**: Integration with profile tab for seamless music profile access
- **Zod Validation**: Music profile schema validation with Zod
- **React Native Slider**: Added @react-native-community/slider dependency

### Changed
- **swipe_results.tsx Integration**: Minimal changes to existing screen using useSwipeResultsWithAds hook for ad display
- **App Configuration**: Updated app.config.ts with Google Mobile Ads plugin and production AdMob app IDs
- **LinearGradient Type Fixes**: Fixed TypeScript issues with colors.accent.gradient type casting
- **ML Service Enhancement**: Enhanced GPT prompts with dynamic genre and facet data from database
- **Profile Tab UI**: Updated profile screen with music profile section and genre display
- **API Endpoints**: Extended endpoints.ts with music facets and genres API calls
- **Package Dependencies**: Updated package.json with AdMob and music profile dependencies

### Technical
- **AdMob Development Build**: Requires expo-dev-client and development builds (not Expo Go compatible)
- **Mock Ad Implementation**: Development-ready mock ad system for testing without actual AdMob account
- **Progress Coordination**: Timing system coordinating video progress with 12-second minimum display time
- **Design System Integration**: Ad components follow existing app patterns (LinearGradient, colors.accent.techno, SpaceGrotesk fonts)
- **Error Fallback System**: Graceful degradation to original loading states when ads fail to load
- **Backend Integration**: ML service now dynamically fetches genres and facets for GPT analysis
- **Frontend State Management**: Complete music profile state with validation, persistence, and error handling
- **UI Component System**: Reusable components following design system patterns
- **Type Safety**: Enhanced TypeScript definitions for music profile and ad data structures

## [Previous] - Backend Recommendation System & Schema Updates

### Added
- **EventGenre & EventFacet models**: Direct event tagging with weighted genre/facet associations based on lineup analysis
- **UserArtistFeedback model**: Enhanced artist-specific feedback system with source tracking (swipe, manual, etc.)
- **Recommendation & RecommendationEvidence models**: Persistent storage of recommendations with detailed evidence trails
- **ML service integration**: New ML module for advanced recommendation processing
- **Enhanced feedback endpoints**: Artist-specific feedback API with batch operations and statistics
- **Recommendation persistence**: Save/retrieve recommendation history with detailed rationale
- **Event tagging system**: Automatic event classification based on lineup genre/facet analysis
- **Swipe results screen**: New frontend screen for displaying swipe recommendations

### Changed
- **Database schema migration**: Major update removing Song/SongArtist models, adding new recommendation infrastructure
- **Enhanced backend services**: Updated events, feedback, and recommendation services with new model support
- **Improved API endpoints**: Extended feedback and recommendation APIs with new functionality
- **Frontend swipe integration**: Updated swipe components and navigation for new results flow
- **Enhanced seed data**: Added EventGenre/EventFacet relationships and sample UserArtistFeedback
- **Documentation updates**: Updated technical specifications and system architecture docs

### Removed
- **Song & SongArtist models**: Removed unused song-based models from schema
- **Songs module**: Eliminated songs controller, service, and related endpoints

### Fixed
- **Foreign key constraints**: Proper cleanup order in seed data to respect database relationships
- **Type safety**: Enhanced TypeScript definitions across backend services
- **API consistency**: Standardized response formats for recommendation endpoints

### Technical
- **Migration**: `20250914111651_update_schema_new_models` - comprehensive schema restructuring
- **Service layer**: Enhanced recommendation engine with evidence-based scoring
- **State management**: Updated frontend stores for new API integration
- **Database optimization**: Added strategic indexes for performance on new models

## Git commit: c0ae3b872f7099dab110e6a836b7abe846c53d67 

### Added
- Comprehensive AudioPlayer component with multi-platform support (YouTube, Spotify, SoundCloud, Apple Music)
- YouTubeLinkFallback component for handling YouTube video redirects
- SpotifyEmbed component for Spotify track integration
- SkeletonAudioPlayer component for improved loading states
- useLazyLoading hook for optimized media loading
- usePlaybackControl hook for centralized playback management
- YouTube app integration with iOS URL scheme configuration
- CLAUDE.md project documentation with complete architecture overview
- Documentation system with concept and implementation guides
- Claude agent configurations for specialized development tasks

### Changed
- Enhanced SwipeScreen with improved audio integration and better debugging
- Updated AudioPlayer with lazy loading and visibility-based rendering
- Improved authentication service to handle nullable email fields properly
- Enhanced NowPlayingPill UI component
- Updated player store with new state management capabilities
- Modified app configuration for YouTube URL scheme support

### Fixed
- Authentication service null safety issues with email fields
- Player state management and progress tracking
- Audio playback control and lifecycle management

### Technical
- Implemented visibility-based lazy loading system for optimized media rendering
- Created centralized playback permission system preventing audio conflicts
- Enhanced TypeScript definitions for audio player ecosystem
- Integrated WebView-based platform embedding with cross-platform messaging
- Added comprehensive project documentation structure
- Established development guidelines and coding standards
- Created agent-based development workflow configurations
- Improved type safety across media components
