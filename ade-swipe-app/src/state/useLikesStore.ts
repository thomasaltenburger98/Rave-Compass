import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event } from '@/utils/types';
import { formatDayKey } from '@/utils/format';
import { getEventById } from '@/api/endpoints';

// Helper function to check if two events overlap in time
const eventsOverlap = (eventA: Event, eventB: Event): boolean => {
  console.log('[eventsOverlap] Checking overlap between events:', eventA.name, eventB.name);
  const startA = new Date(eventA.startAt).getTime();
  const endA = eventA.endAt ? new Date(eventA.endAt).getTime() : startA + 2 * 60 * 60 * 1000; // Default 2 hours if no endAt
  const startB = new Date(eventB.startAt).getTime();
  const endB = eventB.endAt ? new Date(eventB.endAt).getTime() : startB + 2 * 60 * 60 * 1000; // Default 2 hours if no endAt

  const overlap = startA < endB && startB < endA;

  if (eventA.name.includes('Trance Classics') && eventB.name.includes('Neuro DnB Underground')) {
    // Debug logs
    console.log('[eventsOverlap] eventA:', {
      id: eventA.id,
      startAt: eventA.startAt,
      endAt: eventA.endAt ?? '(default 2h)',
      startMs: startA,
      endMs: endA,
      startIso: isNaN(startA) ? 'invalid' : new Date(startA).toISOString(),
      endIso: isNaN(endA) ? 'invalid' : new Date(endA).toISOString(),
    });

    console.log('[eventsOverlap] eventB:', {
      id: eventB.id,
      startAt: eventB.startAt,
      endAt: eventB.endAt ?? '(default 2h)',
      startMs: startB,
      endMs: endB,
      startIso: isNaN(startB) ? 'invalid' : new Date(startB).toISOString(),
      endIso: isNaN(endB) ? 'invalid' : new Date(endB).toISOString(),
    });

    console.log('[eventsOverlap] computed overlap:', overlap);
  }

  return overlap;
};

type LikesState = {
  likedEvents: Record<string, Event>; // Runtime cache: eventId -> Event (not persisted)
  likedEventIds: Set<string>; // Persisted: Set of liked event IDs
  isLoading: boolean; // Loading state for data fetching
  isLiked: (eventId: string) => boolean;
  likeEvent: (event: Event) => void;
  unlikeEvent: (eventId: string) => void;
  toggleLike: (event: Event) => boolean; // Returns new liked state
  getLikedEvents: () => Event[];
  getLikedEventsCount: () => number;
  getLikedEventsByDay: () => Record<string, Event[]>;
  hasClash: (event: Event) => boolean;
  refreshLikedEvents: () => Promise<void>; // Manually refresh all liked events data
  refreshLikedEvent: (eventId: string) => Promise<void>; // Refresh single event
};

// Helper function to ensure Set is properly initialized
const ensureSet = (value: any): Set<string> => {
  if (value instanceof Set) return value;
  if (Array.isArray(value)) return new Set(value);
  return new Set();
};

// Helper function to fetch event data by ID
const fetchEventData = async (eventId: string): Promise<Event | null> => {
  try {
    const event = await getEventById(eventId);
    return event;
  } catch (error: any) {
    // If event doesn't exist (404), return null to trigger cleanup
    if (error?.response?.status === 404) {
      console.log(`[fetchEventData] Event ${eventId} not found (404), will be removed from likes`);
      return null;
    }
    // For other errors, log and return null but don't remove from liked IDs
    console.error(`[fetchEventData] Failed to fetch event ${eventId}:`, error);
    throw error; // Re-throw to signal that fetch failed for reasons other than 404
  }
};

