// When a guide may be suggested. One set of limits for every area. Pure functions; see tests/guides.test.ts.
import type { Announcement, Guide, GuideActivity, GuidePrefs } from './types';

export const POLICY = {
  /** "Later" keeps an invitation away for this long. */
  snoozeMs: 7 * 24 * 60 * 60_000,
  invitationsPerSession: 1,
  /** Back after this long in the background counts as a new session. */
  sessionGapMs: 30 * 60_000,
  /** A screen has to be open and quiet for this long first. */
  idleMs: 1500,
  /** How long a step looks for its control before it says so. */
  findMs: 4000,
  /** After this long without any control, a plain explanation may stand in. */
  settleMs: 900,
};

/** Why the screen is not free. Guides never start or stay over any of these. */
export type Busy = 'workout' | 'run' | 'intro' | 'dialog' | 'typing' | 'update';
/** What stops a guide you start yourself; for the rest the app only waits with suggestions. */
export const stopsManual = (b: Busy | undefined) => b === 'workout' || b === 'run';

/** Not snoozed, dismissed, paused or finished in this revision. */
export function mayInvite(g: Guide, a: GuideActivity, now: number): boolean {
  if (g.disabled || g.manualOnly) return false;
  const p = a.progress[g.id];
  const i = a.invites[g.id];
  if (p?.paused && p.paused.revision >= g.revision) return false;
  if ((p?.completedRevision ?? 0) >= g.revision || (i?.dismissedRevision ?? 0) >= g.revision) return false;
  return !(i?.snoozedUntil && now < i.snoozedUntil);
}

export interface InviteContext {
  prefs: GuidePrefs; activity: GuideActivity; guides: Guide[];
  /** Areas of the screen that is open. */
  areas: string[];
  /** Unread updates still marked as new. */
  fresh: Announcement[];
  shownThisSession: number; busy?: Busy; now: number;
}

/** The one guide to suggest here, or nothing: a preview of something new first, then the area's introduction. */
export function invitation(c: InviteContext): Guide | undefined {
  if (!c.prefs.suggest || c.busy || c.shownThisSession >= POLICY.invitationsPerSession) return undefined;
  const here = c.guides.filter((g) => c.areas.includes(g.area) && c.prefs.areas.includes(g.area) && mayInvite(g, c.activity, c.now)).sort((a, b) => (a.order ?? 9) - (b.order ?? 9));
  const previews = c.prefs.previews ? here.filter((g) => g.kind === 'feature-preview' && c.fresh.some((n) => n.action?.type === 'start-guide' && n.action.guideId === g.id)) : [];
  return previews[0] ?? here.find((g) => g.kind === 'introduction');
}
