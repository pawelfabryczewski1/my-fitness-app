import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { EngineState, GuidedJourney } from '../../../domain/journey/engine/engine';
import { insights, type Insight } from '../../../domain/journey/engine/insights';
import type { WorkoutSession } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { formatTestValue } from './format';

const c = t.guided.coach;
const areas = t.guided.areas;

export function insightText(x: Insight): string {
  switch (x.kind) {
    case 'opportunity': return `${c.opportunity(areas[x.area])} ${c.tips[x.area]}`;
    case 'better': case 'worse': case 'noChange': return c[x.kind](x.test.def.name, formatTestValue(x.test.def, x.test.baseline!.value), formatTestValue(x.test.def, x.test.latest!.value));
    case 'consistency': return c.consistency(x.done, x.planned, x.weeks);
    case 'effort': return c.effort[x.level];
    case 'nextChallenge': return c.nextChallenge(x.name, x.left);
  }
}

/** What stands out in your results and training, in plain sentences. */
export function CoachNotes({ j, state, sessions }: { j: GuidedJourney; state: EngineState; sessions: WorkoutSession[] }) {
  const list = useMemo(() => insights(j, state, sessions), [j, state, sessions]);
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      {list.length ? <ul className="space-y-3">{list.map((x) => <li key={x.kind}>{insightText(x)}</li>)}</ul> : <p className="text-muted">{c.empty}</p>}
      <Link to="/coach" className="mt-2 flex min-h-11 items-center font-semibold text-accent">{c.open} ›</Link>
    </div>
  );
}
