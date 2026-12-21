import { useMemo } from 'react';
import { useEquipment } from '../../data/hooks';
import { LEVELS, workoutLevel } from '../../domain/circuit/profile';
import { formatDuration, type CircuitSummary } from '../../domain/summary/summary';
import type { Circuit, Difficulty, Equipment, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { EquipmentIcon } from '../../ui/EquipmentIcon';
import { Icon } from '../../ui/Icon';

export function useEquipmentMap() {
  const equipment = useEquipment();
  return useMemo(() => new Map((equipment ?? []).map((e) => [e.key, e])), [equipment]);
}

/** Level as one to three filled bars plus its name. */
export function LevelBadge({ level }: { level: Difficulty }) {
  const n = LEVELS.indexOf(level) + 1;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden>
        {[1, 2, 3].map((i) => <rect key={i} x={i * 5 - 4} y={14 - i * 4} width="3.5" height={i * 4} rx="1" fill="currentColor" opacity={i <= n ? 1 : 0.3} />)}
      </svg>
      <span className="sr-only">{t.library.difficulty}: </span>{t.difficulty[level]}
    </span>
  );
}

/** The facts to choose by, always in the same order: length, exercises, difficulty. */
export function WorkoutFacts({ c, s, exMap, className = '' }: { c: Circuit; s: CircuitSummary; exMap: Map<string, Exercise>; className?: string }) {
  const level = workoutLevel(c, exMap);
  return (
    <span className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[15px] text-muted ${className}`}>
      <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-text"><Icon name="clock" className="size-4 shrink-0" />{s.approximate ? t.builder.approx : ''}{formatDuration(s.totalSec)}</span>
      <span className="inline-flex items-center gap-1 whitespace-nowrap"><Icon name="exercises" className="size-4 shrink-0" />{t.workouts.exercises(s.exerciseCount)}</span>
      {level && <LevelBadge level={level} />}
    </span>
  );
}

/** What you need: icons, with the names beside them unless there is no room (`iconsOnly`). */
export function EquipmentRow({ keys, eqByKey, iconsOnly }: { keys: string[]; eqByKey: Map<string, Equipment>; iconsOnly?: boolean }) {
  const all = keys.length ? keys : ['bodyweight'];
  const names = keys.length ? keys.map((k) => eqByKey.get(k)?.label ?? k).join(', ') : t.builder.bodyweightOnly;
  const max = iconsOnly ? 4 : 3;
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted" title={names}>
      {all.slice(0, max).map((k) => <EquipmentIcon key={k} id={k} equipment={eqByKey.get(k)} className="size-5 shrink-0" />)}
      {iconsOnly && all.length > max && <span aria-hidden>+{all.length - max}</span>}
      <span className={iconsOnly ? 'sr-only' : 'min-w-0 truncate'}>{names}</span>
    </span>
  );
}
