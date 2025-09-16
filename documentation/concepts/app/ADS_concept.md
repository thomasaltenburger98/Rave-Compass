# Google AdMob Native Video Ads Integration - Software Design Document

## Executive Summary

This Software Design Document outlines the integration of Google AdMob native video advertisements into the ADE Swipe Festival App, specifically targeting the `/ade-swipe-app/app/screens/swipe_results.tsx` component. The implementation will display video advertisements during ML analysis loading time (10-15 seconds) using Google AdMob's "Native Advanced" format, embedded seamlessly within the existing UI framework.

## Component Overview

### Purpose and Context

The swipe_results.tsx screen currently displays a loading state with ActivityIndicator and "Analyzing your music taste..." text while fetching user genre profile data. This loading period provides an optimal opportunity to monetize user engagement through native video advertisements without disrupting the user experience.

**Current Implementation Context:**
- Screen displays loading state during `useUserGenreProfileQuery` execution
- Uses LinearGradient background consistent with app design
- Shows ActivityIndicator with descriptive text
- Maintains app header and navigation structure during loading

**Target Enhancement:**
- Replace loading state with native video advertisement
- Maintain app UI wrapper (header, navigation) during ad display
- Show video ad progress bar indicating duration
- Display actual swipe results content only after ad completion
- Ensure 10-15 second minimum display time independent of actual API loading state

## Technical Architecture

### Core Components

#### 1. AdMob Integration Layer
**Primary Component: AdManagerService**
- Handles native ad loading and lifecycle management
- Manages ad request configuration and caching
- Provides error handling and fallback mechanisms
- Implements video playback event listeners

**Key Responsibilities:**
- Initialize Google Mobile Ads SDK
- Create and configure native ad requests
- Handle ad loading states and error scenarios
- Manage video lifecycle callbacks (start, pause, end)
- Provide progress tracking for video duration

#### 2. Ad Display Component
**Primary Component: NativeVideoAdView**
- Custom wrapper around react-native-google-mobile-ads components
- Renders native video ad with progress indicator
- Manages ad display timing and state transitions
- Provides seamless integration with existing UI design

**Key Responsibilities:**
- Render NativeAdView with video content
- Display progress bar showing ad duration
- Handle user interaction states
- Maintain visual consistency with app design
- Manage ad completion callbacks

#### 3. State Management Enhancement
**Store Extension: useAdDisplayStore**
- Manages ad loading and display states
- Controls timing for minimum display duration
- Handles transitions between ad and content states
- Provides error state management for ad failures

**Key State Properties:**
- `isAdLoading: boolean` - Ad request in progress
- `isAdDisplaying: boolean` - Ad currently visible
- `adProgress: number` - Video playback progress (0-1)
- `adDuration: number` - Total video duration in seconds
- `minDisplayCompleted: boolean` - 10-15 second minimum achieved
- `actualLoadingCompleted: boolean` - API data loading finished
- `adError: string | null` - Error state for fallback handling

### Integration Points

#### 1. Existing Query Integration
The implementation will extend the current `useUserGenreProfileQuery` pattern to coordinate ad display timing with actual data loading:

```typescript
const { data: genreProfile, isLoading, error } = useUserGenreProfileQuery(userIdString);
const {
  isAdDisplaying,
  adProgress,
  shouldShowContent,
  initializeAd
} = useAdDisplayStore();
```

#### 2. Loading State Replacement
The current loading state logic will be enhanced to incorporate ad display:

**Current Logic:**
```typescript
if (isLoading) {
  return <LoadingSpinner />;
}
```

**Enhanced Logic:**
```typescript
if (isLoading || isAdDisplaying || !shouldShowContent) {
  return <NativeVideoAdView />;
}
```

## Dependencies and Setup Requirements

### Package Dependencies

#### 1. Google Mobile Ads Package
```json
{
  "react-native-google-mobile-ads": "^15.7.0"
}
```

