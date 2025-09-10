import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  KeyboardAvoidingView, 
  Platform, 
  SafeAreaView, 
  Alert,
  Image 
} from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { colors } from '@/theme/tokens';
import { 
  useChatMessagesQuery,
  useSendMessageMutation,
  useSendMessageWithAttachmentMutation,
  useMarkChatReadMutation,
  useFindOrCreateChatMutation
} from '@/api/hooks';
import { socketService } from '@/services/socket.service';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { ChatMessage, MessageType, TypingIndicator as TypingIndicatorType } from '@/utils/types';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  // Query for chat messages with pagination
  const { 
    data: messagesData, 
    isLoading, 
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage 
  } = useChatMessagesQuery(actualChatId || id as string, !!actualChatId || (!!id && id.includes('-')));

  // Mutations
  const sendMessageMutation = useSendMessageMutation();
  const sendAttachmentMutation = useSendMessageWithAttachmentMutation();
  const markChatReadMutation = useMarkChatReadMutation();
  const findOrCreateChatMutation = useFindOrCreateChatMutation();

  // Flatten paginated messages
  const messages = messagesData?.pages.flatMap((page:any) => page.messages) || [];

  const [actualChatId, setActualChatId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    // Check if this is a user ID (to create/find a chat) or a chat ID
    const initializeChatAndSocket = async () => {
      let chatId = id;

      // If the ID doesn't look like a typical chat UUID, treat it as a user ID
      if (id.length < 20 || !id.includes('-')) {
        // This is likely a user ID, so we need to create or find a chat
        try {
          const chat = await findOrCreateChatMutation.mutateAsync(id);
          chatId = chat.id;
          setActualChatId(chatId);
          
          // Update the URL to reflect the actual chat ID
          router.replace(`/chat/${chatId}`);
        } catch (error) {
          console.error('Failed to create/find chat:', error);
          return;
        }
      } else {
        setActualChatId(chatId);
      }

      // Connect to WebSocket if not connected
      if (!socketService.connected) {
        try {
          // TODO: Get actual user token from auth context/storage
          const token = 'your-jwt-token'; // Replace with actual token
          const userId = 'your-user-id'; // Replace with actual user ID
          setCurrentUserId(userId);
          await socketService.connect(token, userId);
        } catch (error) {
          console.error('Failed to connect to WebSocket:', error);
        }
      }

      // Join the chat room
      socketService.joinChat(chatId);

      // Mark chat as read when entering
      markChatReadMutation.mutate(chatId);
    };

    initializeChatAndSocket();

    // Set up WebSocket event listeners
    const unsubscribeNewMessage = socketService.onNewMessage((message: ChatMessage) => {
      // Message will be automatically added to React Query cache via mutation
      console.log('New message received:', message);
    });

    const unsubscribeTyping = socketService.onUserTyping((data: TypingIndicatorType) => {
      const chatId = actualChatId || id;
      if (data.chatId === chatId && data.userId !== currentUserId) {
        setTypingUsers(prev => new Set(prev).add(data.userId));
      }
    });

    const unsubscribeStopTyping = socketService.onUserStoppedTyping((data: TypingIndicatorType) => {
      const chatId = actualChatId || id;
      if (data.chatId === chatId) {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.userId);
          return newSet;
        });
      }
    });

    return () => {
      const chatId = actualChatId || id;
      socketService.leaveChat(chatId);
      unsubscribeNewMessage();
      unsubscribeTyping();
      unsubscribeStopTyping();
    };
  }, [id, currentUserId, actualChatId]);

  const handleSendText = (text: string) => {
    const chatId = actualChatId || id;
    if (!chatId) return;
    
    sendMessageMutation.mutate({
      chatId,
      data: { content: text, messageType: 'TEXT' }
    });

    // Also send via WebSocket for real-time delivery
    socketService.sendMessage(chatId, { content: text, messageType: 'TEXT' });
  };

  const handleSendFile = async (file: any, messageType: MessageType) => {
    const chatId = actualChatId || id;
    if (!chatId) return;

    try {
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.type,
        name: file.name,
      } as any);

      sendAttachmentMutation.mutate({
        chatId,
        file: formData,
        content: file.name,
      });
    } catch (error) {
      console.error('Failed to send file:', error);
      Alert.alert('Error', 'Failed to send file');
    }
  };

  const handleTyping = () => {
    const chatId = actualChatId || id;
    if (chatId) {
      socketService.startTyping(chatId);
    }
  };

  const handleStopTyping = () => {
    const chatId = actualChatId || id;
    if (chatId) {
      socketService.stopTyping(chatId);
    }
  };

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const handleImagePress = (url: string) => {
    // TODO: Implement image viewer/preview
    console.log('View image:', url);
  };

  const handleMessageLongPress = (message: ChatMessage) => {
    if (message.senderId === currentUserId) {
      Alert.alert('Message Options', '', [
        { text: 'Delete', onPress: () => {
          // TODO: Implement message deletion
          console.log('Delete message:', message.id);
        }},
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isOwn = item.senderId === currentUserId;
    
    return (
      <MessageBubble
        message={item}
        isOwn={isOwn}
        onLongPress={() => handleMessageLongPress(item)}
        onImagePress={handleImagePress}
      />
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <Stack.Screen options={{ title: 'Loading...' }} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: 'white' }}>Loading chat...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
        <Stack.Screen options={{ title: 'Error' }} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: colors.accent.techno, textAlign: 'center' }}>
            Failed to load chat.{'\n'}Please try again.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg[0] }}>
      <Stack.Screen 
        options={{ 
          title: 'Chat',
          headerStyle: { backgroundColor: colors.bg[0] },
          headerTintColor: 'white',
        }} 
      />
      
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          inverted
          contentContainerStyle={{ 
            paddingHorizontal: 16, 
            paddingTop: 16,
            paddingBottom: 8,
          }}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={
            typingUsers.size > 0 ? (
              <TypingIndicator 
                visible={typingUsers.size > 0}
                userName="Someone"
              />
            ) : null
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: colors.accent.techno }}>Loading more messages...</Text>
              </View>
            ) : null
          }
        />
        
        <ChatInput
          onSendText={handleSendText}
          onSendFile={handleSendFile}
          onTyping={handleTyping}
          onStopTyping={handleStopTyping}
          disabled={!id || sendMessageMutation.isPending || sendAttachmentMutation.isPending}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
