import { useState } from 'react';
import type { SaveOptions } from '../../data/coachRepo';
import { COACH_FOLDER } from '../../data/coachRepo';
import { useFolders, useJourneys } from '../../data/hooks';
import { foldersRepo } from '../../data/repositories';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { Sheet } from '../../ui/Sheet';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';

const tc = t.coach;
const label = 'mb-1 block text-sm font-semibold text-muted';
const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]';

/** Name, folder and journeys for one workout, or folder and one journey for a whole week (`week`). */
export function SaveSheet({ title, name: startName, week, onSave, onClose }: {
  title: string; name?: string; week?: string; onClose: () => void; onSave: (o: SaveOptions, schedule: boolean) => Promise<void>;
}) {
  const folders = useFolders() ?? [];
  const journeys = (useJourneys() ?? []).filter((j) => !j.defId && (j.status === 'active' || j.status === 'paused')).sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || a.name.localeCompare(b.name));
  const [name, setName] = useState(startName ?? '');
  // Missing = the Coach folder, which is made when it is first needed.
  const [folderId, setFolderId] = useState<string | null>();
  const [journeyIds, setJourneyIds] = useState<string[]>([]);
  const [adding, setAdding] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const own = folders.filter((f) => f.name !== COACH_FOLDER);
  const save = async (schedule: boolean) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try { await onSave({ name, folderId, journeyIds }, schedule); } catch { setFailed(true); setBusy(false); }
  };
  const main = 'min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40';

  return (
    <Sheet title={title} onClose={onClose} footer={
      <div className="grid gap-2 pb-2">
        {failed && <p role="alert" className="text-danger">{tc.saveFailed}</p>}
        {week ? <button disabled={busy} onClick={() => save(true)} className={main}>{week}</button> : (
          <>
            <button disabled={busy || !name.trim()} onClick={() => save(false)} className={main}>{tc.save}</button>
            <button disabled={busy || !name.trim()} onClick={() => save(true)} className="min-h-12 w-full rounded-2xl bg-surface-2 font-semibold disabled:opacity-40">{tc.saveSchedule}</button>
          </>
        )}
      </div>
    }>
      <div className="space-y-4 pb-4">
        {!week && <label className="block"><span className={label}>{tc.name}</span><input value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>}
        <div role="group" aria-label={tc.folder}>
          <span className={label}>{tc.folder}</span>
          <div className="flex flex-wrap gap-2">
            <Chip active={folderId === undefined} onClick={() => setFolderId(undefined)}>{tc.defaultFolder}</Chip>
            {own.map((f) => <Chip key={f.id} active={folderId === f.id} onClick={() => setFolderId(f.id)}>{f.name}</Chip>)}
            <Chip active={folderId === null} onClick={() => setFolderId(null)}>{tc.noFolder}</Chip>
            {adding === undefined && <Chip onClick={() => setAdding('')}>+ {tc.newFolder}</Chip>}
          </div>
          {adding !== undefined && (
            <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const f = await foldersRepo.add(adding); if (f) { setFolderId(f.id); setAdding(undefined); } }}>
              <input autoFocus value={adding} onChange={(e) => setAdding(e.target.value)} placeholder={t.workouts.newFolderName} aria-label={t.workouts.newFolderName} className={`${field} min-w-0 flex-1`} />
              <button disabled={!adding.trim()} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-on-accent disabled:opacity-40">{t.settings.add}</button>
            </form>
          )}
        </div>
        {journeys.length > 0 && (week ? (
          <label className="block">
            <span className={label}>{tc.journey}</span>
            <select value={journeyIds[0] ?? ''} onChange={(e) => setJourneyIds(e.target.value ? [e.target.value] : [])} className={field}>
              <option value="">{tc.noJourney}</option>
              {journeys.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
          </label>
        ) : (
          <fieldset className="min-w-0">
            <legend className={label}>{tc.journeys}</legend>
            <ul className="space-y-2">
              {journeys.map((j) => (
                <li key={j.id}>
                  <label className="flex min-h-12 items-center gap-3 rounded-xl bg-surface-2 px-3">
                    <input type="checkbox" className="size-6 shrink-0 accent-[var(--color-accent)]" checked={journeyIds.includes(j.id)} onChange={() => setJourneyIds((l) => (l.includes(j.id) ? l.filter((x) => x !== j.id) : [...l, j.id]))} />
                    <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-5" /><span className="min-w-0 flex-1 truncate font-medium">{j.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        {journeyIds.length > 0 && <p className="text-sm text-muted">{tc.journeysHint}</p>}
      </div>
    </Sheet>
  );
}
