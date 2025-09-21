import { useFilterStore } from '@/state/useFilterStore';
import { useUserGenreProfileQuery } from '@/api/hooks';

export function usePersonalizedFilter() {
  const { personalizedEvents, setPersonalizedEvents } = useFilterStore();
  const { data: genreProfile, isLoading, error, isSuccess } = useUserGenreProfileQuery();

  const hasGenreProfile = isSuccess && genreProfile && Object.keys(genreProfile).length > 0;
  const hasPersonalizedData = hasGenreProfile && !isLoading;

  return {
    personalizedEvents,
    hasPersonalizedData,
    isLoadingProfile: isLoading,
    hasGenreProfile,
    genreProfile,
    profileError: error,
    setPersonalizedEvents
  };
}