import { View, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

export default function ArtistProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View className="flex-1 bg-[#0B0C10] p-6">
      <Text className="text-white text-2xl font-[SpaceGrotesk]">Artist {id}</Text>
    </View>
  );
}


