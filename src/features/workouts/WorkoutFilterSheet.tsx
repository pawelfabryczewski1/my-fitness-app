import type { ReactNode } from 'react';
import type { Circuit, Folder, Journey } from '../../domain/types';
import { useWorkoutsStore } from '../../state/workoutsStore';
import { Chip } from '../../ui/Chip';
import { Sheet } from '../../ui/Sheet';
import { t } from '../../i18n/en';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

export function WorkoutFilterSheet({ circuits, folders, journeys, tags, resultCount, onNewFolder, onClose }: {
  circuits: Circuit[]; folders: Folder[]; journeys: Journey[]; tags: string[]; resultCount: number; onNewFolder: () => void; onClose: () => void;
}) {
  const f = useWorkoutsStore();
  const known = new Set(folders.map((x) => x.id));
  const inFolder = (id: string) => circuits.filter((c) => c.folderId === id).length;
  const loose = circuits.filter((c) => !c.folderId || !known.has(c.folderId)).length;
  return (
    <Sheet title={t.library.filters} onClose={onClose} footer={
      <div className="flex gap-2">
        <button onClick={f.clear} className="min-h-14 rounded-2xl bg-surface-2 px-5 font-semibold">{t.library.clearAll}</button>
        <button onClick={onClose} className="min-h-14 flex-1 rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.workouts.showN(resultCount)}</button>
      </div>
    }>
      <Group title={t.builder.moveToFolder}>
        <Chip active={f.folderId === 'all'} onClick={() => f.setFolder('all')}>{t.workouts.all}</Chip>
        {folders.map((x) => <Chip key={x.id} active={f.folderId === x.id} onClick={() => f.setFolder(x.id)}>{x.name} · {inFolder(x.id)}</Chip>)}
        <Chip active={f.folderId === 'none'} onClick={() => f.setFolder('none')}>{t.builder.noFolder} · {loose}</Chip>
        <Chip onClick={onNewFolder}>{t.workouts.newFolder}</Chip>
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
