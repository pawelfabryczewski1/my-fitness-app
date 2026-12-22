import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { guidedRepo } from '../../../data/guidedRepo';
import { LEVELS } from '../../../domain/circuit/profile';
import type { ChallengeState, ConditionState, EngineState, GuidedJourney, StepState } from '../../../domain/journey/engine/engine';
import type { ChallengeDef, WorkoutStep } from '../../../domain/journey/engine/types';
import type { Circuit, Exercise } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { WorkoutDetails } from './WorkoutDetails';
import { Icon } from '../../../ui/Icon';
import { Chip } from '../../../ui/Chip';
import { Sheet } from '../../../ui/Sheet';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { activityDate } from '../JourneyCard';
import { TrackFork } from './Branches';
import { conditionText, whyText } from './words';

const g = t.guided;

export interface MapProps {
  j: GuidedJourney;
  state: EngineState;
  circuits: Map<string, Circuit>;
  exMap: Map<string, Exercise>;
  /** Every workout of the journey by its reference, also before it was added to this phone. */
  workouts: Map<string, Circuit>;
  /** Before starting: shows what is in it, nothing to start. */
  preview?: boolean;
  /** Paused, finished or no permission: look, but don't start. */
  canStart: boolean;
  playUrl: (workoutId: string) => string;
  onRestore: () => void;
  onTest: (testIds: string[]) => void;
  /** Personal paths: put a challenge on your path or take it off. */
  onPath?: (ids: string[]) => void;
}

/** The name a workout has in this journey, or its own. */
export const stepName = (s: WorkoutStep, p: Pick<MapProps, 'workouts'>) => s.name ?? p.workouts.get(s.workout)?.name ?? g.step.missing;

const Label = ({ children }: { children: ReactNode }) => <h4 className="mb-2 text-sm font-semibold text-muted">{children}</h4>;

export function Conditions({ list, j }: { list: ConditionState[]; j: GuidedJourney }) {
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
  done: 'border-done bg-done/10 text-text',
  next: 'border-accent bg-accent text-on-accent',
  open: 'border-line bg-surface-2 text-text',
  locked: 'border-line border-dashed bg-transparent text-muted',
  missing: 'border-danger bg-transparent text-danger',
};
const TILE_ICON = { done: 'check', next: 'play', open: 'play', locked: 'lock', missing: 'repeat' } as const;

/** Every workout of a challenge in its order; the number of tiles follows the definition. */
export function WorkoutGrid({ steps, from = 0, name, preview, onPick }: { steps: StepState[]; /** Workouts before this grid, for numbering through. */ from?: number; name: (s: StepState) => string; preview?: boolean; onPick: (s: StepState) => void }) {
  return (
    <ol className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2 sm:grid-cols-4">
      {steps.map((s, i) => {
        const status = preview ? 'open' : s.status;
        const body = (
          <>
            <span className="flex w-full items-center justify-between"><span className="text-sm font-bold tabular-nums opacity-80">{from + i + 1}</span>{!preview && <Icon name={TILE_ICON[status]} className={status === 'next' ? 'size-6' : 'size-5'} />}</span>
            <span className="line-clamp-3 w-full text-left text-xs font-semibold leading-tight tracking-tight break-words hyphens-auto sm:text-[15px]">{name(s)}</span>
            {(s.def.optional || s.def.level || s.def.foundation) && <span className="w-full text-left text-xs opacity-80">{[s.def.optional && g.optional, s.def.foundation && g.easier, s.def.level && t.difficulty[s.def.level]].filter(Boolean).join(' · ')}</span>}
          </>
        );
        const cls = `flex min-h-24 w-full min-w-0 flex-col justify-between gap-1 rounded-xl border-2 p-1 sm:rounded-2xl sm:p-3 ${TILE[status]}`;
        return <li key={s.def.id} className="flex min-w-0"><button onClick={() => onPick(s)} aria-label={preview ? g.stepPreview(from + i + 1, name(s)) : g.stepLabel(from + i + 1, name(s), g.step[status])} className={cls}>{body}</button></li>;
      })}
    </ol>
  );
}

