import { useEffect, useState } from 'react';
import { ulid } from 'ulid';
import { db } from '../../../data/db';
import { guidedRepo, type KnownResult } from '../../../data/guidedRepo';
import { newMediaAsset } from '../../../domain/exercise/custom';
import { evaluate, levelOf, outcomeOf, testStanding, type EngineWhy, type GuidedJourney, type Outcome } from '../../../domain/journey/engine/engine';
import type { Assessment, ResultSource, TestDef } from '../../../domain/journey/engine/types';
import type { WorkoutSession } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { Sheet } from '../../../ui/Sheet';
import { processMediaFile } from '../../media/processMediaFile';
import { activityDate } from '../JourneyCard';
import { Medal } from './Badge';
import { EvidenceView } from './Evidence';
import { formatTestValue } from './format';
import { GuidedTest } from './GuidedTest';
import { Confetti } from './JourneyDone';
import { whyText } from './words';

const g = t.guided;

/** Undefined while looking or when there is none. */
export function useKnownResult(j: GuidedJourney, test: TestDef | undefined): KnownResult | undefined {
  const [known, setKnown] = useState<KnownResult>();
  useEffect(() => {
    let on = true;
    setKnown(undefined);
    if (test) void guidedRepo.knownResult(j.id, test).then((k) => { if (on) setKnown(k); });
    return () => { on = false; };
  }, [j.id, test]);
  return known;
}

/** The next open target of a test. */
const targetOf = (j: GuidedJourney, sessions: WorkoutSession[], testId: string) =>
  evaluate(j, sessions).current?.milestones.filter((m) => m.status !== 'done').flatMap((m) => m.conditions).find((x) => !x.met && x.cond.type === 'test' && x.cond.testId === testId)?.need;

