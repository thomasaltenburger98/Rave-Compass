import { create } from 'zustand';

type UIState = {
  theme: 'dark';
  modals: Record<string, boolean>;
  setModal: (key: string, open: boolean) => void;
};

export const useUIStore = create<UIState>((set) => ({
  theme: 'dark',
  modals: {},
  setModal: (key, open) => set((s) => ({ modals: { ...s.modals, [key]: open } })),
}));


