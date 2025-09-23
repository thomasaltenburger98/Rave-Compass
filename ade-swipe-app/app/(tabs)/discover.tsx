import { View, Text, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, ActivityIndicator } from 'react-native';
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
import { hasIntroBeenShown } from '../screens/RecommendedFilterIntroScreen';

type FilterItem = { id: string; label: string; disabled?: boolean };

const GenreVibeModal = ({ visible, onClose, items, selectedItems, onToggle, title }: {
  visible: boolean;
  onClose: () => void;
  items: FilterItem[];
  selectedItems: string[];
  onToggle: (item: string) => void;
  title: string;
}) => (
  <Modal visible={visible} transparent animationType="fade">
    <TouchableOpacity 
      style={{
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
      }}
      activeOpacity={1}
      onPress={onClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={(e) => e.stopPropagation()}
        style={{
          backgroundColor: colors.bg[1],
          borderRadius: 20,
          padding: 24,
          width: '100%',
          maxHeight: '70%',
        }}
      >
        <Text style={{
          color: 'white',
          fontSize: 20,
          fontFamily: 'SpaceGrotesk_700Bold',
          marginBottom: 20,
          textAlign: 'center',
        }}>
          {title}
        </Text>
        
        <ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {items.map((item) => (
              <TouchableOpacity
                key={item.id}
                disabled={item.disabled}
                onPress={() => !item.disabled && onToggle(item.id)}
                style={{
                  backgroundColor: selectedItems.includes(item.id) ? colors.accent.techno : 'rgba(255,255,255,0.1)',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 20,
                  marginRight: 8,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: selectedItems.includes(item.id) ? colors.accent.techno : 'rgba(255,255,255,0.2)',
                  opacity: item.disabled ? 0.3 : 1,
                }}
              >
                <Text style={{
                  color: selectedItems.includes(item.id) ? 'white' : 'rgba(255,255,255,0.8)',
                  fontSize: 14,
                  fontFamily: 'Inter_400Regular',
                }}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <TouchableOpacity
          onPress={onClose}
          style={{
            backgroundColor: colors.accent.techno,
            paddingVertical: 12,
            borderRadius: 25,
            marginTop: 20,
            alignItems: 'center',
          }}
        >
          <Text style={{
            color: 'white',
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}>
            Fertig
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);

export default function DiscoverScreen() {
  const [showGenreModal, setShowGenreModal] = useState(false);
  const [showVibeModal, setShowVibeModal] = useState(false);
  const [showLikeAnimation, setShowLikeAnimation] = useState<Record<string, boolean>>({});
  const [displayedEvents, setDisplayedEvents] = useState<Event[]>([]);
  const [currentSkip, setCurrentSkip] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [tempSelectedGenres, setTempSelectedGenres] = useState<string[]>([]);
  const [tempSelectedVibes, setTempSelectedVibes] = useState<string[]>([]);

  const queryClient = useQueryClient();

  // Use shared filter store
  const {
    searchQuery,
    selectedGenres,
    selectedVibes,
    distanceFilter,
    //personalizedEvents,
    sortBy,
    setSearchQuery,
    setSelectedGenres,
    setSelectedVibes,
    setDistanceFilter,
    setSortBy,
  } = useFilterStore();

  const { personalizedEvents, setPersonalizedEvents, setDisplayedEvents: setSharedDisplayedEvents } = useFilterStore();


  // Get likes store state
  const { toggleLike, hasClash } = useLikesStore();

  // Get location store state
  const { isInitialized: isLocationInitialized, currentLocation } = useLocationStore();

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
      const introShown = await hasIntroBeenShown();
      if (!introShown) {
        // Navigate to intro screen first
        router.push('/screens/RecommendedFilterIntroScreen');
        return;
      }
    }

    setPersonalizedEvents(enabled);
  }

  const handleLoadMore = () => {
    setIsLoadingMore(true);
    setCurrentSkip(currentSkip + 3);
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
  }, [memoizedEvents, currentSkip, setSharedDisplayedEvents]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentSkip(0);
    setDisplayedEvents([]);
    setSharedDisplayedEvents([]);
  }, [searchQuery, selectedGenres, selectedVibes, distanceFilter, sortBy, personalizedEvents, setSharedDisplayedEvents]);

  // Update displayed events when data changes (without triggering additional requests)
  useEffect(() => {
    if (!isLoading && events.length > 0 && currentSkip === 0) {
      setDisplayedEvents(events);
      setSharedDisplayedEvents(events);
    } else if (!isLoading && events.length === 0 && currentSkip === 0) {
      setDisplayedEvents([]);
      setSharedDisplayedEvents([]);
    }
  }, [isLoading, events, currentSkip, setSharedDisplayedEvents]);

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

  const FilterButton = ({ title, active, disabled, onPress, icon, bgColorGradient }: { title: string; active?: boolean; disabled?: boolean; onPress: () => void; icon?: string; bgColorGradient?: string[] }) => {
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
          Entdecke
        </Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Filters */}
        <View style={{ paddingHorizontal: 24, marginBottom: 20 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            <FilterButton
              title="Personalisierte Events"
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
            <FilterButton
              title="In 15 Min erreichbar"
              active={distanceFilter === '15'}
              onPress={() => setDistanceFilter(distanceFilter === '15' ? null : '15')}
              icon="location"
              disabled={!isLocationAvailable}
            />
            <FilterButton
              title="In 30 Min erreichbar"
              active={distanceFilter === '30'}
              onPress={() => setDistanceFilter(distanceFilter === '30' ? null : '30')}
              icon="location"
              disabled={!isLocationAvailable}
            />
            <FilterButton
              title="Karte"
              active={false}
              onPress={() => router.push('/map')}
              icon="map"
              bgColorGradient={['#4CAF50', '#8BC34A']}
            />
          </ScrollView>
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: 24, marginBottom: 20 }}>
          <View style={{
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
              placeholder="Event suchen..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Sort */}
        <View style={{ paddingHorizontal: 24, marginBottom: 20 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            <FilterButton
              title="Nach Entfernung sortieren"
              active={sortBy === 'distance'}
              onPress={() => setSortBy('distance')}
              icon="walk"
            />
            <FilterButton
              title="Nach Likes sortieren"
              active={sortBy === 'likes'}
              onPress={() => setSortBy('likes')}
              icon="heart"
            />
            <FilterButton
              title="Nach Zeit sortieren"
              active={sortBy === 'time'}
              onPress={() => setSortBy('time')}
              icon="time"
            />
          </ScrollView>
        </View>

        {/* Events List */}
        <View style={{ paddingHorizontal: 24 }}>
          {isLoading && currentSkip === 0 ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.accent.techno} />
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                marginTop: 16,
                fontFamily: 'Inter_400Regular'
              }}>
                Events laden...
              </Text>
            </View>
          ) : error ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                textAlign: 'center',
                fontFamily: 'Inter_400Regular'
              }}>
                Fehler beim Laden der Events. Bitte versuche es später erneut.
              </Text>
            </View>
          ) : displayedEvents && displayedEvents.length > 0 ? (
            <>
              {displayedEvents.map((event) => (
                <EventCard
                  key={`${event.id}-${event.startAt}`}
                  event={event}
                  showLikeAnimation={showLikeAnimation[event.id] || false}
                  onLikePress={handleLikePress}
                  hasClash={hasClash(event)}
                />
              ))}

              {/* Load More Button */}
              {events.length === 3 && (
                <View style={{ marginTop: 20, alignItems: 'center' }}>
                  <TouchableOpacity
                    onPress={handleLoadMore}
                    disabled={isLoadingMore}
                    style={{
                      backgroundColor: colors.accent.techno,
                      paddingHorizontal: 32,
                      paddingVertical: 12,
                      borderRadius: 25,
                      flexDirection: 'row',
                      alignItems: 'center',
                      opacity: isLoadingMore ? 0.7 : 1,
                    }}
                  >
                    {isLoadingMore ? (
                      <>
                        <ActivityIndicator size="small" color="white" style={{ marginRight: 8 }} />
                        <Text style={{
                          color: 'white',
                          fontSize: 16,
                          fontFamily: 'SpaceGrotesk_600SemiBold',
                        }}>
                          Laden...
                        </Text>
                      </>
                    ) : (
                      <Text style={{
                        color: 'white',
                        fontSize: 16,
                        fontFamily: 'SpaceGrotesk_600SemiBold',
                      }}>
                        Mehr laden
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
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
        title="Genre auswählen"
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
        title="Vibe auswählen"
      />

      {/* Floating Map Button */}
      <TouchableOpacity
        onPress={() => router.push('/map')}
        style={{
          position: 'absolute',
          bottom: 25,
          right: 24,
          width: 60,
          height: 60,
          borderRadius: 30,
          borderColor: colors.glass.border,
          borderWidth: 1,
          backgroundColor: colors.glass.border,
          justifyContent: 'center',
          alignItems: 'center',
/*           shadowColor: colors.accent.techno,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.15,
          shadowRadius: 15, */
          elevation: 8,
        }}
      >
        <Ionicons name="map" size={24} color="white" />
      </TouchableOpacity>

      <StatusBar style="light" />
    </View>
  );
}