#### 2. Additional Expo Configuration
```json
{
  "expo-build-properties": "latest",
  "expo-dev-client": "latest"
}
```

### Configuration Requirements

#### 1. Expo Configuration (app.json)
```json
{
  "expo": {
    "plugins": [
      [
        "react-native-google-mobile-ads",
        {
          "androidAppId": "ca-app-pub-XXXXXXXX~XXXXXXXX",
          "iosAppId": "ca-app-pub-XXXXXXXX~XXXXXXXX"
        }
      ]
    ]
  }
}
```

#### 2. AdMob Account Setup
- Create native advanced ad unit IDs for iOS and Android
- Configure video ad settings in AdMob console
- Set up test ad unit IDs for development
- Configure ad targeting and content ratings

### Build Configuration Changes

#### 1. Development Build Requirement
Since react-native-google-mobile-ads requires native code, Expo Go compatibility is lost. The app must use Expo Development Builds, which we already do:

```bash
# Build development client
eas build --profile development --platform android
eas build --profile development --platform ios

# Install on device
eas build:run -p android
eas build:run -p ios
```

#### 2. EAS Build Configuration
Update `eas.json` to include build profiles with proper configurations for development and production environments.

## Ad Lifecycle Management

### 1. Ad Loading Sequence

#### Phase 1: Initialization
- Initialize Mobile Ads SDK on app startup
- Pre-load native video ads for faster display when user is on page (ade-swipe-app/app/(tabs)/swipe.tsx), because this page shows the button which opens the swipe_results.tsx page when pressed
- Cache ads for immediate availability
- Handle initialization errors gracefully

#### Phase 2: Request and Load
- Request native advanced ad unit when user navigates to swipe results
- Load video content and prepare for display
- Validate ad content and ensure video availability
- Set up video lifecycle callbacks

#### Phase 3: Display Management
- Display ad immediately upon screen load
- Start minimum display timer (10-15 seconds)
- Track video playback progress
- Monitor actual API loading completion

#### Phase 4: Completion and Transition
- Wait for both minimum display time and API completion
- Smoothly transition from ad to content
- Destroy ad resources properly

### 2. Video Lifecycle Events

#### Playback Event Handling
```typescript
interface VideoLifecycleEvents {
  onVideoStart: () => void;      // Video begins playing
  onVideoPause: () => void;      // Video paused by user
  onVideoEnd: () => void;        // Video completed playback
  onVideoMute: () => void;       // Video muted by user
  onVideoProgress: (progress: number, duration: number) => void;
}
```

#### Progress Tracking Implementation
- Track video playback progress using MediaContent callbacks
- Update progress bar in real-time
- Calculate remaining time for minimum display requirement
- Handle user interactions (pause, mute, skip if allowed)

## Progress Bar Implementation

### Visual Design Specifications

#### 1. Progress Bar Layout
- **Position**: Below video content, above any ad interaction elements
- **Dimensions**: Full width with 16px horizontal margins
- **Height**: 4px with rounded corners (2px radius)
- **Colors**:
  - Background: `rgba(255,255,255,0.2)`
  - Progress: `colors.accent.techno` (consistent with app theme)
  - Glow effect during playback

#### 2. Progress Calculation Logic
```typescript
const calculateProgress = (currentTime: number, duration: number, minDisplayTime: number) => {
  const videoProgress = currentTime / duration;
  const minTimeProgress = elapsedDisplayTime / minDisplayTime;
  return Math.max(videoProgress, minTimeProgress);
};
```

#### 3. Animation and Feedback
- Smooth progress animation using React Native Reanimated
- Subtle glow effect on progress bar during active playback
- Visual feedback for user interactions (pause/resume)
- Completion animation when minimum time reached

### State Management for Progress

#### Progress Store Structure
```typescript
interface AdProgressState {
  videoCurrentTime: number;
  videoDuration: number;
  displayStartTime: number;
  minimumDisplayDuration: number; // 10-15 seconds
  isVideoPlaying: boolean;
  isVideoCompleted: boolean;
  isMinimumTimeCompleted: boolean;
}
```

