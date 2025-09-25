import React, { useState } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  Linking,
  Alert,
  Modal,
  TextInput
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { formatDate, formatTime } from '@/utils/format';
import * as Haptics from 'expo-haptics';
import { colors } from '@/theme/tokens';
import { useCommentsQuery, useEventQuery, useLikeEventMutation, useRateEventMutation, usePostCommentMutation } from '@/api/hooks';
import { useLikesStore } from '@/state/useLikesStore';
import { LikeBurst } from '@/components/ui/LikeBurst';
import { Event, Comment } from '@/utils/types';

// Rating Slider Component
interface RatingSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  title: string;
  icon: string;
  colors: [string, string];
  minLabel: string;
  maxLabel: string;
}

const RatingSlider = ({ value, onValueChange, title, icon, colors: gradientColors, minLabel, maxLabel }: RatingSliderProps) => {
  const handlePress = (event: any) => {
    const { locationX } = event.nativeEvent;
    const sliderWidth = 280; // Approximate width of the slider
    const newValue = Math.max(0, Math.min(1, locationX / sliderWidth));
    onValueChange(newValue);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <Ionicons name={icon as any} size={20} color="rgba(255,255,255,0.8)" />
        <Text style={{
          color: 'rgba(255,255,255,0.8)',
          fontSize: 16,
          fontFamily: 'Inter_600SemiBold',
          marginLeft: 8,
        }}>
          {title}
        </Text>
      </View>
      
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handlePress}
        style={{
          height: 40,
          justifyContent: 'center',
        }}
      >
        <View style={{
          height: 8,
          backgroundColor: 'rgba(255,255,255,0.2)',
          borderRadius: 4,
          overflow: 'hidden',
        }}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              height: '100%',
              width: `${value * 100}%`,
            }}
          />
        </View>
        
        {/* Thumb */}
        <View style={{
          position: 'absolute',
          left: `${value * 100}%`,
          marginLeft: -12,
          width: 24,
          height: 24,
          backgroundColor: 'white',
          borderRadius: 12,
          borderWidth: 2,
          borderColor: gradientColors[1],
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 5,
        }} />
      </TouchableOpacity>
      
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <Text style={{
          color: 'rgba(255,255,255,0.5)',
          fontSize: 12,
          fontFamily: 'Inter_400Regular',
        }}>
          {minLabel}
        </Text>
        <Text style={{
          color: 'rgba(255,255,255,0.5)',
          fontSize: 12,
          fontFamily: 'Inter_400Regular',
        }}>
          {maxLabel}
        </Text>
      </View>
      
      {value > 0 && (
        <Text style={{
          color: 'white',
          fontSize: 14,
          fontFamily: 'Inter_600SemiBold',
          textAlign: 'center',
          marginTop: 8,
        }}>
          {Math.round(value * 100)}%
        </Text>
      )}
    </View>
  );
};

// Rating Modal Component
interface RatingModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: () => void;
  moodRating: number;
  capacityRating: number;
  onMoodChange: (value: number) => void;
  onCapacityChange: (value: number) => void;
  isSubmitting: boolean;
}

const RatingModal = ({ 
  visible, 
  onClose, 
  onSubmit, 
  moodRating, 
  capacityRating, 
  onMoodChange, 
  onCapacityChange,
  isSubmitting 
}: RatingModalProps) => (
  <Modal visible={visible} transparent animationType="fade">
    <TouchableOpacity 
      style={{
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
      }}
      activeOpacity={1}
      onPress={onClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={(e) => e.stopPropagation()}
        style={{
          backgroundColor: colors.bg[1],
          borderRadius: 24,
          padding: 24,
          width: '100%',
          maxWidth: 400,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.1)',
        }}
      >
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="star" size={24} color={colors.accent.techno} />
            <Text style={{
              color: 'white',
              fontSize: 20,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginLeft: 12,
            }}>
              Event bewerten
            </Text>
          </View>
          
          <TouchableOpacity
            onPress={onClose}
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
            <Ionicons name="close" size={20} color="white" />
          </TouchableOpacity>
        </View>

        <Text style={{
          color: 'rgba(255,255,255,0.8)',
          fontSize: 14,
          fontFamily: 'Inter_400Regular',
          marginBottom: 32,
          textAlign: 'center',
        }}>
          Teile deine Erfahrung mit anderen Festivalbesuchern
        </Text>

        <RatingSlider
          value={moodRating}
          onValueChange={onMoodChange}
          title="Stimmung"
          icon="happy"
          colors={['#FFD700', '#4A90E2']}
          minLabel="Schlecht"
          maxLabel="Fantastisch"
        />

        <RatingSlider
          value={capacityRating}
          onValueChange={onCapacityChange}
          title="Auslastung"
          icon="people"
          colors={['#4CAF50', '#FF6B6B']}
          minLabel="Leer"
          maxLabel="Überfüllt"
        />

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
          <TouchableOpacity
            onPress={onClose}
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.1)',
              paddingVertical: 16,
              paddingHorizontal: 20,
              borderRadius: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_600SemiBold',
            }}>
              Abbrechen
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onSubmit}
            disabled={isSubmitting}
            style={{
              flex: 1,
              backgroundColor: colors.accent.techno,
              paddingVertical: 16,
              paddingHorizontal: 20,
              borderRadius: 20,
              alignItems: 'center',
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_600SemiBold',
              }}>
                Bewertung senden
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);

