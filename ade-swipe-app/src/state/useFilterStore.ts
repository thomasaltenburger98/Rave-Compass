import { create } from 'zustand';
import { Event } from '@/utils/types';

export interface FilterState {
  // Search and basic filters
  searchQuery: string;
  selectedGenres: string[];
  selectedVibes: string[];
  distanceFilter: '15' | '30' | null;
  personalizedEvents: boolean;
  sortBy: 'likes' | 'time' | 'distance';
  dateFilter: 'today' | 'all' | null;

  // Shared displayed events for Map
  displayedEvents: Event[];

  // Event updates tracking (for like changes, etc.)
  eventUpdates: Record<string, Partial<Event>>;

  // Actions
  setSearchQuery: (query: string) => void;
  setSelectedGenres: (genres: string[]) => void;
  setSelectedVibes: (vibes: string[]) => void;
  setDistanceFilter: (filter: '15' | '30' | null) => void;
  setPersonalizedEvents: (enabled: boolean, hasGenreProfile?: boolean) => void;
  setSortBy: (sort: 'likes' | 'time' | 'distance') => void;
  setDateFilter: (filter: 'today' | 'all' | null) => void;
  setDisplayedEvents: (events: Event[]) => void;
  updateEvent: (eventId: string, updates: Partial<Event>) => void;
  clearEventUpdates: () => void;

  // Helper actions
  toggleGenre: (genre: string) => void;
  toggleVibe: (vibe: string) => void;
  clearAllFilters: () => void;
}

export const useFilterStore = create<FilterState>((set, get) => ({
  // Initial state
  searchQuery: '',
  selectedGenres: [],
  selectedVibes: [],
  distanceFilter: null,
  personalizedEvents: false,
  sortBy: 'likes',
  dateFilter: null,
  displayedEvents: [],
  eventUpdates: {},
  
  // Actions
  setSearchQuery: (query: string) => set({ searchQuery: query }),
  
  setSelectedGenres: (genres: string[]) => set({ selectedGenres: genres }),
  
  setSelectedVibes: (vibes: string[]) => set({ selectedVibes: vibes }),
  
  setDistanceFilter: (filter: '15' | '30' | null) => set({ distanceFilter: filter }),
  
  setPersonalizedEvents: (enabled: boolean) => set({ personalizedEvents: enabled }),
  
  setSortBy: (sort: 'likes' | 'time' | 'distance') => set({ sortBy: sort }),

  setDateFilter: (filter: 'today' | 'all' | null) => set({ dateFilter: filter }),

  setDisplayedEvents: (events: Event[]) => set({ displayedEvents: events }),

  updateEvent: (eventId: string, updates: Partial<Event>) => {
    const { eventUpdates } = get();
    set({
      eventUpdates: {
        ...eventUpdates,
        [eventId]: {
          ...eventUpdates[eventId],
          ...updates,
        },
      },
    });
  },

  clearEventUpdates: () => set({ eventUpdates: {} }),
  
  // Helper actions
  toggleGenre: (genre: string) => {
    const { selectedGenres } = get();
    const newGenres = selectedGenres.includes(genre)
      ? selectedGenres.filter(g => g !== genre)
      : [...selectedGenres, genre];
    set({ selectedGenres: newGenres });
  },
  
  toggleVibe: (vibe: string) => {
    const { selectedVibes } = get();
    const newVibes = selectedVibes.includes(vibe)
      ? selectedVibes.filter(v => v !== vibe)
      : [...selectedVibes, vibe];
    set({ selectedVibes: newVibes });
  },
  
  clearAllFilters: () => set({
    searchQuery: '',
    selectedGenres: [],
    selectedVibes: [],
    distanceFilter: null,
    personalizedEvents: false,
    sortBy: 'likes',
    dateFilter: null,
  }),
}));
