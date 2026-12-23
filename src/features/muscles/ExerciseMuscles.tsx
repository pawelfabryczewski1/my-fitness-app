import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { roleOf, type BodyView } from '../../domain/muscles/taxonomy';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { muscleLabel } from '../../ui/labels';
import { BodyFigure } from './BodyFigure';
import { ROLE_FILL } from './fills';
import { MuscleEditSheet } from './MuscleEditSheet';
import { RoleMark } from './RoleMark';
import { useGroups } from './useGroups';

const tm = t.muscles;

/** Which muscles an exercise trains: on the body, by name, and with a way to correct them. */
export function ExerciseMuscles({ ex }: { ex: Exercise }) {
  const canEditBuiltIn = useCan('exercises.edit');
  const [editing, setEditing] = useState(false);
  const groups = useGroups();
  const roles = useMemo(() => new Map(groups.flatMap((g) => { const r = roleOf(ex, g); return r ? [[g.key, r] as const] : []; })), [groups, ex]);
  const views: BodyView[] = ['front', 'back'];
  const row = (role: 'primary' | 'secondary', keys: string[]) => keys.length > 0 && (
    <div>
      <RoleMark role={role} />
      <ul className="mt-0.5 flex flex-wrap gap-x-3">
        {keys.map((m) => {
          const g = groups.find((x) => x.muscles.includes(m));
          return <li key={m}>{g ? <Link to={`/muscles?m=${g.key}`} aria-label={tm.onMap(muscleLabel(m))} className="flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4">{muscleLabel(m)}</Link> : <span className="flex min-h-11 items-center">{muscleLabel(m)}</span>}</li>;
        })}
      </ul>
    </div>
  );
  return (
    <section className="mt-5 rounded-2xl bg-surface p-4">
      <div className="flex min-h-11 items-center">
        <h2 className="flex-1 text-lg font-semibold">{tm.trains}</h2>
        {(ex.isCustom || canEditBuiltIn) && <button onClick={() => setEditing(true)} aria-haspopup="dialog" className="min-h-11 px-2 font-semibold text-accent">{tm.edit}</button>}
      </div>
      <div className="flex items-start gap-4">
        <div className="flex shrink-0 gap-1">
          {views.map((v) => <BodyFigure key={v} view={v} label={tm.figure[v]} fillOf={(m) => { const r = roles.get(m); return r && ROLE_FILL[r]; }} className="h-44 w-[92px]" />)}
        </div>
        <div className="min-w-0 flex-1 space-y-1">{row('primary', ex.primaryMuscles)}{row('secondary', ex.secondaryMuscles)}</div>
      </div>
      {editing && <MuscleEditSheet ex={ex} onClose={() => setEditing(false)} />}
    </section>
  );
}
