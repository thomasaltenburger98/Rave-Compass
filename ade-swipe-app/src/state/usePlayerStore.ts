import { create } from 'zustand';

type PlayerSource = 'apple' | 'soundcloud' | 'spotify' | 'youtube' | undefined;

type PlayerState = {
  current?: { 
    trackId: string; 
    artistId?: string; 
    trackTitle?: string; 
    artistName?: string; 
  };
  isPlaying: boolean;
  progress: number;
  duration: number;
  source: PlayerSource;
  play: (item: { 
    trackId: string; 
    artistId?: string; 
    trackTitle?: string; 
    artistName?: string; 
    source?: PlayerSource; 
  }) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setProgress: (p: number, d?: number) => void;
};

export const usePlayerStore = create<PlayerState>((set) => ({
  current: undefined,
  isPlaying: false,
  progress: 0,
  duration: 0,
  source: undefined,
  play: (item) => set({ 
    current: { 
      trackId: item.trackId, 
      artistId: item.artistId, 
      trackTitle: item.trackTitle, 
      artistName: item.artistName 
    }, 
    isPlaying: true, 
    source: item.source 
  }),
  pause: () => set({ isPlaying: false }),
  resume: () => set({ isPlaying: true }),
  stop: () => set({ isPlaying: false, progress: 0, duration: 0, current: undefined }),
  setProgress: (p, d) => set((s) => ({ progress: p, duration: d ?? s.duration })),
}));


