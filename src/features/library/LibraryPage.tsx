import { Link } from 'react-router-dom';
import { useDeferredValue, useMemo, useState } from 'react';
import { useCategories, useEquipment, useExercises } from '../../data/hooks';
import { activeFilterCount, searchExercises } from '../../domain/search/search';
import { useLibraryStore } from '../../state/libraryStore';
import { Chip } from '../../ui/Chip';
import { t } from '../../i18n/en';
import { ExerciseRow } from './ExerciseRow';
import { FilterSheet } from './FilterSheet';

export function LibraryPage() {
  const exercises = useExercises();
  const equipment = useEquipment();
  const categories = useCategories();
  const { query, setQuery, filters, setFilters, toggle, recentIds } = useLibraryStore();
  const deferredQuery = useDeferredValue(query);
  const [showFilters, setShowFilters] = useState(false);

  const available = useMemo(() => new Set((equipment ?? []).filter((e) => e.available).map((e) => e.key)), [equipment]);
  const equipmentByKey = useMemo(() => new Map((equipment ?? []).map((e) => [e.key, e])), [equipment]);
  const categoryByKey = useMemo(() => new Map((categories ?? []).map((c) => [c.key, c])), [categories]);
  const results = useMemo(
    () => searchExercises(exercises ?? [], deferredQuery, filters, available),
    [exercises, deferredQuery, filters, available],
  );
  const recent = useMemo(
    () => recentIds.map((id) => exercises?.find((e) => e.id === id)).filter((e) => e && !e.deletedAt) as NonNullable<typeof exercises>,
    [recentIds, exercises],
  );
  const count = activeFilterCount(filters);
  const showRecent = !query && count === 0 && recent.length > 0;

  if (!exercises || !equipment || !categories) return <div className="p-6 text-muted">Loading…</div>;

  const activeChips = [
    ...filters.regions.map((k) => ({ k, label: categoryByKey.get(k)?.label ?? k, off: () => toggle('regions', k) })),
    ...filters.types.map((k) => ({ k, label: categoryByKey.get(k)?.label ?? k, off: () => toggle('types', k) })),
    ...filters.equipment.map((k) => ({ k, label: equipmentByKey.get(k)?.label ?? k, off: () => toggle('equipment', k) })),
    ...filters.difficulty.map((k) => ({ k, label: t.difficulty[k], off: () => toggle('difficulty', k) })),
  ];

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe sticky top-0 z-10 border-b border-line bg-bg/95 px-4 pb-3 backdrop-blur">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t.library.title}</h1>
          <Link to="/library/new" className="flex min-h-11 items-center rounded-xl bg-surface-2 px-4 font-semibold text-accent">+ {t.library.newExercise}</Link>
        </div>
        <input
          type="search"
          inputMode="search"
          autoCorrect="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.library.searchPlaceholder}
          className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-[17px] outline-none placeholder:text-muted focus:border-accent"
        />
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={count > 0} onClick={() => setShowFilters(true)}>
            {t.library.filters}{count > 0 ? ` (${count})` : ''}
          </Chip>
          <Chip active={filters.favoritesOnly} onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}>★</Chip>
          <Chip active={filters.onlyAvailable} onClick={() => setFilters({ ...filters, onlyAvailable: !filters.onlyAvailable })}>{t.library.onlyAvailable}</Chip>
          {activeChips.map((c) => (
            <Chip key={c.k} active onClick={c.off}>{c.label} ✕</Chip>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        {showRecent && (
          <section>
            <h2 className="px-4 pt-4 pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.library.recent}</h2>
            <ul>{recent.map((ex) => <ExerciseRow key={`r-${ex.id}`} ex={ex} equipmentByKey={equipmentByKey} />)}</ul>
          </section>
        )}
        <h2 className="px-4 pt-4 pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.library.results(results.length)}</h2>
        {results.length === 0 ? (
          <p className="px-4 py-8 text-muted">{t.library.noResults}</p>
        ) : (
          <ul>{results.map((ex) => <ExerciseRow key={ex.id} ex={ex} equipmentByKey={equipmentByKey} />)}</ul>
        )}
      </div>

      {showFilters && (
        <FilterSheet categories={categories} equipment={equipment} onClose={() => setShowFilters(false)} resultCount={results.length} />
      )}
    </div>
  );
}
