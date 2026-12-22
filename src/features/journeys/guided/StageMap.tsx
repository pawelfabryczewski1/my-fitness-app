import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { refName } from '../../../data/guidedRepo';
import type { ChallengeState, ConditionState, EngineState, GuidedJourney, StepState } from '../../../domain/journey/engine/engine';
import type { ChallengeDef } from '../../../domain/journey/engine/types';
import { formatDuration, summarizeCircuit } from '../../../domain/summary/summary';
import type { Circuit, Exercise } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { Icon } from '../../../ui/Icon';
import { Sheet } from '../../../ui/Sheet';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { activityDate } from '../JourneyCard';
import { conditionText, whyText } from './words';

const g = t.guided;

export interface MapProps {
  j: GuidedJourney;
  state: EngineState;
  circuits: Map<string, Circuit>;
  exMap: Map<string, Exercise>;
  /** Before starting: shows what is in it, nothing to tap. */
  preview?: boolean;
  /** Paused, finished or no permission: look, but don't start. */
  canStart: boolean;
  playUrl: (workoutId: string) => string;
  onRestore: () => void;
  onTest: (testIds: string[]) => void;
}

const Label = ({ children }: { children: ReactNode }) => <h4 className="mb-2 text-sm font-semibold text-muted">{children}</h4>;

function Conditions({ list, j }: { list: ConditionState[]; j: GuidedJourney }) {
  return (
    <ul className="space-y-1">
      {list.map((c, i) => (
        <li key={i} className={`flex items-start gap-2 text-[15px] ${c.met ? 'text-done' : ''}`}>
          <span className="mt-0.5 shrink-0"><Icon name={c.met ? 'check' : 'target'} className="size-4.5" /></span><span className="min-w-0">{conditionText(c, j.run.def)}</span>
        </li>
      ))}
    </ul>
  );
}

const TILE: Record<StepState['status'], string> = {
  done: 'border-done bg-done/15 text-text',
  next: 'border-accent bg-accent text-on-accent',
  open: 'border-line bg-surface-2 text-text',
  locked: 'border-line border-dashed bg-transparent text-muted',
  missing: 'border-danger bg-transparent text-danger',
};
const TILE_ICON = { done: 'check', next: 'play', open: 'play', locked: 'lock', missing: 'repeat' } as const;

/** Every workout of a challenge in its order; the number of tiles follows the definition. */
function WorkoutGrid({ steps, name, preview, onPick }: { steps: StepState[]; name: (s: StepState) => string; preview?: boolean; onPick: (s: StepState) => void }) {
  return (
    <ol className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
      {steps.map((s, i) => {
        const status = preview ? 'open' : s.status;
        const body = (
          <>
            <span className="flex w-full items-center justify-between"><span className="text-sm font-bold tabular-nums opacity-80">{i + 1}</span>{!preview && <Icon name={TILE_ICON[status]} className={status === 'next' ? 'size-7' : 'size-5'} />}</span>
            <span className="line-clamp-3 w-full text-left text-[13px] font-semibold leading-tight break-words">{name(s)}</span>
            {(s.def.optional || s.def.level) && <span className="w-full text-left text-xs opacity-80">{[s.def.optional && g.optional, s.def.level && t.difficulty[s.def.level]].filter(Boolean).join(' · ')}</span>}
          </>
        );
        const cls = `flex min-h-24 w-full flex-col justify-between gap-1 rounded-2xl border-2 p-2 ${TILE[status]}`;
        return <li key={s.def.id} className="flex">{preview ? <div className={cls}>{body}</div>
          : <button onClick={() => onPick(s)} aria-label={g.stepLabel(i + 1, name(s), g.step[status])} className={cls}>{body}</button>}</li>;
      })}
    </ol>
  );
}