/** Take one test, or pick from several. Every result is kept. */
export function TestSheet({ j, sessions, workoutName, testIds, why = [], onClose }: { j: GuidedJourney; sessions: WorkoutSession[]; workoutName: (id: string) => string; testIds: string[]; why?: EngineWhy[]; onClose: () => void }) {
  const tests = j.run.def.tests.filter((x) => testIds.includes(x.id));
  const [picked, setPicked] = useState<string | undefined>(tests.length === 1 ? tests[0].id : undefined);
  const test = tests.find((x) => x.id === picked);
  if (test) return <TestForm key={test.id} j={j} sessions={sessions} workoutName={workoutName} test={test} why={why} onClose={onClose} onDone={() => (tests.length > 1 ? setPicked(undefined) : onClose())} />;
  return (
    <Sheet title={g.testsTitle} onClose={onClose}>
      {why.map((w) => <p key={w.kind} className="mb-2 text-muted">{whyText(w)}</p>)}
      <ul className="space-y-2 pb-4">
        {tests.map((x) => {
          const { latest } = testStanding(x, j.run.tests);
          return (
            <li key={x.id}>
              <button onClick={() => setPicked(x.id)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-2 text-left">
                <span className="min-w-0 flex-1"><span className="block font-semibold">{x.name}</span>{x.area && <span className="block text-sm text-muted">{g.areas[x.area]}</span>}</span>
                <span className={latest ? 'font-semibold text-done' : 'text-muted'}>{latest ? formatTestValue(x, latest.value) : g.addResult}</span>
                <span aria-hidden className="text-muted">›</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

function TestForm({ j, sessions, workoutName, test, why, onClose, onDone }: { j: GuidedJourney; sessions: WorkoutSession[]; workoutName: (id: string) => string; test: TestDef; why: EngineWhy[]; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [guide, setGuide] = useState(false);
  /** What the app's timer showed; changing the number makes it your own entry again. */
  const [measured, setMeasured] = useState<number>();
  const [proof, setProof] = useState<Blob>();
  const [proofFailed, setProofFailed] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const { latest } = testStanding(test, j.run.tests);
  const known = useKnownResult(j, test);
  const target = targetOf(j, sessions, test.id);
  const value = Number(text.trim().replace(',', '.'));
  // Only reaching in front of or past a line can be below zero.
  const valid = text.trim() !== '' && Number.isFinite(value) && (value >= 0 || test.kind === 'flexibility' || test.kind === 'angle');
  const save = async (v: number, more: { source: ResultSource; at?: number }) => {
    if (busy) return;
    setBusy(true);
    const now = Date.now();
    const asset = proof && newMediaAsset(proof, { type: 'own-upload' });
    if (asset) await db.media.add(asset);
    const result: Assessment = { id: ulid(), journeyId: j.id, testId: test.id, value: v, at: now, createdAt: now, updatedAt: now, ...more };
    const said = outcomeOf(j, sessions, result, now);
    await guidedRepo.recordAssessment(j.id, test.id, v, note, now, { id: result.id, at: result.at, source: more.source, ...(asset && { mediaId: asset.id }) });
    // The journey page itself celebrates the end.
    if (!said || said.finished) onClose(); else setOutcome(said);
  };
  const pickProof = async (f: File) => {
    setProofFailed(false);
    try { setProof((await processMediaFile(f, f.type.startsWith('video/') ? 'video' : 'illustration')).blob); } catch { setProofFailed(true); }
  };
  if (outcome) return <OutcomeSheet o={outcome} j={j} workoutName={(o) => workoutName(o.workout!.workoutId)} onClose={onDone} />;
  if (guide) return <GuidedTest test={test} onClose={() => setGuide(false)} onDone={(v) => { setGuide(false); if (v !== undefined) { setMeasured(v); setText(String(v)); setWrong(false); } }} />;
  const timed = measured !== undefined && value === measured;
  return (
    <Sheet title={test.name} onClose={onClose}>
      <form className="space-y-4 pb-4" onSubmit={(e) => { e.preventDefault(); if (test.kind === 'skill') return; if (valid) void save(value, { source: timed ? 'timer' : 'self' }); else setWrong(true); }}>
        {why.map((w) => <p key={w.kind} className="text-muted">{whyText(w)}</p>)}
        {known && !latest && <KnownResultBox test={test} known={known} busy={busy} onUse={() => void save(known.value, { source: known.source, at: known.at })} />}
        {test.how && <p className="whitespace-pre-line rounded-2xl bg-surface-2 p-3 text-[17px]">{test.how}</p>}
        <p className="text-sm text-muted">{g.safety}</p>
        {test.kind !== 'skill' && <button type="button" onClick={() => setGuide(true)} className="min-h-14 w-full rounded-2xl bg-surface-2 px-3 font-semibold">{test.kind === 'time' ? g.guide.openTimed : g.guide.open}</button>}
        {(latest || target !== undefined) && test.kind !== 'skill' && (
          <p className="flex flex-wrap gap-x-4 font-semibold">{target !== undefined && <span>{g.target}: {formatTestValue(test, target)}</span>}{latest && <span>{g.current}: {formatTestValue(test, latest.value)}{test.levels ? ` · ${t.difficulty[levelOf(test, latest.value)]}` : ''}</span>}</p>
        )}
        {test.kind !== 'skill' && (
          <label className="block"><span className="mb-1 block text-sm font-semibold text-muted">{g.result(test.unit)}</span>
            <input value={text} onChange={(e) => { setText(e.target.value); setWrong(false); }} inputMode={test.kind === 'flexibility' || test.kind === 'angle' ? 'text' : 'decimal'} autoComplete="off" aria-invalid={wrong}
              className="h-16 w-full rounded-2xl border border-line bg-bg px-4 text-3xl font-bold tabular-nums" />
            {timed && <span className="mt-1 block text-sm font-semibold text-done">{g.sources.timer}</span>}
            {wrong && <span role="alert" className="mt-1 block text-danger">{g.badNumber}</span>}
          </label>
        )}
        <label className="block"><span className="mb-1 block text-sm font-semibold text-muted">{g.note}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]" /></label>
        <div>
          {proof && <EvidenceView blob={proof} className="mb-2 max-h-48 w-full rounded-2xl bg-surface-2 object-contain" />}
          <div className="flex gap-2">
            <label className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl border border-line px-3 text-center font-semibold has-focus-visible:outline-2">{proof ? g.evidence.change : g.evidence.add}
              <input type="file" accept="image/*,video/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pickProof(f); }} /></label>
            {proof && <button type="button" onClick={() => setProof(undefined)} className="min-h-12 rounded-xl px-3 font-semibold text-danger">{g.remove}</button>}
          </div>
          <p className="mt-1 text-sm text-muted">{g.evidence.hint}</p>
          {proofFailed && <p role="alert" className="mt-1 text-danger">{g.evidence.failed}</p>}
        </div>
        {test.kind === 'skill' ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => void save(0, { source: 'self' })} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{g.skillNo}</button>
            <button type="button" disabled={busy} onClick={() => void save(1, { source: 'self' })} className="min-h-14 rounded-2xl bg-accent font-bold text-on-accent">{g.skillYes}</button>
          </div>
        ) : <button disabled={busy} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{g.save}</button>}
      </form>
    </Sheet>
  );
}

/** A result from another journey or a workout that can stand in for the first test. */
export function KnownResultBox({ test, known, busy, onUse }: { test: TestDef; known: KnownResult; busy?: boolean; onUse: () => void }) {
  return (
    <div className="rounded-2xl border-2 border-accent p-3">
      <p className="font-semibold">{g.known[known.from](formatTestValue(test, known.value), activityDate(known.at))}</p>
      <p className="text-sm text-muted">{g.known.hint}</p>
      <button type="button" disabled={busy} onClick={onUse} className="mt-2 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{g.known.use}</button>
    </div>
  );
}

const signed = (test: TestDef, n: number) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${formatTestValue(test, Math.abs(n))}`;

/** What the result means: reached or how far, compared with before, and what comes next. */
function OutcomeSheet({ o, j, workoutName, onClose }: { o: Outcome; j: GuidedJourney; workoutName: (o: Outcome) => string; onClose: () => void }) {
  const { test } = o;
  const skill = test.kind === 'skill';
  // Fewer seconds or centimetres are the better result here, so the words say it, not the sign.
  const diff = (n: number) => (test.lowerIsBetter ? (n === 0 ? g.outcome.same : g.outcome[n > 0 ? 'better' : 'worse'](formatTestValue(test, Math.abs(n)))) : signed(test, n));
  return (
    <Sheet title={test.name} onClose={onClose} footer={<button onClick={onClose} className="mb-3 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{g.outcome.ok}</button>}>
      <div role="status" className="space-y-4 pb-4 text-center">
        {o.reached.length > 0 && <Confetti />}
        <p className="text-5xl font-black tabular-nums">{formatTestValue(test, o.value)}</p>
        {o.reached.length > 0 ? (
          <div><Medal j={j.run.def} className="mx-auto size-20" /><h3 className="mt-1 text-xl font-bold text-done">{g.outcome.reached(o.reached.length)}</h3><p className="font-semibold">{o.reached.map((m) => m.name).join(', ')}</p></div>
        ) : o.record && <h3 className="text-xl font-bold text-done">{g.outcome.record}</h3>}
        {!skill && o.sinceStart !== undefined && (
          <dl className="grid grid-cols-2 gap-2">
            {([[g.outcome.sinceLast, o.sinceLast!], [g.outcome.sinceStart, o.sinceStart]] as const).map(([k, v]) => <div key={k} className="rounded-2xl bg-surface-2 p-3"><dt className="text-sm text-muted">{k}</dt><dd className={`text-xl font-black tabular-nums ${v > 0 ? 'text-done' : ''}`}>{diff(v)}</dd></div>)}
          </dl>
        )}
        {!skill && o.sinceStart === undefined && <p>{g.outcome.start}</p>}
        <div className="rounded-2xl bg-surface-2 p-3 text-left">
          {o.next && <p><span className="text-muted">{g.target}: </span><strong>{o.next.name}</strong>{o.target && !skill && <span className="text-muted"> · {g.toGo}: {formatTestValue(test, o.target.gap)}</span>}</p>}
          {o.stalled && <p className="mt-1">{g.outcome.stalled}</p>}
          {o.workout && <p className="mt-1"><span className="text-muted">{g.outcome.train}: </span><strong>{workoutName(o)}</strong></p>}
        </div>
      </div>
    </Sheet>
  );
}
