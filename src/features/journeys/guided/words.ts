// Turns the engine's answers into sentences. No rules here.
import { formatTestValue } from './format';
import type { ConditionState, EngineEvent, EngineWhy } from '../../../domain/journey/engine/engine';
import type { Proposal } from '../../../domain/journey/engine/adapt';
import type { TrackWhy } from '../../../domain/journey/engine/tracks';
import type { PathWhy } from '../../../domain/journey/engine/paths';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';

const g = t.guided;

export function whyText(w: EngineWhy): string {
  switch (w.kind) {
    case 'inOrder': return g.why.inOrder(w.n, w.of);
    case 'supports': return g.why.supports(w.milestone);
    case 'level': return g.why.level(g.areas[w.area], t.difficulty[w.level]);
    case 'track': return g.why.track(w.track);
    case 'chosen': case 'adjusted': return g.why[w.kind](t.difficulty[w.level]);
    case 'retest': return g.why.retest(w.workouts);
    case 'reassess': return g.why.reassess(w.weeks);
    case 'foundation': return g.why.foundation(w.tries);
    case 'untested': return g.why.untested(w.done, w.of);
    default: return g.why[w.kind];
  }
}

export const trackWhyText = (w: TrackWhy) => (w.kind === 'even' ? g.fork.even(t.difficulty[w.level]) : g.fork.weakest(g.areas[w.area], t.difficulty[w.level]));
export const proposalWhy = ({ why, from }: Proposal) => (why.kind === 'pace' ? g.adapt.why.pace(why.perWeek, why.weeks, from as number) : g.adapt.why[why.kind](why.n));

export function pathWhyText(w: PathWhy): string {
  switch (w.kind) {
    case 'done': case 'finale': return g.pathWhy[w.kind]();
    case 'builds': return g.pathWhy.builds(g.areas[w.area]);
    default: return g.pathWhy[w.kind](g.areas[w.area], t.difficulty[w.level]);
  }
}

export function conditionText(c: ConditionState, def: JourneyDefinition): string {
  const { cond } = c;
  switch (cond.type) {
    case 'test': {
      const test = def.tests.find((x) => x.id === cond.testId);
      return !test ? '' : test.kind === 'skill' ? g.condition.skill(test.name) : `${test.name}: ${test.lowerIsBetter ? '≤ ' : ''}${formatTestValue(test, cond.target)}`;
    }
    case 'level': return g.condition.level(g.areas[cond.area], t.difficulty[cond.level]);
    case 'challenge': return def.challenges.find((x) => x.id === cond.challengeId)?.name ?? '';
    default: return g.condition[cond.type](Math.min(c.have, c.need), c.need);
  }
}

export const eventText = (e: EngineEvent) => (e.kind === 'journey' ? g.events.journey : g.events[e.kind](e.name));