function StepSheet({ c, s, p, onClose }: { c: ChallengeState; s: StepState; p: MapProps; onClose: () => void }) {
  const w = s.workoutId ? p.circuits.get(s.workoutId) : undefined;
  const before = c.def.steps.slice(0, c.steps.indexOf(s)).find((x) => !x.optional && c.steps.find((y) => y.def === x)?.status !== 'done');
  const name = (ref: string) => refName(ref, p.circuits, p.j.run.circuits) ?? '';
  const waits = c.gates.find((x) => !x.met);
  const start = s.status !== 'locked' && s.status !== 'missing' && p.canStart;
  const big = 'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-3 text-lg font-bold';
  return (
    <Sheet title={w?.name ?? name(s.def.workout)} onClose={onClose}>
      <div className="space-y-3 pb-4">
        <p className="flex flex-wrap items-center gap-x-3 text-muted">
          <span className={`font-semibold ${s.status === 'done' ? 'text-done' : ''}`}>{s.doneAt ? g.doneTimes(s.times, activityDate(s.doneAt)) : g.step[s.status]}</span>
          {w && <span>{formatDuration(summarizeCircuit(w, (x) => p.exMap.get(x)).totalSec)}</span>}
          {s.def.optional && <span>{g.optional}</span>}{s.def.level && <LevelBadge level={s.def.level} />}
        </p>
        {s.status === 'locked' && <p className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3"><Icon name="lock" className="mt-0.5 size-5 shrink-0" />
          {c.status !== 'locked' ? g.finishFirst(before ? name(before.workout) : '') : waits?.cond.type === 'challenge' ? g.challengeLocked(conditionText(waits, p.j.run.def)) : g.lockedOther}</p>}
        {s.status === 'missing' && <><p className="text-muted">{g.restoreHint}</p><button onClick={() => { p.onRestore(); onClose(); }} className={`${big} bg-accent text-on-accent`}>{g.restore}</button></>}
        {start && <Link to={p.playUrl(s.workoutId!)} className={`${big} ${s.status === 'done' ? 'bg-surface-2' : 'bg-done text-on-done'}`}><span aria-hidden>▶</span>{s.doneAt ? g.again : g.startWorkout}</Link>}
        {start && s.alternatives.length > 0 && (
          <div><Label>{g.instead}</Label>
            <ul className="space-y-2">{s.alternatives.map((id) => <li key={id}><Link to={p.playUrl(id)} className="flex min-h-12 items-center justify-center rounded-2xl bg-surface-2 px-3 font-semibold">{g.startInstead(p.circuits.get(id)?.name ?? '')}</Link></li>)}</ul>
          </div>
        )}
        {w && <Link to={`/circuits/${w.id}`} className="flex min-h-12 items-center justify-center font-semibold text-accent">{g.seeWorkout} ›</Link>}
      </div>
    </Sheet>
  );
}

