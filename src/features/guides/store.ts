// A person's guides and updates on this phone, and the one tour that is open. Kept per account, in three parts that
// never touch each other: preferences, guide activity, and read updates. None of it is training data.
import { create } from 'zustand';
import { getLaunchPrefs } from '../../app/launch/prefs';
import { useAccess } from '../../access/session';
import * as P from '../../domain/guides/progress';
import { POLICY } from '../../domain/guides/policy';
import { markRead, takeIn, visibleUpdates } from '../../domain/guides/updates';
import { DEFAULT_PREFS, NO_ACTIVITY, NO_UPDATES, type GuideActivity, type GuidePrefs, type UpdateMemory } from '../../domain/guides/types';
import { env, guideOf, guidesOn, updateContext } from './content';
import type { AppGuide } from './guides';

export type Source = 'settings' | 'help' | 'invitation' | 'update';
export interface ActiveTour {
  guide: AppGuide;
  index: number;
  source: Source;
  /** The app is on its way to the step's screen, so another address is not the person leaving. */
  moving: boolean;
  /** Screens opened during the tour, so Back can go back through them. */
  opened: number;
  note?: P.ResumeNote;
  /** All steps done: the end card is showing. */
  finished?: boolean;
  /** Changes on Retry, so the step looks again. */
  attempt: number;
}

interface GuidesState {
  account: string | null;
  prefs: GuidePrefs;
  activity: GuideActivity;
  updates: UpdateMemory;
  tour: ActiveTour | null;
  /** The guide whose invitation is on the screen. */
  invited: string | null;
  /** Asked for while another guide is open. */
  wanted: { guide: AppGuide; source: Source } | null;
}

const PREFIX = 'levelapp-guides';
const KEYS = { prefs: 'prefs', activity: 'activity', updates: 'updates' } as const;
type Part = keyof typeof KEYS;
const keyOf = (part: Part, account: string) => `${PREFIX}:${KEYS[part]}:${account}`;

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
function read(part: Part, account: string): Record<string, unknown> | undefined {
  try { const v: unknown = JSON.parse(localStorage.getItem(keyOf(part, account)) ?? 'null'); return isObject(v) ? v : undefined; } catch { return undefined; }
}
/** Anything unreadable counts as not there; one damaged part leaves the others alone. */
function load(account: string): Pick<GuidesState, 'prefs' | 'activity' | 'updates'> {
  const p = read('prefs', account);
  const a = read('activity', account);
  const u = read('updates', account);
  const yes = (x: unknown, or: boolean) => (typeof x === 'boolean' ? x : or);
  return {
    prefs: {
      suggest: yes(p?.suggest, DEFAULT_PREFS.suggest), badges: yes(p?.badges, DEFAULT_PREFS.badges), previews: yes(p?.previews, DEFAULT_PREFS.previews),
      areas: Array.isArray(p?.areas) ? p.areas.filter((x): x is string => typeof x === 'string') : [],
    },
    activity: { progress: isObject(a?.progress) ? a.progress as GuideActivity['progress'] : {}, invites: isObject(a?.invites) ? a.invites as GuideActivity['invites'] : {} },
    updates: { build: typeof u?.build === 'number' ? u.build : undefined, known: isObject(u?.known) ? u.known as UpdateMemory['known'] : {}, read: isObject(u?.read) ? u.read as UpdateMemory['read'] : {} },
  };
}

export const useGuides = create<GuidesState>()(() => ({ account: null, prefs: DEFAULT_PREFS, activity: NO_ACTIVITY, updates: NO_UPDATES, tour: null, invited: null, wanted: null }));
const get = useGuides.getState;

function save<K extends Part>(part: K, value: GuidesState[K]) {
  const { account } = get();
  if (account === null) return;
  useGuides.setState({ [part]: value } as Pick<GuidesState, K>);
  try { localStorage.setItem(keyOf(part, account), JSON.stringify(value)); } catch { /* full or blocked: it lasts until the app closes */ }
}

// ---------- account ----------

const can = (p: Parameters<Parameters<typeof updateContext>[0]>[0]) => useAccess.getState().perms.has(p);
/** Someone who opened the app before this feature came knows it already; a new installation starts with a quiet history. */
const isNewHere = () => getLaunchPrefs().introSeen === 0;

/** Loads an account's own guides. `null` (signed out) forgets everything in memory. */
export function loadAccount(account: string | null) {
  if (get().account === account) return;
  // A tour of the previous account is already saved step by step.
  useGuides.setState({ account, tour: null, invited: null, wanted: null, ...(account === null ? { prefs: DEFAULT_PREFS, activity: NO_ACTIVITY, updates: NO_UPDATES } : load(account)) });
  if (account !== null) refreshUpdates();
}
export const accountKey = () => { const { gate, me } = useAccess.getState(); return gate === 'local' || gate === 'guest' ? gate : gate === 'ready' && me ? me.profile.id : null; };

