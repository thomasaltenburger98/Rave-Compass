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
import { useQueryClient } from '@tanstack/react-query';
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
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../stores/authStore';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const storeUserId = useAuthStore((s) => s.user?.id || null);
  const flatListRef = useRef<FlatList>(null);
  const initOnceRef = useRef(false);

  const [actualChatId, setActualChatId] = useState<string | null>(null);

  // Query for chat messages with pagination
  // Decide if the route param is a chatId (cuid: no dashes) or a userId (uuid: contains dashes)
  const isRouteChatId = !!id && !String(id).includes('-');

  const effectiveChatId = actualChatId || (isRouteChatId ? (id as string) : '');

  const { 
    data: messagesData, 
    isLoading, 
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage 
  } = useChatMessagesQuery(effectiveChatId, !!effectiveChatId);

  // Mutations
  const sendMessageMutation = useSendMessageMutation();
  const sendAttachmentMutation = useSendMessageWithAttachmentMutation();
  const markChatReadMutation = useMarkChatReadMutation();
  const findOrCreateChatMutation = useFindOrCreateChatMutation();

  // Get messages from paginated data (infinite query)
  const messages = messagesData?.pages?.flatMap((p) => p.messages) || [];
  console.log('##### messages: ', messages);

  // Keep currentUserId in sync with auth store for UI (own message styling, actions)
  useEffect(() => {
    if (storeUserId) setCurrentUserId(storeUserId);
  }, [storeUserId]);

  useEffect(() => {
    if (!id) return;
    if (initOnceRef.current) return;

    // Check if this is a user ID (to create/find a chat) or a chat ID
    const initializeChatAndSocket = async () => {
      initOnceRef.current = true;
      let chatId = id;

      // If the route param looks like a user UUID (contains dashes), find/create the chat first
      if (!!id && String(id).includes('-')) {
        try {
          console.log('###### FIND OR CREATE CHAT (from userId): ', id);
          const chat = await findOrCreateChatMutation.mutateAsync(id);
          chatId = chat.id;
          setActualChatId(chatId);

          // Update the URL to reflect the actual chat ID (cuid, no dashes)
          router.replace(`/chat/${chatId}`);
        } catch (error) {
          console.error('Failed to create/find chat:', error);
          return;
        }
      } else if (id) {
        // Route already contains a chatId (cuid without dashes)
        setActualChatId(id);
      }

      // Connect to WebSocket if not connected
      if (!socketService.connected) {
        try {
          // Read the access token from secure storage and derive userId from JWT payload
          const token = await SecureStore.getItemAsync('accessToken');
          if (!token) {
            console.warn('No access token available for WebSocket');
            return; // Don't proceed without token
          } else {
            // Connect using token; gateway will extract userId from JWT
            console.log('Connecting to WebSocket...');
            await socketService.connect(token, '');
            console.log('WebSocket connected successfully');
          }
        } catch (error) {
          console.error('Failed to connect to WebSocket:', error);
          return; // Don't proceed if connection failed
        }
      }

      // Join the chat room only after successful connection
      console.log('Joining chat room:', chatId);
      socketService.joinChat(chatId);

      // Mark chat as read when entering
      markChatReadMutation.mutate(chatId);
    };

    const setupEventListeners = () => {
      // Set up WebSocket event listeners
      console.log('Setting up WebSocket event listeners...');
      const unsubscribeNewMessage = socketService.onNewMessage((message: ChatMessage) => {
      // Only add message if it belongs to the current chat
      const currentChatId = actualChatId || id;
      console.log('🔔 New message received via WebSocket:', message);
      console.log('📍 Current chat ID:', currentChatId);
      console.log('📍 Message chat ID:', message.chatId);
      console.log('🔍 Chat ID match:', message.chatId === currentChatId);
      if (message.chatId === currentChatId) {
        // Update React Query cache to add the new message to the infinite query
        queryClient.setQueryData(['chat-messages', currentChatId], (oldData: any) => {
          if (!oldData) return oldData;
          
          // Add the new message to the first page (most recent messages)
          const updatedPages = [...oldData.pages];
          if (updatedPages.length > 0) {
            const firstPage = { ...updatedPages[0] };
            // Check if message already exists to avoid duplicates
            const messageExists = firstPage.messages.some((m: ChatMessage) => m.id === message.id);
            if (!messageExists) {
              firstPage.messages = [message, ...firstPage.messages];
              updatedPages[0] = firstPage;
            }
          } else {
            // If no pages exist yet, create first page with the message
            updatedPages.push({
              messages: [message],
              nextCursor: null,
              hasMore: false
            });
          }
          
          return {
            ...oldData,
            pages: updatedPages
          };
        });
        
        // Auto-scroll to bottom when new message arrives
        setTimeout(() => {
          flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
        }, 100);
      }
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
    };

    // Initialize chat and socket connection, then setup listeners
    initializeChatAndSocket();
    const cleanup = setupEventListeners();

    return cleanup;
  }, [id, currentUserId, actualChatId]);

  const handleSendText = (text: string) => {
    const chatId = actualChatId || id;
    if (!chatId) return;
    
    sendMessageMutation.mutate({
      chatId,
      data: { content: text, messageType: 'TEXT' }
    });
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
          disabled={!actualChatId || sendMessageMutation.isPending || sendAttachmentMutation.isPending}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
