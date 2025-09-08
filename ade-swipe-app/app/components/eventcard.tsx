import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors } from '@/theme/tokens';
import { Event, Track } from '@/utils/types';
import { YouTubePlayer } from '@/components/media/YouTubePlayer';
import { LikeBurst } from '@/components/ui/LikeBurst';
import { useLikesStore } from '@/state/useLikesStore';

interface EventCardProps {
  event: Event;
  track?: Track;
  showVideo?: boolean;
  showLikeAnimation?: boolean;
  onLikePress: (event: Event) => void;
}

export const EventCard = ({ event, track, showVideo = false, showLikeAnimation = false, onLikePress }: EventCardProps) => {
  // For now, we'll use mock comments since the backend Event type doesn't include them yet
  const mockComments = [
    { text: 'Stimmung brilliant', time: 'vor 3 Minuten' },
    { text: 'Musik ist unglaublich', time: 'vor 9 Minuten' },
    { text: 'Beste Location', time: 'vor 15 Minuten' }
  ];
  
  const [currentCommentIndex, setCurrentCommentIndex] = useState(0);
  const { isLiked } = useLikesStore();
  const eventIsLiked = isLiked(event.id);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentCommentIndex((prev) => (prev + 1) % mockComments.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <TouchableOpacity onPress={() => router.push(`/event/${event.id}`)}>
      <View style={{
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
      }}>
      {/* Header */}
      <View style={{ flexDirection: 'row' }}>
        <View style={{ marginBottom: 12 }}>
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 4,
          }}>
            {event.name.length > 20 ? event.name.slice(0, 20) + '...' : event.name}
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
          }}>
            {event.venue}
          </Text>
        </View>
        {/* Datum und Uhrzeit */}
        <View style={{ marginBottom: 12, alignItems: 'flex-end', marginLeft: 'auto' }}>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}>
            {new Date(event.startAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 13,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}>
            {new Date(event.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{event.endAt ? ` - ${new Date(event.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row' }}>
        {/* Left side */}
        <View style={{ flex: 1, marginRight: 16 }}>
          {track && (
            <YouTubePlayer videoId={track.youtubeId || track.previewUrl || ''} showVideo={showVideo} />
          )}
          {/* Artists */}
          <View style={{ marginBottom: 12 }}>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              marginBottom: 6,
            }}>
              ARTISTS
            </Text>
            {event.lineup?.slice(0, 3).map((lineup, index) => (
              <LinearGradient
                key={index}
                colors={
                  // lineup.artist.personalized -> TODO
                   lineup.artist.personalized ? ['#6FCFFF', '#FF92FB']
                    : ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.12)']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                  marginRight: 6,
                  marginBottom: 4,
                }}
              >
                <Text
                  style={{
                    color: 'white',
                    fontSize: 14,
                    fontFamily: 'Inter_400Regular',
                    marginBottom: 2,
                    alignContent: 'center',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'center',
                    textAlignVertical: 'center'
                  }}
                >
                  {lineup.artist.name}
                </Text>
              </LinearGradient>
            ))}
          </View>

          {/* Vibes */}
          <View>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              marginBottom: 6,
            }}>
              VIBES
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {event.facets?.slice(0, 5).map((facet, index) => (
                <View key={index} style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                  marginRight: 6,
                  marginBottom: 4,
                }}>
                  <Text style={{
                    color: 'rgba(255,255,255,0.8)',
                    fontSize: 12,
                    fontFamily: 'Inter_400Regular',
                  }}>
                    {typeof facet === 'string' ? facet : facet?.label || 'Unknown'}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Right side */}
        <View style={{ width: 140 }}>
          {/* ETA */}
          <View style={{ marginBottom: 12 }}>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              marginBottom: 4,
            }}>
              ETA: { event.eta }
            </Text>
          </View>

          {/* Capacity */}
          <View style={{ marginBottom: 12 }}>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              marginBottom: 4,
            }}>
              Auslastung
            </Text>
            <View style={{
              height: 6,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: 3,
              overflow: 'hidden',
            }}>
              <LinearGradient
                colors={['#FFFFFF', '#FF6B6B']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  height: '100%',
                  width: `${event.capacity ? event.capacity * 100 : 0}%`,
                }}
              />
            </View>
          </View>

          {/* Mood */}
          <View style={{ marginBottom: 12 }}>
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              marginBottom: 4,
            }}>
              Stimmung
            </Text>
            <View style={{
              height: 6,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: 3,
              overflow: 'hidden',
            }}>
              <LinearGradient
                colors={['#FFD700', '#4A90E2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  height: '100%',
                  width: `${event.mood ? event.mood * 100 : 0}%`,
                }}
              />
            </View>
          </View>

          {/* Comments */}
          <View>
            <Text style={{
              color: 'rgba(255,255,255,0.9)',
              fontSize: 12,
              fontFamily: 'Inter_400Regular',
              marginBottom: 2,
            }}>
              "{mockComments[currentCommentIndex].text}"
            </Text>
            <Text style={{
              color: 'rgba(255,255,255,0.5)',
              fontSize: 10,
              fontFamily: 'Inter_400Regular',
            }}>
              – {mockComments[currentCommentIndex].time}
            </Text>
          </View>
          
          { /* Add to wishlist button */ }
          <View style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            overflow: 'visible', // Allow animation to extend outside container
          }}>
            <TouchableOpacity 
              onPress={() => onLikePress(event)}
              style={{
                backgroundColor: eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.1)',
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.2)',
                minWidth: 80,
              }}>
              {/* Likes count on the left */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                <Text style={{
                  color: 'white',
                  fontSize: 14,
                  fontFamily: 'Inter_400Regular',
                  marginLeft: 4,
                }}>
                  {event.likes}
                </Text>
              </View>
              {/* Like button on the right */}
              <Ionicons 
                name={eventIsLiked ? "heart" : "heart-outline"} 
                size={24} 
                color={eventIsLiked ? 'white' : colors.accent.techno} 
              />
            </TouchableOpacity>
            
            {/* Like burst animation */}
            {/* <View style={{
              position: 'absolute',
              top: -20,
              right: -20,
              pointerEvents: 'none',
            }}>
              <LikeBurst visible={showLikeAnimation} />
            </View> */}
          </View>
        </View>
      </View>
      </View>
    </TouchableOpacity>
  );
};
