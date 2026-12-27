// Guided tours and release notes: the shape of the content. It is plain data that names registered targets,
// routes and texts; it never holds code, selectors or web addresses (see validate.ts).
import type { Permission } from '../../access/permissions';

/** What a step does. "explain" waits for Next; "try" waits until the app shows the expected state. */
export type StepKind = 'explain' | 'try';

/** When a "try" step is done: another registered screen opened, or an exercise explainer was opened and closed again. */
export type Advance<R extends string = string> = { on: 'route'; route: R } | { on: 'explainer-closed' };

/** One way a step can look. The first one whose target is on the screen is used, so the state of the app picks the branch. */
export interface Variant<K extends string = string, C extends string = string> {
  /** Left out: a plain sheet without a highlight, used when no other variant is there. */
  target?: K;
  /** Read-only controls (a tab, "All") that may bring the target into view. */
  reveal?: K[];
  body: C;
  /** Overrides the step's own kind, e.g. to explain what can't be tried right now. */
  kind?: StepKind;
  /** The guide ends here: the rest needs something this person doesn't have yet. */
  ends?: boolean;
}

export interface Step<K extends string = string, R extends string = string, C extends string = string> {
  /** Stable: progress is kept by this id, so never reuse one for something else. */
  id: string;
  route: R;
  kind: StepKind;
  title: C;
  variants: Variant<K, C>[];
  advance?: Advance<R>;
  /** The button that does a "try" step for you. */
  action?: C;
  /** Left out, with a smaller step count, when no variant is on the screen. */
  optional?: boolean;
  finish?: C;
}

export interface Guide<K extends string = string, R extends string = string, C extends string = string, A extends string = string> {
  id: string;
  /** Raise it when the flow really changed: only then may it be suggested again. Not for a text correction. */
  revision: number;
  /** Paused progress from an older revision than this starts over; newer progress goes on at the same step id. */
  compatibleFrom?: number;
  area: A;
  kind: 'introduction' | 'feature-preview' | 'reference';
  /** Never suggested, only started by hand. */
  manualOnly?: boolean;
  /** Which of an area's guides is suggested first; the lowest number wins. */
  order?: number;
  entry: R;
  title: C;
  /** One line: what you will know afterwards. */
  outcome: C;
  /** The end card. Left out: the guide just closes. */
  done?: C;
  steps: Step<K, R, C>[];
  /** Switches one guide off without touching the rest. */
  disabled?: boolean;
}

export interface Area<A extends string = string, R extends string = string> { key: A; route: R; needs: Permission | null; /** Has a switch for suggestions. */ suggest: boolean }

export interface Release { key: string; /** The day it went live, YYYY-MM-DD. */ date: string; /** The app build that first has it. */ build: number }

export type UpdateAction<R extends string = string> = { type: 'start-guide'; guideId: string } | { type: 'open'; route: R };
export type Platform = 'apple' | 'other';

export interface Announcement<R extends string = string, C extends string = string, A extends string = string> {
  /** Stable: reading is kept by this id. A small text change keeps it; something new to tell gets a new id. */
  id: string;
  release: string;
  area: A;
  category: 'new' | 'improved' | 'fixed';
  title: C;
  body: C;
  /** Shown under Read details. */
  details?: C;
  action?: UpdateAction<R>;
  /** Only while this feature is switched on. */
  requiresFeature?: string;
  platforms?: Platform[];
  minBuild?: number;
  maxBuild?: number;
  /** Last day it is marked as new. Afterwards it stays in the list, without a dot. */
  promoteUntil?: string;
  /** The feature is gone: the text stays, the button goes. */
  retired?: boolean;
  /** Taken back because it was wrong. */
  withdrawn?: boolean;
}

export interface GuidePrefs { suggest: boolean; areas: string[]; badges: boolean; previews: boolean }
export interface Paused { revision: number; stepId: string; path?: string; at: number }
export interface GuideProgress { startedAt?: number; completedAt?: number; completedRevision?: number; paused?: Paused }
export interface InviteMemory { shownAt?: number; snoozedUntil?: number; dismissedRevision?: number }
export interface GuideActivity { progress: Record<string, GuideProgress>; invites: Record<string, InviteMemory> }
export interface UpdateMemory {
  /** The build last used; missing the first time. */
  build?: number;
  /** Seen by this account: marked as new, or quietly added to the history. */
  known: Record<string, 'new' | 'quiet'>;
  read: Record<string, number>;
}

export const DEFAULT_PREFS: GuidePrefs = { suggest: false, areas: [], badges: true, previews: false };
export const NO_ACTIVITY: GuideActivity = { progress: {}, invites: {} };
export const NO_UPDATES: UpdateMemory = { known: {}, read: {} };
