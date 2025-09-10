import { FeedItem, FeedbackAction, Event, Comment, Genre, EventFacet } from '@/utils/types';
import { api, API_BASE_URL } from './client';
import EventSource from "react-native-sse";

export interface HeatmapPoint {
  latitude: number;
  longitude: number;
  weight: number;
  radius?: number;
}


// In-memory mock data loaded from seed.json (fallback for feed)
import seed from '@/mocks/seed.json';

const feedPool: FeedItem[] = seed.feed as any;

export async function getFeedNext(userId?: string): Promise<FeedItem[]> {
  await new Promise((r) => setTimeout(r, 250));
  // Return a slice instead of splice to not permanently remove items
  // This way the feed data remains available for subsequent calls
  return feedPool.slice(0, Math.min(3, feedPool.length));
}

export async function postFeedback(payload: {
  action: FeedbackAction;
  trackId: string;
  artistId?: string;
  eventId?: string;
}): Promise<{ ok: true }>
{
  try {
    await api.post('/feedback', payload);
    return { ok: true };
  } catch (error) {
    console.error('Failed to post feedback:', error);
    return { ok: true }; // Graceful fallback
  }
}

// Event API endpoints
export async function getGenres(): Promise<Genre[]> {
  try {
    const response = await api.get('/genres');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch genres:', error);
    throw error;
  }
}

export async function getVibes(): Promise<EventFacet[]> {
  try {
    const response = await api.get('/vibes');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch vibes:', error);
    throw error;
  }
}
export async function getAllEvents(skip?: number, take?: number): Promise<Event[]> {
  try {
    const params = new URLSearchParams();
    if (skip !== undefined) params.append('skip', skip.toString());
    if (take !== undefined) params.append('take', take.toString());
    
    const response = await api.get(`/events?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch events:', error);
    throw error;
  }
}

export async function searchEvents(params: {
  q?: string;
  city?: string;
  from?: string;
  to?: string;
  genres?: string[];
  vibes?: string[];
  skip?: number;
  take?: number;
}): Promise<{ events: Event[]; availableGenres: string[]; availableVibes: string[] }> {
  try {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        if (Array.isArray(value)) {
          if (value.length > 0) searchParams.append(key, value.join(','));
        } else {
          searchParams.append(key, value.toString());
        }
      }
    });

    const response = await api.get(`/events/search?${searchParams.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to search events:', error);
    throw error;
  }
}

export async function getUpcomingEvents(city?: string, limit?: number, skip?: number): Promise<Event[]> {
  try {
    const params = new URLSearchParams();
    if (city) params.append('city', city);
    if (limit !== undefined) params.append('limit', limit.toString());
    if (skip !== undefined) params.append('skip', skip.toString());
    
    const response = await api.get(`/events/upcoming?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch upcoming events:', error);
    throw error;
  }
}

export async function getEventById(id: string): Promise<Event> {
  try {
    const response = await api.get(`/events/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch event ${id}:`, error);
    throw error;
  }
}

export async function likeEvent(id: string, like: boolean): Promise<void> {
  try {
    await api.post(`/events/${id}/like`, { like: like });
  } catch (error) {
    console.error(`Failed to like event ${id}:`, error);
    throw error;
  }
}

export async function rateEvent(id: string, ratings: {
  mood?: number;
  capacity?: number;
}): Promise<void> {
  try {
    await api.post(`/events/${id}/rate`, ratings);
  } catch (error) {
    console.error(`Failed to rate event ${id}:`, error);
    throw error;
  }
}

export async function getComments(eventId: string): Promise<Comment[]> {
  try {
    const response = await api.get(`/events/${eventId}/comments`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch comments for event ${eventId}:`, error);
    throw error;
  }
}

// Subscribe to Server-Sent Events for live comments
// Returns an unsubscribe function to stop the stream
export function subscribeToComments(
  eventId: string,
  handlers: {
    onComment: (comment: Comment) => void;
    onOpen?: () => void;
    onError?: (error: unknown) => void;
  }
): () => void {
  const url = `${API_BASE_URL}/events/${eventId}/comments/sse`;
  const { onComment, onOpen, onError } = handlers;

  // Create EventSource instance
  const eventSource = new EventSource(url, {
    headers: {
      'Accept': 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  });

  // Handle connection opened
  eventSource.addEventListener('open', () => {
    console.log('SSE connection opened for event:', eventId);
    onOpen?.();
  });

  // Handle new comment messages
  eventSource.addEventListener('message', (event) => {
    console.log('SSE message received for event:', eventId, event.data);
    try {
      if (!event.data) {
        console.warn('Received SSE message with empty data');
        return;
      }
      
      const data = JSON.parse(event.data);
      
      // Skip heartbeat messages
      if (data.type === 'keepalive') {
        console.log('Received SSE heartbeat');
        return;
      }
      
      // Handle comment data - data should be a Comment object
      const comment: Comment = data;
      onComment(comment);
    } catch (error) {
      console.error('Failed to parse SSE comment data:', error);
      onError?.(error);
    }
  });

  // Handle errors
  eventSource.addEventListener('error', (error) => {
    console.error('SSE connection error for event:', eventId, error);
    onError?.(error);
  });

  // Return cleanup function
  return () => {
    console.log('Closing SSE connection for event:', eventId);
    eventSource.close();
  };
}

export async function postComment(eventId: string, comment: string): Promise<void> {
  try {
    await api.post(`/events/${eventId}/comment`, { comment });
  } catch (error) {
    console.error(`Failed to post comment for event ${eventId}:`, error);
    throw error;
  }
}

// Location API endpoints
export async function updateUserLocation(userId: string, location: { latitude: number; longitude: number }): Promise<void> {
  try {
    await api.post(`/user/${userId}/location`, location);
  } catch (error) {
    console.error('Failed to update user location:', error);
    throw error;
  }
}

// Heatmap API endpoint
export async function getHeatmapPoints(): Promise<HeatmapPoint[]> {
  try {
    const response = await api.get('/heatmap');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch heatmap data:', error);
    return [];
  }
}

// Meet-ups API
import type { MeetupUser, ChatMessage } from '@/utils/types';

export async function getMeetups(params?: { taste?: boolean }): Promise<MeetupUser[]> {
  try {
    const response = await api.get('/meetups', { params });
    return response.data;
  } catch (error) {
    console.error('Failed to fetch meet-ups:', error);
    throw error;
  }
}

export async function likeMeetup(userId: string): Promise<void> {
  try {
    await api.post(`/meetups/${userId}/like`, { from: 'me' });
  } catch (error) {
    console.error('Failed to like user:', error);
    throw error;
  }
}

export async function getMeetup(id: string): Promise<MeetupUser> {
  try {
    const response = await api.get(`/meetups/${id}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch meetup user:', error);
    throw error;
  }
}

// Chat API
export async function getChat(userId: string): Promise<ChatMessage[]> {
  try {
    const response = await api.get(`/chat/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Failed to fetch chat:', error);
    throw error;
  }
}

export async function postChatMessage(userId: string, message: string): Promise<void> {
  try {
    await api.post(`/chat/${userId}`, { message });
  } catch (error) {
    console.error('Failed to send chat message:', error);
    throw error;
  }
}
