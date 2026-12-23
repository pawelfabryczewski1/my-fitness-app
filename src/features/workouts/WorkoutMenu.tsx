import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFolders, useJourneys } from '../../data/hooks';
import { circuitsRepo, foldersRepo, journeysRepo } from '../../data/repositories';
import { exportCircuitsFile } from '../../data/tableTransfer';
import type { Circuit } from '../../domain/types';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { shareBlob } from '../../ui/shareFile';
import { useScheduleUI } from '../calendar/calendarUI';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';

/** Everything you can do with a workout from its card. The same menu on every screen. */
export function WorkoutMenu({ c, onClose }: { c: Circuit; onClose: () => void }) {
  const [step, setStep] = useState<'menu' | 'folder' | 'journey' | 'delete'>('menu');
  const navigate = useNavigate();
  const toast = useToast((s) => s.show);
  const openSchedule = useScheduleUI((s) => s.open);
  const name = c.name || t.builder.untitled;

  if (step === 'folder') return <FolderStep c={c} onClose={onClose} />;
  if (step === 'journey') return <JourneyStep c={c} onClose={onClose} />;
  if (step === 'delete') {
    return <ConfirmDialog title={t.workouts.deleteTitle(name)} body={t.workouts.deleteBody} confirmLabel={t.builder.remove} onCancel={onClose}
      onConfirm={async () => { onClose(); await circuitsRepo.remove(c.id); toast(t.ui.done.workoutDeleted(name), { action: { label: t.ui.undo, run: () => circuitsRepo.restore(c.id) } }); }} />;
  }
  const share = async () => {
    onClose();
    try {
      const file = await exportCircuitsFile('json', [c.id], c.name);
      await shareBlob(file.blob, file.name);
    } catch { toast(t.workouts.shareFailed, { tone: 'error' }); }
  };
  return (
    <Sheet title={name} onClose={onClose}>
      <SheetButton onClick={() => { onClose(); navigate(`/circuits/${c.id}`); }}>{t.workouts.edit}</SheetButton>
      <SheetButton onClick={async () => { onClose(); const copy = await circuitsRepo.duplicate(c.id); if (copy) toast(t.workouts.duplicated(copy.name)); }}>{t.workouts.duplicate}</SheetButton>
      <SheetButton onClick={() => setStep('folder')}>{t.workouts.addToFolder}</SheetButton>
      <SheetButton onClick={() => setStep('journey')}>{t.journeys.addToJourney}</SheetButton>
      {!c.isDraft && <SheetButton onClick={() => { onClose(); openSchedule({ workoutId: c.id }); }}>{t.calendar.addToCalendar}</SheetButton>}
      {!c.isDraft && <SheetButton onClick={share}>{t.workouts.share}</SheetButton>}
      <SheetButton danger onClick={() => setStep('delete')}>{t.builder.delete}</SheetButton>
    </Sheet>
  );
}

function FolderStep({ c, onClose }: { c: Circuit; onClose: () => void }) {
  const folders = useFolders();
  const toast = useToast((s) => s.show);
  const [name, setName] = useState('');
  const current = folders?.find((f) => f.id === c.folderId);
  const move = async (folder?: { id: string; name: string }) => {
    onClose();
    if (folder?.id === current?.id) return;
    await circuitsRepo.save({ ...c, folderId: folder?.id });
    toast(folder ? t.workouts.movedTo(c.name, folder.name) : t.workouts.removedFromFolder(c.name));
  };
  return (
    <Sheet title={`${t.workouts.addToFolder}: ${c.name}`} onClose={onClose}>
      {(folders ?? []).map((f) => <SheetButton key={f.id} onClick={() => move(f)}><span className={current?.id === f.id ? 'font-bold text-accent' : ''}>{current?.id === f.id && <span aria-hidden>✓ </span>}{f.name}</span></SheetButton>)}
      {current && <SheetButton onClick={() => move()}>{t.workouts.takeOut(current.name)}</SheetButton>}
      <form className="flex gap-2 pb-4" onSubmit={async (e) => { e.preventDefault(); const f = await foldersRepo.add(name); if (f) await move(f); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.workouts.newFolderName} aria-label={t.workouts.newFolderName} className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3" />
        <button disabled={!name.trim()} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-on-accent disabled:opacity-40">{t.settings.add}</button>
      </form>
    </Sheet>
  );
}

export function JourneyStep({ c, onClose }: { c: Circuit; onClose: () => void }) {
  // By name: the usual order (last changed first) would move a row the moment you tick it.
  const journeys = (useJourneys() ?? []).filter((j) => j.status !== 'archived' && !j.defId).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Sheet title={`${t.journeys.addToJourney}: ${c.name}`} onClose={onClose}>
      <p className="mb-3 text-muted">{journeys.length ? t.journeys.addToJourneyHint : t.journeys.noJourneysYet}</p>
      <ul className="mb-4 space-y-2">
        {journeys.map((j) => (
          <li key={j.id}>
            <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4">
              <input type="checkbox" className="size-6 accent-[var(--color-accent)]" checked={j.workoutIds.includes(c.id)} onChange={() => journeysRepo.toggleWorkout(j.id, c.id)} />
              <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-6" />
              <span className="min-w-0 flex-1 truncate text-[17px] font-medium">{j.name}</span>
            </label>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
