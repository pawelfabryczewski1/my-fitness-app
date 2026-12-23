import { useMemo, useState } from 'react';
import { ExerciseThumb } from '../media/ExerciseVisual';
import { InfoButton } from '../explainer/InfoButton';
import { useCategories, useEquipment, useExercises } from '../../data/hooks';
import { EMPTY_FILTERS, activeFilterCount, searchExercises, type LibraryFilters } from '../../domain/search/search';
import type { Exercise } from '../../domain/types';
import { useProgressiveList } from '../../ui/useProgressiveList';
import { Chip } from '../../ui/Chip';
import { ScrollRow } from '../../ui/ScrollRow';
import { SearchField } from '../../ui/SearchField';
import { useDialog } from '../../ui/useDialog';
import { NoExercises } from '../library/NoExercises';
import { muscleLabel } from '../../ui/labels';
import { t } from '../../i18n/en';

/** Full-screen multi-select over the library. Keeps the order you tapped. */
export function ExercisePicker({ onCancel, onAdd }: { onCancel: () => void; onAdd: (exercises: Exercise[]) => void }) {
  const exercises = useExercises();
  const equipment = useEquipment();
  const categories = useCategories();
  const dialog = useDialog(onCancel);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<LibraryFilters>(EMPTY_FILTERS);
  const [selected, setSelected] = useState<string[]>([]);

  const available = useMemo(() => new Set((equipment ?? []).filter((e) => e.available).map((e) => e.key)), [equipment]);
  const results = useMemo(() => searchExercises(exercises ?? [], query, filters, available), [exercises, query, filters, available]);
  const list = useProgressiveList(results, `${query}|${JSON.stringify(filters)}`);
  const regions = (categories ?? []).filter((c) => c.group === 'bodyRegion').sort((a, b) => a.sortOrder - b.sortOrder);
  const active = activeFilterCount(filters);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div ref={dialog} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={t.picker.title}>
      <header className="pt-safe border-b border-line px-4 pb-3">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={onCancel} className="min-h-12 pr-3 text-lg text-accent">{t.picker.cancel}</button>
          <h2 className="text-lg font-semibold">{t.picker.title}</h2>
          <span className="w-16" />
        </div>
        <SearchField value={query} onChange={setQuery} placeholder={t.library.searchPlaceholder} />
        <ScrollRow className="-mx-4 mt-2" label={t.library.filters}>
          {active > 0 && <button onClick={() => setFilters(EMPTY_FILTERS)} className="min-h-11 shrink-0 px-1 font-semibold text-accent">{t.ui.clearAll}</button>}
          <Chip active={filters.favoritesOnly} onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}>★ {t.library.favorites}</Chip>
          <Chip active={filters.onlyAvailable} onClick={() => setFilters({ ...filters, onlyAvailable: !filters.onlyAvailable })}>{t.library.onlyAvailable}</Chip>
          {regions.map((c) => (
            <Chip key={c.key} active={filters.regions.includes(c.key)}
              onClick={() => setFilters({ ...filters, regions: filters.regions.includes(c.key) ? filters.regions.filter((k) => k !== c.key) : [...filters.regions, c.key] })}>
              {c.label}
            </Chip>
          ))}
        </ScrollRow>
        <p role="status" className="mt-1 text-sm font-semibold text-muted">{t.ui.results(results.length)}</p>
      </header>
      <div ref={list.scrollRef} className="flex-1 overflow-y-auto">
      {exercises && results.length === 0 && <NoExercises query={query} favorites={filters.favoritesOnly} onClear={() => { setQuery(''); setFilters(EMPTY_FILTERS); }} />}
      <ul>
        {list.shown.map((ex) => {
          const idx = selected.indexOf(ex.id);
          return (
            <li key={ex.id} className={`flex items-center border-b border-line pr-2 ${idx >= 0 ? 'bg-surface' : ''}`}>
              <button onClick={() => toggle(ex.id)} aria-pressed={idx >= 0}
                className="flex min-h-[76px] min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left">
                <div className="size-14 shrink-0 rounded-xl bg-surface p-1 [--visual-radius:0.5rem] has-[[data-tall]]:h-[70px] has-[[data-tall]]:p-0 has-[[data-wide]]:w-21 has-[[data-wide]]:p-0"><ExerciseThumb exercise={ex} className="size-full" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[17px] font-semibold">{ex.name}</div>
                  <div className="truncate text-sm text-muted">{ex.primaryMuscles.slice(0, 2).map(muscleLabel).join(', ')}</div>
                </div>
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 font-bold ${idx >= 0 ? 'border-accent bg-accent text-on-accent' : 'border-line'}`}>
                  {idx >= 0 ? idx + 1 : ''}
                </span>
              </button>
              <InfoButton exerciseId={ex.id} name={ex.name} />
            </li>
          );
        })}
      </ul>
      <div ref={list.endRef} />
      </div>
      <div className="pb-safe border-t border-line px-4 pt-3">
        <div className="mb-2 flex gap-2">
          <button onClick={() => setSelected((s) => [...s, ...results.map((x) => x.id).filter((id) => !s.includes(id))])} disabled={!results.length}
            className="min-h-12 flex-1 rounded-xl bg-surface-2 font-semibold text-accent disabled:opacity-40">{t.multi.selectAll(results.length)}</button>
          <button onClick={() => setSelected([])} disabled={!selected.length}
            className="min-h-12 rounded-xl bg-surface-2 px-5 font-semibold text-muted disabled:opacity-40">{t.multi.clear}</button>
        </div>
        <button disabled={!selected.length} onClick={() => onAdd(selected.map((id) => exercises!.find((e) => e.id === id)!))}
          className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">
          {t.picker.add(selected.length)}
        </button>
      </div>
    </div>
  );
}