/** Another tab of the app changed something. */
export function followOtherTabs(): () => void {
  const on = (e: StorageEvent) => { const { account } = get(); if (account !== null && e.key?.startsWith(PREFIX) && e.key.endsWith(`:${account}`)) useGuides.setState(load(account)); };
  window.addEventListener('storage', on);
  return () => window.removeEventListener('storage', on);
}

// ---------- preferences ----------

export const setPrefs = (patch: Partial<GuidePrefs>) => {
  save('prefs', { ...get().prefs, ...patch });
  const { invited, prefs } = get();
  if (invited && (!prefs.suggest || !prefs.areas.includes(guideOf(invited)?.area ?? ''))) useGuides.setState({ invited: null });
};

// ---------- updates ----------

export function refreshUpdates() {
  const c = updateContext(can);
  const { updates } = get();
  const next = takeIn(updates, visibleUpdates(env.content.announcements, c), c, isNewHere());
  if (next !== updates) save('updates', next);
}
export const readUpdates = (ids: string[]) => { if (ids.some((id) => !get().updates.read[id])) save('updates', markRead(get().updates, ids, env.now())); };

// ---------- invitations ----------

const session = { shown: 0, hiddenAt: 0 };
export const shownThisSession = () => session.shown;
/** A cold start is a new session; so is coming back after a while. */
export function followSessions(): () => void {
  const on = () => {
    if (document.visibilityState === 'hidden') session.hiddenAt = env.now();
    else if (session.hiddenAt && env.now() - session.hiddenAt >= POLICY.sessionGapMs) session.shown = 0;
  };
  document.addEventListener('visibilitychange', on);
  return () => document.removeEventListener('visibilitychange', on);
}
export const newSession = () => { session.shown = 0; };

export function invite(g: AppGuide) {
  session.shown += 1;
  save('activity', P.shown(get().activity, g.id, env.now()));
  useGuides.setState({ invited: g.id });
}
export const dropInvitation = () => { if (get().invited) useGuides.setState({ invited: null }); };
export function inviteLater(g: AppGuide) { save('activity', P.snoozed(get().activity, g.id, env.now() + POLICY.snoozeMs)); dropInvitation(); }
export function inviteNever(g: AppGuide) { save('activity', P.dismissed(get().activity, g)); dropInvitation(); }

// ---------- the open tour ----------

const patchTour = (patch: Partial<ActiveTour>) => { const { tour } = get(); if (tour) useGuides.setState({ tour: { ...tour, ...patch } }); };

/** Opens a guide at a step. Where to go is worked out in start.ts; this only keeps the state. */
export function openTour(guide: AppGuide, source: Source, at: { index: number; note?: P.ResumeNote; moving: boolean }) {
  const { activity } = get();
  // A guide is under way from its first step, so closing the app keeps the place.
  save('activity', P.pausedAt(P.started(at.index === 0 ? P.startOver(activity, guide.id) : activity, guide.id, env.now()), guide, guide.steps[at.index].id, activity.progress[guide.id]?.paused?.path, env.now()));
  useGuides.setState({ tour: { guide, source, index: at.index, note: at.note, moving: at.moving, opened: 0, attempt: 0 }, invited: null, wanted: null });
}
/** The step's screen is there. Remembers its address, so Resume can come back to it. */
export function arrived(path: string) {
  const { tour, activity } = get();
  if (!tour) return;
  if (tour.moving) patchTour({ moving: false });
  if (!tour.finished) save('activity', P.pausedAt(activity, tour.guide, tour.guide.steps[tour.index].id, path, env.now()));
}
/** Goes to another step. `from` makes a second tap or a late event do nothing. */
export function goTo(from: number, to: number, o: { moving?: boolean; opened?: number } = {}) {
  const { tour } = get();
  if (!tour || tour.index !== from || tour.finished || !tour.guide.steps[to]) return;
  useGuides.setState({ tour: { ...tour, index: to, moving: !!o.moving, opened: Math.max(0, tour.opened + (o.opened ?? 0)), note: undefined, attempt: 0 } });
  save('activity', P.pausedAt(get().activity, tour.guide, tour.guide.steps[to].id, get().activity.progress[tour.guide.id]?.paused?.path, env.now()));
}
export const retry = () => patchTour({ attempt: (get().tour?.attempt ?? 0) + 1 });
/** Closes the tour; the place is already saved. */
export const closeTour = () => { if (get().tour) useGuides.setState({ tour: null, wanted: null }); };
export function endTour() {
  const { tour, activity } = get();
  if (!tour) return;
  save('activity', P.dismissed(activity, tour.guide));
  closeTour();
}
export function finishTour(from: number) {
  const { tour, activity } = get();
  if (!tour || tour.index !== from || tour.finished) return;
  save('activity', P.completed(activity, tour.guide, env.now()));
  if (tour.guide.done) patchTour({ finished: true }); else closeTour();
}
export const want = (wanted: GuidesState['wanted']) => useGuides.setState({ wanted });

export const startAgain = (id: string) => save('activity', P.startOver(get().activity, id));
export const resetGuides = (ids: string[]) => save('activity', P.reset(get().activity, ids));

export { guidesOn };
