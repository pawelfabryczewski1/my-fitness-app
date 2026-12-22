// Personal paths for adaptive journeys: which challenges, in which order, and why. Suggestions only.
import type { Difficulty } from '../../types';
import type { AdaptiveRules, Area, Assessment, ChallengeDef, JourneyDefinition, JourneyPath } from './types';
import type { AreaStanding } from './engine';

const RANKS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const rank = (l: Difficulty | undefined) => (l ? RANKS.indexOf(l) : 0);

export type PathWhy =
  | { kind: 'done' }
  | { kind: 'weakest'; area: Area; level: Difficulty }
  | { kind: 'builds'; area: Area }
  | { kind: 'develop'; area: Area; level: Difficulty }
  | { kind: 'chosen'; area: Area; level: Difficulty }
  | { kind: 'finale' };

export interface PathSuggestion {
  ids: string[];
  /** Why each challenge is on it. */
  why: Record<string, PathWhy>;
  /** The area it works on first; undefined when only the finale is left. */
  focus?: Area;
  /** Areas without a test, so nothing is claimed about them. */
  untested: Area[];
  /** Strong areas that were left out. */
  strong: Area[];
}

/** Challenges of an area from this level up, easiest first. */
const chain = (def: JourneyDefinition, area: Area, level: Difficulty, done: Set<string>) =>
  def.challenges.filter((c) => c.area === area && !c.finale && !done.has(c.id) && rank(c.level) >= rank(level)).sort((a, b) => rank(a.level) - rank(b.level));

/**
 * The recommendation first, then the same with another area in front. Empty when nothing was tested or
 * when your path already is what the newest tests suggest.
 */
export function suggestPaths(def: JourneyDefinition, areas: AreaStanding[], doneIds: string[], rules: AdaptiveRules, path: JourneyPath | undefined, tests: Assessment[], all = false): PathSuggestion[] {
  const tested = areas.filter((a): a is AreaStanding & { level: Difficulty } => !!a.level);
  if (tested.length < Math.min(2, areas.length) || !tested.length) return [];
  // After you chose a path, only a newer test can suggest another one.
  if (path && !tests.some((a) => a.at > path.at)) return [];
  const done = new Set(doneIds);
  // Weakest first; equally weak areas keep the order of the journey's tests.
  const ranked = tested.filter((a) => chain(def, a.area, a.level, done).length).sort((a, b) => rank(a.level) - rank(b.level));
  const weak = ranked.filter((a) => a.level !== 'advanced');
  const pool = weak.length ? weak : ranked;
  const strong = tested.filter((a) => a.level === 'advanced' && !pool.includes(a)).map((a) => a.area);
  const untested = areas.filter((a) => !a.level).map((a) => a.area);

  const build = (order: typeof pool, chosen: boolean): PathSuggestion => {
    const why: Record<string, PathWhy> = {};
    const ids: string[] = [];
    const add = (c: ChallengeDef, w: PathWhy) => { if (!ids.includes(c.id)) { ids.push(c.id); why[c.id] = w; } };
    // Finished ones keep the order you did them in.
    for (const id of new Set([...(path?.ids ?? []), ...doneIds])) { const c = def.challenges.find((x) => x.id === id); if (c && done.has(id)) add(c, { kind: 'done' }); }
    order.slice(0, rules.maxAreas).forEach((a, i) => {
      chain(def, a.area, a.level, done).slice(0, i === 0 ? rules.weakestGets : 1).forEach((c, k) =>
        add(c, k > 0 ? { kind: 'builds', area: a.area } : i > 0 ? { kind: 'develop', area: a.area, level: a.level } : { kind: chosen ? 'chosen' : 'weakest', area: a.area, level: a.level }));
    });
    for (const c of def.challenges) if (c.finale) add(c, { kind: 'finale' });
    return { ids, why, focus: order[0]?.area, untested, strong };
  };

  const best = build(pool, false);
  if (!best.ids.length) return [];
  const same = !!path && best.ids.join() === path.ids.join();
  if (same && !all) return [];
  const others = pool.slice(1, 3).map((a) => build([a, ...pool.filter((x) => x !== a)], true)).filter((s) => s.ids.join() !== path?.ids.join());
  return same ? others : [best, ...others];
}
