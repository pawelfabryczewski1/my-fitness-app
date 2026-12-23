import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { workoutMuscles } from '../../domain/muscles/analysis';
import type { Circuit, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { BodyFigure } from './BodyFigure';
import { heatFill, ROLE_FILL, STRIPES, type Fill } from './fills';
import { RoleMark } from './RoleMark';
import { useGroups } from './useGroups';

const tm = t.muscles;
const FIRST = 6;

/** What a workout trains, worked out from its exercises: share of the sets, and in how many exercises. */
export function WorkoutEmphasis({ c, exMap }: { c: Circuit; exMap: Map<string, Exercise> }) {
  const groups = useGroups();
  const [all, setAll] = useState(false);
  const rows = useMemo(() => workoutMuscles(c, exMap, groups), [c, exMap, groups]);
  if (!rows.length) return null;
  const top = rows[0].share || 1;
  const byKey = new Map(rows.map((r) => [r.group.key, r]));
  // Stronger colour = more of the sets, as on the muscle map; striped = secondary only.
  const fillOf = (m: string): Fill | undefined => {
    const r = byKey.get(m);
    return r && (r.primary ? { fill: heatFill(Math.max(1, Math.ceil((r.share / top) * 3))) } : ROLE_FILL.secondary);
  };
  return (
    <section className="mt-3">
      <div className="mb-3 flex justify-center gap-8">{(['front', 'back'] as const).map((v) => <BodyFigure key={v} view={v} label={tm.figure[v]} fillOf={fillOf} className="h-52" />)}</div>
      <h3 className="text-xs uppercase tracking-wide text-muted">{tm.emphasis}</h3>
      <ul>
        {(all ? rows : rows.slice(0, FIRST)).map((r) => (
          <li key={r.group.key}>
            <Link to={`/muscles?m=${r.group.key}`} className="block min-h-11 py-1.5">
              <span className="flex items-baseline justify-between gap-3 text-[15px]">
                <span className="min-w-0"><span className="font-semibold">{r.group.name}</span> <span className="text-sm text-muted">{tm.emphasisRow(r.primary, r.secondary)}</span></span>
                <span className="font-semibold tabular-nums">{Math.round(r.share * 100)}%</span>
              </span>
              <span aria-hidden className="mt-1 block h-1.5 rounded-r" style={{ width: `${(r.share / top) * 100}%`, minWidth: 3, background: r.primary ? 'var(--color-accent)' : STRIPES }} />
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > FIRST && !all && <button onClick={() => setAll(true)} className="min-h-11 font-semibold text-accent">{tm.showMore(rows.length - FIRST)}</button>}
      <p className="flex gap-4"><RoleMark role="primary" /><RoleMark role="secondary" /></p>
      <p className="text-sm text-muted">{tm.emphasisRule}</p>
    </section>
  );
}