/** One workout of the journey: what it is for, what is in it, and Start when it is open. */
export function StepSheet({ c, s, p, onClose }: { c: ChallengeState; s: StepState; p: MapProps; onClose: () => void }) {
  const w = p.workouts.get(s.def.workout);
  const before = c.def.steps.slice(0, c.steps.indexOf(s)).find((x) => !x.optional && c.steps.find((y) => y.def === x)?.status !== 'done');
  const waits = c.gates.find((x) => !x.met);
  const locked = s.status === 'locked' && !p.preview;
  const start = !p.preview && !locked && s.status !== 'missing' && p.canStart;
  const big = 'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-3 text-lg font-bold';
  return (
    <Sheet title={stepName(s.def, p)} onClose={onClose}
      footer={start && <Link to={p.playUrl(s.workoutId!)} className={`${big} mb-3 ${s.status === 'done' ? 'bg-surface-2' : 'bg-done text-on-done'}`}><span aria-hidden>▶</span>{s.doneAt ? g.again : g.startWorkout}</Link>}>
      <div className="space-y-3 pb-4">
        <p className="flex flex-wrap items-center gap-x-3 text-muted">
          {!p.preview && <span className={`font-semibold ${s.status === 'done' ? 'text-done' : ''}`}>{s.doneAt ? g.doneTimes(s.times, activityDate(s.doneAt)) : g.step[s.status]}</span>}
          {w && s.def.name && w.name !== s.def.name && <span>{w.name}</span>}
          {s.def.optional && <span>{g.optional}</span>}{s.def.level && <LevelBadge level={s.def.level} />}
        </p>
        {locked && <p className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3"><Icon name="lock" className="mt-0.5 size-5 shrink-0" />
          {c.status !== 'locked' ? g.finishFirst(before ? stepName(before, p) : '') : waits?.cond.type === 'challenge' ? g.challengeLocked(conditionText(waits, p.j.run.def)) : g.lockedOther}</p>}
        {s.status === 'missing' && !p.preview && <><p className="text-muted">{g.restoreHint}</p><button onClick={() => { p.onRestore(); onClose(); }} className={`${big} bg-accent text-on-accent`}>{g.restore}</button></>}
        {w && <WorkoutDetails w={w} exMap={p.exMap} goal={s.def.goal} others={!p.preview} />}
        {start && s.alternatives.length > 0 && (
          <div><Label>{g.instead}</Label>
            <ul className="space-y-2">{s.alternatives.map((id) => <li key={id}><Link to={p.playUrl(id)} className="flex min-h-12 items-center justify-center rounded-2xl bg-surface-2 px-3 font-semibold">{g.startInstead(p.circuits.get(id)?.name ?? '')}</Link></li>)}</ul>
          </div>
        )}
        {start && c.def.mode === 'adaptive' && c.status !== 'done' && c.steps.filter((x) => c.pool.includes(x.def.id) && (!x.away || x === s)).length > 1 && (
          <button onClick={() => {
            // The one closest in level takes its place.
            const near = c.steps.filter((x) => x !== s && !x.away && c.pool.includes(x.def.id)).sort((a, b) => Math.abs(LEVELS.indexOf(a.def.level!) - LEVELS.indexOf(s.def.level!)) - Math.abs(LEVELS.indexOf(b.def.level!) - LEVELS.indexOf(s.def.level!)))[0];
            void guidedRepo.adjust(p.j.id, { kind: 'swap', challengeId: c.def.id, stepId: s.def.id, to: s.away ? undefined : near?.def.workout }, true, 'you');
            onClose();
          }} className="min-h-12 w-full rounded-2xl bg-surface-2 px-3 font-semibold">{s.away ? g.adapt.suggestAgain : g.adapt.dontSuggest}</button>
        )}
        {s.workoutId && !p.preview && <Link to={`/circuits/${s.workoutId}`} className="flex min-h-12 items-center justify-center font-semibold text-accent">{g.seeWorkout} ›</Link>}
      </div>
    </Sheet>
  );
}

