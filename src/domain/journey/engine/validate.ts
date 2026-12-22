// Checks before a journey can be published, so nobody ends up on a path that can't be finished.
import type { Condition, JourneyDefinition } from './types';

export type Problem =
  | { kind: 'name' | 'noChallenges' | 'noFinishPath' | 'noTests' | 'noAreas' }
  | { kind: 'testName'; n: number }
  | { kind: 'testLevels' | 'challengeName' | 'noWorkouts' | 'tooMany' | 'noMilestones' | 'cycle' | 'noArea' | 'workoutGone' | 'neverMet'; name: string }
  | { kind: 'trackName' | 'trackSteps' | 'trackAreas' | 'fewTracks'; name: string }
  | { kind: 'milestoneName' | 'noConditions' | 'target'; name: string };

/** `known`: whether a workout reference still exists. */
export function problems(d: JourneyDefinition, known: (ref: string) => boolean): Problem[] {
  const out: Problem[] = [];
  if (!d.name.trim()) out.push({ kind: 'name' });
  if (!d.challenges.length) out.push({ kind: 'noChallenges' });
  d.tests.forEach((t, i) => {
    if (!t.name.trim()) out.push({ kind: 'testName', n: i + 1 });
    if (t.levels && t.kind !== 'skill' && (t.lowerIsBetter ? t.levels.advanced >= t.levels.intermediate : t.levels.advanced <= t.levels.intermediate)) out.push({ kind: 'testLevels', name: t.name });
  });
  const areas = new Set(d.tests.flatMap((t) => (t.area && (t.levels || t.kind === 'skill') ? [t.area] : [])));
  if (d.path === 'adaptive') {
    if (!areas.size) out.push({ kind: 'noTests' });
    else if (!d.challenges.some((c) => c.area && !c.finale && areas.has(c.area))) out.push({ kind: 'noAreas' });
  }
  const testOk = (c: Condition) => c.type !== 'test' || (Number.isFinite(c.target) && d.tests.some((t) => t.id === c.testId));
  for (const [i, c] of d.challenges.entries()) {
    const name = c.name.trim() || `#${i + 1}`;
    if (!c.name.trim()) out.push({ kind: 'challengeName', name });
    const must = c.steps.filter((s) => !s.optional && !(c.mode === 'milestone' && s.foundation));
    if (!must.length) out.push({ kind: 'noWorkouts', name });
    if (c.steps.some((s) => !known(s.workout))) out.push({ kind: 'workoutGone', name });
    if (c.mode === 'sequential' && (c.minWorkouts ?? 0) > must.length) out.push({ kind: 'tooMany', name });
    if (c.mode === 'milestone' && !c.milestones.length) out.push({ kind: 'noMilestones', name });
    if (d.path === 'adaptive' && !c.finale && !c.area) out.push({ kind: 'noArea', name });
    if (![...(c.unlock ?? []), ...(c.complete ?? [])].every(testOk)) out.push({ kind: 'target', name });
    // Workouts are counted per challenge, so waiting for them before it opens would wait forever.
    if (c.unlock?.some((x) => x.type === 'workouts' || x.type === 'steps' || x.type === 'milestones')
      || [...(c.unlock ?? []), ...(c.complete ?? [])].some((x) => (x.type === 'level' && !areas.has(x.area)) || (x.type === 'improved' && x.count > d.tests.length))) out.push({ kind: 'neverMet', name });
    if (c.mode === 'adaptive' && c.tracks?.length) {
      if (c.tracks.length < 2) out.push({ kind: 'fewTracks', name });
      for (const [k, t] of c.tracks.entries()) {
        const label = t.name.trim() || `${name} #${k + 1}`;
        if (!t.name.trim()) out.push({ kind: 'trackName', name: label });
        if (!t.areas.length) out.push({ kind: 'trackAreas', name: label });
        if (!c.steps.some((s) => t.steps.includes(s.id))) out.push({ kind: 'trackSteps', name: label });
      }
    }
    for (const [k, m] of c.milestones.entries()) {
      const label = m.name.trim() || `${name} #${k + 1}`;
      if (!m.name.trim()) out.push({ kind: 'milestoneName', name: label });
      if (!m.conditions.length) out.push({ kind: 'noConditions', name: label });
      else if (!m.conditions.every(testOk)) out.push({ kind: 'target', name: label });
    }
  }
  // Follow the prerequisites; coming back to a challenge means it can never open.
  const requires = (id: string) => { const i = d.challenges.findIndex((c) => c.id === id); const c = d.challenges[i]; return c?.requires ?? (i > 0 && d.path === 'fixed' ? [d.challenges[i - 1].id] : []); };
  for (const c of d.challenges) {
    const seen = new Set<string>();
    const todo = [...requires(c.id)];
    while (todo.length) { const id = todo.pop()!; if (!seen.has(id)) { seen.add(id); todo.push(...requires(id)); } }
    if (seen.has(c.id)) out.push({ kind: 'cycle', name: c.name });
  }
  return out;
}
