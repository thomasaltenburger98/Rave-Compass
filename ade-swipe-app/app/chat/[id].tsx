import { useLocalSearchParams } from 'expo-router';
import { View, Text, FlatList, TextInput, TouchableOpacity } from 'react-native';
import { colors } from '@/theme/tokens';
import { useChatQuery, useSendChatMessageMutation } from '@/api/hooks';
import { useState } from 'react';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useChatQuery(id);
  const [text, setText] = useState('');
  const sendMutation = useSendChatMessageMutation(id as string);

  const send = () => {
    if (!text.trim()) return;
    sendMutation.mutate(text);
    setText('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0], padding: 16 }}>
      <FlatList
        data={data || []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            style={{
              marginBottom: 12,
              alignSelf: item.fromUserId === 'me' ? 'flex-end' : 'flex-start',
              backgroundColor: colors.bg[1],
              padding: 8,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: 'white' }}>{item.message}</Text>
          </View>
        )}
      />
      <View style={{ flexDirection: 'row', marginTop: 'auto' }}>
        <TextInput
          value={text}
          onChangeText={setText}
          style={{ flex: 1, backgroundColor: colors.bg[1], color: 'white', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 8 }}
        />
        <TouchableOpacity onPress={send} style={{ marginLeft: 8, justifyContent: 'center' }}>
          <Text style={{ color: colors.accent.techno }}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
