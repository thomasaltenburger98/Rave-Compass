import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FeedItem, FeedbackAction, Event, Comment, Genre, EventFacet, MeetupUser, ChatMessage } from '@/utils/types';
import { useInfiniteQuery, InfiniteData } from '@tanstack/react-query';
import { Chat, MessageType, PaginatedMessages } from '@/utils/types';
import {
  getFeedNext,
  postFeedback,
  searchEvents,
  getAllEvents,
  getUpcomingEvents,
  getEventById,
  likeEvent,
  rateEvent,
  subscribeToComments,
  getComments,
  postComment,
  getGenres,
  getVibes,
  getMeetups,
  likeMeetup,
  getMeetup,
  getUserChats,
  findOrCreateChat,
  getChatMessages,
  sendMessage,
  markMessageAsRead,
  markChatAsRead,
  getUnreadCount,
  deleteMessage,
  uploadChatFile,
  sendMessageWithAttachment,
  // Legacy functions
  getChat,
  postChatMessage
} from './endpoints';

export function useFeedQuery() {
  return useQuery<FeedItem[]>({ queryKey: ['feed', 'next'], queryFn: () => getFeedNext() });
}

export function useFeedbackMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { action: FeedbackAction; trackId: string; artistId?: string; eventId?: string }) => postFeedback(p),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

// Event hooks
export function useAllEventsQuery(params?: { skip?: number; take?: number }) {
  const { skip, take } = params || {};
  return useQuery<Event[]>({ 
    queryKey: ['events', 'all', skip, take], 
    queryFn: () => getAllEvents(skip, take) 
  });
}

export function useEventsSearchQuery(params: {
  q?: string;
  city?: string;
  from?: string;
  to?: string;
  genres?: string[];
  vibes?: string[];
  skip?: number;
  take?: number;
}) {
  return useQuery<{ events: Event[]; availableGenres: string[]; availableVibes: string[] }>({
    queryKey: ['events', 'search', params],
    queryFn: () => searchEvents(params),
    staleTime: 5 * 60 * 1000, 
    gcTime: 10 * 60 * 1000,
  });
}

export function useUpcomingEventsQuery(params?: { city?: string; limit?: number; skip?: number }) {
  const { city, limit, skip } = params || {};
  return useQuery<Event[]>({
    queryKey: ['events', 'upcoming', city, limit, skip], 
    queryFn: () => getUpcomingEvents(city, limit, skip) 
  });
}

export function useGenresQuery() {
  return useQuery<Genre[]>({ queryKey: ['genres'], queryFn: () => getGenres() });
}

export function useVibesQuery() {
  return useQuery<EventFacet[]>({ queryKey: ['vibes'], queryFn: () => getVibes() });
}

export function useEventQuery(id: string) {
  return useQuery<Event>({ 
    queryKey: ['events', 'detail', id], 
    queryFn: () => getEventById(id),
    enabled: !!id // Only run if we have an ID
  });
}

// Like event mutation
export function useLikeEventMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ eventId, like }: { eventId: string; like: boolean }) => likeEvent(eventId, like),
    onSuccess: (_, { eventId }) => {
      // Invalidate and refetch event-related queries to get updated data
      queryClient.invalidateQueries({ queryKey: ['events'] });
      // Also invalidate the specific event query
      queryClient.invalidateQueries({ queryKey: ['events', 'detail', eventId] });
    },
    onError: (error, { eventId }) => {
      console.error(`Failed to like/unlike event ${eventId}:`, error);
    }
  });
}

// Rate event mutation
export function useRateEventMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ eventId, ratings }: { eventId: string; ratings: { mood?: number; capacity?: number } }) => 
      rateEvent(eventId, ratings),
    onSuccess: (_, { eventId }) => {
      // Invalidate and refetch event-related queries to get updated data
      queryClient.invalidateQueries({ queryKey: ['events'] });
      // Also invalidate the specific event query
      queryClient.invalidateQueries({ queryKey: ['events', 'detail', eventId] });
    },
    onError: (error, { eventId }) => {
      console.error(`Failed to rate event ${eventId}:`, error);
    }
  });
}

