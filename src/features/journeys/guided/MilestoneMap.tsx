import { useState } from 'react';
import type { ChallengeState, MilestoneStateG } from '../../../domain/journey/engine/engine';
import { STALLED_AFTER } from '../../../domain/journey/engine/engine';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { Icon } from '../../../ui/Icon';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { activityDate } from '../JourneyCard';
import { Medal } from './Badge';
import { Conditions, StepSheet, stepName, WorkoutGrid, type MapProps } from './StageMap';

const g = t.guided;
const m_ = g.milestones;

/** Journeys that are a ladder of targets from start to end. */
export const isLadder = (def: JourneyDefinition) => def.path === 'fixed' && def.challenges.every((c) => c.mode === 'milestone' && !c.requires);

function Workouts({ c, ids, title, p, note }: { c: ChallengeState; ids: string[]; title: string; p: MapProps; note?: boolean }) {
  const [pick, setPick] = useState<string>();
  const steps = c.steps.filter((s) => ids.includes(s.def.id));
  const picked = steps.find((s) => s.def.id === pick);
  if (!steps.length) return null;
  return (
    <div>
      <h5 className={`mb-2 text-sm font-semibold ${note ? 'text-accent' : 'text-muted'}`}>{title}</h5>
      <WorkoutGrid steps={steps} name={(s) => stepName(s.def, p)} preview={p.preview} onPick={(s) => setPick(s.def.id)} />
      {picked && <StepSheet c={c} s={picked} p={p} onClose={() => setPick(undefined)} />}
    </div>
  );
}

function Card({ m, c, n, before, p }: { m: MilestoneStateG; c: ChallengeState; n: number; before?: string; p: MapProps }) {
  const now = m.status === 'current' && !p.preview;
  const [open, setOpen] = useState(false);
  const done = m.status === 'done' && !p.preview;
  const locked = !now && !done && !p.preview;
  const shown = now || open;
  const tests = m.conditions.flatMap((x) => (!x.met && x.cond.type === 'test' ? [x.cond.testId] : []));
  const firstResult = Math.min(...p.j.run.tests.filter((a) => !a.deletedAt).map((a) => a.at));
  const easier = c.steps.filter((s) => s.def.foundation).map((s) => s.def.id);
  const normal = c.steps.filter((s) => !s.def.foundation).map((s) => s.def.id);
  const own = normal.filter((id) => m.def.steps?.includes(id));
  const stalled = m.stalled >= STALLED_AFTER && easier.length > 0;
  const head = (
    <>
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-full text-lg font-black ${done ? '' : now ? 'bg-accent text-on-accent' : 'bg-surface-2 text-muted'}`}>
        {done ? <Medal j={p.j.run.def} className="size-12" /> : locked ? <Icon name="lock" className="size-5" /> : n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold leading-tight break-words">{m.def.name}</span>
        <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted">
          {!p.preview && <span className={done ? 'font-semibold text-done' : now ? 'font-semibold text-accent' : ''}>{done ? (m.at! <= firstResult ? m_.had : g.reachedOn(activityDate(m.at!))) : g.status[now ? 'current' : 'locked']}</span>}
          {m.def.difficulty && <LevelBadge level={m.def.difficulty} />}
        </span>
      </span>
      {done && <Icon name="check" className="size-6 shrink-0 text-done" />}
      {now && <span className="shrink-0 text-xl font-black tabular-nums">{Math.round(m.pct * 100)}%</span>}
      {!now && <span aria-hidden className={`shrink-0 text-xl text-muted transition-transform ${open ? 'rotate-90' : ''}`}>›</span>}
    </>
  );
  return (
    <li className={`rounded-2xl border-2 bg-surface ${now ? 'border-accent' : done ? 'border-done' : locked ? 'border-dashed border-line' : 'border-line'}`} aria-current={now ? 'step' : undefined}>
      <h4>{now ? <div className="flex items-center gap-3 p-3">{head}</div> : <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-16 w-full items-center gap-3 p-3 text-left">{head}</button>}</h4>
      {shown && (
        <div className="space-y-4 px-3 pb-4">
          {now && <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={m.def.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(m.pct * 100)}><div className="h-full rounded-full bg-accent" style={{ width: `${m.pct * 100}%` }} /></div>}
          {m.def.description && <p>{m.def.description}</p>}
          <div><h5 className="mb-1 text-sm font-semibold text-muted">{m_.needs}</h5><Conditions list={m.conditions} j={p.j} /></div>
          {locked && before && <p className="flex items-center gap-2 text-muted"><Icon name="lock" className="size-5 shrink-0" />{m_.after(before)}</p>}
          {now && p.canStart && tests.length > 0 && <button onClick={() => p.onTest(tests)} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{g.addResult}</button>}
          {(now || p.preview) && (
            <>
              {now && stalled && <Workouts c={c} ids={easier} title={m_.easierNow} p={p} note />}
              <Workouts c={c} ids={own.length ? own : normal} title={m_.train} p={p} />
              {now && !stalled && easier.length > 0 && <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{m_.easier}</summary><Workouts c={c} ids={easier} title="" p={p} /></details>}
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** Every target from the first to the last: reached with its date, the running one open, later ones visible but locked. */
export function MilestoneMap(p: MapProps) {
  const { challenges } = p.state;
  const all = challenges.flatMap((c) => c.milestones);
  return (
    <ol className="space-y-6">
      {challenges.map((c) => (
        <li key={c.def.id}>
          {challenges.length > 1 && <><h3 className="text-lg font-bold leading-tight">{c.def.name}</h3>{c.def.description && <p className="text-[15px] text-muted">{c.def.description}</p>}</>}
          <ol className="mt-2 space-y-2">
            {c.milestones.map((m) => { const i = all.indexOf(m); return <Card key={m.def.id} m={m} c={c} n={i + 1} before={all[i - 1]?.def.name} p={p} />; })}
          </ol>
        </li>
      ))}
    </ol>
  );
}