export const useLikesStore = create<LikesState>()(
  persist(
    (set, get) => ({
      likedEvents: {},
      likedEventIds: new Set(),
      isLoading: false,

      isLiked: (eventId: string) => {
        const state = get();
        const likedEventIds = ensureSet(state.likedEventIds);
        return likedEventIds.has(eventId);
      },
      
      likeEvent: (event: Event) => {
        set((state) => {
          const newLikedEvents = { ...state.likedEvents, [event.id]: event };
          const currentIds = ensureSet(state.likedEventIds);
          const newLikedEventIds = new Set(currentIds);
          newLikedEventIds.add(event.id);
          
          return {
            likedEvents: newLikedEvents,
            likedEventIds: newLikedEventIds,
          };
        });
      },
      
      unlikeEvent: (eventId: string) => {
        set((state) => {
          const newLikedEvents = { ...state.likedEvents };
          delete newLikedEvents[eventId];
          
          const currentIds = ensureSet(state.likedEventIds);
          const newLikedEventIds = new Set(currentIds);
          newLikedEventIds.delete(eventId);
          
          console.log('newLikedEvents: ', newLikedEvents);
          return {
            likedEvents: newLikedEvents,
            likedEventIds: newLikedEventIds,
          };
        });
      },
      
      toggleLike: (event: Event) => {
        const { isLiked, likeEvent, unlikeEvent } = get();
        const currentlyLiked = isLiked(event.id);
        
        if (currentlyLiked) {
          unlikeEvent(event.id);
          return false;
        } else {
          likeEvent(event);
          return true;
        }
      },
      
      getLikedEvents: () => {
        const state = get();
        const likedEventIds = ensureSet(state.likedEventIds);
        const cachedEvents = state.likedEvents;

        // Return cached events that are still in the liked IDs set
        const validEvents = Object.values(cachedEvents).filter(event =>
          likedEventIds.has(event.id)
        );

        // Trigger lazy loading for missing events (async, non-blocking)
        const missingIds = Array.from(likedEventIds).filter(id => !cachedEvents[id]);
        if (missingIds.length > 0 && !state.isLoading) {
          // Fetch missing events in background
          Promise.all(missingIds.map(id => get().refreshLikedEvent(id))).catch(err => {
            console.error('[getLikedEvents] Failed to fetch missing events:', err);
          });
        }

        return validEvents;
      },
      
      getLikedEventsCount: () => {
        // Count based on liked IDs (source of truth)
        const likedEventIds = ensureSet(get().likedEventIds);
        return likedEventIds.size;
      },

      getLikedEventsByDay: () => {
        // Use getLikedEvents() which handles lazy loading
        const events = get().getLikedEvents();
        const groupedByDay: Record<string, Event[]> = {};

        events.forEach(event => {
          const dayKey = formatDayKey(event.startAt); // Amsterdam-local YYYY-MM-DD
          if (!groupedByDay[dayKey]) groupedByDay[dayKey] = [];
          groupedByDay[dayKey].push(event);
        });

        // Sort events within each day by start time
        Object.keys(groupedByDay).forEach(day => {
          groupedByDay[day].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
        });

        return groupedByDay;
      },

      hasClash: (event: Event) => {
        // Use getLikedEvents() to get cached events
        const likedEvents = get().getLikedEvents();

        // Don't check clash against itself if it's already liked
        const likedEventIds = ensureSet(get().likedEventIds);
        if (likedEventIds.has(event.id)) {
          return false;
        }

        // Check if event overlaps with any liked event
        return likedEvents.some(likedEvent => eventsOverlap(event, likedEvent));
      },

      refreshLikedEvents: async () => {
        const state = get();
        const likedEventIds = ensureSet(state.likedEventIds);

        if (likedEventIds.size === 0) return;

        set({ isLoading: true });

        try {
          const eventIds = Array.from(likedEventIds);
          const fetchResults = await Promise.allSettled(
            eventIds.map(id => fetchEventData(id))
          );

          const newLikedEvents: Record<string, Event> = {};
          const idsToRemove: string[] = [];

          fetchResults.forEach((result, index) => {
            const eventId = eventIds[index];

            if (result.status === 'fulfilled') {
              if (result.value === null) {
                // Event not found (404), mark for removal
                idsToRemove.push(eventId);
              } else {
                // Event fetched successfully
                newLikedEvents[eventId] = result.value;
              }
            } else {
              // Other errors: keep the ID but log the error
              console.warn(`[refreshLikedEvents] Failed to fetch event ${eventId}, keeping ID for retry`);
            }
          });

          set(state => {
            const updatedEventIds = ensureSet(state.likedEventIds);
            idsToRemove.forEach(id => updatedEventIds.delete(id));

            return {
              likedEvents: newLikedEvents,
              likedEventIds: updatedEventIds,
              isLoading: false,
            };
          });

          if (idsToRemove.length > 0) {
            console.log(`[refreshLikedEvents] Removed ${idsToRemove.length} non-existent events:`, idsToRemove);
          }
        } catch (error) {
          console.error('[refreshLikedEvents] Unexpected error:', error);
          set({ isLoading: false });
        }
      },

      refreshLikedEvent: async (eventId: string) => {
        try {
          const event = await fetchEventData(eventId);

          if (event === null) {
            // Event not found (404), remove from likes
            set(state => {
              const newLikedEvents = { ...state.likedEvents };
              delete newLikedEvents[eventId];

              const updatedEventIds = ensureSet(state.likedEventIds);
              updatedEventIds.delete(eventId);

              return {
                likedEvents: newLikedEvents,
                likedEventIds: updatedEventIds,
              };
            });
            console.log(`[refreshLikedEvent] Removed non-existent event ${eventId}`);
          } else {
            // Event fetched successfully, update cache
            set(state => ({
              likedEvents: {
                ...state.likedEvents,
                [eventId]: event,
              },
            }));
          }
        } catch (error) {
          // Other errors: keep the event ID, log error
          console.warn(`[refreshLikedEvent] Failed to fetch event ${eventId}:`, error);
        }
      },
    }),
    {
      name: 'likes-storage', // Key for AsyncStorage
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        // Only persist event IDs, not the full event objects
        likedEventIds: Array.from(state.likedEventIds), // Convert Set to Array for storage
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Convert Array back to Set after rehydration
          if (Array.isArray(state.likedEventIds)) {
            state.likedEventIds = new Set(state.likedEventIds);
          } else {
            state.likedEventIds = new Set();
          }

          // Initialize empty runtime cache (will be populated on-demand)
          state.likedEvents = {};
          state.isLoading = false;

          // Fetch event data for all liked IDs in the background
          const eventIds = Array.from(state.likedEventIds as Set<string>);
          if (eventIds.length > 0) {
            console.log(`[useLikesStore] Rehydrated ${eventIds.length} liked event IDs, fetching data...`);

            // Use setTimeout to avoid blocking the rehydration process
            setTimeout(() => {
              useLikesStore.getState().refreshLikedEvents();
            }, 100);
          }
        }
      },
    }
  )
);
