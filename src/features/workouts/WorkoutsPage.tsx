import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { useLocation, useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { useCategories, useCircuits, useEquipment, useExerciseMap, useFolders, useJourneys } from '../../data/hooks';
import { circuitsRepo, foldersRepo } from '../../data/repositories';
import { DONE_STATES, DURATIONS, FILTER_GROUPS, NO_EQUIPMENT, NO_FILTERS, PLACES, TYPE_KINDS, categoryOptions, filterCount, matchesWorkout, muscleOptions, type FilterGroup, type WorkoutFilters } from '../../domain/search/workoutFilters';
import { searchWorkouts } from '../../domain/search/workoutSearch';
import { sortWorkouts, WORKOUT_SORTS, type WorkoutSort } from '../../domain/search/workoutSort';
import { createCircuit } from '../../domain/circuit/factory';
import { fitsMinutes } from '../../domain/summary/summary';
import { TEMPLATES, circuitFromTemplate } from '../../domain/templates/templates';
import type { Circuit } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';
import { useCalendarData } from '../calendar/calendarUI';
import { TodayCard } from '../calendar/TodayCard';
import { ContinueCard } from '../player/ContinueCard';
import { useWorkoutsStore, WORKOUT_VIEWS } from '../../state/workoutsStore';
import { Icon } from '../../ui/Icon';
import { ActiveJourneys } from './ActiveJourneys';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { Discover } from './Discover';
import { useWorkoutFacets } from './useWorkoutFacets';
import { noteWorkoutsPage } from '../../state/pageCompare';
import { useToast } from '../../state/toastStore';
import { LEVELS } from '../../domain/circuit/profile';
import { useEquipmentMap } from './WorkoutMeta';
import { WorkoutCard, type WorkoutCardProps } from './WorkoutCard';
import { FolderSheet, HaveSheet, TimeSheet, useHaveLabel, WorkoutFilterGroups, WorkoutFilterSheet, type FilterOptions } from './WorkoutFilterSheet';
import { usePc } from '../../app/pc';
import { useCan } from '../../access/session';
import { Loading } from '../../ui/Loading';
import { useProgressiveList } from '../../ui/useProgressiveList';
import { tour } from '../../ui/tour';
import { guidesOn } from '../guides/content';
import { AreaHelp } from '../guides/GuidesHost';

function DropTarget({ id, active, onClick, children }: { id: string; active?: boolean; onClick?: () => void; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`rounded-full ${isOver ? 'scale-110 ring-4 ring-done' : ''} transition-transform`}>
      <Chip active={active || isOver} onClick={onClick}>{children}</Chip>
    </div>
  );
}

/** A card that can be dragged onto a folder by its handle. */
function DraggableCard(props: WorkoutCardProps) {
  const { c } = props;
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: c.id });
  return (
    <li ref={setNodeRef} className={`min-w-0 ${isDragging ? 'opacity-30' : ''}`}>
      <WorkoutCard {...props} grip={<button {...attributes} {...listeners} className="relative z-10 flex size-11 shrink-0 touch-none items-center justify-center text-xl text-muted" aria-label={`${t.workouts.dragToFolder}: ${c.name}`}>⠿</button>} />
    </li>
  );
}

const te = t.ui.empty;
/** PC: the filters stay open beside the list. Only a matter of this window, so it is kept in this browser. */
const SIDE_KEY = 'workouts-side-filters';

