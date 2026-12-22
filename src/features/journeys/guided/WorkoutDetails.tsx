import type { Circuit, Exercise } from '../../../domain/types';
import { formatDuration, summarizeCircuit } from '../../../domain/summary/summary';
import { t } from '../../../i18n/en';
import { openExplainer } from '../../explainer/explainerStore';
import { WorkoutFacts } from '../../workouts/WorkoutMeta';

const d = t.guided.details;

/** What a workout is for and what is in it. Every exercise opens its instructions. */
export function WorkoutDetails({ w, exMap, goal }: { w: Circuit; exMap: Map<string, Exercise>; goal?: string }) {
  const objective = goal ?? w.description;
  return (
    <div className="space-y-3">
      <WorkoutFacts c={w} s={summarizeCircuit(w, (x) => exMap.get(x))} exMap={exMap} />
      {objective && <div><h3 className="text-sm font-semibold text-muted">{d.objective}</h3><p className="whitespace-pre-line">{objective}</p></div>}
      {w.blocks.filter((b) => b.exercises.length).map((b) => {
        const timed = b.format?.type === 'amrap' || b.format?.type === 'emom';
        const rests = [
          b.exercises.length > 1 && b.restBetweenExercisesSec > 0 && d.restExercises(formatDuration(b.restBetweenExercisesSec)),
          b.rounds > 1 && b.restBetweenRoundsSec > 0 && d.restRounds(formatDuration(b.restBetweenRoundsSec)),
        ].filter(Boolean);
        return (
          <section key={b.id}>
            <h3 className="font-semibold">{b.name}<span className="font-normal text-muted"> · {b.format?.type === 'amrap' ? `AMRAP ${formatDuration(b.format.capSec)}` : b.format?.type === 'emom' ? `EMOM ${b.format.minutes} min` : d.sets(b.rounds)}</span></h3>
            <ul className="mt-1 divide-y divide-line rounded-2xl bg-surface-2">
              {b.exercises.map((x) => {
                const name = exMap.get(x.exerciseId)?.name ?? '?';
                return (
                  <li key={x.id}>
                    <button onClick={() => openExplainer(x.exerciseId)} aria-label={`${name}: ${d.howTo}`} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left">
                      <span className="min-w-0 flex-1 font-medium break-words">{name}</span>
                      <span className="shrink-0 text-muted tabular-nums">{x.mode === 'time' ? `${x.durationSec} s` : d.reps(x.reps ?? 0)}{x.weightKg ? ` · ${x.weightKg} kg` : ''}</span>
                      <span aria-hidden className="shrink-0 text-xl text-accent">›</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!timed && rests.length > 0 && <p className="mt-1 text-sm text-muted">{d.rest}: {rests.join(', ')}</p>}
          </section>
        );
      })}
    </div>
  );
}
