import { View, Text, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useEffect, useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { colors } from '@/theme/tokens';
import { formatDate } from '@/utils/format';
import { useUpcomingEventsQuery, useEventsSearchQuery, useLikeEventMutation } from '@/api/hooks';
import { Event } from '@/utils/types';
import { LikeBurst } from '@/components/ui/LikeBurst';
import { useLikesStore } from '@/state/useLikesStore';
import { useFilterStore } from '@/state/useFilterStore';
import { LikesService } from '@/services/likesService';
import { EventCard } from '../components/eventcard';

// Mock data
const mockGenres = ['Techno', 'House', 'Trance', 'Progressive', 'Deep House', 'Tech House', 'Minimal'];
const mockVibes = ['Energetic', 'Melodic', 'Dark', 'Uplifting', 'Atmospheric', 'Driving', 'Hypnotic'];

const mockEvents = [
  {
    id: '1',
    name: 'Warehouse Rave',
    venue: 'Shelter Amsterdam',
    startAt: new Date('2025-10-23T15:00:00Z'),
    endAt: new Date('2025-10-23T18:00:00Z'),
    lineup: [
      {
        id: 'cmepyqy3y0005lwq2bcnt8kvx',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'Charlotte de Witte',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['Charlotte de Witte'],
          soundcloudUrl: 'https://soundcloud.com/charlotte-de-witte',
          appleId: '1234567890',
          spotifyId: '1234567890',
          genre: {
            id: "techno",
            label: "Techno"
          },
          subgenres: [
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              subgenreId: "techno.peak",
              weight: 1,
              subgenre: {
                  id: "techno.peak",
                  genreId: "techno",
                  label: "Peak Time Techno",
                  createdAt: "2025-08-24T17:29:41.106Z",
                  updatedAt: "2025-08-24T17:29:41.106Z"
              }
            },
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              subgenreId: "techno.hard",
              weight: 0.5,
              subgenre: {
                  id: "techno.hard",
                  genreId: "techno",
                  label: "Hard Techno",
                  createdAt: "2025-08-24T17:29:41.110Z",
                  updatedAt: "2025-08-24T17:29:41.110Z"
              }
            }
          ],
          facets: [
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              facetId: "dark",
              weight: 1,
              facet: {
                  id: "dark",
                  label: "Dark",
                  createdAt: "2025-08-24T17:29:41.124Z",
                  updatedAt: "2025-08-24T17:29:41.124Z"
              }
            },
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              facetId: "driving",
              weight: 0.5,
              facet: {
                  id: "driving",
                  label: "Driving",
                  createdAt: "2025-08-24T17:29:41.131Z",
                  updatedAt: "2025-08-24T17:29:41.131Z"
              }
            }
          ],
          personalized: true // TODO backend
        }
      },
      {
        id: 'cmepyqy3y0005lwq2bcnt8kvx',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'Amelie Lens',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['Amelie Lens'],
          soundcloudUrl: 'https://soundcloud.com/amelie-lens',
          personalized: false
        }
      },
      {
        id: '3',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'ANNA',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['ANNA'],
          soundcloudUrl: 'https://soundcloud.com/anna',
          personalized: false
        }
      }
    ],
    genre: 'Techno', // TODO backend
    facets: ['Energetic', 'Melodic', 'Dark', 'Uplifting', 'Atmospheric', 'Driving', 'Hypnotic'], // TODO backend
    likes: 234,
    capacity: 0.8,
    mood: 0.9,
    comments: [
      { text: 'Stimmung brilliant', time: 'vor 3 Minuten' },
      { text: 'Sound ist perfekt!', time: 'vor 7 Minuten' },
      { text: 'Crowd ist amazing', time: 'vor 12 Minuten' }
    ]
  },
  {
    id: '2',
    name: 'Progressive Night',
    venue: 'Melkweg',
    startAt: new Date('2025-10-24T20:00:00Z'),
    endAt: new Date('2025-10-24T23:00:00Z'),
    lineup: [
      {
        id: 'cmepyqy3y0005lwq2bcnt8kvx',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'RÜFÜS DU SOL',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['RÜFÜS DU SOL'],
          soundcloudUrl: 'https://soundcloud.com/rufus-du-sol',
          appleId: '1234567890',
          spotifyId: '1234567890',
          genre: {
            id: "progressive",
            label: "Progressive"
          },
          subgenres: [
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              subgenreId: "progressive.peak",
              weight: 1,
              subgenre: {
                  id: "progressive.peak",
                  genreId: "progressive",
                  label: "Peak Time Progressive",
                  createdAt: "2025-08-24T17:29:41.106Z",
                  updatedAt: "2025-08-24T17:29:41.106Z"
              }
            },
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              subgenreId: "progressive.hard",
              weight: 0.5,
              subgenre: {
                  id: "progressive.hard",
                  genreId: "progressive",
                  label: "Hard Progressive",
                  createdAt: "2025-08-24T17:29:41.110Z",
                  updatedAt: "2025-08-24T17:29:41.110Z"
              }
            }
          ],
          facets: [
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              facetId: "melodic",
              weight: 1,
              facet: {
                  id: "melodic",
                  label: "Melodic",
                  createdAt: "2025-08-24T17:29:41.124Z",
                  updatedAt: "2025-08-24T17:29:41.124Z"
              }
            },
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              facetId: "atmospheric",
              weight: 0.5,
              facet: {
                  id: "atmospheric",
                  label: "Atmospheric",
                  createdAt: "2025-08-24T17:29:41.131Z",
                  updatedAt: "2025-08-24T17:29:41.131Z"
              }
            }
          ],
          personalized: false
        }
      },
      {
        id: 'cmepyqy3y0005lwq2bcnt8kvx',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'Amelie Lens',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['Amelie Lens'],
          soundcloudUrl: 'https://soundcloud.com/amelie-lens',
          personalized: false
        }
      },
      {
        id: '3',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'ANNA',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['ANNA'],
          soundcloudUrl: 'https://soundcloud.com/anna',
          personalized: false
        }
      }
    ],
    facets: ['Melodic', 'Atmospheric', 'Uplifting'],
    likes: 156,
    capacity: 0.6,
    mood: 0.7,
    comments: [
      { text: 'Perfekte Vibes', time: 'vor 5 Minuten' },
      { text: 'Musik ist unglaublich', time: 'vor 9 Minuten' },
      { text: 'Beste Location', time: 'vor 15 Minuten' }
    ]
  },
  {
    id: '3',
    name: 'Deep House Night',
    venue: 'De School',
    startAt: new Date('2025-10-24T20:00:00Z'),
    endAt: new Date('2025-10-24T23:00:00Z'),
    lineup: [
      {
        id: 'cmepyqy3y0005lwq2bcnt8kvx',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'Charlotte de Witte',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['Charlotte de Witte'],
          soundcloudUrl: 'https://soundcloud.com/charlotte-de-witte',
          appleId: '1234567890',
          spotifyId: '1234567890',
          genre: {
            id: "deep-house",
            label: "Deep House"
          },
          subgenres: [
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              subgenreId: "deep-house.peak",
              weight: 1,
              subgenre: {
                  id: "deep-house.peak",
                  genreId: "deep-house",
                  label: "Peak Time Deep House",
                  createdAt: "2025-08-24T17:29:41.106Z",
                  updatedAt: "2025-08-24T17:29:41.106Z"
              }
            },
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              subgenreId: "deep-house.hard",
              weight: 0.5,
              subgenre: {
                  id: "deep-house.hard",
                  genreId: "deep-house",
                  label: "Hard Deep House",
                  createdAt: "2025-08-24T17:29:41.110Z",
                  updatedAt: "2025-08-24T17:29:41.110Z"
              }
            }
          ],
          facets: [
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              facetId: "dark",
              weight: 1,
              facet: {
                  id: "dark",
                  label: "Melodic",
                  createdAt: "2025-08-24T17:29:41.124Z",
                  updatedAt: "2025-08-24T17:29:41.124Z"
              }
            },
            {
              artistId: "cmepyqy3y0005lwq2bcnt8kvx",
              facetId: "atmospheric",
              weight: 0.5,
              facet: {
                  id: "atmospheric",
                  label: "Atmospheric",
                  createdAt: "2025-08-24T17:29:41.131Z",
                  updatedAt: "2025-08-24T17:29:41.131Z"
              }
            }
          ],
          personalized: false
        }
      },
      {
        id: 'cmepyqy3y0005lwq2bcnt8kvx',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'Amelie Lens',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['Amelie Lens'],
          soundcloudUrl: 'https://soundcloud.com/amelie-lens',
          personalized: false
        }
      },
      {
        id: '3',
        artist: {
          id: 'cmepyqy3y0005lwq2bcnt8kvx',
          name: 'ANNA',
          image: 'https://i1.sndcdn.com/avatars-000000000000-000000000000-d46444444444-s-t500x500.jpg',
          aliases: ['ANNA'],
          soundcloudUrl: 'https://soundcloud.com/anna',
          personalized: false
        }
      }
    ],
    facets: ['Melodic', 'Atmospheric', 'Uplifting'],
    likes: 156,
    capacity: 0.6,
    mood: 0.7,
    comments: [
      { text: 'Perfekte Vibes', time: 'vor 5 Minuten' },
      { text: 'Musik ist unglaublich', time: 'vor 9 Minuten' },
      { text: 'Beste Location', time: 'vor 15 Minuten' }
    ]
  }
];

