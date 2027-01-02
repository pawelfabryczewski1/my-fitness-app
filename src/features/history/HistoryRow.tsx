import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { dateIn, timeIn } from '../../domain/calendar/time';
import { sessionTally } from '../../domain/history/outcome';
import { isCompleted } from '../../domain/history/stats';
import { formatDuration } from '../../domain/summary/summary';
import type { Circuit, Journey, WorkoutSession } from '../../domain/types';
import { averages, formatKm } from '../../domain/running/pace';
import { isFreeRun, runTotal } from '../../domain/running/runs';
import { t } from '../../i18n/en';
import { fmtDay, type CalendarData } from '../calendar/calendarUI';
import { JourneyMark, StatusPill } from '../calendar/parts';
import { tour, tourBox } from '../../ui/tour';

/** Starts the same workout again, for the same journey while that still has it. */
export function repeatUrl(s: WorkoutSession, circuit: Circuit | undefined, journey: Journey | undefined): string | undefined {
  if (isFreeRun(s)) return '/run';
  if (!circuit || circuit.deletedAt || circuit.isDraft) return undefined;
  const j = journey && !journey.deletedAt && (journey.status === 'active' || journey.status === 'paused') && journey.workoutIds.includes(s.circuitId) ? journey : undefined;
  return `/circuits/${circuit.id}/play${j ? `?journey=${j.id}` : ''}`;
}

/** One finished workout: open it, or do it again. */
export function HistoryRow({ s, data }: { s: WorkoutSession; data: CalendarData }) {
  const canTrain = useCan('training.personal');
  const journey = s.journeyId ? data.journeys.get(s.journeyId) : undefined;
  const again = canTrain ? repeatUrl(s, data.circuits.get(s.circuitId), journey) : undefined;
  const { done, skipped } = sessionTally(s);
  const name = s.circuitSnapshot?.name ?? '—';
  const run = runTotal(s);
  const tz = data.cal.timeZone;
  return (
    <li {...tourBox} className="flex items-center gap-2 rounded-2xl bg-surface p-3">
      <Link {...tour('history.item')} to={`/history/${s.id}`} className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold">{name}</span>
        <span className="block text-sm text-muted">{fmtDay(dateIn(s.startedAt, tz))}, {timeIn(s.startedAt, tz)} · {formatDuration(s.activeDurationMs / 1000)}{s.rpe !== undefined ? ` · ${t.history.effort(s.rpe)}` : ''}</span>
        {run && <span className="block text-sm font-semibold tabular-nums">{formatKm(run.distanceM)} · {averages(run)}</span>}
        <span className="block text-sm"><span className={done ? 'font-semibold text-done' : 'text-muted'}>{t.history.exercisesDone(done)}</span>{skipped > 0 && <span className="text-muted"> · {t.history.skipped(skipped)}</span>}</span>
        {(journey || !isCompleted(s)) && <span className="mt-1 flex flex-wrap gap-2">{journey && <JourneyMark j={journey} />}{!isCompleted(s) && <StatusPill s="partial" />}</span>}
      </Link>
      {again && <Link to={again} aria-label={t.history.repeatNamed(name)} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xl">↻</Link>}
    </li>
  );
}
