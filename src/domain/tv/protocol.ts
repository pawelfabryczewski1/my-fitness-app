// What the phone and the TV screen say to each other. Pure TypeScript, shared by the app and the
// small TV page. See DECISIONS.md D134.
//
// The phone owns the workout. It sends a complete scene each time something changes; the TV only draws it
// and never decides anything. A lost message is noticed by its number and sent again.
// The TV's remote can ask the phone to pause or to change the exercise; the phone decides (D169).

import type { PhaseKind, Side } from '../types';
import type { ExerciseRig } from '../../animation/rig/exerciseClips';

export const TV_PROTOCOL = 1;

/** What the TV shows. The person sets it on the phone. */
export interface TvDisplay {
  demo?: 'small' | 'medium' | 'large';
  timer?: boolean;
  progress?: boolean;
  steps?: boolean;
  /** Where the beeps play. Voice always stays on the phone. */
  audio?: 'phone' | 'tv' | 'both';
  /** The TV's own remote may pause and change the exercise. A phone with an older app sends nothing here: then it can't. */
  remote?: boolean;
}
/** What the TV's remote can ask for. Pause and resume are apart, so a request that comes twice does no harm. */
export const TV_ASKS = ['pause', 'resume', 'next', 'previous'] as const;
export type TvAsk = (typeof TV_ASKS)[number];
export const TV_DEFAULTS: Required<TvDisplay> = { demo: 'medium', timer: true, progress: true, steps: true, audio: 'phone', remote: true };

/** Addresses of files that ship with the app, best first; the drawing always works. Uploads never leave the phone. */
export interface TvMedia { kind: 'video' | 'picture' | 'drawing'; video?: string; picture?: string; rig: ExerciseRig }

export interface TvExercise {
  id: string;
  name: string;
  muscles: string[];
  steps: string[];
  target?: string;
  side?: Side;
  /** Set (or minute) `n` of `of`. */
  set?: { n: number; of: number; minute?: boolean };
  media: TvMedia;
}

/** Points on the phone's clock, never "seconds left": the TV works out the rest, so nothing can drift. */
export interface TvTimer {
  startedAt: number;
  /** Missing = no countdown (repetitions). */
  endsAt?: number;
  /** Set while the workout stands still: the moment it stopped. */
  stoppedAt?: number;
}

export interface TvScene {
  /** idle: no workout open. ready: opened, not started. */
  mode: 'idle' | 'ready' | 'run' | 'finished';
  title?: string;
  kind?: PhaseKind;
  first?: boolean;
  paused?: boolean;
  /** Rest is over and automatic transitions are off: waiting for a tap on the phone. */
  held?: boolean;
  timer?: TvTimer;
  /** Repetitions to do now, when the exercise counts them. */
  reps?: number;
  /** The running exercise, or the next one during a rest. */
  ex?: TvExercise;
  upcoming?: { name: string; detail: string; picture?: string }[];
  amrap?: { rounds: number; list: string[] };
  exercise?: { n: number; of: number };
  /** Exercises with nothing left to do, and sets. */
  done?: { exercises: number; of: number; sets: number; setsOf: number };
  /** Planned time before, in and after the current phase, for the bar and the time left. */
  plan?: { before: number; now: number; after: number };
  activeMs?: number;
  complete?: boolean;
  minutes?: number;
  display: Required<TvDisplay>;
  /** Last seconds that beep; 0 when sounds are off. */
  beeps: number;
  sound: boolean;
}

export type PhoneMessage =
  | { k: 'hi'; v: number; from: string }
  | { k: 'scene'; v: number; from: string; seq: number; scene: TvScene }
  | { k: 'pong'; v: number; from: string; seq: number; t0: number; t1: number }
  | { k: 'bye'; v: number; from: string };
export type TvMessage =
  | { k: 'ping'; v: number; tv: string; t0: number; seq: number; to?: string; sound: boolean }
  | { k: 'off'; v: number; tv: string }
  /** `n` counts up on the TV; `seq` is the scene the person was looking at. */
  | { k: 'ask'; v: number; tv: string; to: string; seq: number; n: number; what: TvAsk };