// TODO: get events from backend


const GenreVibeModal = ({ visible, onClose, items, selectedItems, onToggle, title }: {
  visible: boolean;
  onClose: () => void;
  items: string[];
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
                key={item}
                onPress={() => onToggle(item)}
                style={{
                  backgroundColor: selectedItems.includes(item) ? colors.accent.techno : 'rgba(255,255,255,0.1)',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 20,
                  marginRight: 8,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: selectedItems.includes(item) ? colors.accent.techno : 'rgba(255,255,255,0.2)',
                }}
              >
                <Text style={{
                  color: selectedItems.includes(item) ? 'white' : 'rgba(255,255,255,0.8)',
                  fontSize: 14,
                  fontFamily: 'Inter_400Regular',
                }}>
                  {item}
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

  const [tempSelectedGenres, setTempSelectedGenres] = useState<string[]>([]);
  const [tempSelectedVibes, setTempSelectedVibes] = useState<string[]>([]);

  // Use shared filter store
  const {
    searchQuery,
    selectedGenres,
    selectedVibes,
    distanceFilter,
    personalizedEvents,
    sortBy,
    setSearchQuery,
    setSelectedGenres,
    setSelectedVibes,
    setDistanceFilter,
    setPersonalizedEvents,
    setSortBy,
  } = useFilterStore();

  // Get likes store state
  const { isLiked, toggleLike } = useLikesStore();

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

  // API queries
  const searchParams = useMemo(() => ({
    q: searchQuery || undefined,
    city: undefined, // Could be derived from user location or filter
    take: 20,
    skip: 0
  }), [searchQuery]);

  const { data: upcomingEvents, isLoading: isLoadingUpcoming, error: upcomingError } = useUpcomingEventsQuery({
    limit: 20,
    skip: 0
  });

  const { data: searchResults, isLoading: isSearching, error: searchError } = useEventsSearchQuery(searchParams);

  // Use search results if there's a search query, otherwise use upcoming events
  const events = searchQuery ? searchResults : upcomingEvents;
  console.log('events: ');
  console.log(events);
  const isLoading = searchQuery ? isSearching : isLoadingUpcoming;
  const error = searchQuery ? searchError : upcomingError;

  const FilterButton = ({ title, active, onPress, icon, bgColorGradient }: { title: string; active?: boolean; onPress: () => void; icon?: string; bgColorGradient?: string[] }) => {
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
        <TouchableOpacity onPress={onPress} style={{ marginRight: 8 }}>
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
        style={{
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
              onPress={() => setPersonalizedEvents(!personalizedEvents)}
              icon="person"
              bgColorGradient={['#6FCFFF', '#FF92FB']}
            />
            <FilterButton
              title={`Genre${selectedGenres.length > 0 ? ` (${selectedGenres.length})` : ''}`}
              active={selectedGenres.length > 0}
              onPress={() => setShowGenreModal(true)}
              icon="musical-notes"
            />
            <FilterButton
              title={`Vibe${selectedVibes.length > 0 ? ` (${selectedVibes.length})` : ''}`}
              active={selectedVibes.length > 0}
              onPress={() => setShowVibeModal(true)}
              icon="flash"
            />
            <FilterButton
              title="In 15 Min erreichbar"
              active={distanceFilter === '15'}
              onPress={() => setDistanceFilter(distanceFilter === '15' ? null : '15')}
              icon="location"
            />
            <FilterButton
              title="In 30 Min erreichbar"
              active={distanceFilter === '30'}
              onPress={() => setDistanceFilter(distanceFilter === '30' ? null : '30')}
              icon="location"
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
          {isLoading ? (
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
          ) : events && events.length > 0 ? (
            events.map((event) => (
              <EventCard 
                key={event.id} 
                event={event} 
                showLikeAnimation={showLikeAnimation[event.id] || false}
                onLikePress={handleLikePress}
              />
            ))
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
<<<<<<< Updated upstream
        onClose={() => setShowGenreModal(false)}
        items={mockGenres}
        selectedItems={selectedGenres}
=======
        onClose={() => {
          setSelectedGenres(tempSelectedGenres);
          setShowGenreModal(false)
        }}
        items={availableGenres}
        selectedItems={tempSelectedGenres}
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
        onClose={() => setShowVibeModal(false)}
        items={mockVibes}
        selectedItems={selectedVibes}
=======
        onClose={() => {
          setSelectedVibes(tempSelectedVibes);
          setShowVibeModal(false)
        }}
        items={availableVibes}
        selectedItems={tempSelectedVibes}
>>>>>>> Stashed changes
        onToggle={(vibe) => {
          setTempSelectedVibes(prev => 
            prev.includes(vibe) 
              ? prev.filter(v => v !== vibe)
              : [...prev, vibe]
          );
        }}
        title="Vibe auswählen"
      />

      <StatusBar style="light" />
    </View>
  );
}
