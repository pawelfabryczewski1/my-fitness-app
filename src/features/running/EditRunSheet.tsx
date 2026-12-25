import { useState } from 'react';
import { withRun } from '../../domain/running/runs';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';
import { RunFields, type RunEntry } from './parts';

/** Change the distance or time of a saved run. */
export function EditRunSheet({ s, index, onSave, onClose }: { s: WorkoutSession; index: number; onSave: (patch: ReturnType<typeof withRun>) => Promise<void>; onClose: () => void }) {
  const [entry, setEntry] = useState<RunEntry>();
  const [failed, setFailed] = useState(false);
  const save = async () => {
    if (!entry || entry.invalid) return;
    try { await onSave(withRun(s, index, entry.distanceM, entry.ms)); onClose(); } catch { setFailed(true); }
  };
  return (
    <Sheet title={t.running.editTitle} onClose={onClose} footer={<>
      {failed && <p role="alert" className="mb-2 font-semibold text-danger">{t.running.saving}</p>}
      <button onClick={() => void save()} disabled={!entry || entry.invalid} className="mb-3 min-h-14 w-full rounded-2xl bg-accent px-4 text-lg font-bold text-on-accent disabled:opacity-40">{t.running.saveEdit}</button>
    </>}>
      <div className="pb-4"><RunFields distanceM={s.sets[index].distanceM} ms={s.sets[index].actualDurationMs ?? 0} onChange={setEntry} /></div>
    </Sheet>
  );
}
