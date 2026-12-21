import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { useCircuits, useEquipment, useExerciseMap, useFolders, useJourneys } from '../../data/hooks';
import { circuitsRepo, foldersRepo, journeysRepo } from '../../data/repositories';
import { matchesJourneyFilter } from '../../domain/journey/journey';
import { JourneyBadge } from '../journeys/parts';
import { searchWorkouts } from '../../domain/search/workoutSearch';
import { createCircuit } from '../../domain/circuit/factory';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import { TEMPLATES, circuitFromTemplate } from '../../domain/templates/templates';
import type { Circuit, Equipment, Exercise, Journey } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';
import { useScheduleUI } from '../calendar/calendarUI';
import { useWorkoutsStore } from '../../state/workoutsStore';
import { WorkoutFilterSheet } from './WorkoutFilterSheet';
import { useCan } from '../../access/session';
import { useLongPress } from '../../ui/useLongPress';

function DropTarget({ id, active, onClick, children }: { id: string; active?: boolean; onClick?: () => void; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`rounded-full ${isOver ? 'scale-110 ring-4 ring-done' : ''} transition-transform`}>
      <Chip active={active || isOver} onClick={onClick}>{children}</Chip>
    </div>
  );
}

function CircuitCard({ c, via, exMap, eqByKey, journeys, canTrain, onMenu }: { c: Circuit; via: string[]; exMap: Map<string, Exercise>; eqByKey: Map<string, Equipment>; journeys: Journey[]; canTrain: boolean; onMenu: () => void }) {
  const mine = journeys.filter((j) => j.workoutIds.includes(c.id));
  const s = summarizeCircuit(c, (id) => exMap.get(id));
  const eq = s.equipmentKeys.map((k) => eqByKey.get(k)?.label ?? k);
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: c.id });
  const openSchedule = useScheduleUI((st) => st.open);
  // Long-press a workout to put it on the calendar.
  const longPress = useLongPress(() => { if (canTrain && !c.isDraft) openSchedule({ workoutId: c.id }); });
  return (
    <li ref={setNodeRef} className={`relative ${isDragging ? 'opacity-30' : ''}`}>
      <button {...attributes} {...listeners} className="absolute top-0 left-0 z-10 flex h-full w-11 touch-none items-center justify-center text-2xl text-muted" aria-label={t.workouts.dragToFolder}>⠿</button>
      <Link to={`/circuits/${c.id}`} {...longPress} className="block rounded-2xl border border-line bg-surface p-4 pr-16 pl-12 select-none [-webkit-touch-callout:none] active:bg-surface-2">
        <div className="mr-12 text-xl font-bold leading-tight">{c.name || 'Untitled'}</div>
        <div className="mt-1 text-[15px] text-muted">
          {s.approximate ? t.builder.approx : ''}{formatDuration(s.totalSec)} · {t.workouts.exercises(s.exerciseCount)}
        </div>
        <div className="mt-1 truncate text-sm text-muted">{eq.length ? eq.join(' · ') : t.builder.bodyweightOnly}</div>
        {via.length > 0 && <div className="mt-1 truncate text-sm font-semibold text-accent">{t.workouts.contains(via)}</div>}
        {(c.tags.length > 0 || mine.length > 0) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {mine.map((j) => <JourneyBadge key={j.id} j={j} />)}
            {c.tags.map((tag) => <span key={tag} className="rounded-md bg-surface-2 px-2 py-0.5 text-[13px]">{tag}</span>)}
          </div>
        )}
      </Link>
      {c.isDraft && <span className="absolute right-3 bottom-3 rounded-lg bg-ready/20 px-2 py-1 text-sm font-semibold text-ready">{t.builder.draft}</span>}
      {canTrain && !c.isDraft && s.exerciseCount > 0 && (
        <Link to={`/circuits/${c.id}/play`} className="absolute right-2 bottom-2 flex size-14 items-center justify-center rounded-full bg-done text-2xl text-on-done" aria-label={`${t.player.start} ${c.name}`}>▶</Link>
      )}
      {canTrain && <button onClick={onMenu} className="absolute top-2 right-14 flex size-12 items-center justify-center rounded-xl text-2xl text-muted" aria-label={`${t.builder.actions}: ${c.name}`}>⋯</button>}
      <button
        onClick={() => circuitsRepo.toggleFavorite(c.id)}
        className={`absolute top-2 right-2 flex size-12 items-center justify-center text-2xl ${c.isFavorite ? 'text-accent' : 'text-muted'}`}
        aria-label={c.isFavorite ? t.builder.unfavorite : t.builder.favorite}
        aria-pressed={c.isFavorite}
      >
        {c.isFavorite ? '★' : '☆'}
      </button>
    </li>
  );
}

