import { useEffect, useState } from 'react';
import { useUserGenreProfileQuery } from '@/api/hooks';
import { useAdDisplayStore } from '@/state/useAdDisplayStore';

export const useSwipeResultsWithAds = (userId: string) => {
  const queryResult = useUserGenreProfileQuery(userId);
  const adState = useAdDisplayStore();
  const [showContent, setShowContent] = useState(false);

  const shouldShowAd = (queryResult.isLoading || adState.isDisplaying) && !adState.error;
  const apiLoadingComplete = !queryResult.isLoading;

  useEffect(() => {
    // Reset content visibility when query starts loading
    if (queryResult.isLoading) {
      setShowContent(false);
    }
  }, [queryResult.isLoading]);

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