// Add Comment Modal Component
interface AddCommentModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: () => void;
  commentText: string;
  onCommentChange: (text: string) => void;
  isSubmitting: boolean;
}

const AddCommentModal = ({ 
  visible, 
  onClose, 
  onSubmit, 
  commentText, 
  onCommentChange,
  isSubmitting 
}: AddCommentModalProps) => (
  <Modal visible={visible} transparent animationType="fade">
    <TouchableOpacity 
      style={{
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
      }}
      activeOpacity={1}
      onPress={onClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={(e) => e.stopPropagation()}
        style={{
          backgroundColor: colors.bg[1],
          borderRadius: 24,
          padding: 24,
          width: '100%',
          maxWidth: 400,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.1)',
        }}
      >
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="chatbubble-ellipses" size={24} color={colors.accent.techno} />
            <Text style={{
              color: 'white',
              fontSize: 20,
              fontFamily: 'SpaceGrotesk_700Bold',
              marginLeft: 12,
            }}>
              Kommentar hinzufügen
            </Text>
          </View>
          
          <TouchableOpacity
            onPress={onClose}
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
            <Ionicons name="close" size={20} color="white" />
          </TouchableOpacity>
        </View>

        <Text style={{
          color: 'rgba(255,255,255,0.8)',
          fontSize: 14,
          fontFamily: 'Inter_400Regular',
          marginBottom: 20,
          textAlign: 'center',
        }}>
          Teile deine Erfahrung mit anderen Festivalbesuchern
        </Text>

        {/* Comment Input */}
        <View style={{
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderRadius: 16,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.1)',
          marginBottom: 16,
        }}>
          <TextInput
            style={{
              color: 'white',
              fontSize: 16,
              fontFamily: 'Inter_400Regular',
              padding: 16,
              minHeight: 120,
              textAlignVertical: 'top',
            }}
            placeholder="Schreibe deinen Kommentar hier..."
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={commentText}
            onChangeText={onCommentChange}
            multiline
            maxLength={500}
            autoFocus
          />
        </View>

        {/* Character Counter */}
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 12,
            fontFamily: 'Inter_400Regular',
          }}>
            Mindestens 3 Zeichen
          </Text>
          <Text style={{
            color: commentText.length > 450 ? '#FF6B6B' : 'rgba(255,255,255,0.6)',
            fontSize: 12,
            fontFamily: 'Inter_400Regular',
          }}>
            {commentText.length}/500
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity
            onPress={onClose}
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.1)',
              paddingVertical: 16,
              paddingHorizontal: 20,
              borderRadius: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.2)',
            }}
          >
            <Text style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: 16,
              fontFamily: 'Inter_600SemiBold',
            }}>
              Abbrechen
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onSubmit}
            disabled={isSubmitting || commentText.trim().length < 3}
            style={{
              flex: 1,
              backgroundColor: (isSubmitting || commentText.trim().length < 3) ? 'rgba(255,255,255,0.1)' : colors.accent.techno,
              paddingVertical: 16,
              paddingHorizontal: 20,
              borderRadius: 20,
              alignItems: 'center',
              opacity: (isSubmitting || commentText.trim().length < 3) ? 0.5 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_600SemiBold',
              }}>
                Kommentar posten
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>
);

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [showLikeAnimation, setShowLikeAnimation] = useState(false);
  const [userMoodRating, setUserMoodRating] = useState<number>(0);
  const [userCapacityRating, setUserCapacityRating] = useState<number>(0);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [commentLikes, setCommentLikes] = useState<Record<string, boolean>>({});
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [commentText, setCommentText] = useState('');
  const { comments } = useCommentsQuery(id);

  
  // Get event data
  const { data: event, isLoading, error } = useEventQuery(id);
  
  // Get likes store state
  const { isLiked, toggleLike } = useLikesStore();
  const eventIsLiked = event ? isLiked(event.id) : false;
  
  // Get like mutation
  const likeEventMutation = useLikeEventMutation();
  
  // Get rate mutation
  const rateEventMutation = useRateEventMutation();
  
  // Get post comment mutation
  const postCommentMutation = usePostCommentMutation();

  // Handle like button press
  const handleLikePress = async (event: Event) => {
    try {
      // Toggle the like state locally first
      const isNowLiked = toggleLike(event);
      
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

  // Handle ticket purchase
  const handleTicketPress = async () => {
    if (!event?.ticketUrl) {
      Alert.alert('Tickets', 'Ticket-Link nicht verfügbar');
      return;
    }
    
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const supported = await Linking.canOpenURL(event.ticketUrl);
      if (supported) {
        await Linking.openURL(event.ticketUrl);
      } else {
        Alert.alert('Fehler', 'Ticket-Link kann nicht geöffnet werden');
      }
    } catch (error) {
      console.error('Error opening ticket URL:', error);
      Alert.alert('Fehler', 'Ticket-Link kann nicht geöffnet werden');
    }
  };

  // Handle navigation to event location
  const handleNavigationPress = async () => {
    if (!event) return;
    
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Create the location query string
      const locationQuery = encodeURIComponent(`${event.venue}, ${event.city}`);
      
      // Try to open native maps app with fallbacks
      const mapsUrls = [
        `maps://app?daddr=${locationQuery}`, // iOS Maps
        `comgooglemaps://maps?daddr=${locationQuery}`, // Google Maps iOS
        `https://maps.google.com/maps?daddr=${locationQuery}` // Web fallback
      ];
      
      let opened = false;
      
      for (const url of mapsUrls) {
        if (await Linking.canOpenURL(url)) {
          await Linking.openURL(url);
          opened = true;
          console.log(`Navigation opened for ${event.venue}, ${event.city}`);
          break;
        }
      }
      
      if (!opened) {
        Alert.alert('Navigation', 'Keine Navigations-App verfügbar');
      }
    } catch (error) {
      console.error('Error opening navigation:', error);
      Alert.alert('Fehler', 'Navigation konnte nicht geöffnet werden');
    }
  };

  // Handle rating submission
  const handleRatingSubmit = async () => {
    if (!event) return;
    
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      const ratings: { mood?: number; capacity?: number } = {};
      if (userMoodRating > 0) ratings.mood = userMoodRating;
      if (userCapacityRating > 0) ratings.capacity = userCapacityRating;
      
      if (Object.keys(ratings).length === 0) {
        Alert.alert('Bewertung', 'Bitte bewerte mindestens einen Aspekt des Events');
        return;
      }
      
      await rateEventMutation.mutateAsync({ 
        eventId: event.id, 
        ratings 
      });
      
      Alert.alert('Danke!', 'Deine Bewertung wurde erfolgreich übermittelt');
      setShowRatingModal(false);
      setUserMoodRating(0);
      setUserCapacityRating(0);
      
      console.log(`Event ${event.name} rated:`, ratings);
    } catch (error) {
      console.error('Error submitting rating:', error);
      Alert.alert('Fehler', 'Bewertung konnte nicht übermittelt werden');
    }
  };

  // Handle comment like
  const handleCommentLike = async (commentId: string) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCommentLikes(prev => ({
        ...prev,
        [commentId]: !prev[commentId]
      }));
      // In real app, make API call here
      console.log(`Comment ${commentId} ${commentLikes[commentId] ? 'unliked' : 'liked'}`);
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'gerade eben';
    if (diffInMinutes < 60) return `vor ${diffInMinutes} Min`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `vor ${diffInHours} Std`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `vor ${diffInDays} Tag${diffInDays > 1 ? 'en' : ''}`;
  };

  // Handle comment submission
  const handleCommentSubmit = async () => {
    if (!event || !commentText.trim()) {
      Alert.alert('Fehler', 'Bitte gib einen Kommentar ein');
      return;
    }

    if (commentText.trim().length < 3) {
      Alert.alert('Fehler', 'Kommentar muss mindestens 3 Zeichen lang sein');
      return;
    }

    if (commentText.trim().length > 500) {
      Alert.alert('Fehler', 'Kommentar darf maximal 500 Zeichen lang sein');
      return;
    }

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      await postCommentMutation.mutateAsync({ 
        eventId: event.id, 
        comment: commentText.trim() 
      });
      
      Alert.alert('Erfolg!', 'Dein Kommentar wurde erfolgreich gepostet');
      setShowCommentModal(false);
      setCommentText('');
      
      console.log(`Comment posted for event ${event.name}: ${commentText.trim()}`);
    } catch (error) {
      console.error('Error posting comment:', error);
      Alert.alert('Fehler', 'Kommentar konnte nicht gepostet werden');
    }
  };

  if (isLoading) {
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
            Event laden...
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
            Event konnte nicht geladen werden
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
              Zurück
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
                  timeZone: 'Europe/Amsterdam',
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
            {/* Event Rating Button */}
            <TouchableOpacity
              onPress={() => setShowRatingModal(true)}
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: 16,
                padding: 20,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.1)',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="star" size={20} color={colors.accent.techno} />
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
              }}>
                Bewerten
              </Text>
            </TouchableOpacity>
            
            {/* Navigation Button */}
            <TouchableOpacity
              onPress={handleNavigationPress}
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: 16,
                padding: 20,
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
            {/* Capacity */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: 14,
                fontFamily: 'Inter_400Regular',
                marginBottom: 8,
              }}>
                Auslastung
              </Text>
              <View style={{
                height: 8,
                backgroundColor: 'rgba(255,255,255,0.2)',
                borderRadius: 4,
                overflow: 'hidden',
              }}>
                <LinearGradient
                  colors={['#FFFFFF', '#FF6B6B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    height: '100%',
                    width: `${(event.capacity || 0) * 100}%`,
                  }}
                />
              </View>
              <Text style={{
                color: 'rgba(255,255,255,0.6)',
                fontSize: 12,
                fontFamily: 'Inter_400Regular',
                marginTop: 4,
              }}>
                {Math.round((event.capacity || 0) * 100)}% ausgelastet
              </Text>
            </View>

            {/* Mood */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: 14,
                fontFamily: 'Inter_400Regular',
                marginBottom: 8,
              }}>
                Stimmung
              </Text>
              <View style={{
                height: 8,
                backgroundColor: 'rgba(255,255,255,0.2)',
                borderRadius: 4,
                overflow: 'hidden',
              }}>
                <LinearGradient
                  colors={['#FFD700', '#4A90E2']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    height: '100%',
                    width: `${(event.mood || 0) * 100}%`,
                  }}
                />
              </View>
              <Text style={{
                color: 'rgba(255,255,255,0.6)',
                fontSize: 12,
                fontFamily: 'Inter_400Regular',
                marginTop: 4,
              }}>
                {Math.round((event.mood || 0) * 100)}% positive Stimmung
              </Text>
            </View>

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

        {/* Comments Section */}
        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: 20,
            padding: 20,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
          }}>
            {/* Comments Header */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 20,
            }}>
              <Ionicons name="chatbubbles" size={20} color={colors.accent.techno} />
              <Text style={{
                color: 'white',
                fontSize: 20,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 12,
              }}>
                Kommentare
              </Text>
              <View style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 10,
                marginLeft: 12,
              }}>
                <Text style={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: 12,
                  fontFamily: 'Inter_600SemiBold',
                }}>
                  {comments.length}
                </Text>
              </View>
            </View>

            {/* Comments List */}
            <View style={{ gap: 16 }}>
              {comments.map((comment, index) => {
                const isCommentLiked = commentLikes[comment.id] || comment.isLiked;
                const currentLikes = comment.likes + (commentLikes[comment.id] ? (comment.isLiked ? 0 : 1) : (comment.isLiked ? -1 : 0));
                
                return (
                  <View
                    key={comment.id}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      borderRadius: 16,
                      padding: 16,
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,0.08)',
                    }}
                  >
                    {/* Comment Header */}
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginBottom: 12,
                    }}>
                      {/* User Avatar */}
                      <View style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.2)',
                      }}>
                        <Text style={{ fontSize: 16 }}>
                          {comment.userAvatar}
                        </Text>
                      </View>
                      
                      {/* User Info */}
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={{
                          color: 'white',
                          fontSize: 14,
                          fontFamily: 'Inter_600SemiBold',
                          marginBottom: 2,
                        }}>
                          {comment.userName}
                        </Text>
                        <Text style={{
                          color: 'rgba(255,255,255,0.5)',
                          fontSize: 12,
                          fontFamily: 'Inter_400Regular',
                        }}>
                          {formatRelativeTime(comment.createdAt)}
                        </Text>
                      </View>

                      {/* Comment Actions */}
                      <TouchableOpacity
                        onPress={() => handleCommentLike(comment.id)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: isCommentLiked ? 'rgba(255, 107, 107, 0.15)' : 'rgba(255,255,255,0.08)',
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: isCommentLiked ? 'rgba(255, 107, 107, 0.3)' : 'rgba(255,255,255,0.1)',
                        }}
                      >
                        <Ionicons 
                          name={isCommentLiked ? "heart" : "heart-outline"} 
                          size={14} 
                          color={isCommentLiked ? '#FF6B6B' : 'rgba(255,255,255,0.6)'} 
                        />
                        <Text style={{
                          color: isCommentLiked ? '#FF6B6B' : 'rgba(255,255,255,0.6)',
                          fontSize: 12,
                          fontFamily: 'Inter_600SemiBold',
                          marginLeft: 4,
                        }}>
                          {currentLikes}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Comment Text */}
                    <Text style={{
                      color: 'rgba(255,255,255,0.9)',
                      fontSize: 14,
                      fontFamily: 'Inter_400Regular',
                      lineHeight: 20,
                    }}>
                      {comment.comment}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Load More Comments Button */}
            <TouchableOpacity
              style={{
                backgroundColor: 'rgba(255,255,255,0.08)',
                borderRadius: 12,
                paddingVertical: 12,
                paddingHorizontal: 16,
                marginTop: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.1)',
              }}
            >
              <Text style={{
                color: 'rgba(255,255,255,0.8)',
                fontSize: 14,
                fontFamily: 'Inter_600SemiBold',
              }}>
                Weitere Kommentare laden
              </Text>
            </TouchableOpacity>

            {/* Add Comment Button */}
            <TouchableOpacity
              onPress={() => setShowCommentModal(true)}
              style={{
                backgroundColor: colors.accent.techno,
                borderRadius: 16,
                paddingVertical: 14,
                paddingHorizontal: 20,
                marginTop: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="add" size={18} color="white" />
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'Inter_600SemiBold',
                marginLeft: 8,
              }}>
                Kommentar hinzufügen
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={{ paddingHorizontal: 24, marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {/* Like Button */}
            <View style={{ position: 'relative', overflow: 'visible' }}>
              <TouchableOpacity 
                onPress={() => handleLikePress(event)}
                style={{
                  backgroundColor: eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.1)',
                  paddingVertical: 16,
                  paddingHorizontal: 20,
                  borderRadius: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: eventIsLiked ? colors.accent.techno : 'rgba(255,255,255,0.2)',
                  minWidth: 120,
                }}>
                <Ionicons 
                  name={eventIsLiked ? "heart" : "heart-outline"} 
                  size={20} 
                  color={eventIsLiked ? 'white' : colors.accent.techno} 
                />
                <Text style={{
                  color: eventIsLiked ? 'white' : colors.accent.techno,
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 8,
                }}>
                  {event.likes || 0}
                </Text>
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
              <Ionicons name="ticket" size={20} color="white" />
              <Text style={{
                color: 'white',
                fontSize: 16,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
              }}>
                Tickets
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Rating Modal */}
      <RatingModal
        visible={showRatingModal}
        onClose={() => {
          setShowRatingModal(false);
          setUserMoodRating(0);
          setUserCapacityRating(0);
        }}
        onSubmit={handleRatingSubmit}
        moodRating={userMoodRating}
        capacityRating={userCapacityRating}
        onMoodChange={setUserMoodRating}
        onCapacityChange={setUserCapacityRating}
        isSubmitting={rateEventMutation.isPending}
      />

      {/* Add Comment Modal */}
      <AddCommentModal
        visible={showCommentModal}
        onClose={() => {
          setShowCommentModal(false);
          setCommentText('');
        }}
        onSubmit={handleCommentSubmit}
        commentText={commentText}
        onCommentChange={setCommentText}
        isSubmitting={postCommentMutation.isPending}
      />

      <StatusBar style="light" />
    </View>
  );
}
