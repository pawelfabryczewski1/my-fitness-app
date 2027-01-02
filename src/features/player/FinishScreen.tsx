import { useRef, useState, type ReactNode } from 'react';
import { formatClock } from './RingClock';
import { useFlushOnLeave } from '../../ui/useFlushOnLeave';
import { formatBest, formatGain, type ExerciseHistory } from '../../domain/history/records';
import { EffortPicker } from '../planner/Effort';
import { plannerV2On } from '../planner/flag';
import { t } from '../../i18n/en';

interface Props {
  /** Enough was done for it to count as the whole workout. */
  complete: boolean;
  activeMs: number;
  exercises: { done: number; skipped: number };
  sets: { done: number; total: number };
  rounds: number;
  records: ExerciseHistory[];
  exerciseName: (id: string) => string;
  /** The journey it was started from. */
  journey?: { name: string; before: number; progress: string; milestones: string[]; /** This workout was the last one: the end of the journey. */ finale?: ReactNode };
  /** What it adds to challenges and quests. */
  quests?: ReactNode;
  /** Asks for the distance of each Free Run in it. */
  runs?: ReactNode;
  /** The kg of exercises with a weight. */
  weights?: ReactNode;
  /** In History; happens by itself. */
  saved: boolean;
  failed: boolean;
  rpe?: number;
  /** Planned against reported, once both are known. */
  planned?: ReactNode;
  onRpe: (rpe: number | undefined) => void;
  notes: string;
  onNotes: (notes: string) => void;
  /** Tries again after a failed save. */
  onSave: () => void;
  onDelete: () => void;
  onRepeat: () => void;
  onHome: () => void;
  /** The screen it was started from, when that is not a home screen. */
  origin?: { label: string; open: () => void };
}

const clockText = (ms: number) => (formatClock(ms).includes(':') ? formatClock(ms) : `0:${formatClock(ms).padStart(2, '0')}`);

