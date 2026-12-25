import { useState } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../../i18n/en';
import { ConfirmDialog } from '../../ui/Sheet';
import type { CalendarData } from '../calendar/calendarUI';
import { RunCard } from '../running/RunCard';
import { useUnsaved } from './useUnsaved';

/** The workout that was not saved yet, if there is one: continue it, or open its summary when it was finished. */
export function ContinueCard({ data }: { data: CalendarData }) {
  const { unsaved, drop } = useUnsaved(data);
  const [confirm, setConfirm] = useState(false);
  if (!unsaved) return <RunCard />;
  const { c, finished, to } = unsaved;
  return (
    <>
    <RunCard className="mb-3" />
    <section className="rounded-3xl border-2 border-accent bg-surface p-4">
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 text-sm font-bold uppercase tracking-wide text-accent">{finished ? t.today.finishedTitle : t.today.continueTitle}</h2>
        <button onClick={() => setConfirm(true)} aria-label={t.today.drop} className="-mt-3 -mr-3 size-12 shrink-0 text-lg text-muted">✕</button>
      </div>
      <p className="truncate text-xl font-bold">{c.name}</p>
      <p className="text-[15px] text-muted">{finished ? t.today.finishedHint : t.today.continueHint}</p>
      <Link to={to} className="mt-3 flex min-h-14 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-on-accent">{finished ? t.today.finishedOpen : `▶ ${t.today.continue}`}</Link>
      {confirm && <DropDialog onClose={() => setConfirm(false)} onDrop={drop} />}
    </section>
    </>
  );
}

/** Asks before the unsaved workout is thrown away. */
export const DropDialog = ({ onClose, onDrop }: { onClose: () => void; onDrop: () => void }) => (
  <ConfirmDialog title={t.finish.discardConfirm} body={t.today.dropBody} confirmLabel={t.finish.discard} onCancel={onClose} onConfirm={() => { onDrop(); onClose(); }} />
);
