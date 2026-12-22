import { create } from 'zustand';
import type { CalendarResult } from '../../data/coachRepo';
import type { Why } from '../../domain/coach/compose';
import { emptyRequest, type WorkoutRequest } from '../../domain/coach/request';
import type { CoachPlan } from '../../domain/coach/types';

/** A plan on screen: your changes to it, and what was already saved from it. */
export interface PlanState {
  /** New for every plan built, so nothing from the last one stays open. */
  id: number;
  plan: CoachPlan;
  why?: Why[];
  /** What it was built from, for "Other exercises". */
  request?: WorkoutRequest;
  /** Position in the plan → id of the workout it was saved as. */
  saved: Record<number, string>;
  added?: CalendarResult;
}
let ids = 0;
export const newPlan = (plan: CoachPlan, why?: Why[], request?: WorkoutRequest): PlanState => ({ id: ++ids, plan, why, request, saved: {} });

export type CoachView = 'create' | 'find' | 'plan' | 'next' | 'goal' | 'muscle' | 'recovery';

interface CoachState {
  /** What you built on each coach screen. Kept until the app closes, so leaving the screen loses no changes. */
  plans: Partial<Record<CoachView, PlanState>>;
  setPlan: (view: CoachView, p: PlanState | undefined) => void;
  text: string;
  request: WorkoutRequest;
  setRequest: (text: string, request: WorkoutRequest) => void;
}
export const useCoachStore = create<CoachState>()((set) => ({
  plans: {},
  setPlan: (view, p) => set((s) => ({ plans: { ...s.plans, [view]: p } })),
  text: '',
  request: emptyRequest(),
  setRequest: (text, request) => set({ text, request }),
}));
