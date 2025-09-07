import { useState, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { Tag } from '@/components/ui/Tag';
import { MeetupCard } from '@/components/meetups/MeetupCard';
import { useMeetupsQuery, useLikeMeetupMutation } from '@/api/hooks';
import { colors } from '@/theme/tokens';
import type { MeetupUser } from '@/utils/types';
import { router } from 'expo-router';

export default function MeetupsScreen() {
  const [taste, setTaste] = useState(false);
  const [sortBy, setSortBy] = useState<'match' | 'distance'>('match');
  const { data, isLoading, error, refetch } = useMeetupsQuery({ taste });
  const likeMutation = useLikeMeetupMutation();
  const viewerGenres = ['Techno', 'Melodic House']; // Mocked current user genres

  const sorted = useMemo(() => {
    const arr = [...(data || [])];
    if (sortBy === 'match') {
      return arr.sort((a, b) => (b.match || 0) - (a.match || 0));
    }
    return arr.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
  }, [data, sortBy]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0], padding: 16 }}>
      <Text
        style={{
          color: 'white',
          fontSize: 32,
          fontFamily: 'SpaceGrotesk_700Bold',
          marginBottom: 16,
        }}
      >
        Meet-ups
      </Text>
      <TextInput
        placeholder="User suchen..."
        placeholderTextColor="rgba(255,255,255,0.5)"
        style={{
          backgroundColor: colors.bg[1],
          borderRadius: 24,
          paddingHorizontal: 16,
          paddingVertical: 8,
          color: 'white',
          marginBottom: 12,
        }}
      />
      <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        <TouchableOpacity onPress={() => setTaste((t) => !t)}>
          <Tag label="Musikgeschmack" highlight={taste} />
        </TouchableOpacity>
        <View style={{ width: 12 }} />
        <TouchableOpacity
          onPress={() => setSortBy((s) => (s === 'match' ? 'distance' : 'match'))}
        >
          <Tag
            label={sortBy === 'match' ? 'Sort: Match%' : 'Sort: Distanz'}
          />
        </TouchableOpacity>
      </View>
      {isLoading && <Text style={{ color: 'white' }}>Lade...</Text>}
      {error && (
        <View>
          <Text style={{ color: 'white', marginBottom: 8 }}>
            Fehler beim Laden.
          </Text>
          <TouchableOpacity onPress={() => refetch()}>
            <Text style={{ color: colors.accent.techno }}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
      {!isLoading && !error && sorted.length === 0 && (
        <Text style={{ color: 'white' }}>
          Keine Leute gefunden. Filter anpassen?
        </Text>
      )}
      {!isLoading && !error && sorted.length > 0 && (
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          renderItem={({ item }: { item: MeetupUser }) => (
            <MeetupCard
              user={item}
              viewerGenres={viewerGenres}
              onLike={() => likeMutation.mutate(item.id)}
              onMessage={() => router.push(`/chat/${item.id}`)}
              onPress={() => router.push(`/meetup/${item.id}`)}
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        />
      )}
    </View>
  );
}
