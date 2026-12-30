import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragMoveEvent } from '@dnd-kit/core';
import { useMemo, useState, type ReactNode } from 'react';
import { useCategories, useEquipment, useExercises } from '../../data/hooks';
import { EMPTY_FILTERS, activeFilterCount, searchExercises, type LibraryFilters } from '../../domain/search/search';
import type { Block, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { ScrollRow } from '../../ui/ScrollRow';
import { SearchField } from '../../ui/SearchField';
import { muscleLabel } from '../../ui/labels';
import { useProgressiveList } from '../../ui/useProgressiveList';
import { InfoButton } from '../explainer/InfoButton';
import { NoExercises } from '../library/NoExercises';
import { ExerciseThumb } from '../media/ExerciseVisual';
import { dropIndex } from './pcUi';

const rowsOf = (blockId: string) => [...document.querySelectorAll<HTMLElement>(`[data-block="${CSS.escape(blockId)}"] [data-item]`)];

/** A block that takes exercises from the library. A line shows where the exercise will go. */
export function DropBlock({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `block:${id}` });
  return <div ref={setNodeRef} data-block={id} className={`rounded-3xl ${isOver ? 'ring-2 ring-accent' : ''}`}>{children}</div>;
}

function LibraryRow({ ex, onAdd }: { ex: Exercise; onAdd: () => void }) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: `lib:${ex.id}`, data: { ex } });
  return (
    <li ref={setNodeRef} className={`flex items-center gap-1 border-b border-line pr-2 ${isDragging ? 'opacity-40' : ''}`}>
      {/* The whole row can be dragged with the mouse; the keyboard uses the + button. */}
      <div {...listeners} {...attributes} role={undefined} tabIndex={undefined} aria-roledescription={undefined} aria-describedby={undefined} className="flex min-h-16 min-w-0 flex-1 cursor-grab items-center gap-3 py-1.5 pl-4 active:cursor-grabbing">
        <div className="h-12 w-18 shrink-0 rounded-lg bg-surface [--visual-radius:0.5rem]"><ExerciseThumb exercise={ex} className="size-full" /></div>
        <div className="min-w-0">
          <div className="line-clamp-2 leading-tight font-semibold">{ex.name}</div>
          <div className="truncate text-sm text-muted">{ex.primaryMuscles.slice(0, 2).map(muscleLabel).join(', ')}</div>
        </div>
      </div>
      <InfoButton exerciseId={ex.id} name={ex.name} />
      <button onClick={onAdd} aria-label={t.pc.addExercise(ex.name)} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-2xl text-accent">+</button>
    </li>
  );
}

