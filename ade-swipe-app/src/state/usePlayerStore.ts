import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

type PlayerSource = 'apple' | 'soundcloud' | 'spotify' | 'youtube' | undefined;

type PlayerMetadata = {
  spotifyArtistId?: string;
  soundcloudUrl?: string;
  youtubeVideoId?: string;
  thumbnailUrl?: string;
  embedType?: 'widget' | 'preview' | 'fallback';
};

type CurrentTrack = {
  trackId: string; 
  artistId?: string; 
  trackTitle?: string; 
  artistName?: string;
  genre?: string;
  metadata?: PlayerMetadata;
};

type PlayerState = {
  current?: CurrentTrack;
  isPlaying: boolean;
  //progress: number;
  duration: number;
  source: PlayerSource;
  // For one-at-a-time playback control
  activePlayerId?: string;
  lastActiveTime: number;
  // Error handling
  hasError: boolean;
  errorMessage?: string;
  
  // Actions
  play: (item: { 
    trackId: string; 
    artistId?: string; 
    trackTitle?: string; 
    artistName?: string; 
    source?: PlayerSource; 
    metadata?: PlayerMetadata;
    playerId?: string;
    genre?: string;
  }) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  //setProgress: (p: number, d?: number) => void;
  setError: (error: string) => void;
  clearError: () => void;
  // One-at-a-time playback control
  requestPlayback: (playerId: string, trackId: string) => boolean;
  releasePlayback: (playerId: string) => void;
};

export const usePlayerStore = create<PlayerState>()(
  subscribeWithSelector((set, get) => ({
    current: undefined,
    isPlaying: false,
    //progress: 0,
    duration: 0,
    source: undefined,
    activePlayerId: undefined,
    lastActiveTime: 0,
    hasError: false,
    errorMessage: undefined,
    
    play: (item) => {
      const now = Date.now();
      const state = get();
      
      // Stop any currently playing track from a different player
      if (state.activePlayerId && state.activePlayerId !== item.playerId) {
        console.log('Stopping previous player:', state.activePlayerId, 'for new player:', item.playerId);
      }
      
      set({ 
        current: { 
          trackId: item.trackId, 
          artistId: item.artistId, 
          trackTitle: item.trackTitle, 
          artistName: item.artistName,
          metadata: item.metadata,
          genre: item.genre
        }, 
        isPlaying: true, 
        source: item.source,
        activePlayerId: item.playerId,
        lastActiveTime: now,
        hasError: false,
        errorMessage: undefined,
        //progress: 0
      });
    },
    
    pause: () => set({ isPlaying: false }),
    
    resume: () => {
      const state = get();
      if (state.current) {
        set({ isPlaying: true, lastActiveTime: Date.now() });
      }
    },
    
    stop: () => set({ 
      isPlaying: false, 
      //progress: 0, 
      duration: 0, 
      current: undefined,
      activePlayerId: undefined,
      hasError: false,
      errorMessage: undefined
    }),
    
    /* setProgress: (p, d) => set((s) => ({ 
      progress: p, 
      duration: d ?? s.duration,
      lastActiveTime: Date.now()
    })), */
    
    setError: (error: string) => set({ 
      hasError: true, 
      errorMessage: error,
      isPlaying: false
    }),
    
    clearError: () => set({ 
      hasError: false, 
      errorMessage: undefined
    }),
    
    requestPlayback: (playerId: string, trackId: string): boolean => {
      const state = get();
      
      // If no active player or same player, grant permission
      if (!state.activePlayerId || state.activePlayerId === playerId) {
        return true;
      }
      
      // If different player is active, check if it's been inactive for a while
      const timeSinceLastActive = Date.now() - state.lastActiveTime;
      const INACTIVE_THRESHOLD = 5000; // 5 seconds
      
      if (timeSinceLastActive > INACTIVE_THRESHOLD) {
        // Previous player seems inactive, grant permission
        console.log('Granting playback to', playerId, '(previous player inactive)');
        return true;
      }
      
      // Deny permission - another player is actively playing
      console.log('Denying playback to', playerId, '(another player active)');
      return false;
    },
    
    releasePlayback: (playerId: string) => {
      const state = get();
      if (state.activePlayerId === playerId) {
        set({ 
          isPlaying: false,
          activePlayerId: undefined
        });
      }
    }
  }))
);


