// A workout for people who may view but not edit or run workouts (the Viewer role).
import { useParams } from 'react-router-dom';
import { useCircuit, useExerciseMap } from '../../data/hooks';
import { t } from '../../i18n/en';
import { summarizeCircuit } from '../../domain/summary/summary';
import { EquipmentRow, useEquipmentMap, WorkoutFacts } from '../workouts/WorkoutMeta';
import { WorkoutMix } from '../balance/WorkoutMix';
import { WorkoutLoad } from '../planner/WorkoutLoad';
import { WorkoutEmphasis } from '../muscles/WorkoutEmphasis';
import { PageHeader } from '../admin/ui';
import { Loading } from '../../ui/Loading';
import { EmptyState } from '../../ui/EmptyState';
import { tour } from '../../ui/tour';

export function WorkoutReadOnly() {
  const { id } = useParams();
  const circuit = useCircuit(id);
  const exMap = useExerciseMap();
  const eqByKey = useEquipmentMap();
  if (circuit === undefined) return <Loading />;
  if (!circuit || circuit.deletedAt) return <div className="pt-safe"><EmptyState page icon="train" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: t.ui.empty.showAll, to: '/workouts' }]} /></div>;
  const summary = exMap && summarizeCircuit(circuit, (x) => exMap.get(x));
  return (
    <div className="h-full overflow-y-auto pb-10">
      <PageHeader title={circuit.name} subtitle={circuit.description} />
      {exMap && summary && (
        <div {...tour('workout.summary')} className="space-y-1 px-4 pt-2">
          <WorkoutFacts c={circuit} s={summary} exMap={exMap} />
          <WorkoutLoad c={circuit} seconds={summary.totalSec} />
          <EquipmentRow keys={summary.equipmentKeys} eqByKey={eqByKey} />
          <WorkoutEmphasis c={circuit} exMap={exMap} />
          <WorkoutMix c={circuit} exMap={exMap} className="mt-3" />
        </div>
      )}
      {circuit.blocks.map((b, i) => (
        <section key={b.id} {...(i === 0 && tour('workout.exercises'))} className="px-4 pt-4">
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
      <p {...tour('workout.view-only')} className="px-4 pt-4 text-sm text-muted">{t.access.viewOnly}</p>
    </div>
  );
}
