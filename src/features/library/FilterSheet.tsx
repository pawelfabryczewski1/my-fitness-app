import { DIMENSIONS } from '../../domain/balance/taxonomy';
import type { Category, Difficulty, Equipment } from '../../domain/types';
import { useLibraryStore } from '../../state/libraryStore';
import { Chip } from '../../ui/Chip';
import { ScreenDialog } from '../../ui/ScreenDialog';
import { t } from '../../i18n/en';

const DIFFS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-6">
    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
    <div className="flex flex-wrap gap-2" role="group" aria-label={title}>{children}</div>
  </section>
);

/** Every filter of the exercise library: in its own window, or beside the list on a wide PC. */
export function FilterSections({ categories, equipment }: { categories: Category[]; equipment: Equipment[] }) {
  const { filters, toggle, setFilters } = useLibraryStore();
  const regions = categories.filter((c) => c.group === 'bodyRegion').sort((a, b) => a.sortOrder - b.sortOrder);
  const types = categories.filter((c) => c.group === 'type').sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <>
      <Section title={t.library.favorites}>
        <Chip active={filters.favoritesOnly} onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}>★ {t.library.favorites}</Chip>
        <Chip active={filters.onlyAvailable} onClick={() => setFilters({ ...filters, onlyAvailable: !filters.onlyAvailable })}>{t.library.onlyAvailable}</Chip>
      </Section>
      <Section title={t.library.bodyRegion}>
        {regions.map((c) => (
          <Chip key={c.key} active={filters.regions.includes(c.key)} onClick={() => toggle('regions', c.key)}>{c.label}</Chip>
        ))}
      </Section>
      <Section title={t.balance.libraryFilter}>
        {DIMENSIONS.map((d) => <Chip key={d} active={!!filters.areas?.includes(d)} onClick={() => toggle('areas', d)}>{t.balance.areas[d]}</Chip>)}
      </Section>
      <Section title={t.library.type}>
        {types.map((c) => (
          <Chip key={c.key} active={filters.types.includes(c.key)} onClick={() => toggle('types', c.key)}>{c.label}</Chip>
        ))}
      </Section>
      <Section title={t.library.equipment}>
        {equipment.map((e) => (
          <Chip key={e.key} active={filters.equipment.includes(e.key)} onClick={() => toggle('equipment', e.key)}>{e.label}</Chip>
        ))}
      </Section>
      <Section title={t.library.difficulty}>
        {DIFFS.map((d) => (
          <Chip key={d} active={filters.difficulty.includes(d)} onClick={() => toggle('difficulty', d)}>{t.difficulty[d]}</Chip>
        ))}
      </Section>
    </>
  );
}

export function FilterSheet({ categories, equipment, onClose, resultCount }: {
  categories: Category[];
  equipment: Equipment[];
  onClose: () => void;
  resultCount: number;
}) {
  const clearFilters = useLibraryStore((x) => x.clearFilters);
  return (
    <ScreenDialog label={t.library.filters} onClose={onClose}>
      <header className="pt-safe flex items-center justify-between border-b border-line px-4 pb-3">
        <button className="min-h-12 px-2 text-muted" onClick={clearFilters}>{t.library.clearAll}</button>
        <h2 className="text-lg font-semibold">{t.library.filters}</h2>
        <button onClick={onClose} aria-label={t.ui.close} className="flex size-12 items-center justify-center text-xl text-muted">✕</button>
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-5">
        <FilterSections categories={categories} equipment={equipment} />
      </div>
      <div className="pb-safe border-t border-line px-4 pt-3">
        <button className="mx-auto block min-h-14 w-full max-w-3xl rounded-2xl bg-accent text-lg font-bold text-on-accent" onClick={onClose}>
          {t.library.done} ({resultCount})
        </button>
      </div>
    </ScreenDialog>
  );
}
