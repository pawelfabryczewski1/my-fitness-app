import { useMemo } from 'react';
import { alternatives } from '../../../domain/coach/edit';
import type { Circuit, Exercise } from '../../../domain/types';
import { formatDuration, summarizeCircuit } from '../../../domain/summary/summary';
import { t } from '../../../i18n/en';
import { openExplainer } from '../../explainer/explainerStore';
import { useEquipmentMap, WorkoutFacts } from '../../workouts/WorkoutMeta';

const d = t.guided.details;

/** What a workout is for and what is in it. Every exercise opens its instructions. */
export function WorkoutDetails({ w, exMap, goal, others }: { w: Circuit; exMap: Map<string, Exercise>; goal?: string; /** Also name exercises that could stand in. */ others?: boolean }) {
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
      {others && <Others w={w} exMap={exMap} />}
    </div>
  );
}

/** For each exercise of the main part up to two others for the same muscles and movement, with your equipment. */
function Others({ w, exMap }: { w: Circuit; exMap: Map<string, Exercise> }) {
  const equipment = useEquipmentMap();
  const rows = useMemo(() => {
    const have = new Set(['bodyweight', ...[...equipment.values()].filter((e) => e.available).map((e) => e.key)]);
    const main = w.blocks.filter((b) => b.kind !== 'warmup').flatMap((b) => b.exercises.map((x) => x.exerciseId));
    const used = new Set(main);
    return [...used].flatMap((id) => { const e = exMap.get(id); const list = e ? alternatives(e, [...exMap.values()], have, e.difficulty, used, 2) : []; return list.length ? [{ e: e!, list }] : []; });
  }, [w, exMap, equipment]);
  if (!rows.length) return null;
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{t.guided.coach.otherExercises}</summary>
      <ul className="space-y-2">{rows.map(({ e, list }) => (
        <li key={e.id}><span className="text-sm text-muted">{e.name}</span>
          <span className="flex flex-wrap gap-2">{list.map((x) => <button key={x.id} onClick={() => openExplainer(x.id)} className="min-h-11 rounded-xl bg-surface-2 px-3 text-left text-[15px] font-medium">{x.name}</button>)}</span></li>
      ))}</ul>
    </details>
  );
}
