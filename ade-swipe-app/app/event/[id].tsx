import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { formatDate, formatTime } from '@/utils/format';
import * as Haptics from 'expo-haptics';
import { colors } from '@/theme/tokens';
import { useEventQuery, useLikeEventMutation } from '@/api/hooks';
import { useLikesStore } from '@/state/useLikesStore';
import { LikeBurst } from '@/components/ui/LikeBurst';
import { Event } from '@/utils/types';

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [showLikeAnimation, setShowLikeAnimation] = useState(false);

  // Get event data
  const { data: event, isLoading, error, isFetching } = useEventQuery(id);

  // Get likes store state
  const { isLiked, toggleLike } = useLikesStore();
  const eventIsLiked = event ? isLiked(event.id) : false;

  // Get like mutation
  const likeEventMutation = useLikeEventMutation();

  // Handle like button press
  const handleLikePress = async (eventToLike: Event) => {
    try {
      // Store the current event reference to prevent issues during refetch
      const eventSnapshot = eventToLike;
      
      // Toggle the like state locally first
      const isNowLiked = toggleLike(eventSnapshot);
      
      // Provide haptic feedback
      if (isNowLiked) {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        // Show like burst animation if the event was liked (not unliked)
        setShowLikeAnimation(true);
        
        // Hide animation after a short delay
        setTimeout(() => {
          setShowLikeAnimation(false);
        }, 1000);
      } else {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      
      // Make API call - don't await if you want instant UI feedback
      likeEventMutation.mutate({ 
        eventId: eventSnapshot.id, 
        like: isNowLiked 
      }, {
        onError: () => {
          // Only revert on error
          toggleLike(eventSnapshot);
        }
      });
      
      console.log(`Event ${eventSnapshot.name} ${isNowLiked ? 'liked' : 'unliked'}`);
    } catch (error) {
      console.error('Error handling like press:', error);
      // Revert the local like state if API call failed
      toggleLike(eventToLike);
    }
  };

  // Handle ticket purchase
  const handleTicketPress = async () => {
    if (!event?.ticketUrl) {
      Alert.alert('Tickets', 'Ticket link not available');
      return;
    }
    
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const supported = await Linking.canOpenURL(event.ticketUrl);
      if (supported) {
        await Linking.openURL(event.ticketUrl);
      } else {
        Alert.alert('Error', 'Cannot open ticket link');
      }
    } catch (error) {
      console.error('Error opening ticket URL:', error);
      Alert.alert('Error', 'Cannot open ticket link');
    }
  };

  // Handle navigation to event location
  const handleNavigationPress = async () => {
    if (!event) return;

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const rawAddress = `${event.venue}, ${event.venueAddress}`;
      const encoded = encodeURIComponent(rawAddress);

      if (Platform.OS === 'ios') {
        // 1. Try Apple Maps (always present, but maps:// scheme gives native app)
        const appleMapsUrl = `maps://?daddr=${encoded}`; // use maps:// instead of http to prefer native
        const canOpenApple = await Linking.canOpenURL(appleMapsUrl);
        if (canOpenApple) {
          await Linking.openURL(appleMapsUrl);
          console.log(`Apple Maps opened for ${rawAddress}`);
          return;
        }

        // 2. Try Google Maps native app via URL scheme (needs LSApplicationQueriesSchemes entry)
        const googleMapsAppUrl = `comgooglemaps://?daddr=${encoded}&directionsmode=walking`;
        const canOpenGoogleApp = await Linking.canOpenURL(googleMapsAppUrl);
        if (canOpenGoogleApp) {
          await Linking.openURL(googleMapsAppUrl);
          console.log(`Google Maps app opened for ${rawAddress}`);
          return;
        }

        // 3. Fallback to web Google Maps
        const googleMapsWebUrl = `https://www.google.com/maps/dir/?api=1&destination=${encoded}`;
        await Linking.openURL(googleMapsWebUrl);
        console.log(`Google Maps web fallback opened for ${rawAddress}`);
      } else {
        // ANDROID
        // 1. Try geo: intent (opens native map app - usually Google Maps)
        const geoIntent = `geo:0,0?q=${encoded}`;
        const canOpenGeo = await Linking.canOpenURL(geoIntent);
        if (canOpenGeo) {
          await Linking.openURL(geoIntent);
          console.log(`Geo intent opened for ${rawAddress}`);
          return;
        }

        // 2. Try Google Maps app scheme (some Android devices may register this as well)
        const googleMapsAppUrl = `comgooglemaps://?daddr=${encoded}&directionsmode=walking`;
        const canOpenGoogleApp = await Linking.canOpenURL(googleMapsAppUrl);
        if (canOpenGoogleApp) {
          await Linking.openURL(googleMapsAppUrl);
          console.log(`Google Maps app opened for ${rawAddress}`);
          return;
        }

        // 3. Web fallback
        const googleMapsWebUrl = `https://www.google.com/maps/search/?api=1&query=${encoded}`;
        await Linking.openURL(googleMapsWebUrl);
        console.log(`Google Maps web fallback opened for ${rawAddress}`);
      }
    } catch (error) {
      console.error('Error opening navigation:', error);
      Alert.alert('Error', 'Could not open navigation');
    }
  };

  // Handle Spotify artist link
  const handleSpotifyPress = async (spotifyId: string) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const spotifyUrl = `https://open.spotify.com/artist/${spotifyId}`;
      await Linking.openURL(spotifyUrl);
    } catch (error) {
      console.error('Error opening Spotify URL:', error);
      Alert.alert('Error', 'Cannot open Spotify link');
    }
  };

  if (isLoading && !event) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.accent.techno} />
          <Text style={{ 
            color: 'rgba(255,255,255,0.7)', 
            marginTop: 16, 
            fontFamily: 'Inter_400Regular' 
          }}>
            Loading event...
          </Text>
        </View>
        <StatusBar style="light" />
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <LinearGradient
          colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', inset: 0 }}
        />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <Ionicons name="alert-circle-outline" size={64} color="rgba(255,255,255,0.4)" />
          <Text style={{ 
            color: 'rgba(255,255,255,0.7)', 
            textAlign: 'center',
            fontFamily: 'Inter_400Regular',
            marginTop: 16,
            fontSize: 16
          }}>
            Could not load event
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              backgroundColor: colors.accent.techno,
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 25,
              marginTop: 24,
            }}
          >
            <Text style={{
              color: 'white',
              fontSize: 16,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}>
              Back
            </Text>
          </TouchableOpacity>
        </View>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      <LinearGradient
        colors={[colors.bg[0], colors.bg[1], colors.bg[2]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', inset: 0 }}
      />
      
      {/* Header with back button */}
      <View style={{ 
        paddingTop: 60, 
        paddingHorizontal: 24, 
        paddingBottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            backgroundColor: 'rgba(255,255,255,0.1)',
            borderRadius: 20,
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.2)',
          }}
        >
          <Ionicons name="arrow-back" size={20} color="white" />
        </TouchableOpacity>
        
        <Text style={{ 
          color: 'white', 
          fontSize: 20, 
          fontFamily: 'SpaceGrotesk_700Bold',
          flex: 1,
          textAlign: 'center',
          marginHorizontal: 16
        }}>
          Event Details
        </Text>
        
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Event Header */}
        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 20,
            padding: 20,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
          }}>
            <Text style={{
              color: 'white',
              fontSize: 28,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginBottom: 8,
            }}>
              {event.name}
            </Text>
            
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="location" size={16} color="rgba(255,255,255,0.7)" />
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 16,
                fontFamily: 'Inter_400Regular',
                marginLeft: 8,
              }}>
                {event.venue} • {event.city}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="calendar" size={16} color="rgba(255,255,255,0.7)" />
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 16,
                fontFamily: 'Inter_400Regular',
                marginLeft: 8,
              }}>
                {new Intl.DateTimeFormat('en-GB', {
                  timeZone: 'UTC',
                  weekday: 'long',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                }).format(new Date(event.startAt))}
              </Text>
            </View>
            
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Ionicons name="time" size={16} color="rgba(255,255,255,0.7)" />
              <Text style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: 16,
                fontFamily: 'Inter_400Regular',
                marginLeft: 8,
              }}>
                {formatTime(event.startAt, 'en-GB')}
                {event.endAt ? ` - ${formatTime(event.endAt, 'en-GB')}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Event Action Buttons */}
        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {/* Like Button */}
            <View style={{ position: 'relative', overflow: 'visible', flex: 1 }}>
              <TouchableOpacity
                onPress={() => handleLikePress(event)}
                style={{
                  backgroundColor: eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.05)',
                  paddingVertical: 16,
                  paddingHorizontal: 20,
                  borderRadius: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.2)',
                }}>
                <Ionicons
                  name={eventIsLiked ? "heart" : "heart-outline"}
                  size={24}
                  color={eventIsLiked ? 'white' : colors.accent.techno}
                />
                {/* <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 8,
                }}>
                  {event.likes || 0}
                </Text> */}
              </TouchableOpacity>

              {/* Like burst animation */}
              <View style={{
                position: 'absolute',
                top: -20,
                left: '50%',
                marginLeft: -20,
                pointerEvents: 'none',
                    }}>
                <LikeBurst visible={showLikeAnimation} />
              </View>
            </View>

            {/* Navigation Button */}
            <TouchableOpacity
              onPress={handleNavigationPress}
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: 20,
                paddingVertical: 16,
                paddingHorizontal: 20,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.1)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="navigate" size={20} color={colors.accent.techno} />
                    <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
                    }}>
                Route
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Artists Lineup */}
        {event.lineup && event.lineup.length > 0 && (
          <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
            <Text style={{
              color: 'white',
              fontSize: 20,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginBottom: 16,
            }}>
              Line-up
            </Text>
            
            <View style={{ gap: 12 }}>
              {event.lineup.map((lineup, index) => (
                <View
                  key={index}
                  style={{
                    position: 'relative',
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    borderRadius: 16,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.1)',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <LinearGradient
                        colors={
                          lineup.artist.personalized
                            ? ['#6FCFFF', '#FF92FB']
                            : ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.12)']
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 12,
                          alignSelf: 'flex-start',
                          marginBottom: 8,
                        }}
                      >
                        <Text style={{
                          color: 'white',
                          fontSize: 18,
                          fontFamily: 'SpaceGrotesk_700Bold',
                          textAlign: 'center',
                        }}>
                          {lineup.artist.name}
                        </Text>
                      </LinearGradient>

                      {lineup.artist.genre && (
                        <Text style={{
                          color: 'rgba(255,255,255,0.6)',
                          fontSize: 14,
                          fontFamily: 'Inter_400Regular',
                        }}>
                          {lineup.artist.genre.label}
                        </Text>
                      )}
                    </View>

                    {lineup.artist.personalized && (
                      <View style={{
                        backgroundColor: 'rgba(111, 207, 255, 0.2)',
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: '#6FCFFF',
                      }}>
                        <Text style={{
                          color: '#6FCFFF',
                          fontSize: 12,
                          fontFamily: 'Inter_600SemiBold',
                        }}>
                          Für dich
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Spotify Link */}
                  {lineup.artist.spotifyId && (
                    <TouchableOpacity
                      onPress={() => handleSpotifyPress(lineup.artist.spotifyId!)}
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        backgroundColor: 'rgba(30, 215, 96, 0.05)',
                        borderRadius: 20,
                        paddingHorizontal: 8,
                        paddingVertical: 6,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: 'rgba(30, 215, 96, 0.3)',
                      }}
                    >
                      <Image
                        source={require('../../assets/images/logos/Spotify_Full_Logo_RGB_White.png')}
                        style={{ width: 75, height: 20 }}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Event Stats */}
        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <Text style={{
            color: 'white',
            fontSize: 20,
            fontFamily: 'SpaceGrotesk_700Bold',
            marginBottom: 16,
          }}>
            Event Info
          </Text>
          
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 16,
            padding: 20,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
          }}>
            {/* Vibes */}
            {event.facets && event.facets.length > 0 && (
              <View>
                <Text style={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: 14,
                  fontFamily: 'Inter_400Regular',
                  marginBottom: 8,
                }}>
                  Vibes
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {event.facets.slice(0, 8).map((facet, index) => (
                    <View key={index} style={{
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 12,
                      marginRight: 8,
                      marginBottom: 8,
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
            )}
          </View>
        </View>

        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <Text style={{
            color: 'rgba(255,255,255,0.5)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
            textAlign: 'left',
          }}>
            Note: Event information may not be fully accurate or up to date. Verify details via official sources.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {/* Ticket Button */}
            <TouchableOpacity
              onPress={handleTicketPress}
              style={{
                flex: 1,
                backgroundColor: colors.accent.techno,
                paddingVertical: 16,
                paddingHorizontal: 20,
                borderRadius: 20,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: event.ticketUrl ? 1 : 0.5,
              }}
              disabled={!event.ticketUrl}
            >
              <Ionicons name="globe" size={20} color="white" />
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
              }}>
                Further Event Infos
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <StatusBar style="light" />
    </View>
  );
}
