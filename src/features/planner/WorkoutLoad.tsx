import type { Circuit } from '../../domain/types';
import { EffortMark } from './Effort';
import { LoadLine } from './Levels';
import { useWorkoutLoad } from './useWorkoutLoad';

/** Level, AU and effort of a workout; in a narrow place only the first two. */
export function WorkoutLoad({ c, seconds, brief, className = '' }: { c: Circuit; seconds: number; brief?: boolean; className?: string }) {
  const l = useWorkoutLoad(c, seconds);
  if (!l) return null;
  return (
    <span className={`block text-text ${className}`}>
      <LoadLine level={l.level} au={l.au} share={brief ? undefined : l.share} />
      {!brief && <span className="mt-0.5 block text-[13px]"><EffortMark e={{ value: l.effort, reported: false, provisional: l.provisional }} /></span>}
    </span>
  );
}
