# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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