import { useState } from 'react';
import { guidedRepo } from '../../../data/guidedRepo';
import { levelOf, testStanding, type EngineWhy, type GuidedJourney } from '../../../domain/journey/engine/engine';
import type { TestDef } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { Sheet } from '../../../ui/Sheet';
import { formatTestValue } from './format';
import { eventText, whyText } from './words';

const g = t.guided;

/** Take one test, or pick from several. Every result is kept. */
export function TestSheet({ j, testIds, why = [], onClose }: { j: GuidedJourney; testIds: string[]; why?: EngineWhy[]; onClose: () => void }) {
  const tests = j.run.def.tests.filter((x) => testIds.includes(x.id));
  const [picked, setPicked] = useState<string | undefined>(tests.length === 1 ? tests[0].id : undefined);
  const test = tests.find((x) => x.id === picked);
  if (test) return <TestForm key={test.id} j={j} test={test} why={why} onClose={onClose} onDone={() => (tests.length > 1 ? setPicked(undefined) : onClose())} />;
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

function TestForm({ j, test, why, onClose, onDone }: { j: GuidedJourney; test: TestDef; why: EngineWhy[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast((s) => s.show);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const { latest } = testStanding(test, j.run.tests);
  const value = Number(text.trim().replace(',', '.'));
  // Only reaching in front of or past a line can be below zero.
  const valid = text.trim() !== '' && Number.isFinite(value) && (value >= 0 || test.kind === 'flexibility' || test.kind === 'angle');
  const save = async (v: number) => {
    if (busy) return;
    setBusy(true);
    const events = await guidedRepo.recordAssessment(j.id, test.id, v, note);
    toast(events.length ? eventText(events.find((e) => e.kind === 'journey') ?? events.find((e) => e.kind === 'challenge') ?? events[events.length - 1]) : g.saved);
    onDone();
  };
  return (
    <Sheet title={test.name} onClose={onClose}>
      <form className="space-y-4 pb-4" onSubmit={(e) => { e.preventDefault(); if (test.kind === 'skill') return; if (valid) void save(value); else setWrong(true); }}>
        {why.map((w) => <p key={w.kind} className="text-muted">{whyText(w)}</p>)}
        {test.how && <p className="whitespace-pre-line rounded-2xl bg-surface-2 p-3 text-[17px]">{test.how}</p>}
        <p className="text-sm text-muted">{g.safety}</p>
        {latest && <p className="font-semibold">{g.current}: {formatTestValue(test, latest.value)}{test.levels ? ` · ${t.difficulty[levelOf(test, latest.value)]}` : ''}</p>}
        {test.kind !== 'skill' && (
          <label className="block"><span className="mb-1 block text-sm font-semibold text-muted">{g.result(test.unit)}</span>
            <input value={text} onChange={(e) => { setText(e.target.value); setWrong(false); }} inputMode={test.kind === 'flexibility' || test.kind === 'angle' ? 'text' : 'decimal'} autoComplete="off" aria-invalid={wrong}
              className="h-16 w-full rounded-2xl border border-line bg-bg px-4 text-3xl font-bold tabular-nums" />
            {wrong && <span role="alert" className="mt-1 block text-danger">{g.badNumber}</span>}
          </label>
        )}
        <label className="block"><span className="mb-1 block text-sm font-semibold text-muted">{g.note}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]" /></label>
        {test.kind === 'skill' ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => void save(0)} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{g.skillNo}</button>
            <button type="button" disabled={busy} onClick={() => void save(1)} className="min-h-14 rounded-2xl bg-accent font-bold text-on-accent">{g.skillYes}</button>
          </div>
        ) : <button disabled={busy} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{g.save}</button>}
      </form>
    </Sheet>
  );
}
