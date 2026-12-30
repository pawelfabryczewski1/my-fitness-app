import { useLastPerformance } from '../../data/lastPerformance';
import { formatLast } from '../../domain/history/stats';
import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExerciseThumb } from '../media/ExerciseVisual';
import type { CircuitExercise, Exercise } from '../../domain/types';
import { Stepper, secs } from '../../ui/Stepper';
import { t } from '../../i18n/en';
import { isRun } from '../../domain/running/pace';
import { speedLine } from '../running/parts';
import { InfoButton } from '../explainer/InfoButton';

interface Props {
  item: CircuitExercise;
  exercise: Exercise | undefined;
  hideDose?: boolean; // AMRAP/EMOM still use reps; kept for future formats
  onChange: (next: CircuitExercise) => void;
  onRemove: () => void;
  /** Select mode: tap selects instead of opening, no drag handle. */
  selected?: boolean;
  onToggleSelect?: () => void;
}

export function ExerciseItem({ item, exercise, onChange, onRemove, selected, onToggleSelect }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [open, setOpen] = useState(false);
  const lastText = formatLast(useLastPerformance(item.exerciseId));
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : undefined };

  const setMode = (mode: CircuitExercise['mode']) =>
    onChange({
      ...item,
      mode,
      durationSec: mode === 'time' ? (item.durationSec ?? exercise?.defaultDurationSec ?? 40) : undefined,
      reps: mode === 'reps' ? (item.reps ?? exercise?.defaultReps ?? 10) : undefined,
    });

  const run = isRun(exercise);
  const sec = item.durationSec ?? 40;
  const speed = speedLine(exercise, item.mode === 'time' ? item.durationSec : undefined);
  const dose = item.mode === 'time' ? secs(item.durationSec ?? 0) : `${item.reps ?? 0} reps`;

  if (onToggleSelect) {
    return (
      <li ref={setNodeRef} className={`rounded-2xl ${selected ? 'bg-accent/10 ring-2 ring-accent' : 'bg-surface-2'}`}>
        <button onClick={onToggleSelect} aria-pressed={!!selected} className="flex w-full items-center gap-2 p-2 text-left">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${selected ? 'border-accent bg-accent text-on-accent' : 'border-line'}`}>{selected ? '✓' : ''}</span>
          <div className="size-12 shrink-0 rounded-lg bg-bg p-0.5 [--visual-radius:0.5rem] has-[[data-tall]]:h-[60px] has-[[data-tall]]:p-0 has-[[data-wide]]:w-16 has-[[data-wide]]:p-0">{exercise && <ExerciseThumb exercise={exercise} className="size-full" />}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-semibold">{exercise?.name ?? 'Missing exercise'}</div>
            {speed && <div className="truncate text-sm tabular-nums">{speed}</div>}
            <div className="truncate text-sm text-muted">{dose}{item.splitSides ? ` ${t.builder.perSide}` : ''}{item.weightKg ? ` · ${item.weightKg} kg` : ''}</div>
          </div>
        </button>
      </li>
    );
  }

  return (
    <li ref={setNodeRef} data-item style={style} className={`rounded-2xl bg-surface-2 ${isDragging ? 'shadow-2xl ring-2 ring-accent' : ''}`}>
      <div className="flex items-center gap-2 p-2 max-[389px]:gap-0">
        <button {...attributes} {...listeners} className="flex h-14 w-11 shrink-0 touch-none items-center justify-center text-2xl text-muted" aria-label={`${t.journeys.reorder}: ${exercise?.name ?? ''}`}>⠿</button>
        <div className="size-12 shrink-0 rounded-lg bg-bg p-0.5 [--visual-radius:0.5rem] has-[[data-tall]]:h-[60px] has-[[data-tall]]:p-0 has-[[data-wide]]:w-16 has-[[data-wide]]:p-0 max-[389px]:hidden">{exercise && <ExerciseThumb exercise={exercise} className="size-full" />}</div>
        <button className="min-h-12 min-w-0 flex-1 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <div className="line-clamp-2 text-[17px] leading-tight font-semibold">{exercise?.name ?? 'Missing exercise'}</div>
          {speed && <div className="text-sm leading-tight tabular-nums">{speed}</div>}
          <div className="truncate text-sm text-muted">
            {dose}
            {item.splitSides ? ` ${t.builder.perSide}` : ''}
            {item.weightKg ? ` · ${item.weightKg} kg` : ''}
            {item.notes && <span data-private> · {item.notes}</span>}
          </div>
          {lastText && <div className="truncate text-sm text-rest">{t.history.last(lastText)}</div>}
        </button>
        {exercise && <InfoButton exerciseId={exercise.id} name={exercise.name} />}
        <button onClick={() => setOpen((o) => !o)} className="flex size-12 shrink-0 items-center justify-center text-xl text-muted" aria-expanded={open} aria-label={`${t.builder.settingsOf}: ${exercise?.name ?? ''}`}>{open ? '▴' : '▾'}</button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-line px-3 pt-3 pb-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-bg p-1">
            {(['time', 'reps'] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} aria-pressed={item.mode === m} className={`min-h-11 rounded-lg font-semibold ${item.mode === m ? 'bg-accent text-on-accent' : 'text-muted'}`}>
                {m === 'time' ? t.builder.time : t.builder.reps}
              </button>
            ))}
          </div>
          {item.mode === 'time' ? (
            <Stepper label={t.builder.time} value={sec} step={run && sec >= 300 ? 60 : run && sec >= 60 ? 15 : 5} min={5} max={run ? 7200 : 600} format={secs} onChange={(v) => onChange({ ...item, durationSec: v })} />
          ) : (
            <Stepper label={t.builder.reps} value={item.reps ?? 10} min={1} max={200} onChange={(v) => onChange({ ...item, reps: v })} />
          )}
          <Stepper label={t.builder.kg} value={item.weightKg ?? 0} step={2.5} min={0} max={500}
            format={(v) => (v ? `${v} kg` : '—')} onChange={(v) => onChange({ ...item, weightKg: v || undefined })} />
          {exercise?.isUnilateral && (
            <label className="flex min-h-12 items-center justify-between">
              <span className="text-[15px] text-muted">{t.builder.split} ({t.builder.perSide})</span>
              <input type="checkbox" checked={item.splitSides} onChange={(e) => onChange({ ...item, splitSides: e.target.checked })} className="size-7 accent-[var(--color-accent)]" />
            </label>
          )}
          <input data-private value={item.notes ?? ''} onChange={(e) => onChange({ ...item, notes: e.target.value || undefined })} placeholder={t.builder.notesPlaceholder}
            aria-label={t.builder.notes} className="h-12 w-full rounded-xl border border-line bg-bg px-3 placeholder:text-muted" />
          <button onClick={onRemove} className="min-h-12 w-full rounded-xl text-danger">{t.builder.remove}</button>
        </div>
      )}
    </li>
  );
}
