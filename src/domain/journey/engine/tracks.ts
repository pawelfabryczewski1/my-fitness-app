// Challenges with several ways to do them: which way suits you, and why. A recommendation only; you choose.
import type { Difficulty } from '../../types';
import type { AreaStanding } from './engine';
import type { Area, ChallengeDef, TrackDef } from './types';

const RANKS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

export type TrackWhy =
  /** Your lowest area is on this one. */
  | { kind: 'weakest'; area: Area; level: Difficulty }
  /** All tested areas are at one level, so the way that trains the most of them. */
  | { kind: 'even'; level: Difficulty };

const known = (t: TrackDef, areas: AreaStanding[]) => t.areas.flatMap((a) => { const s = areas.find((x) => x.area === a); return s?.level ? [{ area: a, level: s.level }] : []; });
const lowest = (list: { area: Area; level: Difficulty }[]) => list.reduce<{ area: Area; level: Difficulty } | undefined>((m, x) => (!m || RANKS.indexOf(x.level) < RANKS.indexOf(m.level) ? x : m), undefined);

/** Areas any of its ways trains and that a test can say something about. */
export const forkAreas = (c: ChallengeDef, areas: AreaStanding[]) => areas.filter((a) => c.tracks?.some((t) => t.areas.includes(a.area)));

/** The area a way works on first: the weakest tested one of its own. */
export const trackFocus = (t: TrackDef, areas: AreaStanding[]): Area | undefined => lowest(known(t, areas))?.area ?? t.areas[0];

/** Undefined without a test: nothing is claimed then. */
export function recommendTrack(c: ChallengeDef, areas: AreaStanding[]): { id: string; why: TrackWhy } | undefined {
  const rated = (c.tracks ?? []).map((t) => { const k = known(t, areas); return { t, low: lowest(k), avg: k.length ? k.reduce((n, x) => n + RANKS.indexOf(x.level), 0) / k.length : Infinity }; }).filter((x) => x.low);
  if (!rated.length) return undefined;
  const levels = new Set(forkAreas(c, areas).flatMap((a) => (a.level ? [a.level] : [])));
  if (levels.size === 1) {
    const widest = [...rated].sort((a, b) => b.t.areas.length - a.t.areas.length)[0];
    if (widest.t.areas.length > 1) return { id: widest.t.id, why: { kind: 'even', level: [...levels][0] } };
  }
  const best = [...rated].sort((a, b) => a.avg - b.avg)[0];
  return { id: best.t.id, why: { kind: 'weakest', ...best.low! } };
}
