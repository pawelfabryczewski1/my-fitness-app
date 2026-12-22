import { create } from 'zustand';

export type PanelVariant = 'default' | 'player';

interface OpenOptions {
  variant?: PanelVariant;
  autoPaused?: boolean;
  /** Your own notes for this exercise in the workout it was opened from. */
  notes?: string;
  onClose?: (resume: boolean) => void;
}

interface ExplainerUI {
  exerciseId?: string;
  variant: PanelVariant;
  /** Player only: the timer was paused because the panel opened, so closing offers Resume. */
  autoPaused: boolean;
  notes?: string;
  /** Called after the panel closes; `resume` is true when the user tapped Resume. */
  onClose?: (resume: boolean) => void;
  open: (exerciseId: string, opts?: OpenOptions) => void;
  /** Show another exercise in the same panel (easier / harder links). */
  swap: (exerciseId: string) => void;
  close: (resume?: boolean) => void;
}

export const useExplainerUI = create<ExplainerUI>()((set, get) => ({
  variant: 'default',
  autoPaused: false,
  open: (exerciseId, opts = {}) => set({ exerciseId, variant: opts.variant ?? 'default', autoPaused: !!opts.autoPaused, notes: opts.notes, onClose: opts.onClose }),
  swap: (exerciseId) => set({ exerciseId, notes: undefined }),
  close: (resume = false) => {
    const cb = get().onClose;
    set({ exerciseId: undefined, onClose: undefined, autoPaused: false, notes: undefined });
    cb?.(resume);
  },
}));

export const openExplainer = (id: string) => useExplainerUI.getState().open(id);
