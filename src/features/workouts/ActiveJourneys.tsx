import { Link } from 'react-router-dom';
import { liveWorkoutIds } from '../../domain/journey/journey';
import type { Journey } from '../../domain/types';
import { t } from '../../i18n/en';
import { FoldSection } from '../../ui/FoldSection';
import { fmtDay, type CalendarData } from '../calendar/calendarUI';
import { journeyView } from '../journeys/JourneyCard';
import { ProgressBar, StateLabel } from '../journeys/parts';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';

const MAX = 3;
const th = t.workouts.home;

/** Your active journeys side by side, each with its progress and a way straight into the next workout. */
export function ActiveJourneys({ data }: { data: CalendarData }) {
  const active = [...data.journeys.values()].filter((j) => j.status === 'active');
  const liveIds = liveWorkoutIds(data.circuits.values());
  const cards = active.slice(0, MAX).map((j) => <li key={j.id} className={`flex snap-start ${active.length > 1 ? 'w-[86%] max-w-sm shrink-0' : 'w-full'}`}><JourneyCard j={j} data={data} liveIds={liveIds} /></li>);
  return (
    <FoldSection title={th.journeys} foldId="workouts-journeys" folded summary={active.length ? active.map((j) => j.name).join(', ') : th.none}
      action={active.length > 0 && <Link to="/journeys" className="flex min-h-11 items-center px-2 text-sm font-semibold text-muted">{active.length > MAX ? th.viewAllN(active.length) : th.viewAll} ›</Link>}>
      {active.length === 0 ? (
        <div className="rounded-2xl bg-surface p-3">
          <p className="text-[15px] text-muted">{th.start}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Link to="/journeys" className="flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-2 text-center font-semibold">{t.today.chooseJourney}</Link>
            <Link to="/journeys/new" className="flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-2 text-center font-semibold">{th.createJourney}</Link>
          </div>
        </div>
      ) : <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:scroll-px-0 lg:px-0">{cards}</ul>}
    </FoldSection>
  );
}

function JourneyCard({ j, data, liveIds }: { j: Journey; data: CalendarData; liveIds: Set<string> }) {
  const { p, state, next, nextQuery } = journeyView(j, data, liveIds);
  return (
    <div className="flex min-w-0 flex-1 flex-col rounded-2xl border border-line bg-surface p-3">
      <Link to={`/journeys/${j.id}`} className="block">
        <span className="flex items-center gap-2">
          <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-6" />
          <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{j.name}</span>
          {p.pct !== undefined && <span className="shrink-0 font-bold tabular-nums">{Math.round(p.pct * 100)}%</span>}
        </span>
        <span className="mt-2 block"><ProgressBar p={p} tint={journeyTint(j)} /></span>
        <span className="mt-1.5 flex flex-wrap gap-x-3 text-sm"><span className="text-muted">{t.journeys.progress(p.done, p.planned)}</span><StateLabel s={state} /></span>
      </Link>
      <div className="mt-auto flex items-center gap-2 pt-2">
        <span className="min-w-0 flex-1">
          {next ? (
            <>
              <span className="block text-[13px] font-semibold text-muted">{t.today.next}</span>
              <span className="block truncate font-bold">{next.name}</span>
            </>
          ) : <span className="block text-sm text-muted">{p.day < 1 ? t.today.startsOn(fmtDay(j.startDate, { day: 'numeric', month: 'short' })) : p.weekly > 0 ? t.today.weekDone : th.noNext}</span>}
        </span>
        {next
          ? <Link to={`/circuits/${next.id}/play?${nextQuery}&from=workouts`} aria-label={th.continueWith(j.name, next.name)} className="flex min-h-12 shrink-0 items-center rounded-xl bg-accent px-4 font-bold text-on-accent">{th.continue}</Link>
          : <Link to={`/journeys/${j.id}`} aria-label={`${th.open}: ${j.name}`} className="flex min-h-12 shrink-0 items-center rounded-xl bg-surface-2 px-4 font-semibold">{th.open}</Link>}
      </div>
    </div>
  );
}
