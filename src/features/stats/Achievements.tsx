import { Link } from 'react-router-dom';
import type { JourneyLine, TrainingRecords } from '../../domain/history/analytics';
import { averages, formatKm, formatPace } from '../../domain/running/pace';
import type { RunRecords } from '../../domain/running/runs';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';

const day = (d: string) => fmtDay(d, { day: 'numeric', month: 'short', year: 'numeric' });

/** Every journey you train, with how much of its plan is done. */
export function JourneyCompletion({ lines }: { lines: JourneyLine[] }) {
  if (!lines.length) return <p className="px-4 text-muted">{t.stats.noJourneys}</p>;
  return (
    <div className="px-4">
      <p className="mb-2 text-sm text-muted">{t.stats.journeysHelp}</p>
      <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {lines.map(({ journey, progress, inPeriod }) => {
          const pct = progress.pct === undefined ? undefined : Math.floor(progress.pct * 100);
          return (
            <li key={journey.id}>
              <Link to={`/journeys/${journey.id}`} className="block rounded-2xl bg-surface p-4">
                <span className="flex justify-between gap-3 font-semibold"><span className="min-w-0 truncate"><JourneyIcon icon={journey.icon} tint={journeyTint(journey)} className="mr-1.5 size-5 align-[-0.25em]" />{journey.name}</span>{pct !== undefined && <span className="shrink-0 tabular-nums">{pct}%</span>}</span>
                {pct !== undefined && (
                  <span aria-hidden className="mt-2 block h-2.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: journeyTint(journey) }} /></span>
                )}
                <span className="mt-1.5 block text-sm text-muted">{t.journeys.progress(progress.done, progress.planned)}{pct === undefined ? `, ${t.stats.openEnd}` : ''} · {t.stats.inPeriod(inPeriod)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function PersonalRecords({ records: r, runs, lines, nameOf, dayOf, time }: {
  records: TrainingRecords; runs?: RunRecords; lines: JourneyLine[]; nameOf: (s: WorkoutSession) => string; dayOf: (ms: number) => string; time: (ms: number) => string;
}) {
  const finished = lines.filter((l) => l.finishedAt).sort((a, b) => b.finishedAt! - a.finishedAt!);
  const by = (s: WorkoutSession) => `${nameOf(s)}, ${day(dayOf(s.startedAt))}`;
  const rows: { label: string; value: string; note: string; to?: string }[] = [
    ...(r.longest ? [{ label: t.stats.longest, value: time(r.longest.ms), note: by(r.longest.session), to: `/history/${r.longest.session.id}` }] : []),
    ...(r.mostExercises ? [{ label: t.stats.mostExercises, value: t.stats.exercises(r.mostExercises.count), note: by(r.mostExercises.session), to: `/history/${r.mostExercises.session.id}` }] : []),
    ...(runs ? [{ label: t.running.longest, value: formatKm(runs.longest.distanceM), note: `${day(dayOf(runs.longest.at))}, ${averages(runs.longest)}`, to: `/history/${runs.longest.sessionId}` }] : []),
    ...(runs?.bestPace ? [{ label: t.running.bestPace, value: formatPace(runs.bestPace.paceSec), note: `${day(dayOf(runs.bestPace.at))}, ${formatKm(runs.bestPace.distanceM)}`, to: `/history/${runs.bestPace.sessionId}` }] : []),
    ...(r.bestWeek ? [{ label: t.stats.bestWeek, value: t.stats.workouts(r.bestWeek.workouts), note: t.stats.weekOf(day(r.bestWeek.start)) }] : []),
    ...(r.streak ? [{ label: t.stats.bestStreak, value: t.stats.weeks(r.streak.weeks), note: r.streak.current ? t.stats.now7 : t.stats.until(day(r.streak.end)) }] : []),
    ...(finished.length ? [{ label: t.stats.journeysFinished, value: String(finished.length), note: t.stats.lastFinished(finished[0].journey.name, day(dayOf(finished[0].finishedAt!))), to: `/journeys/${finished[0].journey.id}` }] : []),
  ];
  if (!rows.length) return <p className="px-4 text-muted">{t.stats.noRecords}</p>;
  return (
    <ul className="grid grid-cols-1 gap-2 px-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
      {rows.map((x) => {
        const body = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-muted">{x.label}</span>
              <span className="block text-lg font-bold leading-tight tabular-nums">{x.value}</span>
              <span className="block truncate text-sm text-muted">{x.note}</span>
            </span>
            {x.to && <span aria-hidden className="text-muted">›</span>}
          </>
        );
        const box = 'flex h-full items-center gap-3 rounded-2xl bg-surface p-3';
        return <li key={x.label}>{x.to ? <Link to={x.to} className={box}>{body}</Link> : <div className={box}>{body}</div>}</li>;
      })}
    </ul>
  );
}
