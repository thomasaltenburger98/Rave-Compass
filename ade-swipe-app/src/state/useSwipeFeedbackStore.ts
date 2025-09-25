import { create } from 'zustand';

interface SwipeFeedbackState {
  highlightDislike: boolean;
  highlightLike: boolean;
  previewDislike: boolean;
  previewLike: boolean;
  setPreview: (type: 'like' | 'dislike' | null) => void;
  triggerHighlight: (type: 'like' | 'dislike', durationMs?: number) => void;
  reset: () => void;
}

export const useSwipeFeedbackStore = create<SwipeFeedbackState>((set, get) => ({
  highlightDislike: false,
  highlightLike: false,
  previewDislike: false,
  previewLike: false,
  setPreview: (type) => {
    if (type === 'dislike') {
      set({ previewDislike: true, previewLike: false });
    } else if (type === 'like') {
      set({ previewDislike: false, previewLike: true });
    } else {
      set({ previewDislike: false, previewLike: false });
    }
  },
  triggerHighlight: (type, durationMs = 450) => {
    if (type === 'dislike') {
      set({ highlightDislike: true });
    } else {
      set({ highlightLike: true });
    }
    // Auto reset after duration
    setTimeout(() => {
      const current = get();
      if (type === 'dislike' && current.highlightDislike) {
        set({ highlightDislike: false });
      } else if (type === 'like' && current.highlightLike) {
        set({ highlightLike: false });
      }
    }, durationMs);
  },
  reset: () => set({ highlightDislike: false, highlightLike: false, previewDislike: false, previewLike: false })
}));
