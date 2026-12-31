import { useEffect, useState } from 'react';
import { usePc } from '../../app/pc';
import { useShortcuts } from '../../ui/shortcuts';
import { useNavigate } from 'react-router-dom';
import { needsDoctor } from '../../domain/coach/safety';
import { SafetyCard } from '../coach/SafetyCard';
import { useExercise, useSessions, useSettings } from '../../data/hooks';
import { sessionsRepo } from '../../data/repositories';
import { FREE_RUN_ID, formatTime } from '../../domain/running/pace';
import { newRunRecords, runSession, runsIn } from '../../domain/running/runs';
import { begin, elapsed, finish, pause, readRun, resume, writeRun, type Stopwatch } from '../../domain/running/stopwatch';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { Loading } from '../../ui/Loading';
import { ConfirmDialog } from '../../ui/Sheet';
import { SessionQuests } from '../challenges/SessionQuests';
import { ExerciseVisual } from '../media/ExerciseVisual';
import { Averages, RunFields, runLine, type RunEntry } from './parts';

const tr = t.running;
const big = 'min-h-20 w-full rounded-3xl text-2xl font-black sideways:min-h-16';
const plain = 'min-h-14 w-full rounded-2xl bg-surface-2 px-3 text-[17px] font-semibold';

/** Free Run: a stopwatch, then the distance, then saved to History. */
export function FreeRunPage() {
  const navigate = useNavigate();
  const ex = useExercise(FREE_RUN_ID);
  const sessions = useSessions();
  const [run, setRun] = useState<Stopwatch | undefined>(readRun);
  const [now, setNow] = useState(() => Date.now());
  const [kept, setKept] = useState(true);
  const [saved, setSaved] = useState<WorkoutSession>();
  const profile = useSettings()?.coach;
  const doctor = needsDoctor(profile);
  const [asking, setAsking] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const ticking = run?.since !== undefined;

  const set = (next: Stopwatch | undefined) => { setKept(writeRun(next)); setRun(next); setNow(Date.now()); };
  // The time comes from the clock; this only redraws it.
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [ticking]);

  const pc = usePc();
  const start = () => (doctor ? setAsking(true) : set(begin(Date.now())));
  useShortcuts({ Space: () => (!run ? start() : set(ticking ? pause(run, Date.now()) : resume(run, Date.now()))) }, pc && !asking && !saved && !run?.finishedAt);

  if (ex === undefined || !sessions) return <Loading />;
  const back = () => (history.length > 1 ? navigate(-1) : navigate(`/library/${FREE_RUN_ID}`));
  const discard = discarding && <ConfirmDialog title={tr.discardTitle} body={tr.discardBody} confirmLabel={tr.discard} onCancel={() => setDiscarding(false)} onConfirm={() => { set(undefined); setDiscarding(false); }} />;

  if (saved) return <SavedRun s={saved} sessions={sessions} onDone={() => navigate('/')} onOpen={() => navigate(`/history/${saved.id}`, { replace: true })} />;
  if (run?.finishedAt) return (
    <>
      <FinishRun key={run.finishedAt} run={run} onDraft={(e) => writeRun({ ...run, km: e.km, editedMs: e.ms })} onContinue={() => set(resume(run, Date.now()))} onDiscard={() => setDiscarding(true)}
        onSave={async (e) => {
          const s = runSession({ startedAt: run.startedAt, endedAt: run.finishedAt!, ms: e.ms, distanceM: e.distanceM, now: Date.now() });
          await sessionsRepo.save(s);
          setSaved(s);
          set(undefined);
        }} />
      {discard}
    </>
  );

  const time = run ? elapsed(run, now) : 0;
  const text = formatTime(Math.floor(time / 1000));
  return (
    <div className="px-safe flex h-full flex-col">
      <header className="pt-safe flex shrink-0 items-center px-2">
        <button onClick={back} className="min-h-12 min-w-12 px-3 text-lg text-accent">‹ {tr.back}</button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pc:mx-auto pc:grid pc:w-full pc:max-w-[1500px] pc:grid-cols-2 pc:items-center pc:gap-10 sideways:grid sideways:grid-cols-2 sideways:items-center sideways:gap-6">
        {ex && <ExerciseVisual exercise={ex} paused={!!run && !ticking} className="mx-auto aspect-[var(--media-ratio,16/9)] max-h-[34dvh] w-full max-w-xl shrink-0 rounded-2xl bg-white pc:max-h-[60dvh] pc:max-w-none sideways:max-h-[60dvh]" />}
        <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
          <h1 className="text-2xl font-black">{tr.title}</h1>
          {run && <p className={`mt-1 text-lg font-black tracking-wide ${ticking ? 'text-done' : 'text-ready'}`} role="status">{ticking ? tr.running : tr.paused}</p>}
          <p role="timer" className={`my-2 leading-none font-black tabular-nums ${text.length > 5 ? 'text-[clamp(52px,19vw,120px)] sideways:text-[clamp(48px,10vw,110px)]' : 'text-[clamp(72px,26vw,160px)] sideways:text-[clamp(64px,14vw,140px)]'}`}>{text}</p>
          <p className="max-w-sm text-[15px] text-muted">{run ? tr.locked : tr.intro}</p>
          {!run && doctor && <SafetyCard className="mt-3 max-w-md text-left" />}
          {!run && <p className="mt-2 max-w-sm text-sm text-muted">{tr.noGps}</p>}
          {!kept && <p role="alert" className="mt-2 max-w-sm font-semibold text-danger">{tr.notKept}</p>}
        </div>
      </div>
      <div className="pb-safe shrink-0 border-t border-line px-4 pt-3">
        <div className="mx-auto w-full max-w-2xl">
          {!run ? <button onClick={start} className={`${big} bg-done text-on-done`}>▶ {tr.startShort}</button> : (
            <>
              <div className="grid grid-cols-2 gap-3">
                {ticking ? <button onClick={() => set(pause(run, Date.now()))} className={`${big} bg-surface-2`}>❚❚ {tr.pauseRun}</button>
                  : <button onClick={() => set(resume(run, Date.now()))} className={`${big} bg-done text-on-done`}>▶ {tr.resumeRun}</button>}
                <button onClick={() => set(finish(run, Date.now()))} className={`${big} bg-accent text-on-accent`}>{tr.finish}</button>
              </div>
              {!ticking && <button onClick={() => setDiscarding(true)} className="mt-1 min-h-12 w-full text-muted">{tr.discard}</button>}
            </>
          )}
        </div>
      </div>
      {discard}
      {asking && <ConfirmDialog title={t.coach.doctor.askTitle} body={t.coach.doctor.askBody} confirmLabel={t.coach.doctor.cleared} onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); set(begin(Date.now())); }} />}
    </div>
  );
}

