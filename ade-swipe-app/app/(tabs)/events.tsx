import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/tokens';
import { useLikesStore } from '@/state/useLikesStore';
import { Event } from '@/utils/types';
import { formatTime as fmtTime } from '@/utils/format';

const AMSTERDAM_TZ = 'Europe/Amsterdam';
const formatDate = (dateString: string) => {
  const d = new Date(dateString);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: AMSTERDAM_TZ,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(d);
};
const formatTime = (dateString: string) => fmtTime(dateString, 'en-GB');

const EventCard = ({ event }: { event: Event }) => (
  <TouchableOpacity onPress={() => router.push(`/event/${event.id}`)}>
    <View style={{
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)'
    }}>
    <Text style={{
      color: 'white',
      fontSize: 18,
      fontFamily: 'SpaceGrotesk_600SemiBold',
      marginBottom: 8
    }}>
      {event.name}
    </Text>
    {event.venue && (
      <Text style={{
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        fontFamily: 'Inter_400Regular',
        marginBottom: 4
      }}>
        📍 {event.venue}
      </Text>
    )}
    <Text style={{
      color: 'rgba(255,255,255,0.7)',
      fontSize: 14,
      fontFamily: 'Inter_400Regular'
    }}>
      🕐 {formatTime(event.startAt)}{event.endAt ? ` - ${formatTime(event.endAt)}` : ''}
    </Text>
    </View>
  </TouchableOpacity>
);

export default function EventsScreen() {
  const { getLikedEventsByDay, getLikedEventsCount } = useLikesStore();

  const eventsByDay = getLikedEventsByDay();
  console.log(eventsByDay);
  const eventCount = getLikedEventsCount();
  const dayKeys = Object.keys(eventsByDay).sort();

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
          My Events
        </Text>
        <Text style={{
          color: 'rgba(255,255,255,0.6)',
          fontSize: 16,
          fontFamily: 'Inter_400Regular',
          textAlign: 'center'
        }}>
          {eventCount > 0 ? `${eventCount} liked events` : 'Your liked events will appear here'}
        </Text>
      </View>

      {/* Content */}
      {eventCount === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <Text style={{
            color: 'rgba(255,255,255,0.8)',
            fontSize: 18,
            fontFamily: 'Inter_400Regular',
            textAlign: 'center'
          }}>
            No liked events yet...
          </Text>
          <Text style={{
            color: 'rgba(255,255,255,0.6)',
            fontSize: 14,
            fontFamily: 'Inter_400Regular',
            textAlign: 'center',
            marginTop: 8
          }}>
            Start swiping to discover events you'll love!
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {dayKeys.map(dayKey => (
            <View key={dayKey} style={{ marginBottom: 32 }}>
              <Text style={{
                color: 'white',
                fontSize: 24,
                fontFamily: 'SpaceGrotesk_600SemiBold',
                marginBottom: 16
              }}>
                {formatDate(dayKey)}
              </Text>
              {eventsByDay[dayKey].map(event => (
                <EventCard key={`${event.id}-${event.startAt}`} event={event} />
              ))}
            </View>
          ))}
        </ScrollView>
      )}

      <StatusBar style="light" />
    </View>
  );
}
