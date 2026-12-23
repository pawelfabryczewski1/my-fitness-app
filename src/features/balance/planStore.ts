import { create } from 'zustand';
import type { PlanItem } from '../../domain/balance/week';

interface PlanState {
  /** First day of the week being planned. */
  from?: string;
  items?: PlanItem[];
  shuffle: number;
  /** Calendar rows made from it, once added. */
  added?: string[];
  set: (patch: Partial<Omit<PlanState, 'set'>>) => void;
  clear: () => void;
}
/** The draft stays while you look at a workout and come back; it is gone when the app closes. */
export const usePlanStore = create<PlanState>()((set) => ({
  shuffle: 0,
  set: (patch) => set(patch),
  clear: () => set({ from: undefined, items: undefined, added: undefined, shuffle: 0 }),
}));
