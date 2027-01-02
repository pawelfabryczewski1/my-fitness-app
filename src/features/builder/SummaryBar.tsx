import { useState } from 'react';
import type { Circuit, Difficulty, Equipment, Exercise } from '../../domain/types';
import { formatDuration, type CircuitSummary } from '../../domain/summary/summary';
import { WorkoutMix } from '../balance/WorkoutMix';
import { WorkoutLoad } from '../planner/WorkoutLoad';
import { WorkoutEmphasis } from '../muscles/WorkoutEmphasis';
import { EquipmentRow, LevelBadge } from '../workouts/WorkoutMeta';
import { t } from '../../i18n/en';
import { tour } from '../../ui/tour';

export function SummaryBar({ circuit, exMap, summary, eqByKey, level }: { circuit: Circuit; exMap: Map<string, Exercise>; summary: CircuitSummary; eqByKey: Map<string, Equipment>; level?: Difficulty }) {
  const [open, setOpen] = useState(false);
  const eq = summary.equipmentKeys.map((k) => eqByKey.get(k)?.label ?? k);
  return (
    <div {...tour('workout.summary')} className="border-b border-line bg-surface">
      <button className="grid w-full grid-cols-3 px-4 py-2 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>
          <span className="block text-xs uppercase tracking-wide text-muted">{t.builder.summaryTime}</span>
          <span className="block text-xl font-bold tabular-nums">{summary.approximate ? t.builder.approx : ''}{formatDuration(summary.totalSec)}</span>
        </span>
        <span>
          <span className="block text-xs uppercase tracking-wide text-muted">{t.builder.summaryExercises}</span>
          <span className="block text-xl font-bold tabular-nums">{summary.exerciseCount}</span>
        </span>
        <span>
          <span className="block text-xs uppercase tracking-wide text-muted">{t.builder.summarySets}</span>
          <span className="block text-xl font-bold tabular-nums">{summary.setCount} <span className="text-base text-muted">{open ? '▴' : '▾'}</span></span>
        </span>
      </button>
      <WorkoutLoad c={circuit} seconds={summary.totalSec} className="px-4 pb-2" />
      {!open && (
        <div className="flex items-center gap-3 px-4 pb-2 text-sm text-muted">
          {level && <LevelBadge level={level} />}
          <EquipmentRow keys={summary.equipmentKeys} eqByKey={eqByKey} />
        </div>
      )}
      {open && (
        <div className="px-4 pb-4">
          <WorkoutEmphasis c={circuit} exMap={exMap} />
          <WorkoutMix c={circuit} exMap={exMap} className="mt-3" />
          <h3 className="mt-2 text-xs uppercase tracking-wide text-muted">{t.builder.equipmentNeeded}</h3>
          <p className="text-[15px]">{eq.length ? eq.join(', ') : t.builder.bodyweightOnly}</p>
        </div>
      )}
    </div>
  );
}
