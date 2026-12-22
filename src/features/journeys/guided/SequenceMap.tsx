import { useState } from 'react';
import { Icon } from '../../../ui/Icon';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { StepSheet, WorkoutGrid, stepName, type MapProps } from './StageMap';

const g = t.guided;

/** Journeys that are one sequence of workouts from start to end. */
export const isSequence = (def: JourneyDefinition) => def.path === 'fixed' && def.challenges.every((c) => c.mode === 'sequential' && !c.requires);

/** The whole sequence as one long grid, stage by stage, with the workouts numbered through. */
export function SequenceMap(p: MapProps) {
  const [pick, setPick] = useState<string>();
  const { challenges } = p.state;
  const first = challenges.map((_, i) => challenges.slice(0, i).reduce((n, c) => n + c.steps.length, 0));
  const at = challenges.find((c) => c.steps.some((s) => s.def.id === pick));
  const step = at?.steps.find((s) => s.def.id === pick);
  return (
    <ol className="space-y-6">
      {challenges.map((c, i) => {
        const done = c.steps.filter((s) => s.status === 'done').length;
        const locked = c.status === 'locked' && !p.preview;
        return (
          <li key={c.def.id}>
            <h3 className="flex items-center gap-2 text-lg font-bold leading-tight">
              {!p.preview && (c.status === 'done' || locked) && <Icon name={c.status === 'done' ? 'check' : 'lock'} className={`size-5 shrink-0 ${c.status === 'done' ? 'text-done' : 'text-muted'}`} />}
              <span className="min-w-0 flex-1 break-words">{c.def.name}</span>
              <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">{p.preview ? g.nWorkouts(c.steps.length) : g.challengesOf(done, c.steps.length)}</span>
            </h3>
            {c.def.description && <p className="mt-0.5 text-[15px] text-muted">{c.def.description}</p>}
            <div className="mt-2"><WorkoutGrid steps={c.steps} from={first[i]} name={(s) => stepName(s.def, p)} preview={p.preview} onPick={(s) => setPick(s.def.id)} /></div>
          </li>
        );
      })}
      {at && step && <StepSheet c={at} s={step} p={p} onClose={() => setPick(undefined)} />}
    </ol>
  );
}
