import { useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Block, Exercise } from '../../domain/types';
import { estimateBlock, formatDuration } from '../../domain/summary/summary';
import { Stepper, secs } from '../../ui/Stepper';
import { ConfirmDialog } from '../../ui/Sheet';
import { ExerciseItem } from './ExerciseItem';
import { t } from '../../i18n/en';

interface Props {
  block: Block;
  exMap: Map<string, Exercise>;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (b: Block) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onAddExercises: () => void;
  /** Set while the workout is in select mode. */
  selection?: { ids: string[]; toggle: (itemId: string) => void };
}

const KIND_STYLE: Record<Block['kind'], string> = {
  warmup: 'border-ready/50',
  main: 'border-line',
  cooldown: 'border-rest/50',
};

export function BlockCard({ block, exMap, canMoveUp, canMoveDown, onChange, onRemove, onMove, onAddExercises, selection }: Props) {
  const [ask, setAsk] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = block.exercises.findIndex((x) => x.id === e.active.id);
    const to = block.exercises.findIndex((x) => x.id === e.over!.id);
    onChange({ ...block, exercises: arrayMove(block.exercises, from, to) });
  };
  const f = block.format ?? { type: 'circuit' };
  const est = estimateBlock(block);

  return (
    <section className={`rounded-3xl border-2 bg-surface p-3 ${KIND_STYLE[block.kind]}`}>
      <div className="flex items-center gap-2">
        <input value={block.name} onChange={(e) => onChange({ ...block, name: e.target.value })} aria-label="Block name"
          className="h-12 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-xl font-bold outline-none focus:bg-bg" />
        <span className="shrink-0 text-sm text-muted">{est.approximate ? t.builder.approx : ''}{formatDuration(est.totalSec)}</span>
        <button disabled={!canMoveUp} onClick={() => onMove(-1)} className="size-11 rounded-xl text-xl text-muted disabled:opacity-20" aria-label={t.builder.moveUp}>↑</button>
        <button disabled={!canMoveDown} onClick={() => onMove(1)} className="size-11 rounded-xl text-xl text-muted disabled:opacity-20" aria-label={t.builder.moveDown}>↓</button>
      </div>

      <div className="mt-2 space-y-2 px-1">
        {f.type === 'emom' ? (
          <>
            <Stepper label={t.builder.emomMinutes} value={f.minutes} min={1} max={60} onChange={(v) => onChange({ ...block, format: { ...f, minutes: v } })} />
            <p className="text-sm text-muted">{t.builder.emomHint}</p>
          </>
        ) : f.type === 'amrap' ? (
          <>
            <Stepper label={t.builder.amrapCap} value={f.capSec} step={60} min={60} max={3600} format={secs} onChange={(v) => onChange({ ...block, format: { ...f, capSec: v } })} />
            <p className="text-sm text-muted">{t.builder.amrapHint}</p>
          </>
        ) : (
          <>
            <Stepper label={t.builder.rounds} value={block.rounds} min={1} max={50} onChange={(v) => onChange({ ...block, rounds: v })} />
            <Stepper label={t.builder.restBetweenExercises} value={block.restBetweenExercisesSec} step={5} min={0} max={600} format={secs}
              onChange={(v) => onChange({ ...block, restBetweenExercisesSec: v })} />
            {block.rounds > 1 && (
              <Stepper label={t.builder.restBetweenRounds} value={block.restBetweenRoundsSec} step={15} min={0} max={900} format={secs}
                onChange={(v) => onChange({ ...block, restBetweenRoundsSec: v })} />
            )}
          </>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={block.exercises.map((x) => x.id)} strategy={verticalListSortingStrategy}>
          <ul className="mt-3 space-y-2">
            {block.exercises.map((x) => (
              <ExerciseItem key={x.id} item={x} exercise={exMap.get(x.exerciseId)}
                onChange={(next) => onChange({ ...block, exercises: block.exercises.map((y) => (y.id === x.id ? next : y)) })}
                onRemove={() => onChange({ ...block, exercises: block.exercises.filter((y) => y.id !== x.id) })}
                selected={selection?.ids.includes(x.id)} onToggleSelect={selection ? () => selection.toggle(x.id) : undefined} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {block.exercises.length === 0 && <p className="px-2 pt-3 text-muted">{t.builder.emptyBlock}</p>}

      {!selection && <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <button onClick={onAddExercises} className="min-h-14 rounded-2xl bg-accent/10 text-lg font-semibold text-accent">{t.builder.addExercises}</button>
        <button onClick={() => (block.exercises.length ? setAsk(true) : onRemove())} className="min-h-14 rounded-2xl px-4 text-danger" aria-label={t.builder.removeBlock}>✕</button>
      </div>}
      {ask && <ConfirmDialog title={t.ui.removeBlockTitle(block.name)} body={t.ui.removeBlockBody(block.exercises.length)} confirmLabel={t.builder.remove} onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); onRemove(); }} />}
    </section>
  );
}
