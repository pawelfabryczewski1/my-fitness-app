import { useEffect, useRef, useState } from 'react';
import { journeysRepo } from '../../data/repositories';
import { scheduleRepo } from '../../data/scheduleRepo';
import type { Journey } from '../../domain/types';
import { toast } from '../../state/toastStore';
import { AlertBox } from '../../ui/Sheet';
import { t } from '../../i18n/en';

const te = t.journeys.end;

/** Completes or archives a journey. Workouts still on the calendar for it: asks whether they go too. Nothing planned: no question. */
export function EndJourney({ j, status, message, onDone }: { j: Pick<Journey, 'id' | 'status'>; status: 'completed' | 'archived'; message: string; onDone: () => void }) {
  const [open, setOpen] = useState<number>();
  const started = useRef(false);
  const end = async (remove: boolean) => {
    const at = Date.now();
    const before = j.status;
    await journeysRepo.setStatus(j.id, status);
    if (remove) await scheduleRepo.removeOpen((e) => e.journeyId === j.id, at);
    onDone();
    toast(message, remove ? { action: { label: t.ui.undo, run: async () => { await scheduleRepo.restoreOpen((e) => e.journeyId === j.id, at); await journeysRepo.setStatus(j.id, before); } } } : undefined);
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void scheduleRepo.countOpen(j.id).then((n) => (n ? setOpen(n) : end(false)));
  });
  if (!open) return null;
  return (
    <AlertBox title={te.title(open)} body={te.body} onCancel={onDone}>
      <div className="mt-5 grid gap-3">
        <button data-autofocus onClick={() => void end(true)} className="min-h-14 rounded-2xl bg-accent px-3 font-semibold text-on-accent">{te.remove}</button>
        <button onClick={() => void end(false)} className="min-h-14 rounded-2xl bg-surface-2 px-3 font-semibold">{te.keep}</button>
        <button onClick={onDone} className="min-h-12 text-muted">{t.ui.cancel}</button>
      </div>
    </AlertBox>
  );
}
