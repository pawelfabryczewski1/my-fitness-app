import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { countedIds, plannedSession, sessionAmount, unknownReps } from '../../domain/quests/count';
import type { Circuit } from '../../domain/types';
import { t } from '../../i18n/en';
import { useCalendarData } from '../calendar/calendarUI';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { amount } from './format';
import { useQuests } from './useQuests';

const tq = t.quests;

/** On a workout: which running challenges and quests it would add to, and about how much. Nothing when there are none. */
export function CountsTowards({ c, className = '' }: { c: Circuit; className?: string }) {
  return useCan('training.personal') ? <Note c={c} className={className} /> : null;
}
function Note({ c, className }: { c: Circuit; className: string }) {
  const all = useQuests(useCalendarData());
  const rows = useMemo(() => {
    if (!all) return [];
    const s = plannedSession(c);
    return all.joined.filter((j) => j.p.status === 'active').flatMap((j) => {
      const m = j.def.measure;
      const n = Math.floor(sessionAmount(s, m, all.h.exMap) + 1e-6);
      const ask = m.kind === 'reps' && unknownReps(s, countedIds(m)!).length > 0;
      if (!n && !ask) return [];
      const once = m.kind === 'days' || m.kind === 'streak' || m.kind === 'workouts';
      const text = once ? '' : ask ? (n ? tq.aboutTimed(amount(m, n)) : tq.timed) : tq.about(amount(m, n));
      return [{ j, text }];
    });
  }, [all, c]);
  if (!rows.length) return null;
  return (
    <section className={className}>
      <h2 className="text-sm font-semibold text-muted">{tq.wouldCount}</h2>
      <ul>
        {rows.map(({ j, text }) => (
          <li key={j.q.id}><Link to={`/challenges/${j.q.id}`} className="flex min-h-11 items-center gap-2 py-1"><JourneyIcon icon={j.def.icon} tint={journeyTint(j.def)} className="size-6" /><span className="min-w-0 flex-1 text-[15px] leading-tight"><span className="font-semibold">{j.def.name}</span>{text && <span className="text-muted">, {text}</span>}</span></Link></li>
        ))}
      </ul>
    </section>
  );
}
