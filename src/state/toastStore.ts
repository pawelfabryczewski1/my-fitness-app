import { create } from 'zustand';

interface ToastState { text: string | null; show: (text: string) => void; hide: () => void }

/** One short confirmation at a time, shown over any screen (ToastHost). */
export const useToast = create<ToastState>()((set) => ({
  text: null,
  show: (text) => set({ text }),
  hide: () => set({ text: null }),
}));