#### Progress Update Logic
- Update progress every 100ms during video playback
- Calculate composite progress from video and minimum time requirements
- Trigger completion events when both conditions met
- Handle edge cases (video shorter than minimum time, loading errors)

## Error Handling and Fallback Scenarios

### 1. Ad Loading Failures

#### Scenario: No Ad Available
- **Fallback**: Display original loading state with ActivityIndicator
- **Duration**: Maintain minimum 10-second display for consistency
- **User Feedback**: Optional subtle indication of ad loading attempt

#### Scenario: Network Connectivity Issues
- **Fallback**: Cached ad if available, otherwise original loading state
- **Retry Logic**: Single retry attempt with exponential backoff
- **User Experience**: Seamless transition without error exposure

#### Scenario: Ad Content Inappropriate
- **Fallback**: Request different ad unit or revert to loading state
- **Monitoring**: Log inappropriate content for AdMob review
- **User Protection**: Ensure content appropriateness through AdMob settings

### 2. Video Playback Issues

#### Scenario: Video Fails to Play
- **Fallback**: Display static native ad if available
- **Progress**: Show progress based on minimum display time only
- **User Feedback**: Continue with expected timing without video

#### Scenario: Video Corrupted or Invalid
- **Fallback**: Request new ad or display loading state
- **Error Logging**: Report to AdMob for quality improvement
- **User Impact**: Minimal disruption to user experience

### 3. Timing and Synchronization Issues

#### Scenario: API Loads Before Minimum Display Time
- **Behavior**: Continue displaying ad until minimum time completed
- **Progress**: Show combined progress of both conditions
- **Transition**: Smooth transition when both conditions met

#### Scenario: API Takes Longer Than Ad Duration
- **Behavior**: Extend ad display or show secondary content
- **User Feedback**: Clear indication that analysis is continuing
- **Fallback**: Transition to minimal loading state if necessary

## Integration with Existing Code Structure

### 1. SwipeResults Component Modifications

#### Current Structure Analysis
The existing swipe_results.tsx component follows this pattern:
- Uses `useUserGenreProfileQuery` for data fetching
- Implements conditional rendering based on loading/error/success states
- Maintains consistent visual design with LinearGradient backgrounds
- Provides navigation back to previous screen

#### Integration Approach
**Minimal Code Changes Strategy:**
- Wrap existing loading state logic with ad display component
- Maintain all existing error handling and navigation patterns
- Preserve visual design consistency
- Add ad-specific state management alongside existing query state

### 2. State Management Integration

#### Zustand Store Pattern Consistency
Following the project's established Zustand pattern, create focused store for ad functionality:

```typescript
interface AdDisplayStore {
  // Ad loading states
  isInitialized: boolean;
  isLoading: boolean;
  isDisplaying: boolean;
  error: string | null;

  // Video progress states
  currentTime: number;
  duration: number;
  progress: number;

  // Timing control
  displayStartTime: number;
  minimumDisplayCompleted: boolean;
  canProceedToContent: boolean;

  // Actions
  initializeAd: () => Promise<void>;
  startAdDisplay: () => void;
  updateProgress: (currentTime: number, duration: number) => void;
  handleAdCompletion: () => void;
  resetAdState: () => void;
}
```

#### Query Integration Pattern
Maintain compatibility with existing TanStack React Query patterns while adding ad display coordination:

```typescript
const useSwipeResultsWithAds = (userId: string) => {
  const queryResult = useUserGenreProfileQuery(userId);
  const adState = useAdDisplayStore();

  return {
    ...queryResult,
    shouldShowAd: queryResult.isLoading || adState.isDisplaying,
    shouldShowContent: !queryResult.isLoading && !adState.isDisplaying && adState.minimumDisplayCompleted,
    adProgress: adState.progress
  };
};
```

### 3. UI Component Architecture

