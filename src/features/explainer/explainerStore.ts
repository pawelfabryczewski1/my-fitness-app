import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ExplainerTab } from '../../domain/explainer/explainer';

export type PanelVariant = 'default' | 'player';

interface ExplainerUI {
  exerciseId?: string;
  variant: PanelVariant;
  /** Player only: the timer was paused because the panel opened, so closing offers Resume. */
  autoPaused: boolean;
  /** Called after the panel closes; `resume` is true when the user tapped Resume. */
  onClose?: (resume: boolean) => void;
  lastTab: ExplainerTab;
  open: (exerciseId: string, opts?: { variant?: PanelVariant; autoPaused?: boolean; onClose?: (resume: boolean) => void }) => void;
  /** Show another exercise in the same panel (easier / harder links). */
  swap: (exerciseId: string) => void;
  close: (resume?: boolean) => void;
  setTab: (tab: ExplainerTab) => void;
}

export const useExplainerUI = create<ExplainerUI>()(
  persist(
    (set, get) => ({
      variant: 'default',
      autoPaused: false,
      lastTab: 'guide',
      open: (exerciseId, opts = {}) => set({ exerciseId, variant: opts.variant ?? 'default', autoPaused: !!opts.autoPaused, onClose: opts.onClose }),
      swap: (exerciseId) => set({ exerciseId }),
      close: (resume = false) => {
        const cb = get().onClose;
        set({ exerciseId: undefined, onClose: undefined, autoPaused: false });
        cb?.(resume);
      },
      setTab: (lastTab) => set({ lastTab }),
    }),
    { name: 'levelapp-explainer', partialize: (s) => ({ lastTab: s.lastTab }) },
  ),
);

export const openExplainer = (id: string) => useExplainerUI.getState().open(id);
