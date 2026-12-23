import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { refsOf, resolveRefs, workoutsOf } from '../../data/guidedRepo';
import { useDefinitions } from '../../data/hooks';
import type { Circuit, JourneyColor, JourneyGoal } from '../../domain/types';
import { t } from '../../i18n/en';
import { EmptyState } from '../../ui/EmptyState';
import type { CalendarData } from '../calendar/calendarUI';
import { JourneyIcon } from './JourneyIcon';
import { journeyTint } from './tint';
import { Loading } from '../../ui/Loading';

interface JourneyRow { id: string; to: string; name: string; icon: string; tint: string; state?: string; hits: number; of: number }

/** Your journeys, and guided ones you could start, with workouts that match. The best match comes first. */
export function JourneyHits({ data, targets: test, fact, none, noneText }: { data: CalendarData; /** Keep it stable (useCallback): it runs for every workout. */ targets: (c: Circuit) => boolean; fact: (hits: number, of: number) => string; none: string; noneText?: string }) {
  const defs = useDefinitions();
  const rows = useMemo(() => {
    if (!defs) return undefined;
    const known = new Map<Circuit, boolean>();
    const targets = (c: Circuit) => {
      if (!known.has(c)) known.set(c, test(c));
      return known.get(c)!;
    };
    const row = (x: { name: string; icon: string; color: JourneyColor } & ({ goal: JourneyGoal } | { category: JourneyGoal }), id: string, to: string, workouts: Circuit[], state?: string): JourneyRow =>
      ({ id, to, name: x.name, icon: x.icon, tint: journeyTint(x), state, hits: workouts.filter(targets).length, of: workouts.length });
    const mine = [...data.journeys.values()].filter((j) => j.status !== 'archived');
    const have = new Set(mine.filter((j) => j.status !== 'completed').map((j) => j.defId));
    const circuits = [...data.circuits.values()];
    return [
      ...mine.map((j) => row(j, j.id, `/journeys/${j.id}`, j.workoutIds.flatMap((id) => data.circuits.get(id) ?? []), j.status === 'paused' && !data.sessions.some((s) => s.journeyId === j.id) ? undefined : t.journeys.status[j.status])),
      ...defs.filter((d) => d.publication === 'published' && !have.has(d.id)).map((d) => {
        const refs = refsOf(d.challenges);
        return row(d, d.id, `/journeys/guided/${d.id}`, [...workoutsOf(refs, data.circuits, resolveRefs(refs, circuits), data.exMap).values()]);
      }),
    ].filter((r) => r.hits > 0).sort((a, b) => Number(!!b.state) - Number(!!a.state) || b.hits / b.of - a.hits / a.of);
  }, [defs, data, test]);
  if (!rows) return <Loading className="p-4" />;
  if (!rows.length) return <EmptyState icon="target" title={none} text={noneText} />;
  return (
    <ul className="grid gap-2">
      {rows.map((r) => (
        <li key={r.id}>
          <Link to={r.to} className="flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <JourneyIcon icon={r.icon} tint={r.tint} className="size-11 shrink-0" />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{r.name}</span><span className="block text-sm text-muted">{r.state ? `${r.state} · ` : ''}{fact(r.hits, r.of)}</span></span>
            <span aria-hidden className="text-muted">›</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
