// A workout for people who may view but not edit or run workouts (the Viewer role).
import { useLiveQuery } from 'dexie-react-hooks';
import { useParams } from 'react-router-dom';
import { db } from '../../data/db';
import { useExerciseMap } from '../../data/hooks';
import { t } from '../../i18n/en';
import { summarizeCircuit } from '../../domain/summary/summary';
import { EquipmentRow, useEquipmentMap, WorkoutFacts } from '../workouts/WorkoutMeta';
import { WorkoutMix } from '../balance/WorkoutMix';
import { WorkoutEmphasis } from '../muscles/WorkoutEmphasis';
import { PageHeader } from '../admin/ui';

export function WorkoutReadOnly() {
  const { id } = useParams();
  const circuit = useLiveQuery(() => (id ? db.circuits.get(id) : undefined), [id]);
  const exMap = useExerciseMap();
  const eqByKey = useEquipmentMap();
  if (!circuit || circuit.deletedAt) return <div className="p-6 text-muted">…</div>;
  const summary = exMap && summarizeCircuit(circuit, (x) => exMap.get(x));
  return (
    <div className="h-full overflow-y-auto pb-10">
      <PageHeader title={circuit.name} subtitle={circuit.description} />
      {exMap && summary && (
        <div className="space-y-1 px-4 pt-2">
          <WorkoutFacts c={circuit} s={summary} exMap={exMap} />
          <EquipmentRow keys={summary.equipmentKeys} eqByKey={eqByKey} />
          <WorkoutEmphasis c={circuit} exMap={exMap} />
          <WorkoutMix c={circuit} exMap={exMap} className="mt-3" />
        </div>
      )}
      {circuit.blocks.map((b) => (
        <section key={b.id} className="px-4 pt-4">
          <h2 className="font-semibold">{b.name} · {b.rounds}×</h2>
          <ul>
            {b.exercises.map((x) => (
              <li key={x.id} className="flex min-h-12 items-center gap-3 border-b border-line">
                <span className="flex-1">{exMap?.get(x.exerciseId)?.name ?? x.exerciseId}</span>
                <span className="text-sm text-muted">
                  {x.mode === 'reps' ? `${x.reps ?? ''} reps` : `${x.durationSec ?? ''} s`}{x.weightKg ? ` · ${x.weightKg} kg` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="px-4 pt-4 text-sm text-muted">{t.access.viewOnly}</p>
    </div>
  );
}
