import { useMemo } from 'react';
import { useCan } from '../../access/session';
import { sessionMix, workoutMix } from '../../domain/balance/analysis';
import { toPercent } from '../../domain/balance/goals';
import { mixTotal } from '../../domain/balance/week';
import { summarizeCircuit } from '../../domain/summary/summary';
import type { Circuit, Exercise, WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { areaLink, MixBars } from './parts';

const tb = t.balance;

/** How a workout, a finished one, or a journey's week is split between the six areas. Nothing when no exercise is known. */
export function WorkoutMix({ c, session, week, exMap, title = tb.mixTitle, className = '' }: {
  c?: Circuit; session?: WorkoutSession; week?: { c: Circuit; times: number }[]; exMap: Map<string, Exercise>; title?: string | null; className?: string;
}) {
  const canOpen = useCan('training.personal');
  const share = useMemo(() => {
    if (week) {
      const all = mixTotal(week.map((w) => ({ mix: workoutMix(w.c, exMap), minutes: (summarizeCircuit(w.c, (id) => exMap.get(id)).totalSec / 60) * w.times })));
      return all.minutes ? all.share : undefined;
    }
    return (session ? sessionMix(session, exMap) : c && workoutMix(c, exMap))?.share;
  }, [c, session, week, exMap]);
  if (!share) return null;
  return (
    <section className={className}>
      {title && <h3 className="text-xs uppercase tracking-wide text-muted">{title}</h3>}
      <MixBars now={toPercent(share)} hideEmpty link={canOpen ? (d) => areaLink(d) : undefined} />
      <p className="text-sm text-muted">{tb.mixHelp}</p>
    </section>
  );
}
