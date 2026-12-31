import { useMemo, type ReactNode } from 'react';
import type { PlanItem } from '../../domain/planner/plan';
import { goalState, LEVEL_ROWS, planStats, type LevelRow, type PlanStats } from '../../domain/planner/stats';
import type { PlannerSettings, TrainingType } from '../../domain/planner/types';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { EXTERNAL, TYPE_HUE } from './look';

const ts = t.planner.stats;
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, var(--color-text))`;
/** The levels are never the colours of a kind of training. */
export const LEVEL_COLOR: Record<LevelRow, string> = { beginner: mix('#2fa88f', 75), intermediate: mix('#5b5bd6', 75), advanced: mix('#ee7d46', 75), none: 'var(--color-muted)' };
export const levelName = (l: LevelRow) => (l === 'none' ? t.planner.levelNone : t.difficulty[l]);
const APP = 'var(--color-accent)';
const OUT = mix(EXTERNAL.training, 60);

export const Card = ({ title, children }: { title: string; children: ReactNode }) => <section aria-label={title} className="min-w-0 rounded-3xl border border-line bg-surface p-4"><h3 className="mb-2 font-bold">{title}</h3>{children}</section>;

/** LevelApp and elsewhere, side by side in one bar. */
export function TimeSplit({ s }: { s: PlanStats }) {
  return (
    <>
      <p><span className="text-3xl font-black tabular-nums">{planLen(s.sec)}</span> <span className="text-muted">{ts.sessions(s.n)}{s.activeDays ? ` · ${s.activeDays} ${ts.activeDays.toLowerCase()}` : ''}</span></p>
      {s.sec > 0 && <div aria-hidden className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full"><span style={{ flexGrow: s.app.sec, background: APP }} /><span style={{ flexGrow: s.external.sec, background: OUT }} /></div>}
      <dl className="mt-3 space-y-1">
        {([[APP, t.planner.app, s.app], [OUT, t.planner.external, s.external]] as const).map(([c, name, p]) => <div key={name} className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full" style={{ background: c }} /><dt className="flex-1">{name} ({p.n})</dt><dd className="font-semibold tabular-nums">{planLen(p.sec)}</dd></div>)}
      </dl>
      {s.unslotted.n > 0 && <p className="mt-1 text-sm text-muted">{ts.unslotted}: {planLen(s.unslotted.sec)}</p>}
    </>
  );
}

/** How many workouts of each level. The words and numbers beside it say the same. */
export function Levels({ s, onPick }: { s: PlanStats; onPick?: (l: LevelRow) => void }) {
  const rows = LEVEL_ROWS.map((l) => ({ l, ...s.byLevel[l] })).filter((r) => r.n > 0 || (r.l !== 'none' && s.app.n > 0));
  let at = 0;
  const R = 42;
  const C = 2 * Math.PI * R;
  if (!s.app.n) return <p className="text-muted">{ts.noWorkouts}</p>;
  return (
    <div className="flex items-center gap-3 min-[400px]:gap-4">
      <div className="relative size-20 shrink-0 min-[400px]:size-26" aria-hidden>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          {rows.filter((r) => r.n).map((r) => { const len = (r.n / s.app.n) * C; const gap = rows.filter((x) => x.n).length > 1 ? 2 : 0; const el = <circle key={r.l} cx="50" cy="50" r={R} fill="none" stroke={LEVEL_COLOR[r.l]} strokeWidth="11" strokeDasharray={`${Math.max(1, len - gap)} ${C}`} strokeDashoffset={-at} />; at += len; return el; })}
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center leading-tight"><span className="text-2xl font-black">{s.app.n}</span><span className="text-[10px] text-muted min-[400px]:text-xs">{ts.workouts(s.app.n).replace(/^\d+ /, '')}</span></span>
      </div>
      <ul className="min-w-0 flex-1">{rows.map((r) => <Row key={r.l} color={LEVEL_COLOR[r.l]} name={levelName(r.l)} n={r.n} sec={r.sec} onPick={onPick && r.n ? () => onPick(r.l) : undefined} />)}</ul>
    </div>
  );
}

function Row({ color, name, n, sec, onPick, bar }: { color: string; name: string; n: number; sec: number; onPick?: () => void; bar?: number }) {
  const body = (
    <>
      {bar === undefined && <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />}
      <span className={`min-w-0 truncate text-left ${bar === undefined ? 'flex-1' : 'w-20 min-[400px]:w-24'}`}>{name}</span>
      {bar !== undefined && <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full" style={{ width: `${bar * 100}%`, background: color }} /></span>}
      <span className="w-6 shrink-0 text-right font-semibold tabular-nums">{n}</span><span className="min-w-13 shrink-0 text-right text-[15px] whitespace-nowrap text-muted tabular-nums">{planLen(sec)}</span>
    </>
  );
  return <li>{onPick ? <button type="button" onClick={onPick} aria-label={`${ts.filterBy(name)}: ${n}, ${planLen(sec)}`} className="flex min-h-11 w-full items-center gap-2 rounded-lg">{body}</button> : <div className="flex min-h-7 items-center gap-2">{body}</div>}</li>;
}

export function Mix({ s, onPick }: { s: PlanStats; onPick?: (x: TrainingType) => void }) {
  if (!s.byType.length) return <p className="text-muted">{ts.noWorkouts}</p>;
  const most = Math.max(...s.byType.map((x) => x.sec), 1);
  return <ul>{s.byType.map((x) => <Row key={x.type} color={mix(TYPE_HUE[x.type], 80)} name={t.planner.types[x.type]} n={x.n} sec={x.sec} bar={x.sec / most} onPick={onPick && (() => onPick(x.type))} />)}</ul>;
}

export function Goals({ s, prefs }: { s: PlanStats; prefs?: PlannerSettings }) {
  const g = goalState(s, prefs);
  const rows = ([['minutes', g.minutes, (n: number) => planLen(n * 60)], ['workouts', g.workouts, ts.workouts]] as const).filter(([, r]) => r);
  if (!rows.length) return null;
  return (
    <div className="space-y-2">
      {rows.map(([key, r, say]) => (
        <div key={key}>
          <p className="flex justify-between gap-2 text-[15px]"><span className="font-semibold">{say(r!.have)} / {say(r!.goal)}</span><span className={r!.left ? 'text-muted' : 'font-semibold text-done'}>{r!.left ? ts.goalLeft(say(r!.left)) : `✓ ${ts.goalMet}`}</span></p>
          <div aria-hidden className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.min(1, r!.have / r!.goal) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

/** Below the board: time, levels and mix of the period in view. */
export function Overview({ items, from, to, scope, timeZone, prefs, onStats }: { items: PlanItem[]; from: string; to: string; scope: 'week' | 'month'; timeZone: string; prefs?: PlannerSettings; onStats: () => void }) {
  const s = useMemo(() => planStats(items, from, to, timeZone), [items, from, to, timeZone]);
  return (
    <section aria-label={ts[scope]} className="@container mt-6">
      <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{ts[scope]}</h2><button type="button" onClick={onStats} className="min-h-11 font-semibold text-accent">{t.planner.viewStatistics} ›</button></div>
      <div className="grid gap-3 @min-[800px]:grid-cols-3">
        <Card title={ts.time}><TimeSplit s={s} />{scope === 'week' && <div className="mt-3"><Goals s={s} prefs={prefs} /></div>}</Card>
        <Card title={ts.byLevel}><Levels s={s} /></Card>
        <Card title={ts.mix}><Mix s={s} /></Card>
      </div>
    </section>
  );
}
