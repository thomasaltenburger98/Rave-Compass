import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event } from '@/utils/types';
import { formatDayKey } from '@/utils/format';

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
  likedEvents: Record<string, Event>; // compositeKey ("id|startAt") -> Event
  likedEventIds: Set<string>; // For quick lookup
  isLiked: (eventId: string) => boolean;
  likeEvent: (event: Event) => void;
  unlikeEvent: (eventId: string) => void;
  toggleLike: (event: Event) => boolean; // Returns new liked state
  getLikedEvents: () => Event[];
  getLikedEventsCount: () => number;
  getLikedEventsByDay: () => Record<string, Event[]>;
  hasClash: (event: Event) => boolean;
};

// Helper function to ensure Set is properly initialized
const ensureSet = (value: any): Set<string> => {
  if (value instanceof Set) return value;
  if (Array.isArray(value)) return new Set(value);
  return new Set();
};

export const useLikesStore = create<LikesState>()(
  persist(
    (set, get) => ({
      likedEvents: {},
      likedEventIds: new Set(),
      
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
        return Object.values(get().likedEvents);
      },
      
      getLikedEventsCount: () => {
        // Count actual liked event instances, not just unique IDs
        return Object.values(get().likedEvents).length;
      },

      getLikedEventsByDay: () => {
        console.log('likedEvents: ', get().likedEvents);
        const events = Object.values(get().likedEvents);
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
        const likedEvents = Object.values(get().likedEvents);

        // Don't check clash against itself if it's already liked
        const likedEventIds = ensureSet(get().likedEventIds);
        if (likedEventIds.has(event.id)) {
          return false;
        }

        // Check if event overlaps with any liked event
        return likedEvents.some(likedEvent => eventsOverlap(event, likedEvent));
      },
    }),
    {
      name: 'likes-storage', // Key for AsyncStorage
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        likedEvents: state.likedEvents,
        likedEventIds: Array.from(state.likedEventIds), // Convert Set to Array for storage
      }),
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.likedEventIds)) {
          // Convert Array back to Set after rehydration
          state.likedEventIds = new Set(state.likedEventIds);
        }
      },
    }
  )
);
