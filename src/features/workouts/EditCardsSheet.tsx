import { useState } from 'react';
import { db } from '../../data/db';
import { useExerciseMap } from '../../data/hooks';
import { settingsRepo } from '../../data/repositories';
import { isShown, moveCollection, type Collection } from '../../domain/discovery/collections';
import type { CardCover, Circuit, WorkoutsPageSettings } from '../../domain/types';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { Sheet } from '../../ui/Sheet';
import { newMediaAsset } from '../../domain/exercise/custom';
import { processIllustration } from '../media/processMediaFile';
import { crossOriginFor } from '../../data/mediaBase';
import { CollectionPicture, illustrationOf, nameOf } from './PictureCard';
import { RealisticCoverSheet } from './RealisticCover';
import { coverChoices, coverFallback } from './covers';

const td = t.discover;
interface Item { c: Collection; workouts: Circuit[] }

/** Order, hide and change the picture of the cards. Every change is saved at once. */
export function EditCardsSheet({ cards, s, onClose }: { cards: Item[]; s?: WorkoutsPageSettings; onClose: () => void }) {
  const [picture, setPicture] = useState<string>();
  const set = (patch: Partial<WorkoutsPageSettings>) => void settingsRepo.update({ workoutsPage: { ...s, ...patch } });
  const all = cards.map((x) => x.c);
  const open = cards.find((x) => x.c.key === picture);
  if (open) return <PictureSheet item={open} s={s} set={set} onClose={() => setPicture(undefined)} />;

  const toggle = (c: Collection) => {
    const flip = (list: string[] = []) => (list.includes(c.key) ? list.filter((k) => k !== c.key) : [...list, c.key]);
    set(c.key.startsWith('folder:') ? { added: flip(s?.added) } : { hidden: flip(s?.hidden) });
  };
  const inSection = (kind: Collection['kind']) => cards.filter(({ c, workouts }) => c.kind === kind && workouts.length > 0 && (!c.key.startsWith('folder:') || isShown(c, s)));
  const folders = cards.filter(({ c, workouts }) => c.key.startsWith('folder:') && workouts.length > 0 && !isShown(c, s));
  const section = (title: string, items: Item[]) => items.length > 0 && (
    <section className="pb-4">
      <h3 className="pb-1 text-sm font-semibold tracking-wide text-muted uppercase">{title}</h3>
      <ul>
        {items.map(({ c, workouts }, i) => {
          const name = nameOf(c);
          const on = isShown(c, s);
          const arrow = 'size-11 shrink-0 rounded-xl text-xl disabled:opacity-25';
          const move = (by: -1 | 1) => set({ order: moveCollection(all, c.key, by, items.map((x) => x.c)) });
          return (
            <li key={c.key} className="flex min-h-16 items-center gap-1 border-b border-line">
              <button onClick={() => setPicture(c.key)} aria-label={td.picture(name)} className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl"><CollectionPicture c={c} s={s} fallback={coverFallback(workouts)} /></button>
              <label className="flex min-h-14 min-w-0 flex-1 items-center gap-2 pl-2">
                <span className={`min-w-0 flex-1 ${on ? '' : 'text-muted'}`}><span className="block leading-tight font-semibold break-words">{name}</span><span className="text-sm text-muted">{workouts.length}</span></span>
                <input type="checkbox" checked={on} onChange={() => toggle(c)} aria-label={td.show(name)} className="size-7 shrink-0 accent-[var(--color-accent)]" />
              </label>
              <button disabled={i === 0} onClick={() => move(-1)} aria-label={td.up(name)} className={arrow}>↑</button>
              <button disabled={i === items.length - 1} onClick={() => move(1)} aria-label={td.down(name)} className={arrow}>↓</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <Sheet title={td.editTitle} onClose={onClose}>
      <p className="-mt-1 mb-3 text-muted">{td.editHint}</p>
      {section(td.browse, inSection('browse'))}
      {section(td.goals, inSection('goal'))}
      {folders.length > 0 && (
        <section className="pb-4">
          <h3 className="pb-2 text-sm font-semibold tracking-wide text-muted uppercase">{td.folders}</h3>
          <div className="flex flex-wrap gap-2">{folders.map(({ c }) => <button key={c.key} onClick={() => toggle(c)} className="min-h-11 max-w-full rounded-full border border-line bg-surface-2 px-4 font-medium break-words">+ {nameOf(c)}</button>)}</div>
        </section>
      )}
      <button onClick={() => set({ order: undefined, hidden: undefined, added: undefined, covers: undefined })} className="mb-3 min-h-12 w-full rounded-xl font-semibold text-accent">{td.reset}</button>
    </Sheet>
  );
}

function PictureSheet({ item: { c, workouts }, s, set, onClose }: { item: Item; s?: WorkoutsPageSettings; set: (p: Partial<WorkoutsPageSettings>) => void; onClose: () => void }) {
  const exMap = useExerciseMap();
  const toast = useToast((x) => x.show);
  const own = s?.covers?.[c.key];
  const [realistic, setRealistic] = useState(false);
  const choose = (cover?: CardCover) => {
    const covers = { ...s?.covers };
    if (cover) covers[c.key] = cover; else delete covers[c.key];
    set({ covers });
  };
  const photo = async (file: File) => {
    try {
      const m = await processIllustration(file);
      const asset = newMediaAsset(m.blob, { type: 'own-upload' });
      await db.media.add(asset);
      choose({ assetId: asset.id });
    } catch { toast(td.photoFailed, { tone: 'error' }); }
  };
  if (realistic) return <RealisticCoverSheet name={nameOf(c)} detail={t.workouts.count(workouts.length)} current={own} onChoose={(x) => { choose(x); setRealistic(false); }} onClose={() => setRealistic(false)} />;
  return (
    <Sheet title={td.pictureTitle(nameOf(c))} onClose={onClose}>
      <div className="relative mb-3 h-40 overflow-hidden rounded-3xl"><CollectionPicture c={c} s={s} fallback={coverFallback(workouts)} /></div>
      <p className="mb-3 text-muted">{td.pictureHint}</p>
      <div className="mb-3 flex flex-wrap gap-2">
        <label className="flex min-h-12 cursor-pointer items-center rounded-xl bg-accent px-4 font-bold text-on-accent has-focus-visible:outline-2">{td.photo}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void photo(f); }} /></label>
        <button onClick={() => setRealistic(true)} className="min-h-12 rounded-xl bg-surface-2 px-4 font-semibold">{td.realistic}</button>
        {own && <button onClick={() => choose()} className="min-h-12 rounded-xl bg-surface-2 px-4 font-semibold">{td.original}</button>}
      </div>
      <ul className="grid grid-cols-2 gap-2 pb-4 sm:grid-cols-3">
        {coverChoices(workouts).slice(0, 12).map((id) => (
          <li key={id}>
            <button onClick={() => choose({ exerciseId: id })} aria-pressed={!own?.crop && own?.exerciseId === id} className={`w-full overflow-hidden rounded-xl border-2 text-left ${!own?.crop && own?.exerciseId === id ? 'border-accent' : 'border-line'}`}>
              <img crossOrigin={crossOriginFor(illustrationOf(id))} src={illustrationOf(id)} alt="" loading="lazy" className="aspect-video w-full bg-white object-contain" />
              <span className="line-clamp-1 px-2 py-1.5 text-sm font-medium">{exMap?.get(id)?.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
