import { create } from 'zustand';
import { NativeAd } from 'react-native-google-mobile-ads';
import adManager from '@/services/AdManagerService';

interface AdDisplayStore {
  // Ad loading states
  isInitialized: boolean;
  isLoading: boolean;
  isDisplaying: boolean;
  error: string | null;

  // Video progress states
  currentTime: number;
  duration: number;
  progress: number;

  // Timing control
  displayStartTime: number;
  minimumDisplayCompleted: boolean;
  canProceedToContent: boolean;

  // Ad instance
  currentAd: NativeAd | null;

  // Actions
  initializeAd: () => Promise<void>;
  startAdDisplay: () => void;
  updateProgress: (currentTime: number, duration: number) => void;
  handleAdCompletion: () => void;
  resetAdState: () => void;
  setError: (error: string | null) => void;
  checkCanProceed: (apiLoadingComplete: boolean) => boolean;
}

export const useAdDisplayStore = create<AdDisplayStore>((set, get) => ({
  // Initial state
  isInitialized: false,
  isLoading: false,
  isDisplaying: false,
  error: null,
  currentTime: 0,
  duration: 0,
  progress: 0,
  displayStartTime: 0,
  minimumDisplayCompleted: false,
  canProceedToContent: false,
  currentAd: null,

  // Actions
  initializeAd: async () => {
    const state = get();
    if (state.isLoading || state.isDisplaying) return;

    set({ isLoading: true, error: null });

    try {
      await adManager.initialize();
      const ad = await adManager.loadNativeVideoAd('swipe-results');

      set({
        isInitialized: true,
        isLoading: false,
        currentAd: ad,
        error: null,
      });
    } catch (error) {
      console.error('Failed to initialize ad:', error);
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load ad',
        isInitialized: false,
      });
    }
  },

  startAdDisplay: () => {
    const state = get();
    if (!state.currentAd || state.isDisplaying) return;

    const now = Date.now();
    set({
      isDisplaying: true,
      displayStartTime: now,
      minimumDisplayCompleted: false,
      canProceedToContent: false,
      currentTime: 0,
      duration: 0,
      progress: 0,
    });

    // Start minimum display timer (12 seconds)
    const config = adManager.getConfig();
    setTimeout(() => {
      const currentState = get();
      if (currentState.isDisplaying) {
        set({ minimumDisplayCompleted: true });
        // Check if we can proceed after minimum time is met
        get().checkCanProceed(true); // Assume API might be done by now
      }
    }, config.minimumDisplayTime * 1000);
  },

  updateProgress: (currentTime: number, duration: number) => {
    const state = get();
    if (!state.isDisplaying) return;

    const progress = duration > 0 ? currentTime / duration : 0;
    const elapsedDisplayTime = Date.now() - state.displayStartTime;
    const config = adManager.getConfig();
    const minTimeProgress = elapsedDisplayTime / (config.minimumDisplayTime * 1000);

    // Use the maximum of video progress and minimum time progress
    const combinedProgress = Math.max(progress, Math.min(minTimeProgress, 1));

    set({
      currentTime,
      duration,
      progress: combinedProgress,
    });
  },

  handleAdCompletion: () => {
    set({
      isDisplaying: false,
      canProceedToContent: true,
      progress: 1,
    });
  },

  checkCanProceed: (apiLoadingComplete: boolean) => {
    const state = get();
    const canProceed = state.minimumDisplayCompleted && apiLoadingComplete;

    if (canProceed && state.isDisplaying) {
      set({ canProceedToContent: true });
    }

    return canProceed;
  },

  resetAdState: () => {
    set({
      isLoading: false,
      isDisplaying: false,
      error: null,
      currentTime: 0,
      duration: 0,
      progress: 0,
      displayStartTime: 0,
      minimumDisplayCompleted: false,
      canProceedToContent: false,
      currentAd: null,
    });
  },

  setError: (error: string | null) => {
    set({ error, isLoading: false, isDisplaying: false });
  },
}));