/** The builder on a PC: the workout on the left, the searchable library on the right. Click + or drag to add. */
export function PcBuilder({ blocks, target, onTarget, onAdd, children }: {
  blocks: Block[];
  /** The block that + adds to. */
  target: string | undefined;
  onTarget: (blockId: string) => void;
  onAdd: (blockId: string | undefined, ex: Exercise, at?: number) => void;
  children: ReactNode;
}) {
  const exercises = useExercises();
  const equipment = useEquipment();
  const categories = useCategories();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<LibraryFilters>(EMPTY_FILTERS);
  const [dragged, setDragged] = useState<Exercise>();
  const [drop, setDrop] = useState<{ block: string; at: number; line?: { top: number; left: number; width: number } }>();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const available = useMemo(() => new Set((equipment ?? []).filter((e) => e.available).map((e) => e.key)), [equipment]);
  const results = useMemo(() => searchExercises(exercises ?? [], query, filters, available), [exercises, query, filters, available]);
  const list = useProgressiveList(results, `${query}|${JSON.stringify(filters)}`);
  const regions = (categories ?? []).filter((c) => c.group === 'bodyRegion').sort((a, b) => a.sortOrder - b.sortOrder);
  const active = activeFilterCount(filters);

  const move = (e: DragMoveEvent) => {
    const over = e.over ? String(e.over.id) : '';
    if (!over.startsWith('block:')) { setDrop(undefined); return; }
    const block = over.slice(6);
    const y = (e.activatorEvent as PointerEvent).clientY + e.delta.y;
    const rects = rowsOf(block).map((r) => r.getBoundingClientRect());
    const at = dropIndex(rects.map((r) => r.top + r.height / 2), y);
    const next = rects[at];
    const last = rects.at(-1);
    setDrop({ block, at, line: next ? { top: next.top - 5, left: next.left, width: next.width } : last && { top: last.bottom + 3, left: last.left, width: last.width } });
  };
  const stop = () => { setDragged(undefined); setDrop(undefined); };

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} accessibility={{ container: undefined }}
      onDragStart={(e) => setDragged((e.active.data.current as { ex: Exercise }).ex)} onDragMove={move} onDragCancel={stop}
      onDragEnd={() => { if (dragged && drop) onAdd(drop.block, dragged, drop.at); stop(); }}>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_clamp(400px,36%,600px)]">
        <div className="flex min-h-0 min-w-0 flex-col">{children}</div>
        <section aria-label={t.library.title} className="flex min-h-0 min-w-0 flex-col border-l border-line">
          <div className="border-b border-line px-4 pt-3 pb-2">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{t.library.title}</h2>
              {blocks.length > 0 && (
                <label className="flex min-w-0 items-center gap-2 text-sm text-muted">{t.pc.addTo}
                  <select value={target ?? ''} onChange={(e) => onTarget(e.target.value)} className="h-10 min-w-0 rounded-xl border border-line bg-surface px-2 text-[15px] font-semibold text-text">
                    {blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
              )}
            </div>
            <SearchField value={query} onChange={setQuery} placeholder={t.library.searchPlaceholder} />
            <ScrollRow className="-mx-4 mt-1" label={t.library.filters}>
              {active > 0 && <button onClick={() => setFilters(EMPTY_FILTERS)} className="min-h-11 shrink-0 px-1 font-semibold text-accent">{t.ui.clearAll}</button>}
              <Chip active={filters.favoritesOnly} onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}>★ {t.library.favorites}</Chip>
              <Chip active={filters.onlyAvailable} onClick={() => setFilters({ ...filters, onlyAvailable: !filters.onlyAvailable })}>{t.library.onlyAvailable}</Chip>
              {regions.map((c) => (
                <Chip key={c.key} active={filters.regions.includes(c.key)}
                  onClick={() => setFilters({ ...filters, regions: filters.regions.includes(c.key) ? filters.regions.filter((k) => k !== c.key) : [...filters.regions, c.key] })}>{c.label}</Chip>
              ))}
            </ScrollRow>
            <p className="mt-1 text-sm text-muted"><span role="status" className="font-semibold">{t.ui.results(results.length)}</span> · {t.pc.dragHelp}</p>
          </div>
          <div ref={list.scrollRef} className="min-h-0 flex-1 overflow-y-auto">
            {exercises && results.length === 0 && <NoExercises query={query} favorites={filters.favoritesOnly} onClear={() => { setQuery(''); setFilters(EMPTY_FILTERS); }} />}
            <ul>{list.shown.map((ex) => <LibraryRow key={ex.id} ex={ex} onAdd={() => onAdd(target, ex)} />)}</ul>
            <div ref={list.endRef} />
          </div>
        </section>
      </div>
      {drop?.line && <div aria-hidden className="pointer-events-none fixed z-40 h-1 rounded-full bg-accent" style={drop.line} />}
      <DragOverlay dropAnimation={null}>
        {dragged && <div className="inline-flex max-w-80 items-center gap-3 rounded-2xl border-2 border-accent bg-surface-2 py-2 pr-5 pl-2 font-bold shadow-2xl"><span className="h-10 w-15 shrink-0 [--visual-radius:0.5rem]"><ExerciseThumb exercise={dragged} className="size-full" /></span><span className="truncate">{dragged.name}</span></div>}
      </DragOverlay>
    </DndContext>
  );
}
