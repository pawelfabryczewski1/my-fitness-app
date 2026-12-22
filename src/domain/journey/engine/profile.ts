// Your fitness profile in one journey: where you started, where you are, what is strong and what holds you back.
// Only from test results; areas without one are listed as untested, never guessed.
import type { Difficulty } from '../../types';
import { areaStandings, testStanding, type TestStanding } from './engine';
import type { Area, Assessment, JourneyDefinition } from './types';

const RANKS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

export interface AreaProfile { area: Area; start: Difficulty; now: Difficulty; /** First and latest result differ in the right direction. */ better: TestStanding[]; at: number }
export interface FitnessProfile {
  tested: AreaProfile[];
  untested: Area[];
  strongest: Area[];
  weakest: Area[];
  /** Neither the weakest nor at the top yet. */
  develop: Area[];
  /** Difficulty to start with: the average of what was tested, rounded down. */
  startLevel?: Difficulty;
}

export function profileOf(def: JourneyDefinition, tests: Assessment[]): FitnessProfile {
  const live = tests.filter((a) => !a.deletedAt);
  const first = def.tests.flatMap((t) => testStanding(t, live).baseline ?? []);
  const start = new Map(areaStandings(def, first).map((a) => [a.area, a.level]));
  const now = areaStandings(def, live);
  const tested = now.flatMap((a): AreaProfile[] => (a.level ? [{
    area: a.area, start: start.get(a.area)!, now: a.level, at: a.at!,
    better: a.tests.filter((s) => s.latest && s.baseline && (s.def.lowerIsBetter ? s.latest.value < s.baseline.value : s.latest.value > s.baseline.value)),
  }] : []));
  const ranks = tested.map((a) => RANKS.indexOf(a.now));
  const low = Math.min(...ranks), high = Math.max(...ranks);
  const at = (r: number) => tested.filter((a) => RANKS.indexOf(a.now) === r).map((a) => a.area);
  // With every area at one level nothing stands out.
  const differs = high > low;
  return {
    tested, untested: now.filter((a) => !a.level).map((a) => a.area),
    strongest: differs ? at(high) : [], weakest: differs ? at(low) : [],
    develop: tested.filter((a) => a.now !== 'advanced' && !(differs && RANKS.indexOf(a.now) === low)).map((a) => a.area),
    startLevel: tested.length ? RANKS[Math.floor(tested.reduce((n, a) => n + RANKS.indexOf(a.start), 0) / tested.length)] : undefined,
  };
}

/** A journey for what is still weakest: one that tests or trains it, else one of the same kind. */
export function nextJourney(done: JourneyDefinition, profile: FitnessProfile, all: JourneyDefinition[], finished: string[]): { def: JourneyDefinition; area?: Area } | undefined {
  const free = all.filter((d) => d.publication === 'published' && d.id !== done.id && !finished.includes(d.id));
  const areasOf = (d: JourneyDefinition) => new Set([...d.tests.map((t) => t.area), ...d.challenges.flatMap((c) => [c.area, ...(c.tracks ?? []).flatMap((t) => t.areas)])]);
  for (const area of [...profile.weakest, ...profile.develop]) {
    // The more a journey is about this one area, the better it fits.
    const fits = free.filter((d) => areasOf(d).has(area)).sort((a, b) => areasOf(a).size - areasOf(b).size);
    if (fits.length) return { def: fits[0], area };
  }
  const same = free.find((d) => d.category === done.category);
  return same && { def: same };
}

/** Areas whose level is another one now than at that moment. */
export function levelChanges(def: JourneyDefinition, tests: Assessment[], since: number): { area: Area; from?: Difficulty; to: Difficulty }[] {
  const before = new Map(areaStandings(def, tests.filter((a) => a.at <= since)).map((a) => [a.area, a.level]));
  return areaStandings(def, tests).flatMap((a) => (a.level && a.level !== before.get(a.area) ? [{ area: a.area, from: before.get(a.area), to: a.level }] : []));
}
