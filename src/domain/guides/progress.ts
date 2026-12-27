// What is remembered about a person's guides. Pure functions; see tests/guides.test.ts.
// Nothing in here knows about workouts, challenges or history, so a guide can't change them.
import type { Guide, GuideActivity, GuideProgress, InviteMemory } from './types';

export type GuideStatus = 'new' | 'paused' | 'completed';

const edit = (a: GuideActivity, id: string, patch: Partial<GuideProgress>): GuideActivity => ({ ...a, progress: { ...a.progress, [id]: { ...a.progress[id], ...patch } } });
const remember = (a: GuideActivity, id: string, patch: Partial<InviteMemory>): GuideActivity => ({ ...a, invites: { ...a.invites, [id]: { ...a.invites[id], ...patch } } });

export function statusOf(g: Guide, a: GuideActivity): GuideStatus {
  const p = a.progress[g.id];
  return p?.paused ? 'paused' : p?.completedAt ? 'completed' : 'new';
}

export const started = (a: GuideActivity, id: string, now: number) => edit(a, id, { startedAt: now });
/** Saved after every step and when leaving. The first completion stays, also while a replay is paused. */
export const pausedAt = (a: GuideActivity, g: Guide, stepId: string, path: string | undefined, now: number) => edit(a, g.id, { paused: { revision: g.revision, stepId, path, at: now } });
export const completed = (a: GuideActivity, g: Guide, now: number) => edit(a, g.id, { paused: undefined, completedAt: now, completedRevision: g.revision });
export const startOver = (a: GuideActivity, id: string) => edit(a, id, { paused: undefined });

export const shown = (a: GuideActivity, id: string, now: number) => remember(a, id, { shownAt: now });
export const snoozed = (a: GuideActivity, id: string, until: number) => remember(a, id, { snoozedUntil: until });
/** "Don't suggest again" and "End tour": quiet for this revision. The guide itself stays available. */
export const dismissed = (a: GuideActivity, g: Guide) => remember(a, g.id, { dismissedRevision: g.revision });

export type ResumeNote = 'changed' | 'gone';
/** Where Resume goes on: the saved step, by its id. A changed flow, or a step that no longer exists, starts over and says so. */
export function resumeAt(g: Guide, a: GuideActivity): { index: number; path?: string; note?: ResumeNote } {
  const p = a.progress[g.id]?.paused;
  if (!p) return { index: 0 };
  const index = g.steps.findIndex((s) => s.id === p.stepId);
  if (index < 0 || p.revision < (g.compatibleFrom ?? 1)) return { index: 0, note: 'changed' };
  return { index, path: p.path };
}

/** Forgets progress and invitations of these guides. Settings and read updates are stored elsewhere and stay. */
export function reset(a: GuideActivity, ids: string[]): GuideActivity {
  const keep = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([id]) => !ids.includes(id)));
  return { progress: keep(a.progress), invites: keep(a.invites) };
}
export const hasActivity = (a: GuideActivity, id: string) => !!a.progress[id] || !!a.invites[id];