export function WorkoutsPage() {
  const circuits = useCircuits();
  const folders = useFolders();
  const allJourneys = useJourneys();
  const journeys = useMemo(() => (allJourneys ?? []).filter((j) => j.status !== 'archived'), [allJourneys]);
  const { query, setQuery, bestFirst, setBestFirst, filters: picked, setFilters, toggle, view, sort, setPrefs, showList, setShowList, clear: clearAll } = useWorkoutsStore();
  // A journey or folder archived or deleted since it was picked no longer filters.
  const filters = useMemo<WorkoutFilters>(() => ({
    ...picked,
    journeys: picked.journeys.filter((id) => id === 'none' || journeys.some((j) => j.id === id)),
    folderId: picked.folderId === 'none' || (folders ?? []).some((f) => f.id === picked.folderId) ? picked.folderId : 'all',
  }), [picked, journeys, folders]);
  const { folderId, favoritesOnly } = filters;
  const [showFilters, setShowFilters] = useState(false);
  const pc = usePc();
  const [side, setSide] = useState(() => localStorage.getItem(SIDE_KEY) === '1');
  const toggleSide = () => { setSide(!side); localStorage.setItem(SIDE_KEY, side ? '0' : '1'); };
  const [showFolders, setShowFolders] = useState(false);
  const [quick, setQuick] = useState<'time' | 'have' | null>(null);
  const data = useCalendarData();
  const deferredQuery = useDeferredValue(query);
  const canTrain = useCan('training.personal');
  const exMap = useExerciseMap();
  const navigate = useNavigate();
  const [showNew, setShowNew] = useState(false);
  const [showFolder, setShowFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderSheet, setFolderSheet] = useState<'rename' | 'delete' | null>(null);
  const [renameTo, setRenameTo] = useState('');

  const eqByKey = useEquipmentMap();
  const categories = useCategories();
  const equipment = useEquipment();
  const [dragging, setDragging] = useState<string | null>(null);
  const setToast = useToast((x) => x.show);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
  );
  const { summaries, facets } = useWorkoutFacets({ circuits, exMap, categories, folders, journeys, sessions: data?.sessions });
  const options = useMemo<FilterOptions>(() => ({
    durations: DURATIONS.map((d) => ({ key: d.key, label: t.workouts.filters.range(d.from, d.to) })),
    levels: LEVELS.map((l) => ({ key: l, label: t.difficulty[l] })),
    categories: categoryOptions(circuits ?? [], categories ?? []),
    types: TYPE_KINDS,
    places: PLACES.map((p) => ({ key: p, label: t.workouts.filters.places[p] })),
    muscles: muscleOptions(categories ?? []),
    equipment: [{ key: NO_EQUIPMENT, label: t.workouts.filters.noEquipment }, ...(equipment ?? []).filter((e) => e.key !== 'bodyweight').map((e) => ({ key: e.key, label: e.label }))],
    journeys: [...journeys.map((j) => ({ key: j.id, label: j.name, journey: j })), { key: 'none', label: t.journeys.noJourney }],
    done: DONE_STATES.map((d) => ({ key: d, label: t.workouts.filters.doneStates[d] })),
  }), [circuits, categories, equipment, journeys]);
  const haveLabel = useHaveLabel(options.equipment);
  // Search first, over everything; the filters then narrow down what it found.
  const found = useMemo(() => {
    const sorted = sortWorkouts(circuits ?? [], sort, {
      seconds: (id) => facets.get(id)?.seconds ?? 0, lastDone: (id) => facets.get(id)?.lastDone, timesDone: (id) => facets.get(id)?.timesDone ?? 0,
    });
    const named = (group: FilterGroup, keys: string[]) => options[group].filter((o) => keys.includes(o.key)).map((o) => o.label);
    return searchWorkouts(sorted, deferredQuery, {
      exercise: (id) => exMap?.get(id),
      bestFirst,
      labels: (c) => {
        const w = facets.get(c.id);
        return w ? [folders?.find((f) => f.id === w.folderId)?.name ?? '', ...named('journeys', w.journeys.filter((id) => id !== 'none')), ...named('categories', w.categories), ...named('equipment', w.equipment)] : [];
      },
    });
  }, [circuits, sort, facets, options, deferredQuery, bestFirst, exMap, folders]);
  const visible = useMemo(() => found.filter(({ c }) => matchesWorkout(facets.get(c.id)!, filters, fitsMinutes)), [found, facets, filters]);
  const activeCount = filterCount(filters);
  const unfiltered = activeCount === 0 && !query.trim();
  const style = data?.settings.workoutsPage?.style ?? 'classic';
  const cards = style === 'cards';
  /** The picture cards, until something is searched, filtered or the whole list is asked for. */
  const browsing = cards && unfiltered && !showList;

  const collection = useRef<HTMLDivElement>(null);
  const list = useProgressiveList(visible, JSON.stringify([browsing, deferredQuery, bestFirst, sort, filters]), 'workouts', () => collection.current?.offsetTop ?? 0);

  // "Find a workout" (here or on Today) goes straight to the collection.
  const { state } = useLocation() as { state: { find?: boolean } | null };
  const ready = !!(circuits && folders && exMap && data);
  useEffect(() => { if (ready) noteWorkoutsPage(style); }, [ready, style]);
  useEffect(() => {
    if (!ready || !state?.find) return;
    collection.current?.scrollIntoView({ block: 'start' });
    navigate('/workouts', { replace: true }); // once only: a reload starts at the top again
  }, [ready, state, navigate]);

  const creating = useRef(false);
  const createAndOpen = async (c: Circuit) => {
    if (creating.current) return; // a double tap makes one workout
    creating.current = true;
    await db.circuits.add({ ...c, isDraft: true });
    setShowNew(false);
    navigate(`/circuits/${c.id}`);
  };

  if (!circuits || !folders || !exMap || !data) return <Loading />;

  const activeChips = [
    ...(favoritesOnly ? [{ key: 'fav', label: `★ ${t.workouts.favorites}`, off: () => setFilters({ favoritesOnly: false }) }] : []),
    ...(folderId !== 'all' ? [{ key: 'folder', label: folders.find((f) => f.id === folderId)?.name ?? t.builder.noFolder, off: () => setFilters({ folderId: 'all' }) }] : []),
    ...(filters.maxMinutes ? [{ key: 'time', label: t.workouts.upTo(filters.maxMinutes), off: () => setFilters({ maxMinutes: undefined }) }] : []),
    ...(haveLabel ? [{ key: 'have', label: haveLabel, off: () => setFilters({ have: undefined }) }] : []),
    ...(filters.lowImpact ? [{ key: 'low', label: t.workouts.filters.lowImpact, off: () => setFilters({ lowImpact: false }) }] : []),
    ...FILTER_GROUPS.flatMap((g) => filters[g].map((x) => ({ key: `${g}-${x}`, label: options[g].find((o) => o.key === x)?.label ?? x.replace(/^tag:/, ''), off: () => toggle(g, x) }))),
  ];
  const activeFolder = folders.find((f) => f.id === folderId);
  const inActive = activeFolder ? circuits.filter((c) => c.folderId === activeFolder.id).length : 0;

  const onDragEnd = async (e: DragEndEvent) => {
    setDragging(null);
    const target = e.over?.id ? String(e.over.id) : null;
    const c = circuits.find((x) => x.id === e.active.id);
    if (!target || !c) return;
    if (target === 'fav') { if (!c.isFavorite) await circuitsRepo.toggleFavorite(c.id); setToast(t.ui.done.favorite(c.name)); return; }
    const fid = target === 'folder:none' ? undefined : target.slice('folder:'.length);
    if (c.folderId === fid) return;
    await circuitsRepo.save({ ...c, folderId: fid });
    setToast(fid ? t.workouts.movedTo(c.name, folders.find((f) => f.id === fid)?.name ?? '') : t.workouts.removedFromFolder(c.name));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={(e) => { useToast.getState().hide(); setDragging(String(e.active.id)); }} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
    <div className={pc && side ? 'grid h-full grid-cols-[300px_minmax(0,1fr)]' : 'contents'}>
    {pc && side && (
      <aside aria-label={t.workouts.advancedFilters} className="min-h-0 overflow-y-auto border-r border-line py-3 pr-4 pl-8">
        <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">{t.workouts.advancedFilters}</h2><button onClick={toggleSide} aria-label={t.pc.filtersHide} className="flex size-11 items-center justify-center rounded-xl text-xl text-muted">✕</button></div>
        <WorkoutFilterGroups options={options} folders={folders} facets={found.map(({ c }) => facets.get(c.id)!)} />
      </aside>
    )}
    <div ref={list.scrollRef} className="relative h-full overflow-y-auto">
      <header className="flex items-center gap-3 px-4 py-2 max-[359px]:gap-1 pc:px-8">
        <h1 className="shrink-0 text-2xl font-bold max-[359px]:text-xl">{t.workouts.title}</h1>
        {guidesOn() && <AreaHelp className="-ml-3 max-[359px]:ml-0 min-[480px]:hidden" />}
        <span className="flex-1" />
        <button {...tour('workouts.new')} onClick={() => setShowNew(true)} className="min-h-12 rounded-2xl bg-accent px-4 text-[17px] leading-tight font-bold text-on-accent max-[359px]:px-3">+ {t.workouts.newTitle}</button>
      </header>

      {/* Search results matter more than the overview, so it steps aside while you search. */}
      {canTrain && !cards && !query.trim() && (
        <div className="space-y-3 px-4 pb-3 pc:px-8">
          <ContinueCard data={data} />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start lg:gap-6">
            <ActiveJourneys data={data} />
            <TodayCard data={data} from="workouts" foldId="workouts-today" />
          </div>
        </div>
      )}

      <div ref={collection} className="sticky top-0 z-20 border-b border-line bg-bg px-4 py-2 pc:px-8">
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
              <div className="relative min-w-0 flex-1">
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.workouts.searchPlaceholder} aria-label={t.journeys.search} enterKeyHint="search"
                  className="h-12 w-full rounded-xl border border-line bg-surface pr-12 pl-3 placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
                {query && <button onClick={() => setQuery('')} aria-label={t.workouts.clearSearch} className="absolute top-0 right-0 flex size-12 items-center justify-center text-xl text-muted">✕</button>}
              </div>
              <button onClick={() => (pc ? toggleSide() : setShowFilters(true))} aria-expanded={pc ? side : undefined} aria-label={`${t.workouts.advancedFilters}${activeCount ? ` (${activeCount})` : ''}`}
                className={`flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-xl border px-3 font-bold ${activeCount ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface'}`}>
                <Icon name="filter" />{activeCount > 0 && activeCount}
              </button>
            </div>
            <ScrollRow className="-mx-4 mt-1" label={t.workouts.show}>
              {cards && <Chip active={browsing} onClick={() => { clearAll(); setShowList(false); }}>{t.discover.browse}</Chip>}
              <Chip {...(browsing && tour('workouts.show-all'))} active={unfiltered && !browsing} onClick={() => { clearAll(); setShowList(true); }}>{t.workouts.all}</Chip>
              <Chip active={!!filters.maxMinutes} onClick={() => setQuick('time')}>{filters.maxMinutes ? t.workouts.upTo(filters.maxMinutes) : t.workouts.filters.time} ▾</Chip>
              <Chip active={!!filters.have} onClick={() => setQuick('have')}>{haveLabel ?? t.workouts.filters.have} ▾</Chip>
              <Chip active={!!filters.lowImpact} onClick={() => setFilters({ lowImpact: !filters.lowImpact })}>{t.workouts.filters.lowImpact}</Chip>
              <Chip active={favoritesOnly} onClick={() => setFilters({ favoritesOnly: !favoritesOnly })}>★ {t.workouts.favorites}</Chip>
              <Chip active={folderId !== 'all'} onClick={() => setShowFolders(true)}>{folderId === 'all' ? t.workouts.folders : activeFolder?.name ?? t.builder.noFolder} ▾</Chip>
            </ScrollRow>
            {activeChips.length > 0 && (
              <ScrollRow className="-mx-4 mt-1" label={t.workouts.advancedFilters}>
                <button onClick={() => setFilters(NO_FILTERS)} className="min-h-11 shrink-0 px-1 font-semibold text-accent">{t.library.clearAll}</button>
                {activeChips.map((c) => (
                  <button key={c.key} onClick={c.off} aria-label={t.workouts.removeFilter(c.label)} className="flex min-h-11 max-w-56 shrink-0 items-center gap-2 rounded-full border border-accent px-3 text-[15px] font-medium">
                    <span className="truncate">{c.label}</span><span aria-hidden className="text-muted">✕</span>
                  </button>
                ))}
              </ScrollRow>
            )}
          </>
        )}
      </div>

      {browsing ? <Discover data={data} circuits={circuits} folders={folders} facets={facets} onList={() => { setShowList(true); collection.current?.parentElement?.scrollTo({ top: 0 }); }} /> : (
      /* Full height while filtering, so a short result can still reach the top of the screen. */
      <div className={`px-4 pt-1 pb-6 pc:px-8 ${unfiltered ? '' : 'min-h-full'}`}>
        {circuits.length > 0 && (
          <div className="flex min-h-12 flex-wrap items-center gap-x-2 pb-1">
            <p className="basis-full pt-1 text-sm font-semibold whitespace-nowrap text-muted sm:flex-1 sm:basis-auto sm:pt-0" role="status">{unfiltered ? t.workouts.count(visible.length) : t.workouts.countOf(visible.length, circuits.length)}</p>
            <select value={query.trim() && bestFirst ? 'best' : sort} aria-label={t.workouts.sortBy}
              onChange={(e) => { if (e.target.value === 'best') { setBestFirst(true); return; } setBestFirst(false); setPrefs({ sort: e.target.value as WorkoutSort }); }}
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-2 text-[15px] font-medium sm:flex-none">
              {query.trim() && <option value="best">{t.workouts.bestMatch}</option>}
              {WORKOUT_SORTS.map((x) => <option key={x} value={x}>{t.workouts.sorts[x]}</option>)}
            </select>
            <div role="group" aria-label={t.workouts.viewLabel} className="flex rounded-xl border border-line bg-surface">
              {WORKOUT_VIEWS.map((v) => (
                <button key={v} onClick={() => setPrefs({ view: v })} aria-pressed={view === v} aria-label={t.workouts.views[v]}
                  className={`flex size-11 items-center justify-center rounded-xl ${view === v ? 'bg-surface-2 text-accent' : 'text-muted'}`}><Icon name={v} /></button>
              ))}
            </div>
          </div>
        )}
        {circuits.length === 0 ? (
          <EmptyState icon="train" title={te.workouts} text={te.workoutsText} actions={[canTrain && { label: te.newWorkout, onClick: () => setShowNew(true) }]} />
        ) : visible.length === 0 ? (
          <div {...tour('workouts.none')}>{!query.trim() && favoritesOnly && !circuits.some((c) => c.isFavorite) ? <EmptyState icon="train" title={te.favorites} text={te.favoritesText} actions={[{ label: te.showAll, onClick: clearAll }]} />
            : !query.trim() && activeFolder && inActive === 0 ? <EmptyState icon="train" title={te.folder(activeFolder.name)} text={te.folderText} actions={[{ label: te.showAll, onClick: clearAll }, canTrain && { label: te.newWorkout, onClick: () => setShowNew(true) }]} />
              : <EmptyState icon="search" title={query.trim() ? t.workouts.noMatch(query.trim()) : t.workouts.noneHere} text={t.workouts.noMatchHint}
                  actions={[{ label: te.showAll, onClick: clearAll }, !!query.trim() && activeCount > 0 && { label: te.clearFilters, onClick: () => setFilters(NO_FILTERS) }]} />}</div>
        ) : (
          <ul className={view === 'grid' ? 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 pc:grid-cols-[repeat(auto-fill,minmax(250px,1fr))]' : `grid grid-cols-1 lg:grid-cols-2 pc:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] ${view === 'compact' ? 'gap-1.5 lg:gap-x-3' : 'gap-2 lg:gap-3'}`}>
            {list.shown.map(({ c, via }) => <DraggableCard key={c.id} c={c} summary={summaries.get(c.id)} via={via} exMap={exMap} eqByKey={eqByKey} journeys={journeys} view={view} />)}
          </ul>
        )}
      </div>
      )}
      <div ref={list.endRef} />

      {showFilters && (
        <WorkoutFilterSheet options={options} folders={folders} facets={found.map(({ c }) => facets.get(c.id)!)} resultCount={visible.length} onClose={() => setShowFilters(false)} />
      )}
      {quick === 'time' && <TimeSheet resultCount={visible.length} onClose={() => setQuick(null)} />}
      {quick === 'have' && <HaveSheet options={options.equipment} resultCount={visible.length} onClose={() => setQuick(null)} />}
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
              const had = folders.map((x) => x.id);
              const f = await foldersRepo.add(folderName);
              setFolderName('');
              setShowFolder(false);
              if (f) { setFilters({ folderId: f.id }); setToast(had.includes(f.id) ? t.ui.done.folderExists(f.name) : t.ui.done.folderCreated(f.name)); }
            }}
          >
            <input autoFocus value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder={t.workouts.folderName} aria-label={t.workouts.folderName}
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
              if (!(await foldersRepo.rename(activeFolder.id, renameTo))) { setToast(t.ui.done.folderExists(renameTo.trim()), { tone: 'error' }); return; }
              setFolderSheet(null);
              setToast(t.workouts.folderRenamed(renameTo.trim()));
            }}
          >
            <input autoFocus value={renameTo} onChange={(e) => setRenameTo(e.target.value)} placeholder={t.workouts.folderName} aria-label={t.workouts.folderName}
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
                setFilters({ folderId: inActive ? 'none' : 'all' });
                setToast(t.workouts.folderDeleted(name, inActive));
              }}
              className="min-h-12 rounded-xl bg-danger font-semibold text-on-danger"
            >{t.workouts.deleteFolder}</button>
          </div>
        </Sheet>
      )}
      <DragOverlay dropAnimation={null}>
        {dragging && <div className="inline-block max-w-60 truncate rounded-2xl border-2 border-accent bg-surface-2 px-4 py-3 text-lg font-bold shadow-2xl">{circuits.find((x) => x.id === dragging)?.name}</div>}
      </DragOverlay>
    </div>
    </div>
    </DndContext>
  );
}
