import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FeedItem, FeedbackAction, Event, Genre, EventFacet, Festival, UserFestivalSelection, FestivalSelectionPayload, UserGenreProfile } from '@/utils/types';
import {
  getFeedNext,
  postFeedback,
  postArtistFeedback,
  searchEvents,
  getAllEvents,
  getUpcomingEvents,
  getEventById,
  likeEvent,
  getGenres,
  getVibes,
  getUserGenreProfile,
  submitOnboardingData,
  getNewUserGenreProfile,
  getAuthMe
} from './endpoints';
import {
  getFestivals,
  getFestival,
  getUserFestivalSelection,
  updateUserFestivalSelection
} from './festivals';
import { useFilterStore } from '@/state/useFilterStore';

export function useFeedQuery(params?: { skip?: number; take?: number; limit?: number; enabled?: boolean }) {
  // TODO remove "track" from "feed": "track" is not needed anymore because feeds should only represent the artist itself, not the track
  const rawSkip = params?.skip ?? 0;
  const take = params?.take ?? params?.limit ?? 10;
  const enabled = params?.enabled ?? true;
  // Normalize skip to page boundary (multiples of take)
  const normalizedSkip = Math.floor(rawSkip / take) * take;
  const keyIndex = Math.floor(normalizedSkip / take);

  return useQuery<FeedItem[]>({
    // Use normalized values so React Query caches a single request per page
    queryKey: ['feed', 'page', keyIndex, take],
    queryFn: () => getFeedNext({ ...params, skip: normalizedSkip, take }),
    enabled,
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

export function useEventsSearchQuery(
  params: {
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
  },
  options?: { enabled?: boolean }
) {
  return useQuery<{ events: Event[]; availableGenres: string[]; availableVibes: string[]; hasMore: boolean }>({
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
    enabled: options?.enabled ?? true,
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
    onSuccess: (updatedEvent, { eventId }) => {
      // Update the specific event in cache by MERGING with existing data
      queryClient.setQueryData(['events', 'detail', eventId], (oldEvent: Event | undefined) => {
        if (!oldEvent) return updatedEvent;
        // Merge to preserve all fields, only updating what changed
        return {
          ...oldEvent,
          ...updatedEvent,
          // Ensure we keep lineup and other nested data if not in response
          lineup: updatedEvent.lineup || oldEvent.lineup,
          facets: updatedEvent.facets || oldEvent.facets,
        };
      });
      
      // Update the event in any list queries (search, upcoming, all events)
      queryClient.setQueriesData({ queryKey: ['events'] }, (oldData: any) => {
        if (!oldData) return oldData;
        
        // Handle different response structures
        if (Array.isArray(oldData)) {
          // Simple array of events
          return oldData.map(event => 
            event.id === eventId ? { ...event, likes: updatedEvent.likes } : event
          );
        } else if (oldData.events && Array.isArray(oldData.events)) {
          // Object with events array (search results)
          return {
            ...oldData,
            events: oldData.events.map((event: Event) => 
              event.id === eventId ? { ...event, likes: updatedEvent.likes } : event
            )
          };
        } else if (oldData.pages) {
          // Infinite query with pages
          return {
            ...oldData,
            pages: oldData.pages.map((page: any) => ({
              ...page,
              events: page.events?.map((event: Event) => 
                event.id === eventId ? { ...event, likes: updatedEvent.likes } : event
              ) || page
            }))
          };
        }
        
        return oldData;
      });

      // Notify filter store about the update for cross-screen sync
      useFilterStore.getState().updateEvent(eventId, {
        likes: updatedEvent.likes,
      });
    },
    onError: (error, { eventId }) => {
      console.error(`Failed to like/unlike event ${eventId}:`, error);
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

export function useUpdateUserFestivalSelectionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (festivalId: string) => updateUserFestivalSelection(festivalId),
    onSuccess: (data) => {
      // Update the user's festival selection in cache
      queryClient.setQueryData(['festivals', 'user-selection'], data);

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['festivals', 'user-selection'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });

      console.log(`Successfully updated festival selection to ${data.festivalId}`);
    },
    onError: (error) => {
      console.error('Failed to update festival selection:', error);
    }
  });
}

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
  const queryClient = useQueryClient();
  
  return useQuery<UserGenreProfile>({
    queryKey: ['user', 'genre-profile'],
    queryFn: async () => {
      const profile = await getNewUserGenreProfile();
      // Invalidate events queries when profile is successfully generated
      queryClient.invalidateQueries({ queryKey: ['events'] });
      return profile;
    },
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

// Auth me query
export function useAuthMeQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => getAuthMe(),
    retry: false, // Don't retry on 401
    staleTime: 0, // Always fresh for health check
    enabled: options?.enabled ?? true,
  });
}



