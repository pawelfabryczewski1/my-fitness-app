import { useState, type ReactNode } from 'react';
import type { Circuit, Folder, Journey } from '../../domain/types';
import { matchesWorkout, NO_EQUIPMENT, type FilterGroup, type WorkoutFacets } from '../../domain/search/workoutFilters';
import { fitsMinutes } from '../../domain/summary/summary';
import { TIME_CHOICES, useWorkoutsStore } from '../../state/workoutsStore';
import { Chip } from '../../ui/Chip';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';
import { journeyTint } from '../journeys/tint';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { useEquipment, useSettings } from '../../data/hooks';
import { equipmentAsked } from '../../domain/exercise/equipment';

export interface FilterOption { key: string; label: string; journey?: Pick<Journey, 'icon' | 'color' | 'goal'> }
export type FilterOptions = Record<FilterGroup, FilterOption[]>;

/** One group of options. Closed, it still says what is picked. */
function Group({ title, picked, startOpen, children }: { title: string; picked: string[]; startOpen?: boolean; /** Worked out only while the group is open. */ children: () => ReactNode }) {
  const [open, setOpen] = useState(startOpen || picked.length > 0);
  return (
    <section className="border-b border-line">
      <h3>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-13 w-full items-center gap-3 text-left">
          <span className="shrink-0 font-semibold">{title}</span>
          <span className="min-w-0 flex-1 truncate text-right text-sm font-semibold text-accent">{picked.join(', ')}</span>
          <span aria-hidden className={`w-4 shrink-0 text-center text-xl text-muted transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
        </button>
      </h3>
      {open && <div className="flex flex-wrap gap-2 pb-4">{children()}</div>}
    </section>
  );
}

/** Your equipment from the settings, once you have said what that is. */
export function useMine(): string[] | undefined {
  const equipment = useEquipment();
  const settings = useSettings();
  if (!equipment || !settings || !equipmentAsked(equipment, settings)) return undefined;
  const mine = equipment.filter((e) => e.available && !e.deletedAt && e.key !== 'bodyweight').map((e) => e.key);
  return mine.length ? mine : undefined;
}
const sameKeys = (a: string[], b: string[]) => a.length === b.length && a.every((k) => b.includes(k));

/** What the choice of equipment is called on its chip. */
export function useHaveLabel(options: FilterOption[]): string | undefined {
  const have = useWorkoutsStore((s) => s.filters.have);
  const mine = useMine();
  if (!have) return undefined;
  if (!have.length) return t.workouts.filters.noEquipment;
  if (mine && sameKeys(have, mine)) return t.workouts.filters.haveMine;
  return t.workouts.filters.haveOnly(options.filter((o) => have.includes(o.key)).map((o) => o.label));
}

/** What you have at hand. Choosing nothing means that it doesn't matter. */
export function HaveChips({ options }: { options: FilterOption[] }) {
  const have = useWorkoutsStore((s) => s.filters.have);
  const set = (next: string[] | undefined) => useWorkoutsStore.getState().setFilters({ have: next });
  const mine = useMine();
  const isMine = !!have && !!mine && sameKeys(have, mine);
  const flip = (key: string) => {
    const next = have?.includes(key) ? have.filter((k) => k !== key) : [...(have ?? []), key];
    set(next.length ? next : undefined);
  };
  return (
    <>
      <Chip active={have?.length === 0} onClick={() => set(have?.length === 0 ? undefined : [])}>{t.workouts.filters.noEquipment}</Chip>
      {mine && <Chip active={isMine} onClick={() => set(isMine ? undefined : mine)}>{t.workouts.filters.haveMine}</Chip>}
      {options.filter((o) => o.key !== NO_EQUIPMENT).map((o) => <Chip key={o.key} active={!!have?.includes(o.key)} onClick={() => flip(o.key)}>{o.label}</Chip>)}
    </>
  );
}

const Show = ({ n, onClose }: { n: number; onClose: () => void }) => (
  <button onClick={onClose} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.workouts.showN(n)}</button>
);

/** Quick filter: the time you have. */
export function TimeSheet({ resultCount, onClose }: { resultCount: number; onClose: () => void }) {
  const { filters: f, setFilters } = useWorkoutsStore();
  return (
    <Sheet title={t.workouts.filters.timeTitle} onClose={onClose} footer={<Show n={resultCount} onClose={onClose} />}>
      <p className="pb-3 text-muted">{t.workouts.filters.timeHelp}</p>
      <div className="flex flex-wrap gap-2 pb-4">
        <Chip active={!f.maxMinutes} onClick={() => setFilters({ maxMinutes: undefined })}>{t.workouts.filters.anyLength}</Chip>
        {TIME_CHOICES.map((m) => <Chip key={m} active={f.maxMinutes === m} onClick={() => setFilters({ maxMinutes: f.maxMinutes === m ? undefined : m })}>{t.workouts.upTo(m)}</Chip>)}
      </div>
    </Sheet>
  );
}

/** Quick filter: the equipment you have. */
export function HaveSheet({ options, resultCount, onClose }: { options: FilterOption[]; resultCount: number; onClose: () => void }) {
  return (
    <Sheet title={t.workouts.filters.haveTitle} onClose={onClose} footer={<Show n={resultCount} onClose={onClose} />}>
      <p className="pb-3 text-muted">{t.workouts.filters.haveHelp}</p>
      <div className="flex flex-wrap gap-2 pb-4"><HaveChips options={options} /></div>
    </Sheet>
  );
}

/** Every filter in one place. The number beside an option is how many workouts it gives together with the rest. */
export function WorkoutFilterGroups({ options, folders, facets }: {
  options: FilterOptions; folders: Folder[];
  /** The workouts the search found (all of them without a search). */
  facets: WorkoutFacets[];
}) {
  const { filters: f, setFilters, toggle } = useWorkoutsStore();
  const group = (g: FilterGroup, title: string, startOpen?: boolean, extra?: ReactNode) => {
    const chips = () => {
      const counts = new Map<string, number>();
      for (const w of facets) if (matchesWorkout(w, f, fitsMinutes, g)) for (const key of new Set(w[g] as string[])) counts.set(key, (counts.get(key) ?? 0) + 1);
      return options[g].map((o) => {
        const on = f[g].includes(o.key);
        const n = counts.get(o.key) ?? 0;
        return <Chip key={o.key} active={on} disabled={!on && n === 0} onClick={() => toggle(g, o.key)}>{o.journey && <JourneyIcon icon={o.journey.icon} tint={journeyTint(o.journey)} className="mr-1.5 size-5 align-[-0.3em]" />}{o.label} <span className={on ? '' : 'text-muted'}>{n}</span></Chip>;
      });
    };
    return (
      <Group key={g} title={title} startOpen={startOpen} picked={options[g].filter((o) => f[g].includes(o.key)).map((o) => o.label)}>
        {() => <>{chips()}{extra}</>}
      </Group>
    );
  };
  const haveLabel = useHaveLabel(options.equipment);
  const folderOptions = [...folders.map((x) => ({ key: x.id, label: x.name })), { key: 'none', label: t.builder.noFolder }];
  return (
    <>
      <div className="flex flex-wrap gap-2 pb-3">
        <Chip active={f.lowImpact} onClick={() => setFilters({ lowImpact: !f.lowImpact })}>{t.workouts.filters.lowImpact}</Chip>
        <Chip active={f.favoritesOnly} onClick={() => setFilters({ favoritesOnly: !f.favoritesOnly })}>★ {t.workouts.favorites}</Chip>
        <p className="basis-full text-sm text-muted">{t.workouts.filters.lowImpact}: {t.workouts.filters.lowImpactHelp}</p>
      </div>
      {group('durations', t.workouts.filters.durations, true, (
        <label className="flex min-h-11 w-full items-center gap-3 pt-1">
          <span className="flex-1 text-muted">{t.workouts.filters.atMost}</span>
          <select value={f.maxMinutes ?? ''} onChange={(e) => setFilters({ maxMinutes: Number(e.target.value) || undefined })} className="h-11 rounded-xl border border-line bg-surface-2 px-3 font-medium">
            <option value="">{t.workouts.filters.anyLength}</option>
            {TIME_CHOICES.map((m) => <option key={m} value={m}>{t.calendar.min(m)}</option>)}
          </select>
        </label>
      ))}
      <Group title={t.workouts.filters.haveTitle} startOpen picked={haveLabel ? [haveLabel] : []}>
        {() => <><p className="basis-full text-sm text-muted">{t.workouts.filters.haveHelp}</p><HaveChips options={options.equipment} /></>}
      </Group>
      {group('levels', t.library.difficulty, true)}
      {group('categories', t.workouts.filters.categories, true)}
      {group('places', t.workouts.filters.place, true)}
      {group('equipment', t.workouts.filters.uses)}
      {group('muscles', t.workouts.filters.muscles)}
      {group('types', t.library.type)}
      <Group title={t.workouts.filters.folder} picked={folderOptions.filter((o) => o.key === f.folderId).map((o) => o.label)}>
        {() => folderOptions.map((o) => <Chip key={o.key} active={f.folderId === o.key} onClick={() => setFilters({ folderId: f.folderId === o.key ? 'all' : o.key })}>{o.label}</Chip>)}
      </Group>
      {options.journeys.length > 1 && group('journeys', t.journeys.filter)}
      {group('done', t.workouts.filters.done)}
    </>
  );
}

/** All filters in a window, with the number of workouts they leave. */
export function WorkoutFilterSheet({ options, folders, facets, resultCount, onClose }: {
  options: FilterOptions; folders: Folder[]; facets: WorkoutFacets[]; resultCount: number; onClose: () => void;
}) {
  const clearFilters = useWorkoutsStore((x) => x.clearFilters);
  return (
    <Sheet title={t.workouts.advancedFilters} onClose={onClose} footer={
      <div className="flex gap-2">
        <button onClick={clearFilters} className="min-h-14 rounded-2xl bg-surface-2 px-5 font-semibold">{t.library.clearAll}</button>
        <button onClick={onClose} className="min-h-14 flex-1 rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.workouts.showN(resultCount)}</button>
      </div>
    }>
      <WorkoutFilterGroups options={options} folders={folders} facets={facets} />
    </Sheet>
  );
}

/** My Folders: show one folder, make a new one, or rename and delete the one that is showing. */
export function FolderSheet({ circuits, folders, onNew, onRename, onDelete, onClose }: {
  circuits: Circuit[]; folders: Folder[]; onNew: () => void; onRename: () => void; onDelete: () => void; onClose: () => void;
}) {
  const f = useWorkoutsStore();
  const known = new Set(folders.map((x) => x.id));
  const rows = [
    { id: 'all', name: t.workouts.allFolders, n: circuits.length },
    ...folders.map((x) => ({ id: x.id, name: x.name, n: circuits.filter((c) => c.folderId === x.id).length })),
    { id: 'none', name: t.builder.noFolder, n: circuits.filter((c) => !c.folderId || !known.has(c.folderId)).length },
  ];
  const current = folders.find((x) => x.id === f.filters.folderId);
  return (
    <Sheet title={t.workouts.myFolders} onClose={onClose}>
      <ul className="mb-3 divide-y divide-line rounded-2xl bg-surface-2">
        {rows.map((x) => (
          <li key={x.id}>
            <button onClick={() => { f.setFilters({ folderId: x.id }); onClose(); }} aria-pressed={f.filters.folderId === x.id} className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-[17px]">
              <span className={`min-w-0 flex-1 truncate ${f.filters.folderId === x.id ? 'font-bold text-accent' : 'font-medium'}`}>{f.filters.folderId === x.id && <span aria-hidden>✓ </span>}{x.name}</span>
              <span className="text-muted tabular-nums">{x.n}</span>
            </button>
          </li>
        ))}
      </ul>
      {folders.length === 0 && <p className="mb-3 px-1 text-muted">{t.ui.empty.folders}</p>}
      <SheetButton onClick={onNew}>{t.workouts.newFolder}</SheetButton>
      {current && <SheetButton onClick={onRename}>{t.workouts.renameFolder} {current.name}</SheetButton>}
      {current && <SheetButton danger onClick={onDelete}>{t.workouts.deleteFolder} {current.name}</SheetButton>}
    </Sheet>
  );
}
