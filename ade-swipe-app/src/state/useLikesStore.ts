import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event } from '@/utils/types';
import { formatDayKey } from '@/utils/format';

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
