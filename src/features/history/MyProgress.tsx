import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSessions } from '../../data/hooks';
import { exerciseHistories, formatBest } from '../../domain/history/records';
import { t } from '../../i18n/en';
import { ProgressChart } from './ProgressChart';

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Your results on one exercise. Shows nothing until you have done it in a workout. */
export function MyProgress({ exerciseId, name }: { exerciseId: string; name: string }) {
  const sessions = useSessions();
  const h = useMemo(() => exerciseHistories(sessions ?? []).get(exerciseId), [sessions, exerciseId]);
  if (!h) return null;
  const latest = h.points[h.points.length - 1];
  return (
    <section className="mt-6 rounded-2xl bg-surface p-4">
      <h2 className="text-lg font-semibold">{t.records.mine}</h2>
      <dl className="mt-2 grid grid-cols-2 gap-3">
        {[[t.records.best, h.record] as const, [t.records.latest, latest] as const].map(([label, b]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-lg font-bold leading-tight tabular-nums">{formatBest(h.kind, b)}</dd>
            <dd className="text-sm text-muted">{dateFmt.format(b.at)}</dd>
          </div>
        ))}
      </dl>
      {h.points.length < 2 ? <p className="mt-3 text-[15px] text-muted">{t.records.oneMore}</p> : (
        <>
          <h3 className="mt-4 mb-2 text-sm font-semibold text-muted">{t.records.chartTitle[h.kind]}</h3>
          <ProgressChart h={h} name={name} />
        </>
      )}
      <details className="group mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-accent">{t.records.allWorkouts(h.points.length)}<span aria-hidden className="ml-2 transition-transform group-open:rotate-90">›</span></summary>
        <ul>
          {[...h.points].reverse().map((p) => (
            <li key={p.sessionId} className="border-t border-line">
              <Link to={`/history/${p.sessionId}`} className="flex min-h-12 items-center justify-between gap-3">
                <span className="text-muted">{dateFmt.format(p.at)}</span>
                <span className="font-semibold tabular-nums">{formatBest(h.kind, p)} <span aria-hidden className="text-muted">›</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
