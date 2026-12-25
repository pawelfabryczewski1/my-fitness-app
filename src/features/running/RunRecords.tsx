import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { averages, formatKm, formatPace, formatTime } from '../../domain/running/pace';
import { allRuns, runRecords, type Run } from '../../domain/running/runs';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { runLine } from './parts';

const tr = t.running;
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Row({ label, value, note, run }: { label: string; value: string; note: string; run: Run }) {
  return (
    <Link to={`/history/${run.sessionId}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-surface p-3">
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-snug font-semibold">{label}</span>
        <span className="block text-sm text-muted">{note}</span>
      </span>
      <span className="shrink-0 font-bold tabular-nums">{value}</span>
      <span className="text-muted" aria-hidden>›</span>
    </Link>
  );
}

/** Longest run and best average pace. Shows nothing until there is a run with a distance. */
export function RunRecords({ sessions, className = 'mt-5' }: { sessions: WorkoutSession[]; className?: string }) {
  const r = useMemo(() => runRecords(sessions), [sessions]);
  if (!r) return null;
  return (
    <section className={className}>
      <h2 className="text-lg font-semibold">{tr.records}</h2>
      <p className="mb-2 text-sm text-muted">{tr.total(r.count, formatKm(r.totalM))}. {r.bestPace ? `${tr.bestPace}: ${tr.bestPaceNote.toLowerCase()}.` : `${tr.noPace}.`}</p>
      <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        <li><Row label={tr.longest} value={formatKm(r.longest.distanceM)} note={`${dateFmt.format(r.longest.at)}, ${formatTime(r.longest.ms / 1000)}`} run={r.longest} /></li>
        {r.bestPace && <li><Row label={tr.bestPace} value={formatPace(r.bestPace.paceSec)} note={`${dateFmt.format(r.bestPace.at)}, ${formatKm(r.bestPace.distanceM)}`} run={r.bestPace} /></li>}
      </ul>
    </section>
  );
}

/** On Free Run's own page: the records and every run. */
export function MyRuns({ sessions }: { sessions: WorkoutSession[] }) {
  const runs = useMemo(() => allRuns(sessions), [sessions]);
  if (!runs.length) return <p className="mt-6 rounded-2xl bg-surface p-4 text-[15px] text-muted">{tr.noRuns}</p>;
  return (
    <>
      <RunRecords sessions={sessions} className="mt-6" />
      <details className="group mt-2 rounded-2xl bg-surface px-4">
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-accent">{tr.allRuns(runs.length)}<span aria-hidden className="ml-2 transition-transform group-open:rotate-90">›</span></summary>
        <ul>
          {runs.map((r, i) => (
            <li key={`${r.sessionId}-${i}`} className="border-t border-line">
              <Link to={`/history/${r.sessionId}`} aria-label={`${dateFmt.format(r.at)}: ${runLine(r.distanceM, r.ms)}`} className="block min-h-12 py-2">
                <span className="flex justify-between gap-3"><span className="text-muted">{dateFmt.format(r.at)}</span><span className="font-semibold tabular-nums">{formatKm(r.distanceM)}, {formatTime(r.ms / 1000)}</span></span>
                <span className="block text-sm text-muted tabular-nums">{averages(r)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
