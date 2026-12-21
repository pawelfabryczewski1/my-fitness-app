import { useDraggable } from '@dnd-kit/core';
import { Link } from 'react-router-dom';
import { circuitsRepo } from '../../data/repositories';
import { formatDuration, type CircuitSummary } from '../../domain/summary/summary';
import type { Circuit, Equipment, Journey } from '../../domain/types';
import { t } from '../../i18n/en';
import type { WorkoutView } from '../../state/workoutsStore';
import { useLongPress } from '../../ui/useLongPress';
import { useScheduleUI } from '../calendar/calendarUI';
import { JourneyBadge } from '../journeys/parts';

export interface WorkoutCardProps {
  c: Circuit; s: CircuitSummary; via: string[]; eqByKey: Map<string, Equipment>; journeys: Journey[]; view: WorkoutView; canTrain: boolean; onMenu: () => void;
}

/** One workout, as a wide row or a compact tile. Both have the same actions: open, drag to a folder, favourite, menu, start. */
export function WorkoutCard({ c, s, via, eqByKey, journeys, view, canTrain, onMenu }: WorkoutCardProps) {
  const mine = journeys.filter((j) => j.workoutIds.includes(c.id));
  const eq = s.equipmentKeys.map((k) => eqByKey.get(k)?.label ?? k);
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: c.id });
  const openSchedule = useScheduleUI((st) => st.open);
  // Long-press a workout to put it on the calendar.
  const longPress = useLongPress(() => { if (canTrain && !c.isDraft) openSchedule({ workoutId: c.id }); });

  const grip = <button {...attributes} {...listeners} className="flex size-11 shrink-0 touch-none items-center justify-center text-xl text-muted" aria-label={`${t.workouts.dragToFolder}: ${c.name}`}>⠿</button>;
  const star = (
    <button onClick={() => circuitsRepo.toggleFavorite(c.id)} aria-pressed={c.isFavorite} aria-label={`${c.isFavorite ? t.builder.unfavorite : t.builder.favorite}: ${c.name}`}
      className={`flex size-11 shrink-0 items-center justify-center text-2xl ${c.isFavorite ? 'text-accent' : 'text-muted'}`}>{c.isFavorite ? '★' : '☆'}</button>
  );
  const menu = canTrain && <button onClick={onMenu} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-2xl text-muted" aria-label={`${t.builder.actions}: ${c.name}`}>⋯</button>;
  const start = c.isDraft ? <span className="shrink-0 rounded-lg bg-ready/20 px-2 py-1 text-sm font-semibold text-ready">{t.builder.draft}</span>
    : canTrain && s.exerciseCount > 0 && <Link to={`/circuits/${c.id}/play`} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-done text-xl text-on-done" aria-label={`${t.player.start} ${c.name}`}>▶</Link>;
  const facts = `${s.approximate ? t.builder.approx : ''}${formatDuration(s.totalSec)} · ${t.workouts.exercises(s.exerciseCount)}`;
  const contains = via.length > 0 && <span className="block truncate text-sm font-semibold text-accent">{t.workouts.contains(via)}</span>;
  const link = 'min-w-0 select-none [-webkit-touch-callout:none]';

  if (view === 'grid') {
    return (
      <li ref={setNodeRef} className={`flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-1 ${isDragging ? 'opacity-30' : ''}`}>
        <div className="flex items-center justify-between">{grip}{star}</div>
        <Link to={`/circuits/${c.id}`} {...longPress} className={`${link} flex-1 px-2`}>
          <span className="line-clamp-2 text-[17px] font-bold leading-tight break-words">{c.name || t.builder.untitled}</span>
          <span className="mt-1 block text-sm text-muted">{facts}</span>
          {contains}
          {mine.length > 0 && <span className="mt-1 block truncate" aria-label={mine.map((j) => j.name).join(', ')}>{mine.map((j) => j.icon).join(' ')}</span>}
        </Link>
        <div className="flex min-h-14 items-center justify-between pr-1">{menu || <span />}{start}</div>
      </li>
    );
  }
  return (
    <li ref={setNodeRef} className={`flex min-w-0 items-center rounded-2xl border border-line bg-surface py-1 pr-2 ${isDragging ? 'opacity-30' : ''}`}>
      {grip}
      <Link to={`/circuits/${c.id}`} {...longPress} className={`${link} flex-1 self-stretch py-2`}>
        <span className="line-clamp-2 text-lg font-bold leading-tight">{c.name || t.builder.untitled}</span>
        <span className="mt-0.5 block text-[15px] text-muted">{facts}</span>
        <span className="block truncate text-sm text-muted">{eq.length ? eq.join(' · ') : t.builder.bodyweightOnly}</span>
        {contains}
        {(mine.length > 0 || c.tags.length > 0) && (
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            {mine.map((j) => <JourneyBadge key={j.id} j={j} />)}
            {c.tags.length > 0 && <span className="min-w-0 truncate font-medium text-muted">{c.tags.map((tag) => `#${tag}`).join(' ')}</span>}
          </span>
        )}
      </Link>
      <div className="flex shrink-0 flex-col items-end self-stretch">
        <div className="flex">{menu}{star}</div>
        {start && <div className="mt-auto pb-1">{start}</div>}
      </div>
    </li>
  );
}
