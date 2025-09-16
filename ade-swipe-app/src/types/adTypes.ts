export interface VideoLifecycleEvents {
  onVideoStart: () => void;
  onVideoPause: () => void;
  onVideoEnd: () => void;
  onVideoMute: () => void;
  onVideoProgress: (progress: number, duration: number) => void;
}

export interface AdDisplayState {
  isInitialized: boolean;
  isLoading: boolean;
  isDisplaying: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  progress: number;
  displayStartTime: number;
  minimumDisplayCompleted: boolean;
  canProceedToContent: boolean;
}

export interface AdError {
  code: string;
  message: string;
  type: 'NETWORK' | 'NO_AD' | 'VIDEO_PLAYBACK' | 'SDK_ERROR' | 'TIMEOUT';
}

export interface AdManagerConfig {
  minimumDisplayTime: number; // seconds
  requestTimeout: number; // milliseconds
  maxRetries: number;
}