// Live comments via SSE
export function useCommentsQuery(eventId?: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const unsubscribeRef = useRef<null | (() => void)>(null);

  useEffect(() => {
    if (!eventId) return;

    // Reset comments when event changes
    getComments(eventId).then(setComments);

    unsubscribeRef.current = subscribeToComments(eventId, {
      onOpen: () => {},
      onComment: (comment) => {
        setComments((prev) => [...prev, comment]);
      },
      onError: (err) => {
        console.error('SSE comments error:', err);
      },
    });

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [eventId]);

  return { comments };
}

// Post comment mutation
export function usePostCommentMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ eventId, comment }: { eventId: string; comment: string }) => 
      postComment(eventId, comment),
    onSuccess: (_, { eventId }) => {
      // Invalidate comments to refresh the list
      queryClient.invalidateQueries({ queryKey: ['comments', eventId] });
      console.log(`Comment posted for event ${eventId}`);
    },
    onError: (error, { eventId }) => {
      console.error(`Failed to post comment for event ${eventId}:`, error);
    }
  });
}

// Meet-ups hooks
export function useMeetupsQuery(params?: { taste?: boolean }) {
  return useQuery<MeetupUser[]>({
    queryKey: ['meetups', params?.taste],
    queryFn: () => getMeetups(params),
  });
}

export function useLikeMeetupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => likeMeetup(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetups'] });
    },
  });
}

export function useMeetupQuery(id?: string) {
  return useQuery<MeetupUser>({
    queryKey: ['meetups', 'detail', id],
    queryFn: () => getMeetup(id!),
    enabled: !!id,
  });
}

// Modern Chat Hooks

// Get all user's chats
export function useUserChatsQuery() {
  return useQuery<Chat[]>({
    queryKey: ['chats'],
    queryFn: getUserChats,
  });
}

// Find or create a chat with another user
export function useFindOrCreateChatMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (participantId: string) => findOrCreateChat(participantId),
    onSuccess: (chat) => {
      queryClient.setQueryData(['chats'], (oldChats: Chat[] | undefined) => {
        if (!oldChats) return [chat];
        const existingIndex = oldChats.findIndex(c => c.id === chat.id);
        if (existingIndex >= 0) {
          return [...oldChats.slice(0, existingIndex), chat, ...oldChats.slice(existingIndex + 1)];
        }
        return [chat, ...oldChats];
      });
    },
  });
}

// Get messages for a specific chat with pagination
export function useChatMessagesQuery(chatId: string, enabled = true) {
  return useInfiniteQuery<
    PaginatedMessages,                // TQueryFnData (each page from server)
    Error,                            // TError
    InfiniteData<PaginatedMessages>,  // TData (returned shape)
    string[],                         // TQueryKey
    string | undefined                // TPageParam
  >({
    queryKey: ['chatMessages', chatId],
    queryFn: ({ pageParam }) => getChatMessages(chatId, { cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: !!chatId && enabled,
    initialPageParam: undefined,
  });
}

// Send a message
export function useSendMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ chatId, data }: { 
      chatId: string; 
      data: { content: string; messageType?: MessageType; attachmentUrl?: string } 
    }) => sendMessage(chatId, data),
    onSuccess: (newMessage, { chatId }) => {
      // Add message to the chat messages query
      queryClient.setQueryData(['chatMessages', chatId], (old: any) => {
        if (!old) {
          return { 
            pages: [{ messages: [newMessage], hasMore: false, nextCursor: undefined, totalCount: 1 }], 
            pageParams: [undefined] 
          };
        }
        const newPages = [...old.pages];
        if (newPages[0]) {
          const first = newPages[0];
          newPages[0] = { 
            ...first, 
            messages: [newMessage, ...(first.messages || [])],
            totalCount: (first.totalCount || 0) + 1,
          };
        } else {
          newPages[0] = { messages: [newMessage], hasMore: false, nextCursor: undefined, totalCount: 1 };
        }
        return { ...old, pages: newPages };
      });
      
      // Update the chat list to move this chat to top and update last message
      queryClient.setQueryData(['chats'], (oldChats: Chat[] | undefined) => {
        if (!oldChats) return [];
        const chatIndex = oldChats.findIndex(c => c.id === chatId);
        if (chatIndex >= 0) {
          const updatedChat = {
            ...oldChats[chatIndex],
            lastMessage: newMessage,
            lastMessageAt: newMessage.createdAt,
          };
          return [updatedChat, ...oldChats.filter(c => c.id !== chatId)];
        }
        return oldChats;
      });

      // Ensure active queries refetch to stay in sync with backend
      queryClient.invalidateQueries({ queryKey: ['chatMessages', chatId], refetchType: 'active' });
    },
  });
}

