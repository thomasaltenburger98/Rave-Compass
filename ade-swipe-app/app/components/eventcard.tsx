import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors } from '@/theme/tokens';
import { Event, Comment } from '@/utils/types';
import { formatDate, formatTime, formatDateTime } from '@/utils/format';
import { LikeBurst } from '@/components/ui/LikeBurst';
import { useLikesStore } from '@/state/useLikesStore';

interface EventCardProps {
  event: Event;
  showLikeAnimation?: boolean;
  onLikePress: (event: Event) => void;
  hasClash?: boolean;
}

export const EventCard = ({ event, showLikeAnimation = false, onLikePress, hasClash = false }: EventCardProps) => {
  const { isLiked } = useLikesStore();
  const eventIsLiked = isLiked(event.id);
  const [optimisticLikes, setOptimisticLikes] = useState(event.likes);

  // Update optimistic likes when event.likes changes (from refetch)
  useEffect(() => {
    setOptimisticLikes(event.likes);
  }, [event.likes]);

  const handleLocalLikePress = async (e: Event) => {
    // Optimistically update the likes count
    const isCurrentlyLiked = isLiked(e.id);
    setOptimisticLikes(prev => isCurrentlyLiked ? prev - 1 : prev + 1);
    
    // Call the parent handler
    await onLikePress(e);
  };

  return (
    <TouchableOpacity onPress={() => router.push(`/event/${event.id}`)}>
      <View style={{
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: hasClash ? '#FF3B30' : 'rgba(255,255,255,0.1)',
        shadowColor: hasClash ? '#FF3B30' : 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: hasClash ? 0.5 : 0,
        shadowRadius: hasClash ? 8 : 0,
        elevation: hasClash ? 8 : 0,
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
            {event.name.length > 17 ? event.name.slice(0, 17) + '...' : event.name}
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
          }}>
            {event.venue ? (event.venue.length > 17 ? event.venue.slice(0, 17) + '...' : event.venue) : ''}
          </Text>
        </View>
        {/* Date and Time */}
        <View style={{ marginBottom: 12, alignItems: 'flex-end', marginLeft: 'auto', minWidth: 120 }}>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}>
            {formatDate(event.startAt, 'en-GB')}
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 13,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: hasClash ? 6 : 0,
          }}>
            {formatTime(event.startAt)}{event.endAt ? ` - ${formatTime(event.endAt)}` : ''}
          </Text>
          {hasClash && (
            <Text style={{
              color: '#FF3B30',
              fontSize: 10,
              fontFamily: 'Inter_400Regular',
              textAlign: 'right',
              lineHeight: 12,
            }}>
              ⚠️ Overlaps with{'\n'}another event
            </Text>
          )}
        </View>
      </View>

      <View style={{ flexDirection: 'row' }}>
        {/* Left side */}
        <View style={{ flex: 1, marginRight: 16 }}>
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
          { event.eta && (
            <View style={{ marginBottom: 12, alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: 12,
                fontFamily: 'Inter_400Regular',
                marginRight: 4,
              }}>
                {event.eta} min
              </Text>
              <Ionicons
                name="walk"
                size={22}
                color="rgba(255,255,255,0.8)"
              />
              </View>
            </View>
          ) }

          {/* Match Score */}
          {event.matchScore && (
            <View style={{ marginBottom: 12, alignItems: 'flex-end' }}>
              <LinearGradient
                colors={colors.accent.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderRadius: 16,
                }}
              >
                <Text style={{
                  color: 'white',
                  fontSize: 14,
                  fontFamily: 'Inter_600SemiBold',
                }}>
                  {event.matchScore}% Match
                  {/* Match */}
                </Text>
              </LinearGradient>
            </View>
          )}

            { /* Add to wishlist button */}
            <View style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              overflow: 'visible', // Allow animation to extend outside container
            }}>
              <TouchableOpacity
                onPress={() => handleLocalLikePress(event)}
                style={{
                  backgroundColor: hasClash ? 'rgba(255,255,255,0.1)' : (eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.1)'),
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: hasClash ? '#FF3B30' : (eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.2)'),
                  minWidth: 70,
                }}>
                {/* Likes count on the left */}
                {/* <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                  <Text style={{
                    color: 'white',
                    fontSize: 14,
                    fontFamily: 'Inter_400Regular',
                    marginLeft: 4,
                  }}>
                    {optimisticLikes}
                  </Text>
                  </View> */}
                {/* Like button on the right */}
                <Ionicons
                  name={eventIsLiked ? "heart" : "heart-outline"}
                  size={24}
                  color={hasClash ? 'white' : (eventIsLiked ? 'white' : colors.accent.techno)}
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
