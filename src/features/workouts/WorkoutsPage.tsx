import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { useCircuits, useEquipment, useExerciseMap, useFolders } from '../../data/hooks';
import { circuitsRepo, foldersRepo } from '../../data/repositories';
import { createCircuit } from '../../domain/circuit/factory';
import { formatDuration, summarizeCircuit } from '../../domain/summary/summary';
import { TEMPLATES, circuitFromTemplate } from '../../domain/templates/templates';
import type { Circuit, Equipment, Exercise } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';

function CircuitCard({ c, exMap, eqByKey }: { c: Circuit; exMap: Map<string, Exercise>; eqByKey: Map<string, Equipment> }) {
  const s = summarizeCircuit(c, (id) => exMap.get(id));
  const eq = s.equipmentKeys.map((k) => eqByKey.get(k)?.label ?? k);
  return (
    <li className="relative">
      <Link to={`/circuits/${c.id}`} className="block rounded-2xl border border-line bg-surface p-4 pr-14 active:bg-surface-2">
        <div className="text-xl font-bold leading-tight">{c.name || 'Untitled'}</div>
        <div className="mt-1 text-[15px] text-muted">
          {s.approximate ? t.builder.approx : ''}{formatDuration(s.totalSec)} · {t.workouts.exercises(s.exerciseCount)}
        </div>
        <div className="mt-1 truncate text-sm text-muted">{eq.length ? eq.join(' · ') : t.builder.bodyweightOnly}</div>
        {c.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {c.tags.map((tag) => <span key={tag} className="rounded-md bg-surface-2 px-2 py-0.5 text-[13px]">{tag}</span>)}
          </div>
        )}
      </Link>
      {c.isDraft && <span className="absolute right-3 bottom-3 rounded-lg bg-ready/20 px-2 py-1 text-sm font-semibold text-ready">{t.builder.draft}</span>}
      {!c.isDraft && s.exerciseCount > 0 && (
        <Link to={`/circuits/${c.id}/play`} className="absolute right-2 bottom-2 flex size-14 items-center justify-center rounded-full bg-done text-2xl text-black" aria-label={`${t.player.start} ${c.name}`}>▶</Link>
      )}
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
  const exMap = useExerciseMap();
  const equipment = useEquipment();
  const navigate = useNavigate();
  const [showNew, setShowNew] = useState(false);
  const [showFolder, setShowFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderId, setFolderId] = useState<string | 'all' | 'fav'>('all');
  const [tag, setTag] = useState<string | null>(null);

  const eqByKey = useMemo(() => new Map((equipment ?? []).map((e) => [e.key, e])), [equipment]);
  const allTags = useMemo(() => [...new Set((circuits ?? []).flatMap((c) => c.tags))].sort(), [circuits]);
  const visible = useMemo(
    () =>
      (circuits ?? []).filter(
        (c) =>
          (folderId === 'all' || (folderId === 'fav' ? c.isFavorite : c.folderId === folderId)) && (!tag || c.tags.includes(tag)),
      ),
    [circuits, folderId, tag],
  );

  const createAndOpen = async (c: Circuit) => {
    await db.circuits.add({ ...c, isDraft: true });
    setShowNew(false);
    navigate(`/circuits/${c.id}`);
  };

  if (!circuits || !folders || !exMap) return <div className="p-6 text-muted">Loading…</div>;

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t.workouts.title}</h1>
          <button onClick={() => setShowNew(true)} className="min-h-12 rounded-2xl bg-accent px-5 text-lg font-bold text-black">+ {t.workouts.new}</button>
        </div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={folderId === 'all'} onClick={() => setFolderId('all')}>{t.workouts.all}</Chip>
          <Chip active={folderId === 'fav'} onClick={() => setFolderId('fav')}>★ {t.workouts.favorites}</Chip>
          {folders.map((f) => (
            <Chip key={f.id} active={folderId === f.id} onClick={() => setFolderId(f.id)}>{f.name}</Chip>
          ))}
          <Chip onClick={() => setShowFolder(true)}>{t.workouts.newFolder}</Chip>
        </div>
        {allTags.length > 0 && (
          <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
            {allTags.map((tg) => (
              <Chip key={tg} active={tag === tg} onClick={() => setTag(tag === tg ? null : tg)}>#{tg}</Chip>
            ))}
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {visible.length === 0 ? (
          <p className="py-8 text-center text-muted">{t.workouts.empty}</p>
        ) : (
          <ul className="space-y-3">
            {visible.map((c) => <CircuitCard key={c.id} c={c} exMap={exMap} eqByKey={eqByKey} />)}
          </ul>
        )}
      </div>

      {showNew && (
        <Sheet title={t.workouts.newTitle} onClose={() => setShowNew(false)}>
          <SheetButton onClick={() => createAndOpen({ ...createCircuit(), folderId: folderId !== 'all' && folderId !== 'fav' ? folderId : undefined })}>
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
            <button disabled={!folderName.trim()} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-black disabled:opacity-40">{t.settings.add}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
