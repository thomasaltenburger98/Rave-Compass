import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FeedItem, FeedbackAction, Event, Comment, Genre, EventFacet, Festival, UserFestivalSelection, FestivalSelectionPayload, UserGenreProfile } from '@/utils/types';
import {
  getFeedNext,
  postFeedback,
  postArtistFeedback,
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
  getUserGenreProfile,
  submitOnboardingData,
  getNewUserGenreProfile
} from './endpoints';
import {
  getFestivals,
  getFestival,
  getUserFestivalSelection
} from './festivals';

export function useFeedQuery(params?: { skip?: number; take?: number; limit?: number }) {
  // TODO remove "track" from "feed": "track" is not needed anymore because feeds should only represent the artist itself, not the track
  const rawSkip = params?.skip ?? 0;
  const take = params?.take ?? params?.limit ?? 10;
  // Normalize skip to page boundary (multiples of take)
  const normalizedSkip = Math.floor(rawSkip / take) * take;
  const keyIndex = Math.floor(normalizedSkip / take);

  return useQuery<FeedItem[]>({
    // Use normalized values so React Query caches a single request per page
    queryKey: ['feed', 'page', keyIndex, take],
    queryFn: () => getFeedNext({ ...params, skip: normalizedSkip, take }),
  });
}

export function useFeedbackMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { action: FeedbackAction; artistId?: string; }) => postFeedback(p),
    onSuccess: () => {
      /* qc.invalidateQueries({ queryKey: ['feed'] }); */
    },
  });
}

export function useArtistFeedbackMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { artistId: string; action: FeedbackAction; source?: string; }) => postArtistFeedback(p),
    onSuccess: (_, { artistId }) => {
      /* qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['artist-feedback'] }); */
      console.log(`Artist feedback posted for artist ${artistId}`);
    },
    onError: (error, { artistId }) => {
      console.error(`Failed to post feedback for artist ${artistId}:`, error);
    }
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
  sortBy?: 'likes' | 'time' | 'distance';
  personalized?: boolean;
  eta?: string;
}) {
  return useQuery<{ events: Event[]; availableGenres: string[]; availableVibes: string[] }>({
    queryKey: [
      'events',
      'search',
      params.from,
      params.to,
      params.city,
      params.q,
      params.genres,
      params.vibes,
      params.sortBy,
      params.personalized,
      params.skip,
      params.take,
      params.eta
    ],
    queryFn: () => searchEvents(params),
    staleTime: params.personalized ? 0 : 2 * 60 * 1000, // No caching for personalized events, 2 mins for regular
    gcTime: 5 * 60 * 1000,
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

// Festival hooks
export function useFestivalsQuery(params?: {
  city?: string;
  country?: string;
  year?: number;
  skip?: number;
  take?: number;
}) {
  return useQuery<{ festivals: Festival[]; totalCount: number; hasMore: boolean }>({
    queryKey: ['festivals', params],
    queryFn: () => getFestivals(params),
    staleTime: 10 * 60 * 1000, // 10 minutes - festivals don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

export function useFestivalQuery(id: string) {
  return useQuery<Festival>({
    queryKey: ['festivals', 'detail', id],
    queryFn: () => getFestival(id),
    enabled: !!id, // Only run if we have an ID
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

export function useUserFestivalSelectionQuery() {
  return useQuery<UserFestivalSelection | null>({
    queryKey: ['festivals', 'user-selection'],
    queryFn: () => getUserFestivalSelection(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: (failureCount, error) => {
      // Don't retry on 404 (no selection found)
      if ((error as any)?.response?.status === 404) {
        return false;
      }
      return failureCount < 3;
    },
  });
}

/* export function useSelectFestivalMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (payload: FestivalSelectionPayload) => selectFestival(payload),
    onSuccess: (data, payload) => {
      // Update the user's festival selection in cache
      queryClient.setQueryData(['festivals', 'user-selection'], data);
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['festivals', 'user-selection'] });
      queryClient.invalidateQueries({ queryKey: ['festivals', 'detail', payload.festivalId] });
      
      console.log(`Successfully selected festival ${payload.festivalId}`);
    },
    onError: (error, payload) => {
      console.error(`Failed to select festival ${payload.festivalId}:`, error);
    }
  });
} */

// User Genre Profile hook
export function useUserGenreProfileQuery() {
  return useQuery<UserGenreProfile>({
    queryKey: ['user', 'genre-profile'],
    queryFn: () => getUserGenreProfile(),
    //staleTime: 60 * 60 * 1000, // 1 hour - profiles don't change very often
    //gcTime: 2 * 60 * 60 * 1000, // 2 hours
  });
}
export function useGenerateUserGenreProfileQuery() {
  return useQuery<UserGenreProfile>({
    queryKey: ['user', 'genre-profile'],
    queryFn: () => getNewUserGenreProfile(),
    staleTime: 5 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 2 minutes
  });
}

// User onboarding submission hook
export function useOnboardingSubmissionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (onboardingData: {
      spotifyConnected: boolean;
      selectedFestivalId: string | null;
      selectedGenres: string[];
      selectedVibes: string[];
      selectedDays: string[];
      locationPermissionGranted: boolean;
    }) => submitOnboardingData(onboardingData),
    onSuccess: (data, onboardingData) => {
      // Invalidate user-related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'genre-profile'] });
      
      console.log('✅ Onboarding data submitted successfully:', data.message);
    },
    onError: (error) => {
      console.error('❌ Failed to submit onboarding data:', error);
    }
  });
}



