import { useState } from 'react';
import { Link } from 'react-router-dom';
import { countedIds, unknownReps, workOf } from '../../domain/quests/count';
import { gains, type QuestGain } from '../../domain/quests/progress';
import type { Exercise, ID, WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { useCalendarData } from '../calendar/calendarUI';
import { Medal } from '../journeys/guided/Badge';
import { Confetti } from '../journeys/guided/JourneyDone';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { CorrectSheet, type Correction } from './CorrectSheet';
import { amount, rest, short } from './format';
import { Bar, NumberInput, ofTarget } from './parts';
import { useQuests } from './useQuests';

const tq = t.quests;

/** One exercise done on a timer: how many was it? Starts empty, and Skip leaves it unknown. */
function Ask({ name, sets, onAdd, onSkip }: { name: string; sets: number; onAdd: (n: number) => void; onSkip: () => void }) {
  const [n, setN] = useState<number>();
  return (
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="text-lg leading-tight font-bold">{tq.ask(name)}</h2>
      <p className="mt-1 text-[15px] text-muted">{tq.askWhy(sets)}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (n !== undefined) onAdd(n); }} className="mt-3 space-y-2">
        <NumberInput value={n} onChange={setN} max={10_000} placeholder={tq.askField} aria-label={tq.ask(name)} className="text-center font-bold" />
        <div className="grid grid-cols-2 gap-2"><button type="button" onClick={onSkip} className="min-h-12 rounded-2xl bg-surface-2 font-semibold">{tq.skip}</button><button type="submit" disabled={n === undefined} className="min-h-12 rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-40">{tq.add}</button></div>
      </form>
    </section>
  );
}

const levelText = (g: QuestGain) => (g.def.levels.length > 1 ? tq.levelReached(g.after.levels.findLastIndex((l) => l.reached) + 1) : tq.targetReached);

function Row({ g }: { g: QuestGain }) {
  const m = g.def.measure;
  const p = g.after;
  return (
    <li className="flex items-center gap-3 py-3">
      <JourneyIcon icon={g.def.icon} tint={journeyTint(g.def)} className="size-10" />
      <div className="min-w-0 flex-1">
        <p className="leading-tight font-semibold break-words">{g.def.name}</p>
        <p className="mb-1.5 flex flex-wrap justify-between gap-x-2 text-[15px]">{g.added > 0 ? <strong className="text-done">{tq.gain(amount(m, g.added))}</strong> : <span />}<span className="text-muted">{short(m, p.value)} {ofTarget(g.def, p)}</span></p>
        <Bar pct={p.pct} tint={journeyTint(g.def)} name={g.def.name} text={tq.of(short(m, p.value), amount(m, p.target))} thin />
        {g.reached.length > 0 && <p className="mt-1.5 font-bold text-done"><span aria-hidden>🏅 </span>{levelText(g)}</p>}
      </div>
    </li>
  );
}

/** The medal, once the workout is saved. */
function Reached({ g }: { g: QuestGain }) {
  const top = g.reached.at(-1)!;
  const next = g.after.status === 'done' ? undefined : g.after;
  return (
    <section className="rounded-3xl border-2 border-done bg-surface p-4 text-center">
      <Medal j={g.def} className="mx-auto size-28" />
      <h2 className="mt-2 text-2xl leading-tight font-black">{next || g.def.levels.length > 1 ? levelText(g) : tq.doneTitle[g.def.kind]}</h2>
      <p className="font-semibold">{g.def.name}, {amount(g.def.measure, top.target)}</p>
      {next ? <p className="mt-1 text-[15px] text-muted">{tq.nextLevel(next.level + 1)}, {tq.toGo(rest(g.def.measure, next.left))}</p> : g.def.levels.length > 1 && <p className="mt-1 font-semibold text-done">{tq.doneTitle[g.def.kind]}</p>}
      <Link to={`/challenges/${g.q.id}`} className="mt-3 flex min-h-12 items-center justify-center rounded-2xl bg-surface-2 font-semibold">{tq.open}</Link>
    </section>
  );
}

/** On the summary of a workout: what it adds to each challenge and quest, asked for and corrected with `onCorrect`. */
export function SessionQuests({ s, saved, onCorrect }: { s: WorkoutSession; saved: boolean; onCorrect?: (c: Correction) => void }) {
  const data = useCalendarData();
  const all = useQuests(data);
  const [skipped, setSkipped] = useState<ID[]>([]);
  const [open, setOpen] = useState(false);
  if (!all) return null;
  const list = gains(all.joined, all.h, s);
  if (!list.length) return null;
  const exMap: Map<ID, Exercise> = all.h.exMap;
  const missing = [...new Set(list.filter((g) => g.missing).flatMap((g) => unknownReps(s, countedIds(g.def.measure)!)))].filter((id) => !skipped.includes(id));
  const reached = list.filter((g) => g.reached.length > 0);
  const rows = list.filter((g) => !g.missing || g.added > 0);
  const ask = missing[0];
  return (
    <div className="mt-4 space-y-3">
      {saved && reached.length > 0 && <div role="status" className="space-y-3"><Confetti />{reached.map((g) => <Reached key={g.q.id} g={g} />)}</div>}
      {onCorrect && ask && <Ask key={ask} name={exMap.get(ask)?.name ?? ''} sets={workOf(s).get(ask)?.unknown ?? 1} onSkip={() => setSkipped([...skipped, ask])} onAdd={(n) => onCorrect({ sets: s.sets, counts: { ...s.counts, [ask]: n } })} />}
      {(rows.length > 0 || onCorrect) && (
        <section className="rounded-2xl bg-surface px-4 pt-4 pb-2">
          <h2 className="text-sm font-semibold text-muted">{tq.finishTitle}</h2>
          <ul className="divide-y divide-line">{rows.map((g) => <Row key={g.q.id} g={g} />)}</ul>
          {!saved && reached.length > 0 && <p className="font-semibold text-done">{tq.saveFirst}</p>}
          {onCorrect && <button onClick={() => setOpen(true)} className="min-h-11 font-semibold text-accent">{tq.correct}</button>}
        </section>
      )}
      {open && onCorrect && <CorrectSheet s={s} exMap={exMap} onSave={onCorrect} onClose={() => setOpen(false)} />}
    </div>
  );
}
