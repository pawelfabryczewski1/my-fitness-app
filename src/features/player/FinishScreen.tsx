import { useState } from 'react';
import { formatClock } from './RingClock';
import { t } from '../../i18n/en';

interface Props {
  endedEarly: boolean;
  activeMs: number;
  completed: number;
  skipped: number;
  rounds: number;
  /** Journey milestones this workout reaches. */
  reached?: { names: string[]; progress: string };
  onSave: (rpe: number | undefined, notes: string) => void;
  onDiscard: () => void;
}

export function FinishScreen({ endedEarly, activeMs, completed, skipped, rounds, reached, onSave, onDiscard }: Props) {
  const [rpe, setRpe] = useState<number | undefined>();
  const [notes, setNotes] = useState('');
  const stat = (label: string, value: string) => (
    <div className="rounded-2xl bg-surface p-3 text-center">
      <div className="text-3xl font-black tabular-nums">{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
  return (
    <div className="pt-safe pb-safe flex h-full flex-col overflow-y-auto px-4">
      <h1 className={`mt-4 text-4xl font-black ${endedEarly ? '' : 'text-done'}`}>{endedEarly ? t.finish.endedEarly : t.finish.title}</h1>
      {reached && reached.names.length > 0 && (
        <div role="status" className="mt-4 rounded-2xl border-2 border-done bg-surface p-4">
          <p className="font-bold text-done"><span aria-hidden>🏅 </span>{t.journeys.milestones.new}</p>
          {reached.names.map((n) => <p key={n} className="text-xl font-black">{n}</p>)}
          <p className="mt-1 text-[15px] text-muted">{reached.progress}</p>
        </div>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3">
        {stat(t.finish.time, formatClock(activeMs).includes(':') ? formatClock(activeMs) : `0:${formatClock(activeMs).padStart(2, '0')}`)}
        {stat(t.finish.rounds, String(rounds))}
        {stat(t.finish.completed, String(completed))}
        {stat(t.finish.skipped, String(skipped))}
      </div>
      <h2 className="mt-6 mb-2 font-semibold">{t.finish.rpe}</h2>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => setRpe(rpe === n ? undefined : n)} aria-pressed={rpe === n}
            className={`min-h-14 rounded-xl text-xl font-bold ${rpe === n ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{n}</button>
        ))}
      </div>
      <h2 className="mt-6 mb-2 font-semibold">{t.finish.notes}</h2>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.finish.notesPlaceholder} rows={3}
        className="w-full rounded-2xl border border-line bg-surface p-3 text-[17px] placeholder:text-muted" />
      <div className="mt-auto space-y-2 pt-6">
        <button onClick={() => onSave(rpe, notes)} className="min-h-16 w-full rounded-3xl bg-done text-2xl font-black text-on-done">{t.finish.save}</button>
        <button onClick={onDiscard} className="min-h-12 w-full text-muted">{t.finish.discard}</button>
      </div>
    </div>
  );
}