function FinishRun({ run, onDraft, onSave, onContinue, onDiscard }: { run: Stopwatch; onDraft: (e: RunEntry) => void; onSave: (e: RunEntry) => Promise<void>; onContinue: () => void; onDiscard: () => void }) {
  const [entry, setEntry] = useState<RunEntry>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = async () => {
    if (busy || !entry || entry.invalid) return;
    setBusy(true);
    setFailed(false);
    try { await onSave(entry); } catch { setFailed(true); setBusy(false); }
  };
  return (
    <form className="px-safe flex h-full flex-col" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <div className="pt-safe min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div className="mx-auto w-full max-w-md">
          <h1 className="mt-4 mb-4 text-3xl font-black">{tr.finishTitle}</h1>
          <RunFields km={run.km} ms={run.editedMs ?? run.bankedMs} onChange={(e) => { setEntry(e); onDraft(e); }} />
          <button type="button" onClick={onContinue} className={`${plain} mt-5`}>{tr.keepRunning}</button>
        </div>
      </div>
      <div className="pb-safe shrink-0 border-t border-line px-4 pt-3">
        <div className="mx-auto w-full max-w-md">
          {failed && <p role="alert" className="mb-2 font-semibold text-danger">{tr.saving}</p>}
          <button type="submit" disabled={busy || !entry || entry.invalid} className="min-h-16 w-full rounded-3xl bg-done px-3 text-xl font-black text-on-done disabled:opacity-40">{entry && !entry.invalid && !entry.distanceM ? tr.saveNoDistance : tr.save}</button>
          <button type="button" onClick={onDiscard} disabled={busy} className="min-h-12 w-full text-muted">{tr.discard}</button>
        </div>
      </div>
    </form>
  );
}

function SavedRun({ s, sessions, onDone, onOpen }: { s: WorkoutSession; sessions: WorkoutSession[]; onDone: () => void; onOpen: () => void }) {
  const [r] = runsIn(s);
  const best = newRunRecords(sessions, s);
  return (
    <div className="px-safe flex h-full flex-col">
      <div className="pt-safe min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div className="mx-auto w-full max-w-md">
          <h1 role="status" className="mt-4 text-3xl font-black text-done">✓ {tr.saved}</h1>
          <p className="mt-2 mb-4 text-lg font-semibold tabular-nums">{runLine(s.sets[0].distanceM, s.activeDurationMs)}</p>
          {r && <Averages kmh={r.kmh} paceSec={r.paceSec} />}
          {(best.longest || best.pace) && (
            <ul className="mt-3 rounded-2xl bg-surface p-4 font-bold text-done">
              {best.longest && <li><span aria-hidden>🏆 </span>{tr.newLongest}</li>}
              {best.pace && <li><span aria-hidden>🏆 </span>{tr.newPace}</li>}
            </ul>
          )}
          <SessionQuests s={s} saved />
        </div>
      </div>
      <div className="pb-safe shrink-0 border-t border-line px-4 pt-3">
        <div className="mx-auto w-full max-w-md space-y-2 pb-1">
          <button onClick={onDone} className="min-h-16 w-full rounded-3xl bg-accent text-xl font-black text-on-accent">{tr.done}</button>
          <button onClick={onOpen} className={plain}>{tr.open}</button>
        </div>
      </div>
    </div>
  );
}
