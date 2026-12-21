import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { useLocation, useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { useCircuits, useEquipment, useExerciseMap, useFolders, useJourneys } from '../../data/hooks';
import { circuitsRepo, foldersRepo, journeysRepo } from '../../data/repositories';
import { matchesJourneyFilter } from '../../domain/journey/journey';
import { searchWorkouts } from '../../domain/search/workoutSearch';
import { sortWorkouts, WORKOUT_SORTS, type WorkoutSort } from '../../domain/search/workoutSort';
import { createCircuit } from '../../domain/circuit/factory';
import { fitsMinutes, summarizeCircuit } from '../../domain/summary/summary';
import { TEMPLATES, circuitFromTemplate } from '../../domain/templates/templates';
import type { Circuit } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';
import { useCalendarData, useScheduleUI } from '../calendar/calendarUI';
import { TodayCard } from '../calendar/TodayCard';
import { ContinueCard } from '../player/ContinueCard';
import { useWorkoutsStore } from '../../state/workoutsStore';
import { Icon } from '../../ui/Icon';
import { ActiveJourneys } from './ActiveJourneys';
import { WorkoutCard } from './WorkoutCard';
import { FolderSheet, WorkoutFilterSheet } from './WorkoutFilterSheet';
import { useCan } from '../../access/session';

function DropTarget({ id, active, onClick, children }: { id: string; active?: boolean; onClick?: () => void; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`rounded-full ${isOver ? 'scale-110 ring-4 ring-done' : ''} transition-transform`}>
      <Chip active={active || isOver} onClick={onClick}>{children}</Chip>
    </div>
  );
}

