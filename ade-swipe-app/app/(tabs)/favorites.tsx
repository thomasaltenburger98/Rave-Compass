import { View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors } from '@/theme/tokens';
import { LikesService } from '@/services/likesService';
import { EventCard } from '../components/eventcard';
import { ScrollView } from 'react-native-gesture-handler';
import { Event } from '@/utils/types';
import { useLikesStore } from '@/state/useLikesStore';
import { useLikeEventMutation } from '@/api/hooks';

export default function FavoritesScreen() {
  const { toggleLike, hasClash } = useLikesStore();
  const likeEventMutation = useLikeEventMutation();
  
  const likedEvents = LikesService.getLikedEvents();
  const likedEventsCount = LikesService.getLikedEventsCount();

  // Handle like button press
  const handleLikePress = async (event: Event) => {
    try {
      // Toggle the like state locally first
      const isNowLiked = toggleLike(event);
      
      // Provide haptic feedback
      if (isNowLiked) {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      {/* Background gradient */}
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
          Favorites
        </Text>
        <Text style={{ 
          color: 'rgba(255,255,255,0.6)', 
          fontSize: 16, 
          fontFamily: 'Inter_400Regular',
          textAlign: 'center'
        }}>
          {likedEventsCount} liked events
        </Text>
      </View>

      {/* Content */}
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, gap: 16 }}>
          <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
          {likedEvents.map((event) => (
            <EventCard
                key={`${event.id}-${event.startAt}`}
                event={event}
                showLikeAnimation={false}
                onLikePress={handleLikePress}
                hasClash={hasClash(event)} />
          ))}
          </ScrollView>
      </View>

      <StatusBar style="light" />
    </View>
  );
}
