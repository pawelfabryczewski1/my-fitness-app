import { useState } from 'react';
import type { Difficulty, Equipment } from '../../domain/types';
import { formatDuration, type CircuitSummary } from '../../domain/summary/summary';
import { BodyMap } from '../../ui/BodyMap';
import { muscleLabel } from '../../ui/labels';
import { EquipmentRow, LevelBadge } from '../workouts/WorkoutMeta';
import { t } from '../../i18n/en';

export function SummaryBar({ summary, eqByKey, level }: { summary: CircuitSummary; eqByKey: Map<string, Equipment>; level?: Difficulty }) {
  const [open, setOpen] = useState(false);
  const top = (Object.entries(summary.muscles) as [string, number][]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const eq = summary.equipmentKeys.map((k) => eqByKey.get(k)?.label ?? k);
  return (
    <div className="border-b border-line bg-surface">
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
      {!open && (
        <div className="flex items-center gap-3 px-4 pb-2 text-sm text-muted">
          {level && <LevelBadge level={level} />}
          <EquipmentRow keys={summary.equipmentKeys} eqByKey={eqByKey} />
        </div>
      )}
      {open && (
        <div className="px-4 pb-4">
          <BodyMap intensity={summary.muscles} className="h-48" />
          {top.length > 0 && (
            <>
              <h3 className="mt-2 text-xs uppercase tracking-wide text-muted">{t.builder.musclesHit}</h3>
              <p className="text-[15px]">{top.map(([m]) => muscleLabel(m)).join(', ')}</p>
            </>
          )}
          <h3 className="mt-2 text-xs uppercase tracking-wide text-muted">{t.builder.equipmentNeeded}</h3>
          <p className="text-[15px]">{eq.length ? eq.join(', ') : t.builder.bodyweightOnly}</p>
        </div>
      )}
    </div>
  );
}