function StageBody({ c, p }: { c: ChallengeState; p: MapProps }) {
  const [pick, setPick] = useState<string>();
  const name = (s: StepState) => stepName(s.def, p);
  const picked = c.steps.find((s) => s.def.id === pick);
  const extra = c.goals.filter((x) => x.cond.type !== 'milestones');
  const running = !p.preview && c.status !== 'locked' && c.status !== 'done';
  // With several ways, only yours is shown here; the others open from their branch.
  const shown = c.track ? c.steps.filter((s) => c.track!.def.steps.includes(s.def.id)) : c.steps;
  const levels = LEVELS.filter((l) => shown.some((s) => s.def.level === l));
  const way = p.j.path?.ids ?? [];
  return (
    <div className="space-y-4 border-t border-line p-4">
      {c.def.description && <p>{c.def.description}</p>}
      {c.status === 'locked' && !p.preview && c.gates.some((x) => !x.met) && <div><Label>{g.opensAfter}</Label><Conditions list={c.gates.filter((x) => !x.met)} j={p.j} /></div>}
      {c.tracks.length > 0 && <TrackFork c={c} p={p} />}
      {running && c.def.mode === 'adaptive' && (!c.tracks.length || c.track) && (
        <div className="rounded-2xl bg-surface-2 p-3">
          <p className="font-bold">{g.forLevel(t.difficulty[c.level!])}</p>
          {c.levelWhy.map((w) => <p key={w.kind} className="text-[15px] text-muted">{whyText(w)}</p>)}
          {p.canStart && levels.length > 1 && (
            <div role="group" aria-label={g.adapt.difficulty} className="mt-2 flex flex-wrap gap-2">
              {levels.map((l) => <Chip key={l} active={c.level === l} onClick={() => { if (c.level !== l) void guidedRepo.adjust(p.j.id, { kind: 'level', challengeId: c.def.id, level: l }, true, 'you'); }}>{t.difficulty[l]}</Chip>)}
            </div>
          )}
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
                    <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight break-words">{m.def.name}</span>{m.def.difficulty && <span className="text-sm text-muted"><LevelBadge level={m.def.difficulty} /> </span>}{m.at && <span className="text-sm text-muted">{g.reachedOn(activityDate(m.at))}</span>}</span>
                    {now && p.canStart && tests.length > 0 && <button onClick={() => p.onTest(tests)} className="min-h-12 shrink-0 rounded-xl bg-surface-2 px-3 font-semibold">{g.addResult}</button>}
                  </div>
                  {(now || p.preview) && m.def.description && <p className="mt-2">{m.def.description}</p>}
                  {(now || p.preview) && <div className="mt-2"><Conditions list={m.conditions} j={p.j} /></div>}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {(!c.tracks.length || c.track) && <div>
        <Label>{c.def.mode === 'milestone' ? g.supporting : g.workouts}</Label>
        <WorkoutGrid steps={shown} name={name} preview={p.preview} onPick={(s) => setPick(s.def.id)} />
        {c.status === 'done' && p.canStart && <p className="mt-2 text-sm text-muted">{g.adapt.repeat}</p>}
      </div>}
      {running && extra.length > 0 && <div><Label>{g.toFinish}</Label><Conditions list={extra} j={p.j} /></div>}
      {p.onPath && p.canStart && c.status !== 'done' && !c.def.finale && way.length > 2 && <button onClick={() => p.onPath!(way.filter((x) => x !== c.def.id))} className="min-h-11 font-semibold text-danger">{g.adapt.removeFromPath}</button>}
      {picked && <StepSheet c={c} s={picked} p={p} onClose={() => setPick(undefined)} />}
    </div>
  );
}

const NODE: Record<ChallengeState['status'], string> = { done: 'bg-done text-on-done', current: 'bg-accent text-on-accent', open: 'bg-surface-2 text-text', locked: 'bg-surface-2 text-muted' };

/** The whole way as stages on one line: done, now, locked. The running one is open. */
export function StageMap(p: MapProps) {
  const current = p.state.current?.def.id;
  // Before starting, a challenge that splits shows its ways at once.
  const first = p.preview ? p.state.challenges.find((c) => c.tracks.length)?.def.id : current;
  const [open, setOpen] = useState<string | undefined>(first);
  useEffect(() => { setOpen(first); }, [first]);
  return (
    <ol className="relative">
      {p.state.challenges.map((c, i) => {
        const on = open === c.def.id;
        const status = p.preview ? 'open' : c.status;
        return (
          <li key={c.def.id} className="relative flex gap-3 pb-3">
            <span aria-hidden className={`absolute top-10 bottom-0 left-[1.1875rem] w-0.5 ${c.status === 'done' ? 'bg-done' : 'bg-line'}`} />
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
                      {c.track && !p.preview && <span className="font-semibold text-text">{c.track.def.name}</span>}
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
      <li className="flex gap-3">
        <span aria-hidden className={`flex size-10 shrink-0 items-center justify-center rounded-full ${p.state.complete ? 'bg-done text-on-done' : 'border-2 border-dashed border-muted text-muted'}`}><Icon name="target" className="size-5" /></span>
        <div className="min-w-0 flex-1 py-2"><h3 className="text-sm font-semibold text-muted">{g.fork.goal}</h3><p className="font-bold leading-tight">{p.j.run.def.outcomes.join(' · ') || p.j.run.def.name}</p></div>
      </li>
    </ol>
  );
}

/** Adaptive journeys: the branches that are not on your way. */
export function OffPath({ list, onAdd }: { list: ChallengeDef[]; onAdd?: (id: string) => void }) {
  return (
    <ul className="space-y-2 border-l-2 border-dashed border-line pl-4">
      {list.map((c) => (
        <li key={c.id} className="rounded-2xl border border-dashed border-line p-3">
          <span className="block font-semibold leading-tight">{c.name}</span>
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted">{c.area && <span>{g.areas[c.area]}</span>}{c.level && <LevelBadge level={c.level} />}</span>
          {onAdd && <button onClick={() => onAdd(c.id)} aria-label={`${g.adapt.addToPath}: ${c.name}`} className="mt-1 min-h-11 font-semibold text-accent">{g.adapt.addToPath}</button>}
        </li>
      ))}
    </ul>
  );
}
