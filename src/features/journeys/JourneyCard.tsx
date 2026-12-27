import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { journeyLevel, journeyProgress, journeyState, liveWorkoutIds, nextInJourney, type JourneyProgress, type JourneyState } from '../../domain/journey/journey';
import type { Circuit, Difficulty, Journey } from '../../domain/types';
import { t } from '../../i18n/en';
import type { CalendarData } from '../calendar/calendarUI';
import { LevelBadge } from '../workouts/WorkoutMeta';
import { ProgressBar, StateLabel } from './parts';
import { JourneyIcon } from './JourneyIcon';
import { journeyTint } from './tint';
import { tour, tourBox } from '../../ui/tour';

export interface JourneyView { j: Journey; p: JourneyProgress; state: JourneyState; level?: Difficulty; next?: Circuit; nextQuery: string }

/** Everything the journey screens show about one journey, worked out from the training history. */
export function journeyView(j: Journey, data: CalendarData, liveIds = liveWorkoutIds(data.circuits.values())): JourneyView {
  const p = journeyProgress(j, data.sessions, Date.now(), liveIds);
  // What the calendar says for today wins, so starting here also ticks it off there.
  const planned = data.schedule.find((e) => e.journeyId === j.id && e.date === data.today && e.status === 'planned' && liveIds.has(e.workoutId) && !p.workouts.get(e.workoutId)?.locked);
  const running = j.status === 'active' && p.day > 0;
  return {
    j, p,
    state: journeyState(j, p),
    level: journeyLevel(j, data.circuits, data.exMap),
    next: running ? data.circuits.get(planned?.workoutId ?? nextInJourney(j, data.sessions, liveIds) ?? '') : undefined,
    nextQuery: new URLSearchParams({ ...(planned && { schedule: planned.id }), journey: j.id }).toString(),
  };
}

export const activityDate = (at: number) => {
  const d = new Date(at);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
};

/** "12 of 24 workouts · 50%", the bar, and how it is going. Without an end date the bar is this week. */
export function JourneyProgressLine({ v }: { v: JourneyView }) {
  const { j, p, state } = v;
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold">{t.journeys.progress(p.done, p.planned)}</span>
        {p.pct !== undefined && <span className="text-xl font-black tabular-nums">{Math.round(p.pct * 100)}%</span>}
        {p.planned === undefined && p.pct === undefined && p.weekly > 0 && <span className="text-sm text-muted">{t.journeys.last7}: {t.journeys.ofPlan(p.thisWeek, p.weekly)}</span>}
      </span>
      <span className="mt-1.5 block"><ProgressBar p={p} tint={journeyTint(j)} /></span>
      <span className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
        <StateLabel s={state} />
        {j.status === 'active' && <span className="text-muted">{t.journeys.day(p.day, p.totalDays)}</span>}
        {p.lastActivity && <span className="text-muted">{t.journeys.lastActivity(activityDate(p.lastActivity))}</span>}
      </span>
    </span>
  );
}

/** Dashboard card: what the journey is for, how far you are, and the next workout one tap away. */
export function JourneyCard({ v, action }: { v: JourneyView; action?: ReactNode }) {
  const { j, p, state, level, next } = v;
  const canTrain = useCan('training.personal');
  const facts = [t.journeys.goal[j.goal], state.kind === 'notStarted' && t.journeys.size(p.planned, p.totalDays && Math.ceil(p.totalDays / 7))].filter(Boolean);
  return (
    <article {...tourBox} className="relative flex h-full overflow-hidden rounded-2xl border border-line bg-surface has-[h2_a:active]:bg-surface-2">
      <span className="w-1.5 shrink-0" style={{ background: journeyTint(j) }} />
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-12" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold leading-tight"><Link {...tour('journeys.item')} to={`/journeys/${j.id}`} className="line-clamp-2 break-words after:absolute after:inset-0">{j.name}</Link></h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted"><span>{facts.join(' · ')}</span>{level && <LevelBadge level={level} />}</p>
          </div>
        </div>
        {(j.objective || j.description) && (
          <div className="text-[15px]">
            {j.objective && <p className="line-clamp-2">{j.objective}</p>}
            {j.description && <p className="mt-0.5 line-clamp-2 text-muted">{j.description}</p>}
          </div>
        )}
        {state.kind !== 'notStarted' && <JourneyProgressLine v={v} />}
        {canTrain && next && (
          <div className="mt-auto flex items-center gap-3 border-t border-line pt-3">
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-muted">{t.journeys.next}</span>
              <span className="block truncate font-bold">{next.name}</span>
            </span>
            <Link to={`/circuits/${next.id}/play?${v.nextQuery}`} aria-label={`${t.calendar.startWorkout}: ${next.name}`}
              className="relative z-10 flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl bg-done px-4 font-bold text-on-done"><span aria-hidden>▶</span>{t.player.start}</Link>
          </div>
        )}
        {j.status === 'active' && !next && state.kind !== 'finished' && p.day > 0 && p.weekly > 0 && <p className="mt-auto text-sm font-semibold text-done">✓ {t.today.weekDone}</p>}
        {action && <div className="relative z-10 mt-auto">{action}</div>}
      </div>
    </article>
  );
}