function StageBody({ c, p }: { c: ChallengeState; p: MapProps }) {
  const [pick, setPick] = useState<string>();
  const name = (s: StepState) => refName(s.def.workout, p.circuits, p.j.run.circuits) ?? g.step.missing;
  const picked = c.steps.find((s) => s.def.id === pick);
  const extra = c.goals.filter((x) => x.cond.type !== 'milestones');
  return (
    <div className="space-y-4 border-t border-line p-4">
      {c.def.description && <p>{c.def.description}</p>}
      {c.status === 'locked' && !p.preview && c.gates.some((x) => !x.met) && <div><Label>{g.opensAfter}</Label><Conditions list={c.gates.filter((x) => !x.met)} j={p.j} /></div>}
      {!p.preview && c.def.mode === 'adaptive' && c.status !== 'locked' && c.status !== 'done' && (
        <div className="rounded-2xl bg-surface-2 p-3">
          <p className="font-bold">{g.forLevel(t.difficulty[c.level!])}</p>
          {c.levelWhy.map((w) => <p key={w.kind} className="text-[15px] text-muted">{whyText(w)}</p>)}
          <p className="mt-1 text-sm text-muted">{g.allOpen}</p>
        </div>
      )}
      {c.milestones.length > 0 && (
        <div>
          <Label>{g.targets}</Label>
          <ol className="space-y-2">
            {c.milestones.map((m) => {
              const now = m.status === 'current' && !p.preview;
              const tests = m.conditions.flatMap((x) => (!x.met && x.cond.type === 'test' ? [x.cond.testId] : []));
              return (
                <li key={m.def.id} className={`rounded-2xl border-2 p-3 ${now ? 'border-accent' : m.status === 'done' ? 'border-done bg-done/10' : 'border-line'}`}>
                  <div className="flex items-center gap-3">
                    <Icon name={m.status === 'done' ? 'check' : now || p.preview ? 'target' : 'lock'} className={`size-6 shrink-0 ${m.status === 'done' ? 'text-done' : now ? 'text-accent' : 'text-muted'}`} />
                    <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight break-words">{m.def.name}</span>{m.at && <span className="text-sm text-muted">{g.reachedOn(activityDate(m.at))}</span>}</span>
                    {now && p.canStart && tests.length > 0 && <button onClick={() => p.onTest(tests)} className="min-h-12 shrink-0 rounded-xl bg-surface-2 px-3 font-semibold">{g.addResult}</button>}
                  </div>
                  {(now || p.preview) && <div className="mt-2"><Conditions list={m.conditions} j={p.j} /></div>}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div>
        <Label>{c.def.mode === 'milestone' ? g.supporting : g.workouts}</Label>
        <WorkoutGrid steps={c.steps} name={name} preview={p.preview} onPick={(s) => setPick(s.def.id)} />
      </div>
      {!p.preview && c.status !== 'done' && c.status !== 'locked' && extra.length > 0 && <div><Label>{g.toFinish}</Label><Conditions list={extra} j={p.j} /></div>}
      {picked && <StepSheet c={c} s={picked} p={p} onClose={() => setPick(undefined)} />}
    </div>
  );
}

const NODE: Record<ChallengeState['status'], string> = { done: 'bg-done text-on-done', current: 'bg-accent text-on-accent', open: 'bg-surface-2 text-text', locked: 'bg-surface-2 text-muted' };

/** The whole way as stages on one line: done, now, locked. The running one is open. */
export function StageMap(p: MapProps) {
  const current = p.state.current?.def.id;
  const first = p.preview ? undefined : current ?? undefined;
  const [open, setOpen] = useState<string | undefined>(first);
  useEffect(() => { setOpen(first); }, [first]);
  return (
    <ol className="relative">
      {p.state.challenges.map((c, i, all) => {
        const on = open === c.def.id;
        const status = p.preview ? 'open' : c.status;
        return (
          <li key={c.def.id} className="relative flex gap-3 pb-3">
            {i < all.length - 1 && <span aria-hidden className={`absolute top-10 bottom-0 left-[1.1875rem] w-0.5 ${c.status === 'done' ? 'bg-done' : 'bg-line'}`} />}
            <span aria-hidden className={`relative mt-3 flex size-10 shrink-0 items-center justify-center rounded-full font-bold ${NODE[status]}`}>
              {status === 'done' ? <Icon name="check" /> : status === 'locked' ? <Icon name="lock" className="size-5" /> : i + 1}
            </span>
            <div className={`min-w-0 flex-1 overflow-hidden rounded-2xl border bg-surface ${c.status === 'current' && !p.preview ? 'border-accent' : 'border-line'}`}>
              <h3>
                <button onClick={() => setOpen(on ? undefined : c.def.id)} aria-expanded={on} className="flex min-h-16 w-full items-center gap-2 p-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-bold leading-tight break-words">{c.def.name}</span>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted">
                      {!p.preview && <span className={status === 'done' ? 'font-semibold text-done' : status === 'current' ? 'font-semibold text-accent' : ''}>{g.status[status]}</span>}
                      <span>{g.modes[c.def.mode]}</span>
                      {c.def.level && <LevelBadge level={c.def.level} />}
                      {!p.preview && status !== 'locked' && status !== 'done' && <span className="tabular-nums">{Math.round(c.pct * 100)}%</span>}
                    </span>
                    {!p.preview && status === 'current' && <span className="mt-2 block h-2 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${c.pct * 100}%` }} /></span>}
                  </span>
                  <span aria-hidden className={`shrink-0 text-xl text-muted transition-transform ${on ? 'rotate-90' : ''}`}>›</span>
                </button>
              </h3>
              {on && <StageBody c={c} p={p} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Adaptive journeys: the branches that are not on your way. */
export function OffPath({ list }: { list: ChallengeDef[] }) {
  return (
    <ul className="space-y-2 border-l-2 border-dashed border-line pl-4">
      {list.map((c) => (
        <li key={c.id} className="rounded-2xl border border-dashed border-line p-3">
          <span className="block font-semibold leading-tight">{c.name}</span>
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted">{c.area && <span>{g.areas[c.area]}</span>}{c.level && <LevelBadge level={c.level} />}</span>
        </li>
      ))}
    </ul>
  );
}
