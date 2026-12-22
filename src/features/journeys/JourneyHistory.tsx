import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';

const HISTORY_SHOWN = 5;

/** Workouts done in one journey, newest first. */
export function JourneyHistory({ sessions }: { sessions: WorkoutSession[] }) {
  const [all, setAll] = useState(false);
  return sessions.length === 0 ? <p className="text-muted">{t.journeys.noHistory}</p> : (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {(all ? sessions : sessions.slice(0, HISTORY_SHOWN)).map((s) => (
        <li key={s.id}>
          <Link to={`/history/${s.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{s.circuitSnapshot.name}</span>
              <span className="block text-sm text-muted">{new Date(s.startedAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {Math.round(s.activeDurationMs / 60000)} min{s.endedEarly ? ` · ${t.history.endedEarly.toLowerCase()}` : ''}</span>
            </span>
            <span className="text-muted">›</span>
          </Link>
        </li>
      ))}
      {!all && sessions.length > HISTORY_SHOWN && <li><button onClick={() => setAll(true)} className="min-h-14 w-full font-semibold text-accent">{t.journeys.showAll(sessions.length)}</button></li>}
    </ul>
  );
}
