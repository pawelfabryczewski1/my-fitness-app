import type { ReactNode } from 'react';
import type { Circuit, Folder, Journey } from '../../domain/types';
import { LEVELS } from '../../domain/circuit/profile';
import { TIME_CHOICES, useWorkoutsStore } from '../../state/workoutsStore';
import { Chip } from '../../ui/Chip';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

/** The filters you need less often: length, difficulty, tags and journeys. */
export function WorkoutFilterSheet({ journeys, tags, resultCount, onClose }: { journeys: Journey[]; tags: string[]; resultCount: number; onClose: () => void }) {
  const f = useWorkoutsStore();
  return (
    <Sheet title={t.workouts.advancedFilters} onClose={onClose} footer={
      <div className="flex gap-2">
        <button onClick={f.clear} className="min-h-14 rounded-2xl bg-surface-2 px-5 font-semibold">{t.library.clearAll}</button>
        <button onClick={onClose} className="min-h-14 flex-1 rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.workouts.showN(resultCount)}</button>
      </div>
    }>
      <Group title={t.workouts.length}>
        {TIME_CHOICES.map((m) => <Chip key={m} active={f.maxMinutes === m} onClick={() => f.setMaxMinutes(f.maxMinutes === m ? undefined : m)}>{t.workouts.upTo(m)}</Chip>)}
      </Group>
      <Group title={t.library.difficulty}>
        {LEVELS.map((l) => <Chip key={l} active={f.levels.includes(l)} onClick={() => f.toggle('levels', l)}>{t.difficulty[l]}</Chip>)}
      </Group>
      {tags.length > 0 && (
        <Group title={t.builder.tags}>
          {tags.map((x) => <Chip key={x} active={f.tags.includes(x)} onClick={() => f.toggle('tags', x)}>{x}</Chip>)}
        </Group>
      )}
      {journeys.length > 0 && (
        <Group title={t.journeys.filter}>
          {journeys.map((j) => <Chip key={j.id} active={f.journeys.includes(j.id)} onClick={() => f.toggle('journeys', j.id)}>{j.icon} {j.name}</Chip>)}
          <Chip active={f.journeys.includes('none')} onClick={() => f.toggle('journeys', 'none')}>{t.journeys.noJourney}</Chip>
        </Group>
      )}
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
  const current = folders.find((x) => x.id === f.folderId);
  return (
    <Sheet title={t.workouts.myFolders} onClose={onClose}>
      <ul className="mb-3 divide-y divide-line rounded-2xl bg-surface-2">
        {rows.map((x) => (
          <li key={x.id}>
            <button onClick={() => { f.setFolder(x.id); onClose(); }} aria-pressed={f.folderId === x.id} className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-[17px]">
              <span className={`min-w-0 flex-1 truncate ${f.folderId === x.id ? 'font-bold text-accent' : 'font-medium'}`}>{f.folderId === x.id && <span aria-hidden>✓ </span>}{x.name}</span>
              <span className="text-muted tabular-nums">{x.n}</span>
            </button>
          </li>
        ))}
      </ul>
      <SheetButton onClick={onNew}>{t.workouts.newFolder}</SheetButton>
      {current && <SheetButton onClick={onRename}>{t.workouts.renameFolder} {current.name}</SheetButton>}
      {current && <SheetButton danger onClick={onDelete}>{t.workouts.deleteFolder} {current.name}</SheetButton>}
    </Sheet>
  );
}