export function WorkoutsPage() {
  const circuits = useCircuits();
  const folders = useFolders();
  const allJourneys = useJourneys();
  const journeys = useMemo(() => (allJourneys ?? []).filter((j) => j.status !== 'archived'), [allJourneys]);
  const { query, setQuery, folderId, setFolder: setFolderId, favoritesOnly, toggleFavorites, tags, journeys: pickedJourneys, toggle, clear: clearAll } = useWorkoutsStore();
  // A journey archived or deleted since it was picked no longer filters.
  const journeyFilter = useMemo(() => pickedJourneys.filter((id) => id === 'none' || journeys.some((j) => j.id === id)), [pickedJourneys, journeys]);
  const [showFilters, setShowFilters] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const canTrain = useCan('training.personal');
  const openSchedule = useScheduleUI((s) => s.open);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Circuit | null>(null);
  const [journeyFor, setJourneyFor] = useState<Circuit | null>(null);
  const exMap = useExerciseMap();
  const equipment = useEquipment();
  const navigate = useNavigate();
  const [showNew, setShowNew] = useState(false);
  const [showFolder, setShowFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderSheet, setFolderSheet] = useState<'rename' | 'delete' | null>(null);
  const [renameTo, setRenameTo] = useState('');

  const eqByKey = useMemo(() => new Map((equipment ?? []).map((e) => [e.key, e])), [equipment]);
  const allTags = useMemo(() => [...new Set((circuits ?? []).flatMap((c) => c.tags))].sort(), [circuits]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // Messages clear themselves.
  useEffect(() => { if (!toast) return; const id = window.setTimeout(() => setToast(null), 4000); return () => window.clearTimeout(id); }, [toast]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
  );
  const visible = useMemo(() => {
    const filtered = (circuits ?? []).filter(
        (c) =>
          (folderId === 'all' || (folderId === 'none' ? !c.folderId || !(folders ?? []).some((f) => f.id === c.folderId) : c.folderId === folderId))
          && (!favoritesOnly || c.isFavorite) && (!tags.length || tags.some((x) => c.tags.includes(x)))
          && matchesJourneyFilter(c.id, new Set(journeyFilter), journeys),
    );
    return searchWorkouts(filtered, deferredQuery, {
      exercise: (id) => exMap?.get(id),
      folderName: (c) => folders?.find((f) => f.id === c.folderId)?.name,
      journeyNames: (c) => journeys.filter((j) => j.workoutIds.includes(c.id)).map((j) => j.name),
    });
  }, [circuits, folders, folderId, favoritesOnly, tags, journeyFilter, journeys, deferredQuery, exMap]);
  const filterCount = (folderId === 'all' ? 0 : 1) + tags.length + journeyFilter.length;

  const createAndOpen = async (c: Circuit) => {
    await db.circuits.add({ ...c, isDraft: true });
    setShowNew(false);
    navigate(`/circuits/${c.id}`);
  };

  if (!circuits || !folders || !exMap) return <div className="p-6 text-muted">Loading…</div>;

  const activeChips = [
    ...(folderId === 'all' ? [] : [{ key: 'folder', label: folders.find((f) => f.id === folderId)?.name ?? t.builder.noFolder, off: () => setFolderId('all') }]),
    ...tags.map((x) => ({ key: `t-${x}`, label: `#${x}`, off: () => toggle('tags', x) })),
    ...journeyFilter.map((id) => { const j = journeys.find((x) => x.id === id); return { key: `j-${id}`, label: j ? `${j.icon} ${j.name}` : t.journeys.noJourney, off: () => toggle('journeys', id) }; }),
  ];
  const menuFor = menuId ? circuits.find((c) => c.id === menuId) : undefined;
  const activeFolder = folders.find((f) => f.id === folderId);
  const inActive = activeFolder ? circuits.filter((c) => c.folderId === activeFolder.id).length : 0;

  const onDragEnd = async (e: DragEndEvent) => {
    setDragging(null);
    const target = e.over?.id ? String(e.over.id) : null;
    const c = circuits.find((x) => x.id === e.active.id);
    if (!target || !c) return;
    if (target === 'fav') { if (!c.isFavorite) await circuitsRepo.toggleFavorite(c.id); setToast(t.workouts.addedToFavorites(c.name)); return; }
    const fid = target === 'folder:none' ? undefined : target.slice('folder:'.length);
    if (c.folderId === fid) return;
    await circuitsRepo.save({ ...c, folderId: fid });
    setToast(fid ? t.workouts.movedTo(c.name, folders.find((f) => f.id === fid)?.name ?? '') : t.workouts.removedFromFolder(c.name));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={(e) => { setToast(null); setDragging(String(e.active.id)); }} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-3">
        <div className="flex items-center gap-2">
          <h1 className="sr-only">{t.workouts.title}</h1>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.workouts.searchPlaceholder} aria-label={t.journeys.search}
            className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 placeholder:text-muted" />
          <button onClick={() => setShowNew(true)} className="min-h-12 rounded-2xl bg-accent px-5 text-lg font-bold text-on-accent">+ {t.workouts.new}</button>
        </div>
        {!dragging && (
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            <Chip active={filterCount > 0} onClick={() => setShowFilters(true)}>{t.library.filters}{filterCount > 0 ? ` (${filterCount})` : ''}</Chip>
            <Chip active={favoritesOnly} onClick={toggleFavorites}>★ {t.workouts.favorites}</Chip>
            {activeChips.map((c) => <Chip key={c.key} active onClick={c.off}>{c.label} ✕</Chip>)}
          </div>
        )}
        {activeFolder && !dragging && (
          <div className="mt-2 flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm text-muted">{t.workouts.folderInfo(activeFolder.name, inActive)}</span>
            <button onClick={() => { setRenameTo(activeFolder.name); setFolderSheet('rename'); }} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">{t.workouts.renameFolder}</button>
            <button onClick={() => setFolderSheet('delete')} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold text-danger">{t.workouts.deleteFolder}</button>
          </div>
        )}
        {dragging && (
          <div className="mt-1 rounded-2xl border-2 border-dashed border-accent p-3">
            <p className="mb-2 text-sm font-semibold text-accent">{t.workouts.dropOnFolder}</p>
            <div className="flex flex-wrap gap-2">
              <DropTarget id="folder:none">{t.builder.noFolder}</DropTarget>
              <DropTarget id="fav">★ {t.workouts.favorites}</DropTarget>
              {folders.map((f) => <DropTarget key={f.id} id={`folder:${f.id}`}>{f.name}</DropTarget>)}
            </div>
          </div>
        )}
      </header>

      {toast && <p className="px-4 pt-3 text-center font-semibold text-done" role="status">{toast}</p>}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {circuits.length === 0 ? (
          <p className="py-8 text-center text-muted">{t.workouts.empty}</p>
        ) : visible.length === 0 ? (
          <div className="py-8 text-center" role="status">
            <p className="font-semibold">{query.trim() ? t.workouts.noMatch(query.trim()) : t.workouts.noneHere}</p>
            <p className="mt-1 text-muted">{t.workouts.noMatchHint}</p>
            <button onClick={clearAll} className="mt-4 min-h-12 rounded-xl bg-surface-2 px-5 font-semibold">{t.workouts.showAll}</button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {visible.map(({ c, via }) => <CircuitCard key={c.id} c={c} via={via} exMap={exMap} eqByKey={eqByKey} journeys={journeys} canTrain={canTrain} onMenu={() => setMenuId(c.id)} />)}
          </ul>
        )}
      </div>

      {showFilters && (
        <WorkoutFilterSheet circuits={circuits} folders={folders} journeys={journeys} tags={allTags} resultCount={visible.length}
          onNewFolder={() => { setShowFilters(false); setShowFolder(true); }} onClose={() => setShowFilters(false)} />
      )}
      {showNew && (
        <Sheet title={t.workouts.newTitle} onClose={() => setShowNew(false)}>
          <SheetButton onClick={() => createAndOpen({ ...createCircuit(), folderId: activeFolder?.id })}>
            <span>
              <span className="block font-semibold">{t.workouts.blank}</span>
              <span className="block text-sm text-muted">{t.workouts.blankHint}</span>
            </span>
          </SheetButton>
          <h3 className="mt-4 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.workouts.fromTemplate}</h3>
          {TEMPLATES.map((tpl) => (
            <SheetButton key={tpl.key} onClick={() => createAndOpen(circuitFromTemplate(tpl, (id) => exMap.get(id)))}>
              <span>
                <span className="block font-semibold">{tpl.name}</span>
                <span className="block text-sm text-muted">{tpl.summary}</span>
              </span>
            </SheetButton>
          ))}
        </Sheet>
      )}

      {showFolder && (
        <Sheet title={t.workouts.newFolder.replace('+ ', '')} onClose={() => setShowFolder(false)}>
          <form
            className="flex gap-2 pb-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = await foldersRepo.add(folderName);
              setFolderName('');
              setShowFolder(false);
              if (f) setFolderId(f.id);
            }}
          >
            <input autoFocus value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder={t.workouts.folderName}
              className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3" />
            <button disabled={!folderName.trim()} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-on-accent disabled:opacity-40">{t.settings.add}</button>
          </form>
        </Sheet>
      )}
      {activeFolder && folderSheet === 'rename' && (
        <Sheet title={t.workouts.renameFolderTitle} onClose={() => setFolderSheet(null)}>
          <form
            className="flex gap-2 pb-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await foldersRepo.rename(activeFolder.id, renameTo);
              setFolderSheet(null);
              setToast(t.workouts.folderRenamed(renameTo.trim()));
            }}
          >
            <input autoFocus value={renameTo} onChange={(e) => setRenameTo(e.target.value)} placeholder={t.workouts.folderName}
              className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3" />
            <button disabled={!renameTo.trim() || renameTo.trim() === activeFolder.name} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-on-accent disabled:opacity-40">{t.workouts.renameSave}</button>
          </form>
        </Sheet>
      )}
      {activeFolder && folderSheet === 'delete' && (
        <Sheet title={t.workouts.deleteFolderTitle(activeFolder.name)} onClose={() => setFolderSheet(null)}>
          <p className="pb-4 text-muted">{t.workouts.deleteFolderBody(inActive)}</p>
          <div className="grid grid-cols-2 gap-2 pb-4">
            <button onClick={() => setFolderSheet(null)} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.workouts.cancel}</button>
            <button
              onClick={async () => {
                const name = activeFolder.name;
                await foldersRepo.remove(activeFolder.id);
                setFolderSheet(null);
                setFolderId(inActive ? 'none' : 'all');
                setToast(t.workouts.folderDeleted(name, inActive));
              }}
              className="min-h-12 rounded-xl bg-danger font-semibold text-on-danger"
            >{t.workouts.deleteFolder}</button>
          </div>
        </Sheet>
      )}
      {menuFor && (
        <Sheet title={menuFor.name || t.builder.untitled} onClose={() => setMenuId(null)}>
          {!menuFor.isDraft && <SheetButton onClick={() => { setMenuId(null); openSchedule({ workoutId: menuFor.id }); }}>{t.calendar.addToCalendar}</SheetButton>}
          <SheetButton onClick={() => { setMenuId(null); setJourneyFor(menuFor); }}>{t.journeys.addToJourney}</SheetButton>
          <SheetButton onClick={async () => { setMenuId(null); const copy = await circuitsRepo.duplicate(menuFor.id); if (copy) setToast(t.workouts.duplicated(copy.name)); }}>{t.builder.duplicate}</SheetButton>
          <h3 className="mt-3 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.builder.moveToFolder}</h3>
          <div className="mb-4 flex flex-wrap gap-2">
            <Chip active={!folders.some((f) => f.id === menuFor.folderId)} onClick={() => circuitsRepo.save({ ...menuFor, folderId: undefined })}>{t.builder.noFolder}</Chip>
            {folders.map((f) => <Chip key={f.id} active={menuFor.folderId === f.id} onClick={() => circuitsRepo.save({ ...menuFor, folderId: f.id })}>{f.name}</Chip>)}
          </div>
          <SheetButton danger onClick={() => { setMenuId(null); setConfirmDelete(menuFor); }}>{t.builder.delete}</SheetButton>
        </Sheet>
      )}
      {confirmDelete && (
        <ConfirmDialog title={t.workouts.deleteTitle(confirmDelete.name)} body={t.workouts.deleteBody} confirmLabel={t.builder.remove} onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => { await circuitsRepo.remove(confirmDelete.id); setToast(t.workouts.deleted(confirmDelete.name)); setConfirmDelete(null); }} />
      )}
      {journeyFor && (
        <Sheet title={`${t.journeys.addToJourney}: ${journeyFor.name}`} onClose={() => setJourneyFor(null)}>
          <p className="mb-3 text-muted">{journeys.length ? t.journeys.addToJourneyHint : t.journeys.noJourneysYet}</p>
          <ul className="mb-4 space-y-2">
            {journeys.map((j) => {
              const on = j.workoutIds.includes(journeyFor.id);
              return (
                <li key={j.id}>
                  <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4">
                    <input type="checkbox" className="size-6 accent-[var(--color-accent)]" checked={on} onChange={() => journeysRepo.toggleWorkout(j.id, journeyFor.id)} />
                    <span className="text-xl" aria-hidden>{j.icon}</span>
                    <span className="min-w-0 flex-1 truncate text-[17px] font-medium">{j.name}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
      <DragOverlay dropAnimation={null}>
        {dragging && <div className="inline-block max-w-60 truncate rounded-2xl border-2 border-accent bg-surface-2 px-4 py-3 text-lg font-bold shadow-2xl">{circuits.find((x) => x.id === dragging)?.name}</div>}
      </DragOverlay>
    </div>
    </DndContext>
  );
}
