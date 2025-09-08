import { Image, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tag } from '@/components/ui/Tag';
import { colors } from '@/theme/tokens';
import type { MeetupUser } from '@/utils/types';

interface Props {
  user: MeetupUser;
  viewerGenres: string[];
  onLike: () => void;
  onMessage: () => void;
  onPress: () => void;
}

export function MeetupCard({ user, viewerGenres, onLike, onMessage, onPress }: Props) {
  const overlap = user.genres.filter((g) => viewerGenres.includes(g));

  const formatDistance = (d: number) => (d < 1000 ? `${d} m` : `${(d / 1000).toFixed(1)} km`);

  return (
    <View
      style={{
        backgroundColor: colors.bg[1],
        borderRadius: 24,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.glass.border,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <TouchableOpacity onPress={onPress} style={{ flexDirection: 'row', flex: 1, alignItems: 'center' }}>
        <Image
          source={{ uri: user.image }}
          style={{ width: 64, height: 64, borderRadius: 32, marginRight: 16 }}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={{ color: 'white', fontSize: 16, fontFamily: 'Inter_500Medium' }}
          >
            {user.username}, {user.age}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>
            {formatDistance(user.distance)}
          </Text>
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}
          >
            {user.genres.map((genre) => (
              <View key={genre} style={{ marginRight: 8, marginBottom: 8 }}>
                <Tag label={genre} highlight={overlap.includes(genre)} />
              </View>
            ))}
          </View>
          {user.match !== undefined ? (
            <Text
              style={{ color: colors.accent.techno, marginTop: 4 }}
            >
              {user.match}% Match
            </Text>
          ) : user.matchText ? (
            <Text
              style={{ color: 'rgba(255,255,255,0.8)', marginTop: 4 }}
            >
              {user.matchText}
            </Text>
          ) : null}
          {user.eventHint && (
            <Text style={{ color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
              {user.eventHint}
            </Text>
          )}
        </View>
      </TouchableOpacity>
      <View style={{ marginLeft: 16, alignItems: 'center' }}>
        <TouchableOpacity onPress={onLike} style={{ marginBottom: 12 }}>
          <Ionicons name="heart" size={24} color={colors.accent.techno} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onMessage}>
          <Ionicons name="chatbubble" size={24} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
}
