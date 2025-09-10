import React from 'react';
import { View, Text, FlatList, TouchableOpacity, Image } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme/tokens';
import { useUserChatsQuery } from '@/api/hooks';
import { Chat } from '@/utils/types';
import { formatDistanceToNow } from 'date-fns';

function ChatListItem({ chat }: { chat: Chat }) {
  const otherParticipant = chat.participant1?.email || chat.participant2?.email || 'Unknown User';
  const lastMessageTime = chat.lastMessageAt 
    ? formatDistanceToNow(new Date(chat.lastMessageAt), { addSuffix: true })
    : '';

  const handlePress = () => {
    router.push(`/chat/${chat.id}`);
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={{
        flexDirection: 'row',
        padding: 16,
        backgroundColor: colors.bg[1],
        marginBottom: 8,
        borderRadius: 12,
        alignItems: 'center',
      }}
    >
      {/* Avatar placeholder */}
      <View
        style={{
          width: 50,
          height: 50,
          borderRadius: 25,
          backgroundColor: colors.accent.techno,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}
      >
        <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 18 }}>
          {otherParticipant.charAt(0).toUpperCase()}
        </Text>
      </View>

      {/* Chat info */}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
            {otherParticipant}
          </Text>
          {lastMessageTime && (
            <Text style={{ color: colors.accent.techno, fontSize: 12 }}>
              {lastMessageTime}
            </Text>
          )}
        </View>
        
        {chat.lastMessage && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <Text
              style={{
                color: colors.accent.techno,
                fontSize: 14,
                flex: 1
              }}
              numberOfLines={1}
            >
              {chat.lastMessage.messageType === 'IMAGE' && '📸 Image'}
              {chat.lastMessage.messageType === 'FILE' && '📎 File'}
              {chat.lastMessage.messageType === 'AUDIO' && '🎵 Audio'}
              {chat.lastMessage.messageType === 'TEXT' && chat.lastMessage.content}
            </Text>
            
            {(chat.unreadCount ?? 0) > 0 && (
              <View
                style={{
                  backgroundColor: colors.accent.techno,
                  borderRadius: 12,
                  minWidth: 24,
                  height: 24,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginLeft: 8,
                }}
              >
                <Text style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                  {chat.unreadCount}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function ChatListScreen() {
  const { data: chats, isLoading, error } = useUserChatsQuery();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg[0], justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: 'white' }}>Loading chats...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg[0], justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: colors.accent.techno }}>Failed to load chats</Text>
      </View>
    );
  }

  const sortedChats = chats?.sort((a, b) => {
    const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    return bTime - aTime;
  }) || [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: colors.bg[1] }}>
        <Text style={{ color: 'white', fontSize: 24, fontWeight: 'bold' }}>
          Messages
        </Text>
      </View>
      
      {sortedChats.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: colors.accent.techno, fontSize: 16, textAlign: 'center' }}>
            No conversations yet.{'\n'}Start chatting with someone!
          </Text>
        </View>
      ) : (
        <FlatList
          data={sortedChats}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatListItem chat={item} />}
          contentContainerStyle={{ padding: 16 }}
        />
      )}
    </View>
  );
}