export function FinishScreen({ complete, activeMs, exercises, sets, rounds, records, exerciseName, journey, quests, runs, weights, saved, failed, rpe, planned, onRpe, notes, onNotes, onSave, onDelete, onRepeat, onHome, origin }: Props) {
  // Notes are kept shortly after the last key, and at once when you leave.
  const [text, setText] = useState(notes);
  const pending = useRef<string | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const flush = () => { window.clearTimeout(timer.current); if (pending.current !== undefined) onNotes(pending.current); pending.current = undefined; };
  useFlushOnLeave(flush);
  const write = (v: string) => { setText(v); pending.current = v; window.clearTimeout(timer.current); timer.current = window.setTimeout(flush, 400); };
  const nothing = sets.done === 0;
  const stat = (label: string, value: string) => (
    <div className="rounded-2xl bg-surface p-3 text-center">
      <div className="text-3xl font-black tabular-nums">{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
  const again = <button onClick={onRepeat} className="min-h-14 flex-1 rounded-2xl bg-surface-2 px-3 text-[17px] font-semibold">↻ {t.finish.again}</button>;
  return (
    <div className="px-safe flex h-full flex-col">
      <div className="pt-safe min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className={`mt-4 text-4xl font-black ${complete ? 'text-done' : ''}`}>{complete ? t.finish.title : t.finish.endedEarly}</h1>
          {saved && journey?.finale && <div className="mt-4">{journey.finale}</div>}
          {saved && <p role="status" className="mt-2 text-lg font-semibold text-done">✓ {t.finish.savedTitle}</p>}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stat(t.finish.time, clockText(activeMs))}
            {stat(t.finish.rounds, String(rounds))}
            {stat(t.finish.completed, String(exercises.done))}
            {stat(t.finish.skipped, String(exercises.skipped))}
          </div>
          <p className="mt-2 text-center text-[15px] text-muted">{t.finish.sets(sets.done, sets.total)}</p>
          {journey && !nothing && !(saved && journey.finale) && (
            <section className={`mt-4 rounded-2xl bg-surface p-4 ${journey.milestones.length ? 'border-2 border-done' : ''}`}>
              {journey.milestones.length > 0 && (
                <div role="status" className="mb-3">
                  <p className="font-bold text-done"><span aria-hidden>🏅 </span>{t.journeys.milestones.new}</p>
                  {journey.milestones.map((n) => <p key={n} className="text-xl font-black">{n}</p>)}
                </div>
              )}
              <h2 className="text-sm font-semibold text-muted">{saved && complete ? t.finish.journeySaved : t.finish.journey}</h2>
              <p className="font-semibold">{journey.name}</p>
              {journey.finale && <p className="mt-1 font-semibold text-done">{t.guided.done.saveFirst}</p>}
              <p className="text-[15px] text-muted">{complete ? t.finish.journeyChange(journey.before, journey.progress) : t.finish.journeyHalf}</p>
            </section>
          )}
          {runs}
          {quests}
          {records.length > 0 && (
            <section className="mt-4 rounded-2xl bg-surface p-4">
              <h2 className="font-bold text-done"><span aria-hidden>🏆 </span>{t.finish.records(records.length)}</h2>
              <ul className="mt-1 divide-y divide-line">
                {records.map((h) => (
                  <li key={h.exerciseId} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{exerciseName(h.exerciseId)}</span>
                      <span className="block text-sm text-muted">{t.finish.recordBefore(formatBest(h.kind, h.previous!))}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-bold tabular-nums">{formatBest(h.kind, h.record)}</span>
                      <span className="block text-sm font-semibold text-done tabular-nums">{formatGain(h)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {nothing && <p className="mt-4 rounded-2xl bg-surface p-4 text-[17px]">{t.finish.nothing}</p>}
          {!nothing && (
            <>
              {weights}
              <h2 className="mt-6 mb-2 font-semibold">{plannerV2On() ? t.planner.v2.rate.question : t.finish.rpe}</h2>
              {plannerV2On() ? <><EffortPicker label={t.planner.v2.rate.question} value={rpe} onChange={onRpe} />{planned}{rpe === undefined && <p className="text-sm text-muted">{t.planner.v2.rate.later}</p>}</> : <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <button key={n} onClick={() => onRpe(rpe === n ? undefined : n)} aria-pressed={rpe === n}
                    className={`min-h-14 rounded-xl text-xl font-bold ${rpe === n ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{n}</button>
                ))}
              </div>}
              <h2 className="mt-6 mb-2 font-semibold">{t.finish.notes}</h2>
              <textarea data-private value={text} onChange={(e) => write(e.target.value)} onBlur={flush} placeholder={t.finish.notesPlaceholder} aria-label={t.finish.notes} rows={3}
                className="w-full rounded-2xl border border-line bg-surface p-3 text-[17px] placeholder:text-muted" />
            </>
          )}
        </div>
      </div>
      <div className="pb-safe border-t border-line px-4 pt-3">
        <div className="mx-auto w-full max-w-2xl space-y-2">
          {failed && <p role="alert" className="font-semibold text-danger">{t.finish.saveFailed}</p>}
          {saved || nothing ? (
            <>
              <button onClick={onHome} className="min-h-16 w-full rounded-3xl bg-accent text-2xl font-black text-on-accent">{t.finish.home}</button>
              <div className="flex gap-2">
                {again}
                {origin && <button onClick={origin.open} className="min-h-14 flex-1 rounded-2xl bg-surface-2 px-3 text-[17px] font-semibold">{origin.label}</button>}
              </div>
              {!nothing && <button onClick={onDelete} className="min-h-12 w-full text-muted">{t.finish.delete}</button>}
            </>
          ) : (
            <button onClick={onSave} disabled={!failed} className="min-h-16 w-full rounded-3xl bg-done text-2xl font-black text-on-done disabled:opacity-60">{failed ? t.finish.save : t.finish.saving}</button>
          )}
        </div>
      </div>
    </div>
  );
}
