import { Link } from 'react-router-dom';
import { useDeferredValue, useMemo, useState } from 'react';
import { useCategories, useEquipment, useExercises } from '../../data/hooks';
import { EMPTY_FILTERS, activeFilterCount, searchExercises } from '../../domain/search/search';
import { useLibraryStore } from '../../state/libraryStore';
import { Chip } from '../../ui/Chip';
import { ScrollRow } from '../../ui/ScrollRow';
import { SearchField } from '../../ui/SearchField';
import { NoExercises } from './NoExercises';
import { t } from '../../i18n/en';
import { useProgressiveList } from '../../ui/useProgressiveList';
import { ExerciseRow, SelectableExerciseRow } from './ExerciseRow';
import { AddToWorkoutSheet } from '../workouts/AddToWorkoutSheet';
import { appendExercises } from '../../domain/circuit/factory';
import { FilterSections, FilterSheet } from './FilterSheet';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';
import { guidesOn } from '../guides/content';
import { AreaHelp } from '../guides/GuidesHost';

/** `selectedId`: on a PC, the exercise open beside the list (null = none yet). */
export function LibraryPage({ selectedId }: { selectedId?: string | null } = {}) {
  const panel = selectedId !== undefined;
  /** Beside the open exercise there is room for one column. */
  const columns = panel ? '' : 'lg:grid lg:grid-cols-2 lg:gap-x-6';
  const exercises = useExercises();
  const equipment = useEquipment();
  const categories = useCategories();
  const { query, setQuery, filters, setFilters, toggle, clearFilters, recentIds } = useLibraryStore();
  const deferredQuery = useDeferredValue(query);
  const [showFilters, setShowFilters] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const toggleSelected = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const exitSelect = () => { setSelectMode(false); setSelected([]); setShowAdd(false); };

  const available = useMemo(() => new Set((equipment ?? []).filter((e) => e.available).map((e) => e.key)), [equipment]);
  const equipmentByKey = useMemo(() => new Map((equipment ?? []).map((e) => [e.key, e])), [equipment]);
  const categoryByKey = useMemo(() => new Map((categories ?? []).map((c) => [c.key, c])), [categories]);
  const results = useMemo(
    () => searchExercises(exercises ?? [], deferredQuery, filters, available),
    [exercises, deferredQuery, filters, available],
  );
  const list = useProgressiveList(results, `${deferredQuery}|${JSON.stringify(filters)}`, 'library');
  const recent = useMemo(
    () => recentIds.map((id) => exercises?.find((e) => e.id === id)).filter((e) => e && !e.deletedAt) as NonNullable<typeof exercises>,
    [recentIds, exercises],
  );
  const count = activeFilterCount(filters);
  const showRecent = !selectMode && !query && count === 0 && recent.length > 0;

  if (!exercises || !equipment || !categories) return <Loading />;

  const activeChips = [
    ...filters.regions.map((k) => ({ k, label: categoryByKey.get(k)?.label ?? k, off: () => toggle('regions', k) })),
    ...filters.types.map((k) => ({ k, label: categoryByKey.get(k)?.label ?? k, off: () => toggle('types', k) })),
    ...(filters.areas ?? []).map((k) => ({ k: `area-${k}`, label: t.balance.areas[k], off: () => toggle('areas', k) })),
    ...filters.equipment.map((k) => ({ k, label: equipmentByKey.get(k)?.label ?? k, off: () => toggle('equipment', k) })),
    ...filters.difficulty.map((k) => ({ k, label: t.difficulty[k], off: () => toggle('difficulty', k) })),
  ];

  const filtersChip = (
    <Chip {...tour('library.filters')} active={count > 0} onClick={() => setShowFilters(true)}>
      {t.library.filters}{count > 0 ? ` (${count})` : ''}
    </Chip>
  );
  return (
    <div className={panel ? 'grid h-full min-[1500px]:grid-cols-[250px_minmax(0,1fr)]' : 'contents'}>
    {panel && <aside {...tour('library.filters')} aria-label={t.library.filters} className="hidden min-h-0 overflow-x-hidden overflow-y-auto border-r border-line py-4 pr-4 pl-8 min-[1500px]:block"><FilterSections categories={categories} equipment={equipment} /></aside>}
    <div className="flex h-full min-h-0 flex-col">
      <header className="pt-safe sticky top-0 z-10 border-b border-line bg-bg/95 px-4 pb-3 backdrop-blur sideways:flex sideways:flex-wrap sideways:items-center sideways:gap-x-3 sideways:gap-y-2 sideways:pb-2">
        <div className="mb-3 flex items-center justify-between sideways:order-2 sideways:mb-0 sideways:gap-3">
          <h1 className={`text-2xl font-bold ${selectMode ? 'sideways:text-lg' : 'sideways:sr-only'}`}>{selectMode ? t.multi.selected(selected.length) : t.library.title}</h1>
          <div className="flex gap-2">
            {selectMode ? (
              <button onClick={exitSelect} className="flex min-h-11 items-center rounded-xl bg-surface-2 px-4 font-semibold text-accent">{t.multi.cancel}</button>
            ) : (
              <>
                <button onClick={() => setSelectMode(true)} className="flex min-h-11 items-center rounded-xl bg-surface-2 px-4 font-semibold whitespace-nowrap text-accent max-[359px]:px-3">☑ {t.multi.select}</button>
                <Link to="/library/new" className="flex min-h-11 items-center rounded-xl bg-surface-2 px-4 font-semibold whitespace-nowrap text-accent max-[359px]:px-3">+ {t.library.newExercise}</Link>
              </>
            )}
          </div>
        </div>
        <div {...tour('library.search')} className="sideways:flex-1"><SearchField value={query} onChange={setQuery} placeholder={t.library.searchPlaceholder} /></div>
        <ScrollRow className="-mx-4 mt-2 sideways:order-3 sideways:mt-0 sideways:w-[calc(100%+2rem)]" label={t.library.filters}>
          {panel ? <span className="contents min-[1500px]:hidden">{filtersChip}</span> : filtersChip}
          <Chip active={filters.favoritesOnly} onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}>★ {t.library.favorites}</Chip>
          <Chip {...tour('library.mine')} active={filters.onlyAvailable} onClick={() => setFilters({ ...filters, onlyAvailable: !filters.onlyAvailable })}>{t.library.onlyAvailable}</Chip>
          {activeChips.map((c) => (
            <button key={c.k} onClick={c.off} aria-label={t.workouts.removeFilter(c.label)} className="flex min-h-11 max-w-56 shrink-0 items-center gap-2 rounded-full border border-accent px-3 text-[15px] font-medium">
              <span className="truncate">{c.label}</span><span aria-hidden className="text-muted">✕</span>
            </button>
          ))}
          {count > 0 && <button onClick={clearFilters} className="min-h-11 shrink-0 px-2 font-semibold text-accent">{t.ui.clearAll}</button>}
        </ScrollRow>
      </header>

      <div ref={list.scrollRef} className="flex-1 overflow-y-auto">
        {showRecent && (
          <section>
            <h2 className="px-4 pt-4 pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.library.recent}</h2>
            <ul className={columns}>{recent.map((ex) => <ExerciseRow key={`r-${ex.id}`} selected={panel && ex.id === selectedId} ex={ex} equipmentByKey={equipmentByKey} />)}</ul>
          </section>
        )}
        <div className="flex items-end pr-1">
          <h2 className="min-w-0 flex-1 px-4 pt-4 pb-1 text-sm font-semibold uppercase tracking-wide text-muted"><span role="status">{t.library.results(results.length)}</span></h2>
          {guidesOn() && <AreaHelp className="-mb-2.5 min-[480px]:hidden" />}
        </div>
        {results.length === 0 ? (
          <div {...tour('library.none')}><NoExercises query={query} favorites={filters.favoritesOnly} onClear={() => { setQuery(''); setFilters(EMPTY_FILTERS); }} create={selectMode ? undefined : { label: t.ui.empty.addExercise, to: '/library/new' }} /></div>
        ) : (
          <ul className={columns}>{list.shown.map((ex) => (selectMode
            ? <SelectableExerciseRow key={ex.id} ex={ex} equipmentByKey={equipmentByKey} order={selected.indexOf(ex.id)} onToggle={() => toggleSelected(ex.id)} />
            : <ExerciseRow key={ex.id} selected={panel && ex.id === selectedId} ex={ex} equipmentByKey={equipmentByKey} />))}</ul>
        )}
        <div ref={list.endRef} />
      </div>

      {selectMode && (
        <div className="border-t border-line bg-bg px-4 pt-3 pb-3">
          {selected.length === 0 && <p className="mb-2 text-sm text-muted">{t.multi.hint}</p>}
          <div className="mb-2 flex gap-2">
            <button onClick={() => setSelected((s) => [...s, ...results.map((x) => x.id).filter((id) => !s.includes(id))])} disabled={!results.length}
              className="min-h-12 flex-1 rounded-xl bg-surface-2 font-semibold text-accent disabled:opacity-40">{t.multi.selectAll(results.length)}</button>
            <button onClick={() => setSelected([])} disabled={!selected.length}
              className="min-h-12 rounded-xl bg-surface-2 px-5 font-semibold text-muted disabled:opacity-40">{t.multi.clear}</button>
          </div>
          <button onClick={() => setShowAdd(true)} disabled={!selected.length}
            className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{t.multi.addTo(selected.length)}</button>
        </div>
      )}
      {showAdd && (
        <AddToWorkoutSheet count={selected.length} onClose={exitSelect}
          apply={(c, blockId) => appendExercises(c, selected.map((id) => exercises.find((e) => e.id === id)!).filter(Boolean), blockId)} />
      )}

      {showFilters && (
        <FilterSheet categories={categories} equipment={equipment} onClose={() => setShowFilters(false)} resultCount={results.length} />
      )}
    </div>
    </div>
  );
}
