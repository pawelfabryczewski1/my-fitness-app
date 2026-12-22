import { useState } from 'react';
import { guidedRepo } from '../../../data/guidedRepo';
import { levelOf, testStanding, type EngineState, type GuidedJourney } from '../../../domain/journey/engine/engine';
import type { Assessment, TestDef } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { ConfirmDialog } from '../../../ui/Sheet';
import { ProgressChart } from '../../history/ProgressChart';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { activityDate } from '../JourneyCard';
import { EvidenceSheet } from './Evidence';
import { formatTestValue } from './format';

const g = t.guided;
const Value = ({ label, children }: { label: string; children: string }) => <div className="min-w-0 rounded-xl bg-surface-2 p-2"><dt className="text-[13px] text-muted">{label}</dt><dd className="font-bold leading-tight tabular-nums">{children}</dd></div>;

/** Start, latest, best, the next target and every result of one test. */
function TestCard({ j, test, state, canAdd, onAdd }: { j: GuidedJourney; test: TestDef; state: EngineState; canAdd: boolean; onAdd: () => void }) {
  const [remove, setRemove] = useState<Assessment>();
  const [proof, setProof] = useState<string>();
  const { results, baseline, latest, best } = testStanding(test, j.run.tests);
  // The first target of this test that is still open, from the engine's own answer.
  const target = state.challenges.flatMap((c) => [...c.milestones.filter((m) => m.status !== 'done').flatMap((m) => m.conditions), ...(c.status === 'done' ? [] : c.goals)])
    .find((x) => !x.met && x.cond.type === 'test' && x.cond.testId === test.id);
  // Personal records at the time they were set; the first result is only the start.
  const records = new Set(results.filter((r, i) => i > 0 && results.slice(0, i).every((x) => (test.lowerIsBetter ? r.value < x.value : r.value > x.value))).map((r) => r.id));
  const gap = target && best ? Math.abs(target.need - best.value) : undefined;
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <h3 className="min-w-0 flex-1 text-[17px] font-bold leading-tight">{test.name}<span className="mt-0.5 block text-sm font-normal text-muted">{test.area && g.areas[test.area]}{latest && test.levels && <> · <LevelBadge level={levelOf(test, latest.value)} /></>}</span></h3>
        {canAdd && <button onClick={onAdd} className="min-h-12 shrink-0 rounded-xl bg-surface-2 px-3 font-semibold" aria-label={`${g.addResult}: ${test.name}`}>{g.addResult}</button>}
      </div>
      {!latest ? <p className="text-muted">{g.noResult}{target && test.kind !== 'skill' ? ` · ${g.target}: ${formatTestValue(test, target.need)}` : ''}</p> : (
        <>
          <dl className="grid grid-cols-3 gap-2">
            <Value label={g.baseline}>{formatTestValue(test, baseline!.value)}</Value>
            <Value label={g.current}>{formatTestValue(test, latest.value)}</Value>
            <Value label={g.best}>{formatTestValue(test, best!.value)}</Value>
          </dl>
          {target && test.kind !== 'skill' && (
            <div>
              <p className="flex justify-between gap-3 text-[15px]"><span>{g.target}: <strong>{formatTestValue(test, target.need)}</strong></span><span className="text-muted">{g.toGo}: {formatTestValue(test, gap!)}</span></p>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={`${test.name}: ${g.target}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(target.part * 100)}><div className="h-full rounded-full bg-accent" style={{ width: `${target.part * 100}%` }} /></div>
            </div>
          )}
          {results.length > 1 && test.kind !== 'skill' && <ProgressChart name={test.name} format={(v) => formatTestValue(test, v)} h={{ kind: 'reps', points: results.map((r) => ({ sessionId: r.id, at: r.at, value: r.value })) }} />}
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{g.history} ({results.length})</summary>
            <ul className="divide-y divide-line">
              {[...results].reverse().map((r) => (
                <li key={r.id} className="flex min-h-12 items-center gap-2">
                  <span className="min-w-0 flex-1 py-1"><strong className="tabular-nums">{formatTestValue(test, r.value)}</strong> <span className="text-sm text-muted">{activityDate(r.at)}{r === baseline ? ` · ${g.baseline}` : ''}{r.note ? ` · ${r.note}` : ''}</span>{records.has(r.id) && <span className="text-sm font-semibold text-done"> · {g.record}</span>}<span className="block text-sm text-muted">{g.sources[r.source ?? 'self']}</span></span>
                  {r.mediaId && <button onClick={() => setProof(r.mediaId)} className="min-h-12 shrink-0 px-2 text-sm font-semibold text-accent">{g.evidence.show}</button>}
                  {canAdd && <button onClick={() => setRemove(r)} aria-label={`${g.remove}: ${formatTestValue(test, r.value)}, ${activityDate(r.at)}`} className="flex size-12 shrink-0 items-center justify-center text-xl text-danger">✕</button>}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      {proof && <EvidenceSheet mediaId={proof} onClose={() => setProof(undefined)} />}
      {remove && <ConfirmDialog title={g.removeResult} body={g.removeBody} confirmLabel={g.remove} onCancel={() => setRemove(undefined)} onConfirm={() => { void guidedRepo.removeAssessment(remove.id); setRemove(undefined); }} />}
    </div>
  );
}

export function TestsSection({ j, state, canAdd, onTest }: { j: GuidedJourney; state: EngineState; canAdd: boolean; onTest: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {state.areas.length > 0 && <p className="text-sm text-muted">{g.levelsNote}</p>}
      {j.run.def.tests.map((test) => <TestCard key={test.id} j={j} test={test} state={state} canAdd={canAdd} onAdd={() => onTest(test.id)} />)}
    </div>
  );
}
