import { View, Text, ScrollView, TouchableOpacity, TextInput, FlatList, ActivityIndicator, Keyboard, TouchableWithoutFeedback, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useMemo, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { colors } from '@/theme/tokens';
import { formatDate } from '@/utils/format';
import { useEventsSearchQuery, useAllEventsQuery, useLikeEventMutation, useGenresQuery, useVibesQuery } from '@/api/hooks';
import { Event } from '@/utils/types';
import { LikeBurst } from '@/components/ui/LikeBurst';
import { useLikesStore } from '@/state/useLikesStore';
import { useFilterStore } from '@/state/useFilterStore';
import { useLocationStore } from '@/state/useLocationStore';
import { LikesService } from '@/services/likesService';
import { EventCard } from '../components/eventcard';
import { usePersonalizedFilter } from '@/hooks/usePersonalizedFilter';
import { GenreVibeModal } from 'components/ui/GenreVibeModal';
import { useSwipeData } from '@/hooks/useSwipeData';

type FilterItem = { id: string; label: string; disabled?: boolean };


export default function DiscoverScreen() {
  const [showGenreModal, setShowGenreModal] = useState(false);
  const [showVibeModal, setShowVibeModal] = useState(false);
  const [showLikeAnimation, setShowLikeAnimation] = useState<Record<string, boolean>>({});
  const [displayedEvents, setDisplayedEvents] = useState<Event[]>([]);
  const [currentSkip, setCurrentSkip] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [tempSelectedGenres, setTempSelectedGenres] = useState<string[]>([]);
  const [tempSelectedVibes, setTempSelectedVibes] = useState<string[]>([]);

  const { hasSwipedBefore } = useSwipeData();

  // Use shared filter store
  const {
    searchQuery,
    selectedGenres,
    selectedVibes,
    distanceFilter,
    sortBy,
    eventUpdates,
    setSearchQuery,
    setSelectedGenres,
    setSelectedVibes,
    setDistanceFilter,
    setSortBy,
  } = useFilterStore();

  // Sync temp states with filter store when modals open
  useEffect(() => {
    if (showGenreModal) {
      setTempSelectedGenres(selectedGenres);
    }
  }, [showGenreModal, selectedGenres]);

  useEffect(() => {
    if (showVibeModal) {
      setTempSelectedVibes(selectedVibes);
    }
  }, [showVibeModal, selectedVibes]);

  const queryClient = useQueryClient();

  const { personalizedEvents, setPersonalizedEvents, setDisplayedEvents: setSharedDisplayedEvents } = useFilterStore();


  // Get likes store state
  const { toggleLike, hasClash } = useLikesStore();

  // Get location store state
  const { isInitialized: isLocationInitialized, currentLocation, isUpdating } = useLocationStore();

  // Get like mutation
  const likeEventMutation = useLikeEventMutation();

  // Handle like button press
  const handleLikePress = async (event: Event) => {
    try {
      // Toggle the like state locally first
      const isNowLiked = toggleLike(event);
      
      // Provide haptic feedback
      if (isNowLiked) {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        // Show like burst animation if the event was liked (not unliked)
        setShowLikeAnimation(prev => ({ ...prev, [event.id]: true }));
        
        // Hide animation after a short delay
        setTimeout(() => {
          setShowLikeAnimation(prev => ({ ...prev, [event.id]: false }));
        }, 1000);
      } else {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      
      // Make API call and reload data on success
      await likeEventMutation.mutateAsync({ 
        eventId: event.id, 
        like: isNowLiked 
      });
      
      console.log(`Event ${event.name} ${isNowLiked ? 'liked' : 'unliked'} - data reloaded`);
    } catch (error) {
      console.error('Error handling like press:', error);
      // Revert the local like state if API call failed
      toggleLike(event);
    }
  };

  const handlePersonalizedButtonPress = async (enabled: boolean) => {
    if (enabled) {
      // Check if intro has been shown
      if (!hasSwipedBefore) {
        // Navigate to intro screen first
        router.push('/screens/RecommendedFilterIntroScreen');
        return;
      }
    }

    setPersonalizedEvents(enabled);
  }

  const handleLoadMore = () => {
    if (!searchData?.hasMore) return;
    setIsLoadingMore(true);
    setCurrentSkip(currentSkip + 3);
  };

  // Handle refresh - invalidate all event queries and reload
  const handleRefresh = async () => {
    try {
      // Haptic feedback
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      setIsRefreshing(true);

      /* // Reset all filters to default
      setSearchQuery('');
      setSelectedGenres([]);
      setSelectedVibes([]);
      setDistanceFilter(null);
      setSortBy('likes');
      setPersonalizedEvents(false);

      // Reset pagination
      setCurrentSkip(0); */

      // Invalidate all event-related queries
      // React Query will automatically refetch with the new queryParams after re-render
      await queryClient.invalidateQueries({ queryKey: ['events'] });

      console.log('✅ Events refreshed successfully');
    } catch (error) {
      console.error('❌ Error refreshing events:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // API queries
  const { data: genresData } = useGenresQuery();
  const { data: vibesData } = useVibesQuery();

  const queryParams = {
    q: personalizedEvents ? undefined : (searchQuery || undefined),
    genres: personalizedEvents ? undefined : (selectedGenres.length > 0 ? selectedGenres : undefined),
    vibes: personalizedEvents ? undefined : (selectedVibes.length > 0 ? selectedVibes : undefined),
    take: 3,
    skip: currentSkip,
    sortBy: sortBy,
    personalized: personalizedEvents,
    eta: distanceFilter || undefined,
  };

  const { data: searchData, isLoading, error, refetch } = useEventsSearchQuery(queryParams);

  const events = searchData?.events || [];

  // Memoize events by their IDs to prevent unnecessary re-renders
  const memoizedEvents = useMemo(() => events, [events.map(e => e.id).join(',')]);

  // Merge displayed events with store updates (for like changes from other screens)
  const displayedEventsWithUpdates = useMemo(() => {
    return displayedEvents.map(event => ({
      ...event,
      ...eventUpdates[event.id], // Apply any updates from store (e.g., likes)
    }));
  }, [displayedEvents, eventUpdates]);

  // Update displayed events when new data arrives
  useEffect(() => {
    if (memoizedEvents.length > 0) {
      if (currentSkip === 0) {
        // First load or filter change - replace events
        setDisplayedEvents(memoizedEvents);
        setSharedDisplayedEvents(memoizedEvents);
      } else {
        // Load more - append events with deduplication
        setDisplayedEvents(prev => {
          // Create a Set of existing event IDs for efficient lookup
          const existingIds = new Set(prev.map(e => e.id));
          // Filter out events that already exist
          const newUniqueEvents = memoizedEvents.filter(e => !existingIds.has(e.id));
          const newEvents = [...prev, ...newUniqueEvents];
          setSharedDisplayedEvents(newEvents);
          return newEvents;
        });
      }
      setIsLoadingMore(false);
    } else if (currentSkip === 0) {
      // Clear displayed events if no data and it's a fresh query
      setDisplayedEvents([]);
      setSharedDisplayedEvents([]);
    }
  }, [memoizedEvents, currentSkip]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentSkip(0);
    setDisplayedEvents([]);
    setSharedDisplayedEvents([]);
  }, [searchQuery, selectedGenres, selectedVibes, distanceFilter, sortBy, personalizedEvents]);

  // Update displayed events when data changes (without triggering additional requests)
  useEffect(() => {
    if (!isLoading && events.length > 0 && currentSkip === 0) {
      setDisplayedEvents(events);
      setSharedDisplayedEvents(events);
    } else if (!isLoading && events.length === 0 && currentSkip === 0) {
      setDisplayedEvents([]);
      setSharedDisplayedEvents([]);
    }
  }, [isLoading, events, currentSkip]);

  const availableGenres = useMemo(() => {
    return (genresData ?? []).map(g => ({
      id: g.id,
      label: g.label,
      disabled: !(searchData?.availableGenres || []).includes(g.id),
    }));
  }, [genresData, searchData]);

  const availableVibes = useMemo(() => {
    return (vibesData ?? []).map(v => ({
      id: v.id,
      label: v.label,
      disabled: !(searchData?.availableVibes || []).includes(v.id),
    }));
  }, [vibesData, searchData]);

  // Check if location-based filters should be disabled
  const isLocationAvailable = isLocationInitialized;

  const FilterButton = ({ title, active, disabled, onPress, icon, bgColorGradient }: { title: string; active?: boolean; disabled?: boolean; onPress: () => void; icon?: string; bgColorGradient?: readonly string[] }) => {
    const buttonContent = (
      <>
        {icon && <Ionicons name={icon as any} size={16} color={active ? 'white' : 'rgba(255,255,255,0.7)'} style={{ marginRight: 6 }} />}
        <Text style={{
          color: active ? 'white' : 'rgba(255,255,255,0.7)',
          fontSize: 14,
          fontFamily: 'Inter_400Regular',
        }}>
          {title}
        </Text>
      </>
    );

    if (bgColorGradient) {
      return (
        <TouchableOpacity onPress={onPress} disabled={disabled} style={{ marginRight: 8, opacity: disabled ? 0.5 : 1 }}>
          <LinearGradient
            colors={active ? bgColorGradient as [string, string, ...string[]] : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            {buttonContent}
          </LinearGradient>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        style={{
          opacity: disabled ? 0.5 : 1, 
          backgroundColor: active ? colors.accent.techno : 'rgba(255,255,255,0.1)',
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderRadius: 20,
          marginRight: 8,
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: active ? colors.accent.techno : 'rgba(255,255,255,0.2)',
        }}
      >
        {buttonContent}
      </TouchableOpacity>
    );
  };





  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />

        {/* Header */}
        <View style={{ paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20 }}>
          <Text style={{
            color: 'white',
            fontSize: 32,
            fontFamily: 'SpaceGrotesk_700Bold',
            textAlign: 'center',
            marginBottom: 8
          }}>
            Discover
          </Text>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }} keyboardShouldPersistTaps="handled">
        {/* Filters */}
        <View style={{ paddingHorizontal: 24, marginBottom: 20 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            <FilterButton
              title="Personalized events"
              active={personalizedEvents}
              onPress={() => handlePersonalizedButtonPress(!personalizedEvents)}
              icon="person"
              bgColorGradient={colors.accent.gradient}
            />
            <FilterButton
              title={`Genre${selectedGenres.length > 0 ? ` (${selectedGenres.length})` : ''}`}
              active={selectedGenres.length > 0}
              onPress={() => setShowGenreModal(true)}
              disabled={personalizedEvents}
              icon="musical-notes"
            />
            <FilterButton
              title={`Vibe${selectedVibes.length > 0 ? ` (${selectedVibes.length})` : ''}`}
              active={selectedVibes.length > 0}
              onPress={() => setShowVibeModal(true)}
              disabled={personalizedEvents}
              icon="flash"
            />
            {/* <FilterButton
              title="15 min"
              active={distanceFilter === '15'}
              onPress={() => setDistanceFilter(distanceFilter === '15' ? null : '15')}
              icon="walk"
              disabled={!isLocationAvailable}
            />
            <FilterButton
              title="30 min"
              active={distanceFilter === '30'}
              onPress={() => setDistanceFilter(distanceFilter === '30' ? null : '30')}
              icon="walk"
              disabled={!isLocationAvailable}
            /> */}
          </ScrollView>
        </View>

        {/* Search & Refresh */}
        <View style={{ paddingHorizontal: 24, marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(255,255,255,0.1)',
            borderRadius: 25,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.2)',
          }}>
            <Ionicons name="search" size={20} color="rgba(255,255,255,0.6)" />
            <TextInput
              style={{
                flex: 1,
                marginLeft: 12,
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_400Regular',
              }}
              placeholder="Search events..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          
          <TouchableOpacity
            onPress={handleRefresh}
            disabled={isRefreshing}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              borderRadius: 25,
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
              opacity: isRefreshing ? 0.5 : 1,
            }}
          >
            <Ionicons 
              name="refresh" 
              size={20} 
              color="rgba(255,255,255,0.7)" 
            />
          </TouchableOpacity>
        </View>

        {/* Sort */}
        <View style={{ paddingHorizontal: 24, marginBottom: 20 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {/* <FilterButton
              title="Sort by distance"
              active={sortBy === 'distance'}
              onPress={() => setSortBy('distance')}
              icon="walk"
            /> */}
            <FilterButton
              title="Sort by likes"
              active={sortBy === 'likes'}
              onPress={() => setSortBy('likes')}
              icon="heart"
            />
            <FilterButton
              title="Sort by time"
              active={sortBy === 'time'}
              onPress={() => setSortBy('time')}
              icon="time"
            />
          </ScrollView>
        </View>

        {/* Events List */}
        <View style={{ paddingHorizontal: 24 }}>
          {(isLoading || isUpdating) && currentSkip === 0 ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.accent.techno} />
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                marginTop: 16,
                fontFamily: 'Inter_400Regular'
              }}>
                Loading events...
              </Text>
            </View>
          ) : error ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                textAlign: 'center',
                fontFamily: 'Inter_400Regular'
              }}>
                Error loading events. Please try again later.
              </Text>
            </View>
          ) : displayedEventsWithUpdates && displayedEventsWithUpdates.length > 0 ? (
            <>
              {displayedEventsWithUpdates.map((event) => (
                <EventCard
                  key={`${event.id}-${event.startAt}`}
                  event={event}
                  showLikeAnimation={showLikeAnimation[event.id] || false}
                  onLikePress={handleLikePress}
                  hasClash={hasClash(event)}
                />
              ))}

              {/* Loading Indicator während Load More */}
              {isLoadingMore && (
                <View style={{ marginTop: 20, padding: 20, alignItems: 'center' }}>
                  <ActivityIndicator size="large" color={colors.accent.techno} />
                  <Text style={{
                    color: 'rgba(255,255,255,0.7)',
                    marginTop: 12,
                    fontFamily: 'Inter_400Regular'
                  }}>
                    Loading more events...
                  </Text>
                </View>
              )}

              {/* Load More Button */}
              {searchData?.hasMore && !isLoadingMore && (
                <View style={{ marginTop: 20, alignItems: 'center' }}>
                  <TouchableOpacity
                    onPress={handleLoadMore}
                    style={{
                      backgroundColor: colors.accent.techno,
                      paddingHorizontal: 32,
                      paddingVertical: 12,
                      borderRadius: 25,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{
                      color: 'white',
                      fontSize: 16,
                      fontFamily: 'SpaceGrotesk_600SemiBold',
                    }}>
                      Load more
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/** TODO hint */}
              <View style={{ marginTop: 30, paddingHorizontal: 24 }}>
                <Text style={{
                  color: 'rgba(255,255,255,0.3)',
                  fontSize: 12,
                  fontFamily: 'Inter_400Regular',
                  textAlign: 'center',
                }}>
                  Note: No guarantee of completeness and accuracy.
                </Text>
              </View>

            </>
          ) : (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                textAlign: 'center',
                fontFamily: 'Inter_400Regular'
              }}>
                Keine Events gefunden.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      <GenreVibeModal
        visible={showGenreModal}
        onClose={() => {
          setSelectedGenres(tempSelectedGenres);
          setShowGenreModal(false)
        }}
        items={availableGenres}
        selectedItems={tempSelectedGenres}
        onToggle={(genre) => {
          setTempSelectedGenres(prev => 
            prev.includes(genre) 
              ? prev.filter(g => g !== genre)
              : [...prev, genre]
          );
        }}
        title="Select genre"
      />

      <GenreVibeModal
        visible={showVibeModal}
        onClose={() => {
          setSelectedVibes(tempSelectedVibes);
          setShowVibeModal(false)
        }}
        items={availableVibes}
        selectedItems={tempSelectedVibes}
        onToggle={(vibe) => {
          setTempSelectedVibes(prev => 
            prev.includes(vibe) 
              ? prev.filter(v => v !== vibe)
              : [...prev, vibe]
          );
        }}
        title="Select vibe"
      />

        <StatusBar style="light" />
      </View>
    </TouchableWithoutFeedback>
  );
}
