import { useFilterStore } from '@/state/useFilterStore';
import { useUserGenreProfileQuery } from '@/api/hooks';

export function usePersonalizedFilter(userId?: string) {
  const { personalizedEvents, setPersonalizedEvents } = useFilterStore();
  const { data: genreProfile, isLoading, error, isSuccess } = useUserGenreProfileQuery(userId || '');

  const hasGenreProfile = isSuccess && genreProfile && Object.keys(genreProfile).length > 0;
  const hasPersonalizedData = hasGenreProfile && !isLoading;

  const togglePersonalizedEvents = (enabled: boolean) => {
    if (enabled && !hasPersonalizedData) {
      console.warn('Cannot enable personalized events: Genre profile not available or still loading');
      return false; // Indicate the action was prevented
    }

    setPersonalizedEvents(enabled, hasGenreProfile);
    return true; // Indicate the action was successful
  };

  return {
    personalizedEvents,
    togglePersonalizedEvents,
    canEnablePersonalized: hasPersonalizedData,
    isLoadingProfile: isLoading,
    hasGenreProfile,
    genreProfile,
    profileError: error,
  };
}