#### Component Hierarchy
```
SwipeResults
   AdDisplayWrapper (new)
      NativeVideoAdView (new)
         VideoProgressBar (new)
         AdInteractionOverlay (new)
      LoadingFallback (enhanced)
   ExistingResultsContent (unchanged)
```

#### Design System Integration
- **Colors**: Use existing `colors.accent.techno` and gradient patterns
- **Typography**: Maintain SpaceGrotesk font family for any ad-related text
- **Spacing**: Follow existing 24px horizontal padding and consistent margins
- **Animation**: Integrate with existing LinearGradient and StatusBar components

## Security and Privacy Considerations

### 1. User Privacy Protection

#### Data Collection Compliance
- **GDPR Compliance**: Ensure proper consent mechanisms for EU users
- **CCPA Compliance**: Implement California privacy rights protection
- **Child Safety**: Configure AdMob for COPPA compliance if applicable
- **Tracking Transparency**: iOS 14.5+ App Tracking Transparency integration

#### Implementation Requirements
```typescript
// Privacy configuration
const adConfig = {
  requestNonPersonalizedAdsOnly: !userHasConsented,
  tagForChildDirectedTreatment: false,
  tagForUnderAgeOfConsent: false,
  maxAdContentRating: 'MA', // Mature audiences
};
```

### 2. Content Safety

#### Ad Content Filtering
- **Content Rating**: Set maximum ad content rating appropriate for music festival app
- **Category Blocking**: Block inappropriate ad categories through AdMob console
- **Manual Review**: Enable manual review for sensitive ad content
- **Reporting**: Implement user reporting for inappropriate ads

#### Implementation Safeguards
- Use test ad units during development to prevent accidental revenue loss
- Implement proper ad loading timeouts to prevent indefinite waiting
- Validate ad content before display when possible
- Provide clear user controls for ad interaction

### 3. Performance and Resource Management

#### Memory Management
- **Ad Caching**: Limit cached ad quantity to prevent memory issues
- **Resource Cleanup**: Properly destroy ad objects when no longer needed
- **Video Memory**: Monitor video content memory usage on lower-end devices
- **Garbage Collection**: Implement proper cleanup in component unmount

#### Network Usage Optimization
- **Prefetching**: Load ads during app idle time to reduce loading delay
- **Compression**: Use appropriate video quality settings for mobile networks
- **Fallback**: Implement lightweight fallbacks for poor network conditions
- **Caching Strategy**: Cache ads locally when possible to reduce data usage

## Testing Strategy

### 1. Development Testing

#### Test Ad Units
Use Google-provided test ad unit IDs during development:
```typescript
const TEST_AD_UNITS = {
  NATIVE_ADVANCED_VIDEO: 'ca-app-pub-3940256099942544/2247696110',
  NATIVE_ADVANCED_IMAGE: 'ca-app-pub-3940256099942544/1044960115'
};
```

#### Testing Scenarios
- **Ad Loading Success**: Verify smooth ad loading and display
- **Ad Loading Failure**: Test fallback mechanisms work correctly
- **Video Playback**: Ensure video plays correctly across devices
- **Progress Tracking**: Verify progress bar accuracy and timing
- **State Transitions**: Test transitions between ad and content states
- **Device Compatibility**: Test across different screen sizes and OS versions

### 2. Integration Testing

#### API Coordination Testing
- **Fast API Response**: API completes before minimum ad display time
- **Slow API Response**: API takes longer than ad duration
- **API Failure**: Error handling while ad is displaying
- **Network Issues**: Poor connectivity affecting both ad and API

#### User Interaction Testing
- **Background/Foreground**: App state changes during ad display
- **Navigation**: User attempts to navigate away during ad
- **Device Rotation**: Screen orientation changes during video playback
- **Volume Changes**: Device volume/mute affects ad audio

### 3. Performance Testing

#### Metrics to Monitor
- **Ad Loading Time**: Time from request to display
- **Memory Usage**: Peak memory during video ad playback
- **Battery Impact**: Power consumption during extended ad display
- **Network Usage**: Data consumption for video ad content
- **Frame Rate**: UI smoothness during ad display and transitions