export function WorkoutsPage() {
  const circuits = useCircuits();
  const folders = useFolders();
  const allJourneys = useJourneys();
  const journeys = useMemo(() => (allJourneys ?? []).filter((j) => j.status !== 'archived'), [allJourneys]);
  const { query, setQuery, folderId, setFolder: setFolderId, favoritesOnly, toggleFavorites, tags, journeys: pickedJourneys, toggle, maxMinutes, setMaxMinutes, view, sort, setPrefs, clear: clearAll } = useWorkoutsStore();
  // A journey archived or deleted since it was picked no longer filters.
  const journeyFilter = useMemo(() => pickedJourneys.filter((id) => id === 'none' || journeys.some((j) => j.id === id)), [pickedJourneys, journeys]);
  const [showFilters, setShowFilters] = useState(false);
  const [showFolders, setShowFolders] = useState(false);
  const data = useCalendarData();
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
  const summaries = useMemo(() => new Map((circuits ?? []).map((c) => [c.id, summarizeCircuit(c, (id) => exMap?.get(id))])), [circuits, exMap]);
  const lastDone = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of data?.sessions ?? []) m.set(s.circuitId, Math.max(m.get(s.circuitId) ?? 0, s.startedAt));
    return m;
  }, [data?.sessions]);
  const visible = useMemo(() => {
    const seconds = (id: string) => summaries.get(id)?.totalSec ?? 0;
    const filtered = (circuits ?? []).filter(
        (c) =>
          (folderId === 'all' || (folderId === 'none' ? !c.folderId || !(folders ?? []).some((f) => f.id === c.folderId) : c.folderId === folderId))
          && (!favoritesOnly || c.isFavorite) && (!tags.length || tags.some((x) => c.tags.includes(x)))
          && (!maxMinutes || (fitsMinutes(seconds(c.id), maxMinutes) && seconds(c.id) > 0))
          && matchesJourneyFilter(c.id, new Set(journeyFilter), journeys),
    );
    return searchWorkouts(sortWorkouts(filtered, sort, { seconds, lastDone: (id) => lastDone.get(id) }), deferredQuery, {
      exercise: (id) => exMap?.get(id),
      folderName: (c) => folders?.find((f) => f.id === c.folderId)?.name,
      journeyNames: (c) => journeys.filter((j) => j.workoutIds.includes(c.id)).map((j) => j.name),
    });
  }, [circuits, folders, folderId, favoritesOnly, tags, journeyFilter, journeys, deferredQuery, exMap, maxMinutes, summaries, sort, lastDone]);
  const advancedCount = tags.length + journeyFilter.length + (maxMinutes ? 1 : 0);
  const unfiltered = folderId === 'all' && !favoritesOnly && advancedCount === 0 && !query.trim();

  // "Find a workout" (here or on Today) goes straight to the collection.
  const { state } = useLocation() as { state: { find?: boolean } | null };
  const collection = useRef<HTMLDivElement>(null);
  const ready = !!(circuits && folders && exMap && data);
  useEffect(() => {
    if (!ready || !state?.find) return;
    collection.current?.scrollIntoView({ block: 'start' });
    navigate('/workouts', { replace: true }); // once only: a reload starts at the top again
  }, [ready, state, navigate]);

  const createAndOpen = async (c: Circuit) => {
    await db.circuits.add({ ...c, isDraft: true });
    setShowNew(false);
    navigate(`/circuits/${c.id}`);
  };

  if (!circuits || !folders || !exMap || !data) return <div className="p-6 text-muted">Loading…</div>;

  const activeChips = [
    ...(maxMinutes ? [{ key: 'time', label: t.workouts.upTo(maxMinutes), off: () => setMaxMinutes(undefined) }] : []),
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
    <div className="h-full overflow-y-auto">
      <header className="flex items-center gap-3 px-4 py-2">
        <h1 className="min-w-0 flex-1 text-2xl font-bold">{t.workouts.title}</h1>
        <button onClick={() => setShowNew(true)} className="min-h-12 rounded-2xl bg-accent px-4 text-[17px] font-bold text-on-accent">+ {t.workouts.newTitle}</button>
      </header>

      {/* Search results matter more than the overview, so it steps aside while you search. */}
      {canTrain && !query.trim() && (
        <div className="space-y-3 px-4 pb-3">
          <ContinueCard data={data} />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start lg:gap-6">
            <ActiveJourneys data={data} />
            <TodayCard data={data} from="workouts" foldId="workouts-today" />
          </div>
        </div>
      )}

      <div ref={collection} className="sticky top-0 z-20 border-b border-line bg-bg px-4 py-2">
        {dragging ? (
          <div className="rounded-2xl border-2 border-dashed border-accent p-3">
            <p className="mb-2 text-sm font-semibold text-accent">{t.workouts.dropOnFolder}</p>
            <div className="flex flex-wrap gap-2">
              <DropTarget id="folder:none">{t.builder.noFolder}</DropTarget>
              <DropTarget id="fav">★ {t.workouts.favorites}</DropTarget>
              {folders.map((f) => <DropTarget key={f.id} id={`folder:${f.id}`}>{f.name}</DropTarget>)}
            </div>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.workouts.searchPlaceholder} aria-label={t.journeys.search}
                className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 placeholder:text-muted" />
              <button onClick={() => setShowFilters(true)} aria-label={`${t.workouts.advancedFilters}${advancedCount ? ` (${advancedCount})` : ''}`}
                className={`flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-xl border px-3 font-bold ${advancedCount ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface'}`}>
                <Icon name="filter" />{advancedCount > 0 && advancedCount}
              </button>
            </div>
            <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4">
              <Chip active={unfiltered} onClick={clearAll}>{t.workouts.all}</Chip>
              <Chip active={favoritesOnly} onClick={toggleFavorites}>★ {t.workouts.favorites}</Chip>
              <Chip active={folderId !== 'all'} onClick={() => setShowFolders(true)}>{folderId === 'all' ? t.workouts.myFolders : activeFolder?.name ?? t.builder.noFolder} ▾</Chip>
              {activeChips.map((c) => <Chip key={c.key} active onClick={c.off}>{c.label} ✕</Chip>)}
            </div>
          </>
        )}
      </div>

      {toast && <p className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-2xl border border-line bg-surface-2 px-4 py-3 text-center font-semibold text-done md:bottom-6" role="status">{toast}</p>}
      {/* Full height while filtering, so a short result can still reach the top of the screen. */}
      <div className={`px-4 pt-1 pb-6 ${unfiltered ? '' : 'min-h-full'}`}>
        {circuits.length > 0 && (
          <div className="flex min-h-12 items-center gap-2">
            <p className="flex-1 text-sm font-semibold whitespace-nowrap text-muted" role="status">{t.workouts.count(visible.length)}</p>
            <select value={sort} onChange={(e) => setPrefs({ sort: e.target.value as WorkoutSort })} aria-label={t.workouts.sortBy} className="h-11 min-w-0 rounded-xl border border-line bg-surface px-2 text-[15px] font-medium">
              {WORKOUT_SORTS.map((x) => <option key={x} value={x}>{t.workouts.sorts[x]}</option>)}
            </select>
            <div role="group" aria-label={t.workouts.viewLabel} className="flex rounded-xl border border-line bg-surface">
              {(['list', 'grid'] as const).map((v) => (
                <button key={v} onClick={() => setPrefs({ view: v })} aria-pressed={view === v} aria-label={t.workouts.views[v]}
                  className={`flex size-11 items-center justify-center rounded-xl ${view === v ? 'bg-surface-2 text-accent' : 'text-muted'}`}><Icon name={v} /></button>
              ))}
            </div>
          </div>
        )}
        {circuits.length === 0 ? (
          <p className="py-8 text-center text-muted">{t.workouts.empty}</p>
        ) : visible.length === 0 ? (
          <div className="py-8 text-center">
            <p className="font-semibold">{query.trim() ? t.workouts.noMatch(query.trim()) : t.workouts.noneHere}</p>
            <p className="mt-1 text-muted">{t.workouts.noMatchHint}</p>
            <button onClick={clearAll} className="mt-4 min-h-12 rounded-xl bg-surface-2 px-5 font-semibold">{t.workouts.showAll}</button>
          </div>
        ) : (
          <ul className={view === 'grid' ? 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4' : 'grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3'}>
            {visible.map(({ c, via }) => <WorkoutCard key={c.id} c={c} s={summaries.get(c.id)!} via={via} eqByKey={eqByKey} journeys={journeys} view={view} canTrain={canTrain} onMenu={() => setMenuId(c.id)} />)}
          </ul>
        )}
      </div>

      {showFilters && (
        <WorkoutFilterSheet journeys={journeys} tags={allTags} resultCount={visible.length} onClose={() => setShowFilters(false)} />
      )}
      {showFolders && (
        <FolderSheet circuits={circuits} folders={folders} onClose={() => setShowFolders(false)}
          onNew={() => { setShowFolders(false); setShowFolder(true); }}
          onRename={() => { setShowFolders(false); setRenameTo(activeFolder?.name ?? ''); setFolderSheet('rename'); }}
          onDelete={() => { setShowFolders(false); setFolderSheet('delete'); }} />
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
