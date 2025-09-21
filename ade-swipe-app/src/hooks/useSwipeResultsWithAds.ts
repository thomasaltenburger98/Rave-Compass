import { useEffect, useState } from 'react';
import { useGenerateUserGenreProfileQuery, useUserGenreProfileQuery } from '@/api/hooks';
import { useAdDisplayStore } from '@/state/useAdDisplayStore';

export const useSwipeResultsWithAds = (userId: string) => {
  const [showContent, setShowContent] = useState(false);
  const adState = useAdDisplayStore();

  // Start data fetching immediately when component mounts (parallel to ad display)
  /* const queryResult = useUserGenreProfileQuery(userId, {
    enabled: true, // Always enabled to start fetching immediately
  }); */
  const queryResult = useGenerateUserGenreProfileQuery();

  const apiLoadingComplete = !queryResult.isLoading && queryResult.data !== undefined;
  // Show ad if data is loading OR if ad minimum display time hasn't completed
  // This ensures ads show for minimum duration even if data loads immediately
  const shouldShowAd = (!apiLoadingComplete || !adState.minimumDisplayCompleted) && !adState.error;

  useEffect(() => {
    // Reset content visibility when starting fresh
    if (queryResult.isLoading && !apiLoadingComplete) {
      setShowContent(false);
    }
  }, [queryResult.isLoading, apiLoadingComplete]);

  const handleContentReady = () => {
    setShowContent(true);
  };

  return {
    ...queryResult,
    shouldShowAd,
    shouldShowContent: showContent && apiLoadingComplete && !queryResult.isLoading,
    apiLoadingComplete,
    adProgress: adState.progress,
    adError: adState.error,
    onContentReady: handleContentReady,
  };
};