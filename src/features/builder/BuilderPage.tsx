import { LastPerformanceContext, useLastPerformanceMap } from '../../data/lastPerformance';
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { db } from '../../data/db';
import { useEquipment, useExerciseMap, useFolders } from '../../data/hooks';
import { circuitsRepo } from '../../data/repositories';
import { addOverrides, appendItems, applyDefaultWork, createBlock, createCircuitExercise, duplicateItems, moveItem, moveItems, orderBlocks, pickItems, removeItems, renumberBlocks } from '../../domain/circuit/factory';
import { estimateLevel, LEVELS, workoutLevel } from '../../domain/circuit/profile';
import { AddToWorkoutSheet } from '../workouts/AddToWorkoutSheet';
import { summarizeCircuit } from '../../domain/summary/summary';
import type { Block, BlockKind, Circuit, Exercise } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { AlertBox, ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { Stepper, secs } from '../../ui/Stepper';
import { EmptyState } from '../../ui/EmptyState';
import { toast } from '../../state/toastStore';
import { BlockCard } from './BlockCard';
import { ExercisePicker } from './ExercisePicker';
import { CountsTowards } from '../challenges/CountsTowards';
import { SummaryBar } from './SummaryBar';
import { t } from '../../i18n/en';
import { useScheduleUI } from '../calendar/calendarUI';
import { Loading } from '../../ui/Loading';
import { useFlushOnLeave } from '../../ui/useFlushOnLeave';
import { tour } from '../../ui/tour';
import { usePc } from '../../app/pc';

const pcBuilder = () => import('../pc/PcBuilder');
const PcBuilder = lazy(() => pcBuilder().then((m) => ({ default: m.PcBuilder })));
const DropBlock = lazy(() => pcBuilder().then((m) => ({ default: m.DropBlock })));

export function BuilderPage() {
  const lastPerf = useLastPerformanceMap();
  const { id } = useParams();
  const navigate = useNavigate();
  // Opened from a journey: go back there.
  const journeyId = (useLocation().state as { journey?: string } | null)?.journey;
  const home = journeyId ? { to: `/journeys/${journeyId}`, label: t.journeys.back } : { to: '/workouts', label: t.builder.back };
  const exMap = useExerciseMap();
  const equipment = useEquipment();
  const folders = useFolders();
  const [circuit, setCircuit] = useState<Circuit | null | undefined>(undefined);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const pc = usePc();
  /** PC: the block that + in the library adds to. */
  const [target, setTarget] = useState<string>();
  const [menu, setMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [leaveDraft, setLeaveDraft] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [multiSheet, setMultiSheet] = useState<'move' | 'copy' | 'remove' | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);
  const pending = useRef<Circuit | null>(null);
  /** Something was changed since the page opened, so leaving says it is saved. */
  const changed = useRef(false);

  // Load once; after that the page owns the draft and autosaves it.
  useEffect(() => {
    if (!id) return;
    db.circuits.get(id).then((c) => setCircuit(c && !c.deletedAt ? c : null));
  }, [id]);

  const flush = (leaving?: boolean) => {
    window.clearTimeout(saveTimer.current);
    if (pending.current) void (leaving ? circuitsRepo.saveOnLeave(pending.current) : circuitsRepo.save(pending.current));
    pending.current = null;
  };
  useFlushOnLeave(flush);

  const update = (fn: (c: Circuit) => Circuit) =>
    setCircuit((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      pending.current = next;
      changed.current = true;
      window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => flush(), 400);
      return next;
    });

  /** First save of a new workout: it stops being a draft and Start appears. */
  const save = async () => {
    if (!circuit) return;
    window.clearTimeout(saveTimer.current);
    const next = { ...(pending.current ?? circuit), isDraft: false, name: (pending.current ?? circuit).name.trim() || t.builder.untitled };
    pending.current = null;
    await circuitsRepo.save(next);
    setCircuit(next);
    changed.current = false;
    toast(t.ui.done.workoutCreated(next.name));
  };

  const eqByKey = useMemo(() => new Map((equipment ?? []).map((e) => [e.key, e])), [equipment]);
  const summary = useMemo(() => (circuit && exMap ? summarizeCircuit(circuit, (x) => exMap.get(x)) : null), [circuit, exMap]);

  if (circuit === undefined || !exMap) return <Loading />;
  if (circuit === null) return <div className="pt-safe"><EmptyState page icon="train" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: t.ui.empty.showAll, to: '/workouts' }]} /></div>;

  const estimated = estimateLevel(circuit, exMap);
  const setBlock = (b: Block) => update((c) => ({ ...c, blocks: c.blocks.map((x) => (x.id === b.id ? b : x)) }));
  const addBlock = (kind: BlockKind) =>
    update((c) => ({ ...c, blocks: renumberBlocks(orderBlocks([...c.blocks, createBlock(kind, { name: kind === 'main' ? `Block ${c.blocks.length + 1}` : undefined })])) }));
  const addExercises = (blockId: string, list: Exercise[]) => {
    update((c) => ({
      ...c,
      blocks: c.blocks.map((b) => (b.id === blockId ? { ...b, exercises: [...b.exercises, ...list.map((ex) => createCircuitExercise(ex, addOverrides(c)))] } : b)),
    }));
    setPickerFor(null);
  };
  const goal = circuit.blocks.find((b) => b.id === target) ?? circuit.blocks.filter((b) => b.kind === 'main').at(-1) ?? circuit.blocks.at(-1);
  /** PC: one exercise from the library beside the workout, at the end of a block or where it was dropped. */
  const addOne = (blockId: string | undefined, ex: Exercise, at?: number) => {
    const block = circuit.blocks.find((b) => b.id === blockId) ?? createBlock('main');
    update((c) => {
      const item = createCircuitExercise(ex, addOverrides(c));
      const blocks = c.blocks.some((b) => b.id === block.id) ? c.blocks : renumberBlocks(orderBlocks([...c.blocks, block]));
      return { ...c, blocks: blocks.map((b) => (b.id === block.id ? { ...b, exercises: [...b.exercises.slice(0, at ?? b.exercises.length), item, ...b.exercises.slice(at ?? b.exercises.length)] } : b)) };
    });
    toast(t.pc.added(ex.name, block.name));
  };
  const exitSelect = () => { setSelectMode(false); setSelected([]); setMultiSheet(null); };
  const toggleSelected = (itemId: string) => setSelected((s) => (s.includes(itemId) ? s.filter((x) => x !== itemId) : [...s, itemId]));
  const moveBlock = (i: number, dir: -1 | 1) => update((c) => ({ ...c, blocks: renumberBlocks(orderBlocks(moveItem(c.blocks, i, i + dir))) }));
  const hasWarmup = circuit.blocks.some((b) => b.kind === 'warmup');
  const hasCooldown = circuit.blocks.some((b) => b.kind === 'cooldown');
  const addTag = (tag: string) => {
    const clean = tag.trim();
    if (clean && !circuit.tags.includes(clean)) update((c) => ({ ...c, tags: [...c.tags, clean] }));
    setTagInput('');
  };

  const content = (
    <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4 pc:px-8">
      {circuit.description && (
        <details className="rounded-3xl bg-surface p-3 text-[15px]">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{t.builder.aboutWorkout}</summary>
          <p className="mt-2 whitespace-pre-line">{circuit.description}</p>
        </details>
      )}
      <CountsTowards c={circuit} className="rounded-3xl bg-surface px-4 py-3" />
      <div className="space-y-2 rounded-3xl bg-surface p-3">
        <Stepper label={t.builder.getReady} value={circuit.getReadySec} step={5} min={0} max={60} format={secs} onChange={(v) => update((c) => ({ ...c, getReadySec: v }))} />
        <label className="flex min-h-14 items-center justify-between gap-3">
          <span className="text-[17px] text-muted">{t.builder.sameTimeForAll}</span>
          <input type="checkbox" checked={circuit.defaultWorkSec !== undefined} className="size-7 shrink-0 accent-[var(--color-accent)]"
            onChange={(e) => update((c) => applyDefaultWork(c, e.target.checked ? 40 : undefined))} />
        </label>
        {circuit.defaultWorkSec !== undefined && (
          <>
            <Stepper label={t.builder.exerciseTime} value={circuit.defaultWorkSec} step={5} min={5} max={600} format={secs} onChange={(v) => update((c) => applyDefaultWork(c, v))} />
            <p className="pb-2 text-sm text-muted">{t.builder.sameTimeHelp}</p>
          </>
        )}
        {circuit.blocks.length > 1 && (
          <Stepper label={t.builder.restBetweenBlocks} value={circuit.restBetweenBlocksSec} step={15} min={0} max={900} format={secs}
            onChange={(v) => update((c) => ({ ...c, restBetweenBlocksSec: v }))} />
        )}
        {circuit.finishSec !== undefined && (
          <Stepper label={t.builder.finish} value={circuit.finishSec} step={5} min={0} max={120} format={secs} onChange={(v) => update((c) => ({ ...c, finishSec: v }))} />
        )}
      </div>

      {circuit.blocks.map((b, i) => (
        <div key={b.id}>
          {i > 0 && (
            <div className="mb-4 flex justify-center">
              <span className="rounded-full bg-rest/10 px-4 py-2 text-sm font-semibold text-rest">Rest {secs(circuit.restBetweenBlocksSec)}</span>
            </div>
          )}
          {(() => {
              const card = <BlockCard
            block={b}
            exMap={exMap}
            canMoveUp={i > 0 && b.kind === 'main' && circuit.blocks[i - 1].kind === 'main'}
            canMoveDown={i < circuit.blocks.length - 1 && b.kind === 'main' && circuit.blocks[i + 1].kind === 'main'}
            onChange={setBlock}
            onRemove={() => update((c) => ({ ...c, blocks: renumberBlocks(c.blocks.filter((x) => x.id !== b.id)) }))}
            onMove={(dir) => moveBlock(i, dir)}
            onAddExercises={() => { if (pc) { setTarget(b.id); document.querySelector<HTMLInputElement>('main input[type="search"]')?.focus(); } else setPickerFor(b.id); }}
            selection={selectMode ? { ids: selected, toggle: toggleSelected } : undefined}
          />;
              return pc ? <DropBlock id={b.id}>{card}</DropBlock> : card;
            })()}
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Chip onClick={() => addBlock('main')}>{t.builder.addBlock}</Chip>
        {!hasWarmup && <Chip onClick={() => addBlock('warmup')}>{t.builder.addWarmup}</Chip>}
        {!hasCooldown && <Chip onClick={() => addBlock('cooldown')}>{t.builder.addCooldown}</Chip>}
      </div>

      <section className="rounded-3xl bg-surface p-3">
        <h2 className="px-1 text-lg font-semibold">{t.builder.difficulty}</h2>
        <p className="px-1 pb-2 text-sm text-muted">{t.builder.difficultyHelp}</p>
        <div role="group" aria-label={t.builder.difficulty} className="flex flex-wrap gap-2">
          <Chip active={!circuit.difficulty} onClick={() => update((c) => ({ ...c, difficulty: undefined }))}>{t.builder.difficultyAuto(estimated && t.difficulty[estimated])}</Chip>
          {LEVELS.map((l) => <Chip key={l} active={circuit.difficulty === l} onClick={() => update((c) => ({ ...c, difficulty: l }))}>{t.difficulty[l]}</Chip>)}
        </div>
      </section>

      <section className="rounded-3xl bg-surface p-3">
        <h2 className="px-1 pb-2 text-lg font-semibold">{t.builder.tags}</h2>
        <div className="flex flex-wrap gap-2">
          {circuit.tags.map((tag) => (
            <Chip key={tag} active onClick={() => update((c) => ({ ...c, tags: c.tags.filter((x) => x !== tag) }))}>{tag} ✕</Chip>
          ))}
          {t.builder.suggestedTags.filter((s) => !circuit.tags.includes(s)).map((s) => (
            <Chip key={s} onClick={() => addTag(s)}>+ {s}</Chip>
          ))}
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); addTag(tagInput); }}>
          <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder={t.builder.tagPlaceholder} aria-label={t.builder.addTag}
            className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 placeholder:text-muted" />
          <button disabled={!tagInput.trim()} className="min-h-12 rounded-xl bg-accent px-4 font-semibold text-on-accent disabled:opacity-40">{t.settings.add}</button>
        </form>
      </section>

      {circuit.isDraft ? (
        <button {...tour('workout.save')} onClick={save} className="min-h-16 w-full rounded-3xl bg-accent text-2xl font-black text-on-accent">✓ {t.builder.save}</button>
      ) : (
        <>
          <button {...tour('workout.start')} onClick={() => { flush(); navigate(`/circuits/${circuit.id}/play`); }} disabled={!summary?.exerciseCount}
            className="min-h-16 w-full rounded-3xl bg-done text-2xl font-black text-on-done disabled:opacity-40">▶ {t.player.start}</button>
          <p className="text-center text-sm text-muted">{t.builder.autosaved}</p>
        </>
      )}
    </div>
  );

  return (
    <LastPerformanceContext.Provider value={lastPerf}>
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-1 border-b border-line bg-bg px-2 pb-2">
        <button onClick={() => { if (circuit.isDraft) setLeaveDraft(true); else { flush(); if (changed.current) toast(t.ui.done.workoutUpdated(circuit.name.trim() || t.builder.untitled)); navigate(home.to); } }} className="min-h-12 min-w-12 shrink-0 px-2 text-lg text-accent max-sm:text-3xl max-sm:leading-none"><span aria-hidden>‹</span><span className="max-sm:sr-only"> {home.label}</span></button>
        <h1 className="sr-only">{circuit.name || t.builder.untitled}</h1>
        <input value={circuit.name} onChange={(e) => update((c) => ({ ...c, name: e.target.value }))} placeholder={t.builder.namePlaceholder}
          aria-label={t.builder.namePlaceholder} className="h-12 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-xl font-bold outline-none focus:bg-surface" />
        {selectMode ? (
          <button onClick={exitSelect} className="min-h-12 shrink-0 rounded-xl bg-surface-2 px-3 font-semibold text-accent">{t.multi.cancel}</button>
        ) : (
          <>
            <button onClick={() => setSelectMode(true)} className="size-12 shrink-0 text-2xl text-accent" aria-label={t.multi.select}>☑</button>
            <button onClick={() => setMenu(true)} className="size-12 shrink-0 text-2xl" aria-label={t.builder.actions}>⋯</button>
          </>
        )}
      </header>
      {summary && <SummaryBar circuit={circuit} exMap={exMap} summary={summary} eqByKey={eqByKey} level={workoutLevel(circuit, exMap)} />}

      {pc ? (
        <Suspense fallback={<Loading />}>
          <PcBuilder blocks={circuit.blocks} target={goal?.id} onTarget={setTarget} onAdd={addOne}>{content}</PcBuilder>
        </Suspense>
      ) : content}

      {selectMode && (
        <div className="pb-safe border-t border-line bg-bg px-3 pt-2">
          <p className="mb-2 text-center text-sm font-semibold text-muted">{selected.length ? t.multi.selected(selected.length) : t.multi.hint.split('.')[0] + '.'}</p>
          <div className="grid grid-cols-4 gap-2 pb-2">
            <button disabled={!selected.length} onClick={() => { update((c) => duplicateItems(c, selected)); setSelected([]); }}
              className="min-h-14 rounded-2xl bg-surface-2 text-sm font-semibold disabled:opacity-40">⧉<br />{t.multi.duplicate}</button>
            <button disabled={!selected.length || circuit.blocks.length < 2} onClick={() => setMultiSheet('move')}
              className="min-h-14 rounded-2xl bg-surface-2 text-sm font-semibold disabled:opacity-40">⇄<br />{t.multi.moveTo}</button>
            <button disabled={!selected.length} onClick={() => { flush(); setMultiSheet('copy'); }}
              className="min-h-14 rounded-2xl bg-surface-2 text-sm font-semibold disabled:opacity-40">⇪<br />{t.multi.copyTo}</button>
            <button disabled={!selected.length} onClick={() => setMultiSheet('remove')}
              className="min-h-14 rounded-2xl bg-surface-2 text-sm font-semibold text-danger disabled:opacity-40">🗑<br />{t.multi.remove}</button>
          </div>
        </div>
      )}
      {multiSheet === 'move' && (
        <Sheet title={t.multi.moveTitle(selected.length)} onClose={() => setMultiSheet(null)}>
          {circuit.blocks.map((b) => (
            <SheetButton key={b.id} onClick={() => { update((c) => moveItems(c, selected, b.id)); exitSelect(); }}>{b.name}</SheetButton>
          ))}
        </Sheet>
      )}
      {multiSheet === 'copy' && (
        <AddToWorkoutSheet count={selected.length} excludeId={circuit.id} onClose={exitSelect}
          apply={(c, blockId) => appendItems(c, pickItems(circuit, selected), blockId)} />
      )}
      {multiSheet === 'remove' && (
        <ConfirmDialog title={t.multi.removeConfirm(selected.length)} confirmLabel={t.multi.remove}
          onCancel={() => setMultiSheet(null)} onConfirm={() => { update((c) => removeItems(c, selected)); exitSelect(); }} />
      )}

      {pickerFor && <ExercisePicker onCancel={() => setPickerFor(null)} onAdd={(list) => addExercises(pickerFor, list)} />}

      {menu && (
        <Sheet title={circuit.name || t.builder.actions} onClose={() => setMenu(false)}>
          <SheetButton onClick={() => { update((c) => ({ ...c, isFavorite: !c.isFavorite })); setMenu(false); toast(circuit.isFavorite ? t.ui.done.unfavorite(circuit.name) : t.ui.done.favorite(circuit.name)); }}>
            {circuit.isFavorite ? `☆ ${t.builder.unfavorite}` : `★ ${t.builder.favorite}`}
          </SheetButton>
          <SheetButton onClick={async () => { flush(); const copy = await circuitsRepo.duplicate(circuit.id); setMenu(false); if (copy) { navigate(`/circuits/${copy.id}`, { replace: true }); setCircuit(copy); toast(t.workouts.duplicated(copy.name)); } }}>
            ⧉ {t.builder.duplicate}
          </SheetButton>
          {!circuit.isDraft && (
            <SheetButton onClick={() => { flush(); setMenu(false); useScheduleUI.getState().open({ workoutId: circuit.id }); }}>▦ {t.calendar.addToCalendar}</SheetButton>
          )}
          <h3 className="mt-3 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.builder.moveToFolder}</h3>
          <div className="mb-3 flex flex-wrap gap-2">
            <Chip active={!circuit.folderId} onClick={() => update((c) => ({ ...c, folderId: undefined }))}>{t.builder.noFolder}</Chip>
            {(folders ?? []).map((f) => (
              <Chip key={f.id} active={circuit.folderId === f.id} onClick={() => update((c) => ({ ...c, folderId: f.id }))}>{f.name}</Chip>
            ))}
          </div>
          <SheetButton danger onClick={() => { setMenu(false); setConfirmDelete(true); }}>🗑 {t.builder.delete}</SheetButton>
        </Sheet>
      )}

      {leaveDraft && (
        <AlertBox title={t.builder.leaveTitle} body={t.builder.leaveBody} onCancel={() => setLeaveDraft(false)}>
            <div className="mt-5 grid gap-3">
              <button onClick={async () => { await save(); navigate(home.to); }} className="min-h-14 rounded-2xl bg-accent font-bold text-on-accent">{t.builder.save}</button>
              <button onClick={async () => { pending.current = null; window.clearTimeout(saveTimer.current); await db.circuits.delete(circuit.id); toast(t.ui.done.draftDiscarded); navigate(home.to, { replace: true }); }}
                className="min-h-14 rounded-2xl bg-surface-2 font-semibold text-danger">{t.builder.discard}</button>
              <button onClick={() => setLeaveDraft(false)} className="min-h-12 rounded-2xl font-semibold text-muted">{t.builder.keepEditing}</button>
            </div>
        </AlertBox>
      )}
      {confirmDelete && (
        <ConfirmDialog title={t.builder.deleteConfirm} body={t.builder.deleteBody} confirmLabel={t.ui.delete}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => { pending.current = null; window.clearTimeout(saveTimer.current); await circuitsRepo.remove(circuit.id); toast(t.ui.done.workoutDeleted(circuit.name || t.builder.untitled), { action: { label: t.ui.undo, run: () => circuitsRepo.restore(circuit.id) } }); navigate(home.to, { replace: true }); }} />
      )}
    </div>
    </LastPerformanceContext.Provider>
  );
}