#### Testing Tools
- **React Native Performance Monitor**: Track component render performance
- **Expo Application Services**: Monitor app performance metrics
- **Device Testing**: Real device testing across iOS and Android
- **Network Simulation**: Test various network conditions

## Monitoring and Analytics

### 1. Ad Performance Metrics

#### Key Performance Indicators
- **Ad Request Success Rate**: Percentage of successful ad requests
- **Ad Display Completion Rate**: Percentage of ads viewed to completion
- **User Engagement Rate**: Click-through rates and interaction metrics
- **Revenue per User**: Average revenue generated per user session
- **Ad Loading Time**: Average time from request to display

#### Implementation Tracking
```typescript
const trackAdMetrics = {
  adRequested: () => analytics.track('ad_requested'),
  adLoaded: (loadTime: number) => analytics.track('ad_loaded', { loadTime }),
  adDisplayed: () => analytics.track('ad_displayed'),
  adCompleted: (duration: number) => analytics.track('ad_completed', { duration }),
  adFailed: (error: string) => analytics.track('ad_failed', { error })
};
```

### 2. User Experience Analytics

#### User Behavior Tracking
- **Time to Content**: Total time from screen load to content display
- **Ad Interaction**: User interactions with ad content
- **Skip Attempts**: Attempts to skip or navigate away during ad
- **Completion Rate**: Percentage of users who view full content after ad

#### User Feedback Collection
- **Satisfaction Surveys**: Optional feedback on ad experience
- **App Store Reviews**: Monitor reviews for ad-related feedback
- **Support Tickets**: Track ad-related user support requests
- **Usage Patterns**: Analyze user behavior changes after ad implementation

### 3. Technical Monitoring

#### Error Tracking and Logging
```typescript
const logAdError = (error: AdError) => {
  console.error('Ad Error:', error);
  crashlytics.recordError(error);
  analytics.track('ad_error', {
    errorCode: error.code,
    errorMessage: error.message,
    adUnitId: error.adUnitId,
    timestamp: Date.now()
  });
};
```

#### Performance Monitoring
- **App Performance**: Monitor app responsiveness during ad display
- **Memory Leaks**: Track memory usage patterns over time
- **Crash Reports**: Monitor ad-related app crashes
- **Network Failures**: Track network-related ad loading failures

## Deployment and Rollout Strategy

### 1. Phased Rollout Approach

#### Phase 1: Development and Testing (Weeks 1-2)
- **Setup**: Configure AdMob account and test ad units
- **Implementation**: Develop core ad display functionality
- **Testing**: Comprehensive testing with test ads
- **Integration**: Ensure seamless integration with existing codebase

#### Phase 2: Staging and QA (Week 3)
- **Staging Environment**: Deploy to staging with production-like ad units
- **QA Testing**: Full quality assurance testing across devices
- **Performance Testing**: Load testing and performance validation
- **User Acceptance Testing**: Internal team validation

#### Phase 3: Limited Production Release (Week 4)
- **Soft Launch**: Release to limited user base (10-20% of users)
- **Monitoring**: Close monitoring of ad performance and user experience
- **Feedback Collection**: Gather user feedback and technical metrics
- **Issue Resolution**: Address any issues discovered in limited release

#### Phase 4: Full Production Rollout (Week 5)
- **Gradual Expansion**: Increase user base exposure gradually
- **Full Monitoring**: Comprehensive monitoring of all metrics
- **Optimization**: Fine-tune ad settings based on performance data
- **Documentation**: Complete documentation and handover

### 2. Rollback Strategy

#### Rollback Triggers
- **Ad Loading Failure Rate > 20%**: High ad loading failure rate
- **App Crash Rate Increase > 5%**: Significant increase in app crashes
- **User Satisfaction Drop**: Negative user feedback or reviews
- **Revenue Below Expectations**: Ad revenue significantly below projections

