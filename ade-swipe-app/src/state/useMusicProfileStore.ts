import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MusicProfile, MusicProfileSchema } from '@/schemas/musicProfile';
import { getMusicFacets, getMusicGenres, getUpdateUserGenreProfile, getUserGenreProfile } from '@/api/endpoints';
import { MusicFacet, MusicGenre, UserGenreProfile } from '@/utils/types';

interface MusicProfileState {
  selectedGenres: string[];
  facets: Record<string, number>;
  availableFacets: MusicFacet[];
  availableGenres: MusicGenre[];
  isLoading: boolean;
  lastSaved: Date | null;
  hasChanges: boolean;
  userProfile: UserGenreProfile | null;
  isLoadingUserProfile: boolean;

  // Actions
  toggleGenre: (genreId: string) => void;
  setFacet: (facetId: string, value: number) => void;
  resetProfile: () => void;
  saveProfile: () => Promise<void>;
  loadProfile: () => Promise<void>;
  loadUserProfile: () => Promise<void>;
  loadStaticData: () => Promise<void>;
  validateProfile: () => { isValid: boolean; errors: string[] };
  getProfileSummary: () => { genres: string[]; topFacets: { id: string; label: string; value: number }[] };
}

// Default facet values (5 = middle of 1-10 scale) - will be populated after data load
let defaultFacets: Record<string, number> = {};

export const useMusicProfileStore = create<MusicProfileState>()(
  persist(
    (set, get) => ({
      selectedGenres: [],
      facets: {},
      availableFacets: [],
      availableGenres: [],
      isLoading: false,
      lastSaved: null,
      hasChanges: false,
      userProfile: null,
      isLoadingUserProfile: false,

      toggleGenre: (genreId: string) => {
        set((state) => {
          const isSelected = state.selectedGenres.includes(genreId);
          const newSelectedGenres = isSelected
            ? state.selectedGenres.filter(id => id !== genreId)
            : [...state.selectedGenres, genreId];

          return {
            selectedGenres: newSelectedGenres,
            hasChanges: true
          };
        });
      },

      setFacet: (facetId: string, value: number) => {
        set((state) => ({
          facets: { ...state.facets, [facetId]: Math.max(1, Math.min(10, value)) },
          hasChanges: true
        }));
      },

      resetProfile: () => {
        set({
          selectedGenres: [],
          facets: defaultFacets,
          hasChanges: false,
          userProfile: null
        });
      },

      saveProfile: async () => {
        const state = get();
        set({ isLoading: true });

        try {
          const profile: MusicProfile = {
            selectedGenres: state.selectedGenres,
            facets: state.facets,
            timestamp: new Date()
          };
          const selectedGenreMap: Record<string, number> = Object.fromEntries(
            profile.selectedGenres.map(s => [s,1])
          )
          const facetMap: Record<string, number> = Object.fromEntries(
            Object.entries(profile.facets).map(([facetId, value]) => [facetId, value/10])
          );

          // Validate before saving
          const validation = MusicProfileSchema.safeParse(profile);
          if (!validation.success) {
            throw new Error(`Validation failed: ${validation.error.message}`);
          }

          await getUpdateUserGenreProfile({ genreScores: selectedGenreMap, facetScores: facetMap });

          // Save to AsyncStorage (already handled by persist middleware)
          set({
            lastSaved: new Date(),
            hasChanges: false,
            isLoading: false
          });

          console.log('Music profile saved successfully');
        } catch (error) {
          console.error('Failed to save music profile:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      loadProfile: async () => {
        set({ isLoading: true });

        try {
          // Profile is automatically loaded by persist middleware
          // This method can be used for manual reloading or API sync
          set({ isLoading: false });
        } catch (error) {
          console.error('Failed to load music profile:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      loadUserProfile: async () => {
        set({ isLoadingUserProfile: true });

        try {
          const userProfile = await getUserGenreProfile();
          console.log('userProfile: ', userProfile);

          // Handle case where API returns successful response but empty/null data
          if (!userProfile || (!userProfile.genreScores && !userProfile.facetScores)) {
            console.log('No user profile found, using defaults');
            set({
              isLoadingUserProfile: false,
              userProfile: null
            });
            return;
          }

          // Convert user profile data to UI state
          const selectedGenres: string[] = [];
          const facets: Record<string, number> = {};

          // Convert genre scores to selected genres (score > 0 = selected)
          if (userProfile.genreScores) {
            Object.entries(userProfile.genreScores).forEach(([genreId, score]) => {
              if (score > 0) {
                selectedGenres.push(genreId);
              }
            });
          }

          // Convert facet scores to slider values (assuming scores are already 1-10 scale)
          if (userProfile.facetScores) {
            Object.entries(userProfile.facetScores).forEach(([facetId, score]) => {
              console.log('facet ' + facetId + ' score: ' + score);
              facets[facetId] = Math.max(1, Math.min(10, score*10));
            });
          }

          // Update the store with user profile data
          set({
            userProfile,
            selectedGenres,
            facets,
            isLoadingUserProfile: false,
            hasChanges: false, // Profile loaded from backend, no changes yet
            lastSaved: userProfile.updatedAt
          });

          console.log('User profile loaded successfully:', {
            genres: selectedGenres.length,
            facets: Object.keys(facets).length
          });
        } catch (error) {
          console.error('Failed to load user profile:', error);
          set({ isLoadingUserProfile: false });

          // Don't throw error to allow graceful fallback to defaults
          // The UI should handle the case where userProfile is null
        }
      },

      loadStaticData: async () => {
        try {
          const [facets, genres] = await Promise.all([
            getMusicFacets(),
            getMusicGenres()
          ]);

          // Initialize default facets
          const newDefaultFacets = facets.reduce((acc, facet) => {
            acc[facet.id] = 5;
            return acc;
          }, {} as Record<string, number>);

          defaultFacets = newDefaultFacets;

          set((state) => ({
            availableFacets: facets,
            availableGenres: genres,
            // Only set default facets if no facets are set and no user profile is loaded
            facets: Object.keys(state.facets).length === 0 && !state.userProfile ? newDefaultFacets : state.facets
          }));
        } catch (error) {
          console.error('Failed to load static music data:', error);
          // Fallback to empty arrays
          set({ availableFacets: [], availableGenres: [] });
        }
      },

      validateProfile: () => {
        const state = get();
        const profile = {
          selectedGenres: state.selectedGenres,
          facets: state.facets
        };

        const validation = MusicProfileSchema.safeParse(profile);

        if (validation.success) {
          return { isValid: true, errors: [] };
        } else {
          const errors = validation.error.errors.map(err => err.message);
          return { isValid: false, errors };
        }
      },

      getProfileSummary: () => {
        const state = get();

        // Get top 3 facets with values != 5 (non-default)
        const topFacets = Object.entries(state.facets)
          .filter(([_, value]) => value !== 5)
          .sort(([, a], [, b]) => Math.abs(b - 5) - Math.abs(a - 5))
          .slice(0, 3)
          .map(([id, value]) => {
            const facet = state.availableFacets.find(f => f.id === id);
            return {
              id,
              label: facet?.label || id,
              value
            };
          });

        return {
          genres: state.selectedGenres,
          topFacets
        };
      }
    }),
    {
      name: 'music-profile-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedGenres: state.selectedGenres,
        facets: state.facets,
        lastSaved: state.lastSaved
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // hasChanges will be set to false after rehydration
          state.hasChanges = false;

          // Load static data after rehydration
          setTimeout(() => {
            useMusicProfileStore.getState().loadStaticData();
          }, 0);
        }
      }
    }
  )
);