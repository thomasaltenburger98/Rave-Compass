# YouTube Player Integration Test Plan

## Overview
This document outlines the test plan for the new YouTube player integration in the ADE Swipe Festival App.

## Components Implemented

### 1. YouTubePlayer Component ✅
- **Location**: `/src/components/media/YouTubePlayer.tsx`
- **Features**:
  - WebView-based YouTube IFrame API integration
  - Audio-only mode with compliance overlay
  - Dual-mode support (video and audio-only)
  - Progress tracking and event handling
  - Player controls (play, pause, stop, seek)
  - YouTube Terms of Service compliance with branding

### 2. Updated Track Data Model ✅
- **Location**: `/src/utils/types.ts`
- **Added Fields**:
  - `videoId?: string` - YouTube video ID
  - `channelId?: string` - YouTube channel ID
  - `channelName?: string` - Channel display name
  - `thumbnailUrl?: string` - Video thumbnail URL
  - `videoDuration?: number` - Duration in seconds

### 3. Updated AudioPlayer ✅
- **Location**: `/src/components/media/AudioPlayer.tsx`
- **Changes**:
  - Added YouTube player support
  - Imported YouTubePlayer component
  - Added conditional rendering for YouTube tracks
  - Maintained backward compatibility with existing sources

### 4. Updated Mock Data ✅
- **Location**: `/src/mocks/seed.json`
- **Changes**:
  - Added 5 new YouTube tracks with real artist names
  - Added YouTube-specific metadata fields
  - Updated feed to prioritize YouTube tracks
  - Mixed YouTube and SoundCloud tracks for testing

## Test Scenarios

### Manual Testing Steps

1. **Launch the App**
   ```bash
   cd /Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app
   npm start
   ```

2. **Test YouTube Track Playback**
   - Navigate to the Swipe tab
   - Verify YouTube tracks appear in the feed (Charlotte de Witte, Tale Of Us, etc.)
   - Test auto-play functionality on card focus
   - Verify audio-only mode displays compliance overlay
   - Check "Powered by YouTube" branding is visible

3. **Test Player Controls**
   - Verify play/pause from NowPlayingPill
   - Test progress tracking and seeking
   - Check track transition between cards
   - Test stop functionality when swiping away

4. **Test Error Handling**
   - Test with invalid video ID
   - Test network connectivity issues
   - Verify graceful fallbacks

### Expected Behavior

1. **YouTube Tracks Should**:
   - Load and play automatically when card is active
   - Display in audio-only mode with YouTube branding
   - Update progress in NowPlayingPill
   - Pause/resume via NowPlayingPill controls
   - Stop when navigating away from card

2. **Integration Should**:
   - Work seamlessly with existing SoundCloud tracks
   - Maintain Player Store state consistency
   - Handle track transitions smoothly
   - Display proper track metadata

## Known Limitations

1. **YouTube Terms of Service**: Audio-only mode includes required attribution
2. **Network Dependency**: Requires internet connection for YouTube API
3. **Mobile Performance**: Uses low quality setting for optimization
4. **Video IDs**: Mock data uses placeholder/test video IDs

## Success Criteria

✅ YouTubePlayer component renders without errors
✅ YouTube tracks play audio successfully
✅ Audio-only mode displays compliance overlay
✅ NowPlayingPill integrates correctly
✅ Player Store state updates properly
✅ Track metadata displays correctly
✅ Error handling works gracefully

## Next Steps (Future Enhancements)

1. **Real YouTube Integration**: Replace mock video IDs with actual music videos
2. **Video Mode Toggle**: Allow switching between audio-only and video modes
3. **Thumbnail Integration**: Display video thumbnails in SwipeCard
4. **Playlist Support**: Support YouTube playlist integration
5. **Advanced Controls**: Add seek bar, volume controls, etc.