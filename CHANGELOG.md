# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] - Personalized Discovery & Event Management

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

### Added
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
- **ML Service Enhancement**: Enhanced GPT prompts with dynamic genre and facet data from database
- **Profile Tab UI**: Updated profile screen with music profile section and genre display
- **API Endpoints**: Extended endpoints.ts with music facets and genres API calls
- **Package Dependencies**: Updated package.json with new music profile dependencies

### Technical
- **Backend Integration**: ML service now dynamically fetches genres and facets for GPT analysis
- **Frontend State Management**: Complete music profile state with validation, persistence, and error handling
- **UI Component System**: Reusable components following design system patterns
- **Type Safety**: Enhanced TypeScript definitions for music profile data structures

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