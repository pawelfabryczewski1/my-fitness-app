import { Link } from 'react-router-dom';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { useCalendarData } from '../calendar/calendarUI';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { short } from './format';
import { useQuests } from './useQuests';

/** On a finished workout: the challenges and quests it counted for. */
export function CountedFor({ s }: { s: WorkoutSession }) {
  const all = useQuests(useCalendarData());
  const rows = (all?.joined ?? []).flatMap((j) => { const c = j.p.list.find((x) => x.id === s.id); return c ? [{ j, c }] : []; });
  if (!rows.length) return null;
  return (
    <section>
      <h2 className="mt-6 mb-2 text-lg font-semibold">{t.quests.counts}</h2>
      <ul className="divide-y divide-line rounded-2xl bg-surface px-3">
        {rows.map(({ j, c }) => (
          <li key={j.q.id}><Link to={`/challenges/${j.q.id}`} className="flex min-h-12 items-center gap-3 py-1"><JourneyIcon icon={j.def.icon} tint={journeyTint(j.def)} className="size-7" /><span className="min-w-0 flex-1 font-semibold">{j.def.name}</span>{['days', 'streak', 'workouts'].includes(j.def.measure.kind) ? <span aria-hidden className="font-bold text-done">✓</span> : <span className="font-bold tabular-nums">{t.quests.gain(short(j.def.measure, c.amount))}</span>}</Link></li>
        ))}
      </ul>
    </section>
  );
}