export type LinkMessage = PhoneMessage | TvMessage;

export function readMessage(x: unknown): LinkMessage | null {
  if (!x || typeof x !== 'object') return null;
  const m = x as Record<string, unknown>;
  if (typeof m.v !== 'number') return null;
  const n = (k: string) => typeof m[k] === 'number' && Number.isFinite(m[k]);
  const s = (k: string) => typeof m[k] === 'string';
  switch (m.k) {
    case 'hi': case 'bye': return s('from') ? (m as unknown as LinkMessage) : null;
    case 'scene': return s('from') && n('seq') && !!m.scene && typeof m.scene === 'object' ? (m as unknown as LinkMessage) : null;
    case 'pong': return s('from') && n('seq') && n('t0') && n('t1') ? (m as unknown as LinkMessage) : null;
    case 'ping': return s('tv') && n('seq') && n('t0') ? (m as unknown as LinkMessage) : null;
    case 'ask': return s('tv') && s('to') && n('seq') && n('n') && TV_ASKS.includes(m.what as TvAsk) ? (m as unknown as LinkMessage) : null;
    case 'off': return s('tv') ? (m as unknown as LinkMessage) : null;
    default: return null;
  }
}

// ---------- code ----------
/** No 0/O, 1/I/L, 2/Z, 5/S, 8/B: easy to read from across the room. */
const LETTERS = 'ACDEFGHJKMNPQRTUVWXY34679';
export const CODE_LENGTH = 6;

export function newCode(random: (n: number) => Uint32Array): string {
  return [...random(CODE_LENGTH)].map((x) => LETTERS[x % LETTERS.length]).join('');
}
/** What was typed, in the form the TV shows it. */
export const cleanCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
export const isCode = (c: string | null | undefined): c is string => !!c && c.length === CODE_LENGTH && [...c].every((x) => LETTERS.includes(x));

// ---------- one clock ----------
/** Older answers are dropped, so a clock that was changed on one side is followed. */
const SAMPLES = 8;

/**
 * How far the phone's clock is from the TV's. Each ping gives one estimate, which is off by at most half
 * of its round trip, so the fastest of the last few is used.
 */
export function clockSync() {
  let samples: { rtt: number; offset: number }[] = [];
  return {
    add(t0: number, t1: number, t2: number) {
      const rtt = Math.max(0, t2 - t0);
      samples = [...samples, { rtt, offset: t1 - (t0 + t2) / 2 }].slice(-SAMPLES);
    },
    offset: () => (samples.length ? samples.reduce((a, b) => (b.rtt < a.rtt ? b : a)).offset : undefined),
    reset() { samples = []; },
  };
}

// ---------- reading a scene ----------
export const timerNow = (t: TvTimer, phoneNow: number) => t.stoppedAt ?? phoneNow;
export const leftMs = (t: TvTimer | undefined, phoneNow: number) => (t?.endsAt === undefined ? undefined : Math.max(0, t.endsAt - timerNow(t, phoneNow)));
export const spentMs = (t: TvTimer | undefined, phoneNow: number) => (t ? Math.max(0, timerNow(t, phoneNow) - t.startedAt) : 0);

/** Share done and time left, for the bar. Repetitions are estimated and fill up when they are done. */
export function planNow(s: TvScene, phoneNow: number): { done: number; left: number } {
  if (s.mode === 'finished') return { done: 1, left: 0 };
  if (!s.plan) return { done: 0, left: 0 };
  const { before, now, after } = s.plan;
  const total = before + now + after || 1;
  const left = leftMs(s.timer, phoneNow);
  const len = s.timer?.endsAt === undefined ? now : s.timer.endsAt - s.timer.startedAt;
  const within = left === undefined ? Math.min(0.95, spentMs(s.timer, phoneNow) / (now || 1)) : len > 0 ? 1 - left / len : 1;
  return { done: Math.min(1, (before + within * now) / total), left: (left ?? Math.max(0, now - spentMs(s.timer, phoneNow))) + after };
}
