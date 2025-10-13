import { View, Text, Dimensions, ImageBackground, ActivityIndicator, TouchableOpacity, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useFeedQuery, useArtistFeedbackMutation } from '@/api/hooks';
import { FeedItem } from '@/utils/types';
import { SwipeDeck, SwipeDeckRef } from '@/components/swipe/SwipeDeck';
import { GlassCard } from '@/components/ui/GlassCard';
import { Waveform } from '@/components/ui/Waveform';
import { Tag } from '@/components/ui/Tag';
import { colors } from '@/theme/tokens';
import { NowPlayingPill } from '@/components/ui/NowPlayingPill';
import { AudioPlayer } from '@/components/media/AudioPlayer';
import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { usePersonalizedFilter } from '@/hooks/usePersonalizedFilter';
import { useSwipeData } from '@/hooks/useSwipeData';
import RecommendedFilterIntroScreenContent from '../screens/RecommendedFilterIntroScreenContent';
import { useFilterStore } from '@/state/useFilterStore';

const { width, height } = Dimensions.get('window');

export default function SwipeScreen() {
  console.log('🔄 SwipeScreen RENDERED at:', new Date().toISOString());

  const [swipeThreshold, setSwipeThreshold] = useState(60);
  const [swipeCount, setSwipeCount] = useState(0);
  const { data, isLoading, error, isFetching, refetch } = useFeedQuery({ take: 10, skip: 0 });
  const [allItems, setAllItems] = useState<(FeedItem & { key: string })[]>([]);
  const { mutate: submitArtistFeedback } = useArtistFeedbackMutation();
  
  // Animation values for pulsating effect
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.8)).current;

  const { hasSwipedBefore, totalSwipeCount, incrementSwipeCount, isLoading: swipeDataLoading } = useSwipeData();
  const { setPersonalizedEvents } = useFilterStore();
  const swipeDeckRef = useRef<SwipeDeckRef>(null);

  const [showThresholdInfo, setShowThresholdInfo] = useState(false);
  const [isFeedExhausted, setIsFeedExhausted] = useState(false);

  useEffect(() => {
    setSwipeCount(totalSwipeCount);
  }, [totalSwipeCount]);

  useEffect(() => {
    if (isFeedExhausted && !showThresholdInfo) {
      setShowThresholdInfo(true);
    }
  }, [isFeedExhausted, showThresholdInfo]);

  // Show threshold info when exactly at threshold
  useEffect(() => {
    if (swipeCount === swipeThreshold) {
      setShowThresholdInfo(true);
    }
  }, [swipeCount, swipeThreshold]);

  // Update allItems when new data arrives
  useEffect(() => {
    console.log('UPDATED swipe.tsx');
    if (data && !isFetching) {
      const newItems = data.map((f: FeedItem, i: number) => ({ ...f, key: `${f.track.id}-${Date.now()}-${i}` }));
      /* if (newItems.length < swipeThreshold && newItems.length > 0) {
        console.log(`Feed returned only ${newItems.length} items, adjusting swipe threshold accordingly`);
        setSwipeThreshold(newItems.length);
      } */
      setAllItems(newItems); 
    }
  }, [data, isFetching]);

  // Pulsating animation effect
  useEffect(() => {
    if (swipeCount >= swipeThreshold) {
      const createPulseAnimation = () => {
        return Animated.loop(
          Animated.parallel([
            Animated.sequence([
              Animated.timing(pulseAnim, {
                toValue: 1.1,
                duration: 1000,
                useNativeDriver: true,
              }),
              Animated.timing(pulseAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.timing(glowAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
              }),
              Animated.timing(glowAnim, {
                toValue: 0.8,
                duration: 1000,
                useNativeDriver: true,
              }),
            ]),
          ])
        );
      };

      const animation = createPulseAnimation();
      animation.start();

      return () => {
        animation.stop();
      };
    }
  }, [swipeCount, pulseAnim, glowAnim]);

  const items = allItems;
  
  console.log('########################################################');
  console.log('items', items);
  console.log('########################################################');

  const handleLike = useCallback((item: any) => {
    console.log('❤️ About to call submitArtistFeedback');
    console.log('Liked item:', item.track.title);
    submitArtistFeedback({
      artistId: item.artist.id,
      action: 'LIKE',
      source: 'swipe'
    });
    setSwipeCount(prev => prev + 1);
    incrementSwipeCount(); // Track that user has swiped
    console.log('✅ submitArtistFeedback called');
  }, [submitArtistFeedback, incrementSwipeCount]);

  const handleSkip = useCallback((item: any) => {
    console.log('Skipped item:', item.track.title);
    submitArtistFeedback({
      artistId: item.artist.id,
      action: 'DISLIKE',
      //source: 'swipe'
    });
    setSwipeCount(prev => prev + 1);
    incrementSwipeCount(); // Track that user has swiped
  }, [submitArtistFeedback, incrementSwipeCount]);

  const renderCard = useCallback((item: any, isActive: boolean) => {
    console.log('isActive: ' + isActive + ' for item: ' + item.track.title);
    if (!item.artist) {
      return (
        <View></View>
      )
    }

    return (
      <View>
        
        <GlassCard 
          style={{ height: height * 0.65, width: width - 32 }}
          accentColor={colors.accent.techno}
        >
          {/* Artist & Track */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ 
              color: 'white', 
              fontSize: 28, 
              fontFamily: 'SpaceGrotesk_700Bold',
              marginBottom: 4
            }}>
              {item.artist.name}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderRadius: 16,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  marginRight: 6,
                  marginBottom: 6,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    color: 'white',
                    fontSize: 14,
                    fontFamily: 'Inter_600SemiBold',
                    letterSpacing: 0.2,
                  }}
                >
                  {item.artist.genre_str}
                </Text>
              </View>
              { item.artist.facets?.slice(0,2).map((f: any) => {
                return (
                  <View
                    key={f.facet.id}
                    style={{
                      alignSelf: 'flex-start',
                      backgroundColor: colors.accent.techno,
                      borderRadius: 16,
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                      marginRight: 6,
                      marginBottom: 6,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      style={{
                        color: 'white',
                        fontSize: 14,
                        fontFamily: 'Inter_600SemiBold',
                        letterSpacing: 0.2,
                      }}
                    >
                      {f.facet.label}
                    </Text>
                  </View>
                );
              }) }
            </View>
          </View>

          {/* Audio Player Widget */}
          <View style={{ 
            flex: 1, 
            backgroundColor: 'rgba(255,255,255,0.08)', 
            borderRadius: 20,
            marginBottom: 20,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
            overflow: 'hidden'
          }}>
            {isActive && (
              <AudioPlayer
                track={item.track}
                artist={item.artist}
                autoPlay={isActive}
                lazyLoad={true}
                isVisible={isActive}
                useYouTubeFallback={false}
                onReady={() => console.log('Audio ready for:', item.track.title)}
                onEnd={() => console.log('Audio ended for:', item.track.title)}
              />
            )}
          </View>

        </GlassCard>
      </View>
    );
  }, []);

  const handleLoadMore = useCallback(async () => {
    console.log('Loading more feed items...');
    try {
      await refetch();
    } catch (error) {
      console.error('Failed to load more items:', error);
    }
  }, [refetch]);

  const handleGetResults = useCallback(() => {
    console.log('Getting recommendations based on', swipeCount, 'swipes');

    // Provide haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Hide threshold info screen
    setShowThresholdInfo(false);

    // Navigate to swipe results page
    // The results page will fetch the UserGenreProfile data
    router.push('/screens/swipe_results');
  }, [swipeCount]);

  const handleContinueSwiping = useCallback(() => {
    // Provide haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Hide threshold info screen and continue swiping
    setShowThresholdInfo(false);
  }, []);

  // Handlers for intro screen
  const handleIntroStartSwiping = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Mark that user has started swiping, this will hide the intro and show swipe interface
    incrementSwipeCount();
  }, [incrementSwipeCount]);

  const handleIntroLater = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Enable personalized events and mark user as having swiped
    setPersonalizedEvents(true);
    incrementSwipeCount();
    router.back();
  }, [setPersonalizedEvents, incrementSwipeCount]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />

      {!swipeDataLoading && hasSwipedBefore === false ? (
        /* Show intro content when user hasn't swiped before */
        <RecommendedFilterIntroScreenContent
          handleStartSwiping={handleIntroStartSwiping}
          handleLater={handleIntroLater}
        />
      ) : (
        /* Show normal swipe interface when user has swiped before */
        <>
          {/* Header */}
          <View style={{ paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flex: 1 }} />
          <Text style={{
            color: 'white',
            fontSize: 32,
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center'
          }}>
            Swipe
          </Text>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            {swipeCount >= swipeThreshold && (
              <Animated.View
                style={{
                  transform: [{ scale: pulseAnim }],
                  opacity: glowAnim,
                  shadowColor: colors.accent.gradient[0],
                  shadowOffset: {
                    width: 0,
                    height: 0,
                  },
                  shadowOpacity: 0.8,
                  shadowRadius: 20,
                  elevation: 15
                }}
              >
                <TouchableOpacity onPress={handleGetResults}>
                  {/* Glass button with gradient shadow/glow */}
                  <View
                    style={{
                      borderRadius: 20,
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      backdropFilter: 'blur(20px)',
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                      paddingVertical: 8,
                      paddingHorizontal: 16,
                      alignItems: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Subtle inner glass highlight */}
                    <LinearGradient
                      colors={[
                        colors.accent.gradient[0],
                        colors.accent.gradient[0],
                        'transparent'
                      ]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                      }}
                    />
                    <Text
                      style={{
                        color: 'white',
                        fontSize: 14,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        textAlign: 'center',
                        textShadowColor: 'rgba(0, 0, 0, 0.4)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 3,
                      }}
                    >
                      {'Get\nResults'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>
        </View>
        <Text style={{
          color: 'rgba(255,255,255,0.6)',
          fontSize: 16,
          fontFamily: 'Inter_400Regular',
          textAlign: 'center'
        }}>
          Discover your sound
        </Text>
      </View>

            {/* Progress bar */}
            {allItems.length > 0 && (
              <View style={{ width: '100%', paddingHorizontal: 24, marginBottom: 16 }}>
                <View style={{ height: 8, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 8, overflow: 'hidden' }}>
                  <View
                    style={{
                      width: `${Math.min((swipeCount / swipeThreshold) * 100, 100)}%`,
                      height: '100%',
                      backgroundColor: colors.accent.techno,
                      borderRadius: 8,
                    }}
                  />
                </View>
                {swipeCount > swipeThreshold && allItems.length > 0 && (
                  <Text style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: 13,
                    fontFamily: 'Inter_400Regular',
                    textAlign: 'right',
                    marginTop: 4
                  }}>
                    {swipeCount} swipes
                  </Text>
                )}
                {swipeCount <= swipeThreshold && (
                  <Text style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: 13,
                    fontFamily: 'Inter_400Regular',
                    textAlign: 'right',
                    marginTop: 4
                  }}>
                    {swipeCount} / {swipeThreshold} swipes
                  </Text>
                )}
              </View>
            )}

      {/* Cards or Threshold Info */}
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        {showThresholdInfo ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <View
              style={{
                width: '100%',
                maxWidth: 340,
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: 24,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.2)',
                paddingVertical: 40,
                paddingHorizontal: 28,
                shadowColor: '#000',
                shadowOffset: {
                  width: 0,
                  height: 10,
                },
                shadowOpacity: 0.3,
                shadowRadius: 20,
                elevation: 20,
              }}
            >
              <View style={{ alignItems: 'center', marginBottom: 32 }}>
                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 28,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  textAlign: 'center',
                  marginBottom: 16,
                  textShadowColor: 'rgba(0, 0, 0, 0.3)',
                  textShadowOffset: { width: 0, height: 2 },
                  textShadowRadius: 4,
                }}>
                  🎯 Ready for Results?
                </Text>

                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 17,
                  fontFamily: 'Inter_500Medium',
                  textAlign: 'center',
                  lineHeight: 26,
                  opacity: 0.9,
                  textShadowColor: 'rgba(0, 0, 0, 0.2)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2,
                }}>
                  {!isFeedExhausted && `You've swiped on ${swipeCount} tracks! Get your personalized event recommendations now, or keep swiping for even more precise results.`}
                  {isFeedExhausted && `You've swiped on ${swipeCount} tracks! Get your personalized event recommendations now.`}
                </Text>
              </View>

              <View style={{ gap: 16 }}>
                <TouchableOpacity
                  onPress={handleGetResults}
                  style={{
                    backgroundColor: colors.accent.techno,
                    paddingVertical: 18,
                    paddingHorizontal: 28,
                    borderRadius: 20,
                    alignItems: 'center',
                    shadowColor: colors.accent.techno,
                    shadowOffset: {
                      width: 0,
                      height: 6,
                    },
                    shadowOpacity: 0.4,
                    shadowRadius: 8,
                    elevation: 10,
                  }}
                >
                  <Text style={{
                    color: '#FFFFFF',
                    fontSize: 18,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    textShadowColor: 'rgba(0, 0, 0, 0.2)',
                    textShadowOffset: { width: 0, height: 1 },
                    textShadowRadius: 2,
                  }}>
                    🎉 Get My Results
                  </Text>
                </TouchableOpacity>

                {!isFeedExhausted && (
                  <TouchableOpacity
                    onPress={handleContinueSwiping}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      paddingVertical: 18,
                      paddingHorizontal: 28,
                      borderRadius: 20,
                      alignItems: 'center',
                      borderWidth: 2,
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                      shadowColor: '#000',
                      shadowOffset: {
                        width: 0,
                        height: 4,
                      },
                      shadowOpacity: 0.2,
                      shadowRadius: 6,
                      elevation: 8,
                    }}
                  >
                    <Text style={{
                      color: '#FFFFFF',
                      fontSize: 18,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      textShadowColor: 'rgba(0, 0, 0, 0.3)',
                      textShadowOffset: { width: 0, height: 1 },
                      textShadowRadius: 2,
                    }}>
                      🔄 Keep Swiping for Better Results
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        ) : isLoading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="large" color={colors.accent.techno} />
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              marginTop: 16
            }}>
              Loading feed…
            </Text>
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              marginBottom: 8
            }}>
              Failed to load feed
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.5)',
              fontSize: 14,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center'
            }}>
              Please check your connection and try again
            </Text>
          </View>
        ) : items.length > 0 ? (
          <SwipeDeck
            ref={swipeDeckRef}
            items={items}
            onLike={handleLike}
            onSkip={handleSkip}
            onLoadMore={handleLoadMore}
            onFeedExhausted={() => setIsFeedExhausted(true)}
            renderCard={renderCard}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center'
            }}>
              No further artists available
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.5)',
              fontSize: 14,
              fontFamily: 'Inter_400Regular',
              textAlign: 'center',
              marginTop: 8
            }}>
              Check back later for new music
            </Text>
          </View>
        )}
      </View>

      <StatusBar style="light" />
      { !showThresholdInfo ? (
        <NowPlayingPill
          onTriggerLike={() => swipeDeckRef.current?.triggerLike()}
          onTriggerSkip={() => swipeDeckRef.current?.triggerSkip()}
        />
      ) : null}
      </>
      )}
    </View>
  );
}