#### Rollback Implementation
```typescript
const adFeatureFlag = {
  enabled: useFeatureFlag('native_video_ads'),
  fallback: () => renderOriginalLoadingState()
};

const shouldShowAd = () => {
  return adFeatureFlag.enabled &&
         !isHighErrorRate() &&
         !isUserOptedOut();
};
```

### 3. Success Criteria and KPIs

#### Technical Success Metrics
- **Ad Loading Success Rate**: > 95%
- **App Performance Impact**: < 5% increase in load time
- **Memory Usage Increase**: < 10% over baseline
- **Crash Rate Impact**: No significant increase in crashes

#### Business Success Metrics
- **Revenue Generation**: Meet projected ad revenue targets
- **User Retention**: No significant decrease in user retention
- **User Satisfaction**: Maintain app store ratings above 4.0
- **Engagement**: No decrease in core app feature usage

## Future Enhancements and Considerations

### 1. Advanced Ad Features

#### Personalized Ad Targeting
- **Music Preference Integration**: Use user's music taste data for targeted ads
- **Location-Based Targeting**: Leverage location data for event-related ads
- **Behavioral Targeting**: Use app usage patterns for relevant ad selection
- **A/B Testing**: Test different ad formats and targeting strategies

#### Enhanced User Control
- **Ad Preferences**: Allow users to set ad preferences
- **Skip Options**: Implement skip functionality after minimum view time
- **Frequency Capping**: Limit ad frequency per user session
- **Premium Ad-Free Option**: Provide subscription option to remove ads

### 2. Technical Optimizations

#### Performance Improvements
- **Predictive Loading**: Preload ads based on user navigation patterns
- **Adaptive Quality**: Adjust video quality based on network conditions
- **Background Processing**: Load ads during app background time
- **Caching Strategies**: Implement intelligent ad caching mechanisms

#### Advanced Analytics
- **Machine Learning**: Use ML to optimize ad display timing
- **User Segmentation**: Segment users for different ad strategies
- **Predictive Analytics**: Predict user behavior for better ad placement
- **Real-time Optimization**: Dynamically adjust ad parameters

### 3. Monetization Strategy Evolution

#### Multi-Format Ad Integration
- **Banner Ads**: Add banner ads to other screens
- **Interstitial Ads**: Implement full-screen ads at natural break points
- **Rewarded Ads**: Offer rewards for watching ads (premium features)
- **Sponsored Content**: Integrate sponsored artist or event content

#### Revenue Optimization
- **Header Bidding**: Implement header bidding for higher ad revenues
- **Direct Sales**: Enable direct ad sales for festival sponsors
- **Cross-Promotion**: Promote other music/festival-related apps
- **Partnership Ads**: Strategic partnerships with music industry brands

## Conclusion

This Software Design Document provides a comprehensive technical foundation for integrating Google AdMob native video advertisements into the ADE Swipe Festival App. The proposed solution maintains the existing user experience while adding a monetization layer that aligns with the app's design principles and user flow.

**Key Implementation Benefits:**
- **Non-Intrusive**: Ads replace existing loading time without adding delay
- **Revenue Generation**: Monetize user engagement during natural wait periods
- **Scalable Architecture**: Foundation for future ad format expansion
- **Performance Optimized**: Minimal impact on app performance and user experience

**Risk Mitigation:**
- **Comprehensive Fallbacks**: Multiple fallback mechanisms ensure app functionality
- **Gradual Rollout**: Phased deployment minimizes risk of user experience disruption
- **Performance Monitoring**: Continuous monitoring ensures optimal performance
- **User Control**: Future enhancements provide user control over ad experience

The implementation requires careful coordination between ad display timing, existing API loading states, and user experience optimization. Success depends on thorough testing, performance monitoring, and gradual rollout with continuous optimization based on user feedback and technical metrics.

This document serves as the technical blueprint for development teams to implement native video advertisements while maintaining the high-quality user experience expected from the ADE Swipe Festival App.