// Mark message as read
export function useMarkMessageReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) => markMessageAsRead(messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });
}

// Mark entire chat as read
export function useMarkChatReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (chatId: string) => markChatAsRead(chatId),
    onSuccess: (_, chatId) => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages', chatId] });
      queryClient.setQueryData(['chats'], (oldChats: Chat[] | undefined) => {
        if (!oldChats) return [];
        return oldChats.map(chat => 
          chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
        );
      });
    },
  });
}

// Get unread count for a chat
export function useUnreadCountQuery(chatId: string) {
  return useQuery({
    queryKey: ['unreadCount', chatId],
    queryFn: () => getUnreadCount(chatId),
    enabled: !!chatId,
  });
}

// Delete a message
export function useDeleteMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) => deleteMessage(messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages'] });
    },
  });
}

// Upload file for chat
export function useUploadChatFileMutation() {
  return useMutation({
    mutationFn: (file: FormData) => uploadChatFile(file),
  });
}

// Send message with attachment
export function useSendMessageWithAttachmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ chatId, file, content }: { 
      chatId: string; 
      file: FormData; 
      content?: string 
    }) => sendMessageWithAttachment(chatId, file, content),
    onSuccess: (newMessage, { chatId }) => {
      // Add message to the chat messages query
      queryClient.setQueryData(['chatMessages', chatId], (old: any) => {
        if (!old) {
          return { 
            pages: [{ messages: [newMessage], hasMore: false, nextCursor: undefined, totalCount: 1 }], 
            pageParams: [undefined] 
          };
        }
        const newPages = [...old.pages];
        if (newPages[0]) {
          const first = newPages[0];
          newPages[0] = { 
            ...first, 
            messages: [newMessage, ...(first.messages || [])],
            totalCount: (first.totalCount || 0) + 1,
          };
        } else {
          newPages[0] = { messages: [newMessage], hasMore: false, nextCursor: undefined, totalCount: 1 };
        }
        return { ...old, pages: newPages };
      });
      
      // Update the chat list
      queryClient.setQueryData(['chats'], (oldChats: Chat[] | undefined) => {
        if (!oldChats) return [];
        const chatIndex = oldChats.findIndex(c => c.id === chatId);
        if (chatIndex >= 0) {
          const updatedChat = {
            ...oldChats[chatIndex],
            lastMessage: newMessage,
            lastMessageAt: newMessage.createdAt,
          };
          return [updatedChat, ...oldChats.filter(c => c.id !== chatId)];
        }
        return oldChats;
      });

      // Ensure active queries refetch to stay in sync with backend
      queryClient.invalidateQueries({ queryKey: ['chatMessages', chatId], refetchType: 'active' });
    },
  });
}

// Legacy Chat Hooks (for backward compatibility) – DEPRECATED
/* export function useChatQuery(userId?: string) {
  return useQuery<ChatMessage[]>({
    queryKey: ['chat', userId],
    queryFn: () => getChat(userId!),
    enabled: !!userId,
  });
} */

export function useSendChatMessageMutation(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message: string) => postChatMessage(userId, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', userId] });
    },
  });
}

