import { useLocalSearchParams } from 'expo-router';
import { View, Text, Image, ScrollView } from 'react-native';
import { colors } from '@/theme/tokens';
import { Tag } from '@/components/ui/Tag';
import { useMeetupQuery } from '@/api/hooks';

export default function MeetupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useMeetupQuery(id);
  const viewerGenres = ['Techno', 'Melodic House'];
  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg[0], justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: 'white' }}>Lade...</Text>
      </View>
    );
  }
  const overlap = data.genres.filter((g) => viewerGenres.includes(g));
  const formatDistance = (d: number) => (d < 1000 ? `${d} m` : `${(d / 1000).toFixed(1)} km`);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg[0], padding: 16 }}>
      <Image source={{ uri: data.image }} style={{ width: 120, height: 120, borderRadius: 60, marginBottom: 16, alignSelf: 'center' }} />
      <Text style={{ color: 'white', fontSize: 28, fontFamily: 'SpaceGrotesk_700Bold', textAlign: 'center' }}>
        {data.username}, {data.age}
      </Text>
      <Text style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginBottom: 16 }}>
        {formatDistance(data.distance)}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {data.genres.map((genre) => (
          <View key={genre} style={{ margin: 4 }}>
            <Tag label={genre} highlight={overlap.includes(genre)} />
          </View>
        ))}
      </View>
      {data.match !== undefined ? (
        <Text style={{ color: colors.accent.techno, marginTop: 12, textAlign: 'center' }}>
          {data.match}% Match
        </Text>
      ) : data.matchText ? (
        <Text style={{ color: 'rgba(255,255,255,0.8)', marginTop: 12, textAlign: 'center' }}>
          {data.matchText}
        </Text>
      ) : null}
      {data.eventHint && (
        <Text style={{ color: 'rgba(255,255,255,0.8)', marginTop: 12, textAlign: 'center' }}>
          {data.eventHint}
        </Text>
      )}
    </ScrollView>
  );
}
