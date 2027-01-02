import { useMemo, useState } from 'react';
import { keepRecord, undoRecord } from '../../data/plannerRepo';
import { plusDays } from '../../domain/calendar/time';
import { levelOf, progressOf, sumOf, type Progress } from '../../domain/planner/levels';
import { loadFor } from '../../domain/planner/load';
import { hasPrefs, issuesOf, openTargets, weekState, weekView, type WeekState } from '../../domain/planner/week';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { toast } from '../../state/toastStore';
import { tour } from '../../ui/tour';
import { Icon } from '../../ui/Icon';
import { fmtDay } from '../calendar/calendarUI';
import { inkOf, SHARE, TYPE_ICON } from './look';
import { LevelBars, levelText, resultText } from './Levels';
import { loadText } from './LoadSheet';
import { openPlanner, type Plan } from './plannerUI';
import { issueText } from './reasons';

const ts = t.planner.v2.summary;
const tl = t.planner.v2.levels;
export const weekRange = (week: string) => `${fmtDay(week, { day: 'numeric', month: 'short' })} – ${fmtDay(plusDays(week, 6), { day: 'numeric', month: 'short' })}`;

/** Training elsewhere and LevelApp against the limit. */
export function TimeBar({ s }: { s: WeekState }) {
  const full = Math.max(s.limit ?? 0, s.spent, 1);
  const app = s.stats.app.sec, out = s.prefs.budgetApp ? 0 : s.stats.external.sec;
  return <div aria-hidden className="flex h-2 overflow-hidden rounded-full bg-surface-2"><span style={{ width: `${(out / full) * 100}%`, background: SHARE.external }} /><span style={{ width: `${(app / full) * 100}%`, background: SHARE.app }} /></div>;
}
export function Targets({ s, most = 9 }: { s: WeekState; most?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? s.targets : s.targets.slice(0, most);
  if (!s.targets.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[15px]">
      {shown.map((x, k) => { const name = `${t.planner.types[x.type]}${x.level ? ` (${t.difficulty[x.level]})` : ''}`; return <li key={k} aria-label={ts.target(name, x.have, x.n)} className="inline-flex items-center gap-1" style={{ color: inkOf(x.type) }}><Icon name={x.have >= x.n ? 'check' : TYPE_ICON[x.type]} className="size-4" /><span aria-hidden>{name} <b className="tabular-nums">{x.have}/{x.n}</b></span></li>; })}
      {s.targets.length > shown.length && <li><button type="button" onClick={() => setAll(true)} className="font-semibold text-accent">{ts.more(s.targets.length - shown.length)}</button></li>}
    </ul>
  );
}
export function timeText(s: WeekState): string {
  if (s.limit === undefined) return ts.planned(planLen(s.stats.sec));
  const left = s.limit - s.spent;
  return `${ts.of(planLen(s.spent), planLen(s.limit))} · ${left >= 0 ? ts.left(planLen(left)) : ts.over(planLen(-left))}`;
}

/** One card under the date: time against your limit, targets, the one thing that matters most, and the way to deal with it. */
export function WeekSummary({ plan, date }: { plan: Plan; date: string }) {
  const week = plan.weekOf(date);
  const { s, issues, load, progress } = useMemo(() => ({
    progress: plan.ctx.levels && progressOf(plan.counted(week, plusDays(week, 6)), week, plusDays(week, 6), plan.ctx.timeZone, plan.data.today, plan.ctx.now),
    s: weekState(plan.ctx, week), issues: issuesOf(weekView(plan.ctx, week)), load: loadFor(plan.counted(week, plusDays(week, 6)), week, plusDays(week, 6), plan.ctx.timeZone, plan.data.today > week ? 'forecast' : 'planned'),
  }), [plan, week]);
  const set = hasPrefs(s.prefs);
  const over = s.limit !== undefined && s.spent > s.limit ? ts.overBudget(planLen(s.spent - s.limit)) : undefined;
  const open = openTargets(s.targets);
  const past = plusDays(week, 6) < plan.data.today;
  const lines = [...issues.map(issueText), ...(over ? [over] : [])];
  // Nothing in a week that is over can still be planned better.
  const first = past ? undefined : lines[0] ?? (open ? ts.open(open) : undefined);
  const link = 'min-h-11 shrink-0 rounded-xl px-3 font-semibold';
  return (
    <section aria-label={ts.title} className="@container mb-3 rounded-3xl border border-line bg-surface p-3 min-[1100px]:px-4">
      <div className="grid gap-x-6 gap-y-2 @min-[50rem]:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_auto] @min-[50rem]:items-center">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2"><p className="min-w-0 flex-1 font-bold tabular-nums">{timeText(s)}</p>{set && <button type="button" onClick={() => openPlanner({ is: 'week', week })} aria-label={ts.edit} title={ts.edit} className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-2"><Icon name="settings" className="size-5" /></button>}</div>
          <TimeBar s={s} />
          <p className="flex flex-wrap gap-x-3 text-[13px] text-muted tabular-nums">
            {([[SHARE.external, t.planner.external, s.stats.external.sec], [SHARE.app, t.planner.app, s.stats.app.sec]] as const).map(([c, name, sec]) => <span key={name} className="inline-flex items-center gap-1"><span aria-hidden className="size-2.5 rounded-sm" style={{ background: c }} />{name} {planLen(sec)}</span>)}
            {s.prefs.budgetApp && <span>{ts.appOnly} {ts.all(planLen(s.stats.sec))}</span>}
          </p>
        </div>
        <div className="min-w-0 space-y-1">
          <Targets s={s} most={3} />
          {first ? <p className={`flex gap-1.5 text-[15px] ${issues.length || over ? 'font-semibold' : 'text-muted'}`}>{(issues.length > 0 || over) && <span aria-hidden className="text-ready">⚠</span>}<span>{first}{lines.length > 1 && <> <button type="button" onClick={() => openPlanner({ is: 'review', week })} className="font-semibold text-accent underline-offset-2 hover:underline">{ts.others(lines.length - 1)}</button></>}</span></p>
            : set && !past && <p className="text-[15px] text-muted">{ts.good}</p>}
        </div>
        <div className="-mx-1 flex flex-wrap items-center gap-1 @min-[50rem]:max-w-72 @min-[50rem]:justify-end">
          {!past && (set ? <button type="button" onClick={() => openPlanner({ is: 'review', week })} className={`${link} ${first ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{ts.review}</button> : <button type="button" onClick={() => openPlanner({ is: 'week', week })} className={`${link} bg-surface-2`}>{ts.setPrefs}</button>)}
          {load.n > 0 && progress && <WeekLoad plan={plan} week={week} date={date} p={progress} />}
          {load.n > 0 && !progress && <button type="button" {...tour('calendar.load')} onClick={() => openPlanner({ is: 'load', date })} aria-label={`${t.planner.v2.load.title}: ${loadText(load)}`} className={`${link} flex items-center gap-2 bg-surface-2 tabular-nums`}><Spark l={load} />{loadText(load)}</button>}
        </div>
      </div>
      <Recent plan={plan} />
    </section>
  );
}
/** The load of the week in one button: its level, the AU and how it stands against the target. */
function WeekLoad({ plan, week, date, p }: { plan: Plan; week: string; date: string; p: Progress }) {
  const l = sumOf(p), levels = plan.ctx.levels!;
  const level = levelText(l, levels.scale(week).week, p.missing);
  const target = levels.week(week);
  const result = target && resultText(target, p);
  const text = p.over && !l.n ? tl.noneLogged : loadText(l);
  const inner = [level && `${tl.lead[p.over ? 'logged' : 'forecast']}: ${level}`, text, result].filter(Boolean).join(', ');
  return (
    <button type="button" {...tour('calendar.load')} onClick={() => openPlanner({ is: 'load', date })} aria-label={`${t.planner.v2.load.title}: ${inner}`} className="flex min-h-11 min-w-0 max-w-full flex-wrap items-center gap-x-2 rounded-xl bg-surface-2 px-3 py-1.5 text-left font-semibold tabular-nums">
      <LevelBars level={levelOf(l.au, levels.scale(week).week)} className="size-5" /><span>{level ?? t.planner.v2.load.title}</span><span>{level ? tl.au(l.au) : text}</span>{result && <span className="text-[15px] font-normal">{result.replace(/\.$/, '')}</span>}
    </button>
  );
}
function Spark({ l }: { l: ReturnType<typeof loadFor> }) {
  const most = Math.max(...l.days.map((d) => d.au), 1);
  return <span aria-hidden className="flex h-5 items-end gap-0.5">{l.days.map((d) => <span key={d.date} className="w-1 rounded-t-sm bg-accent" style={{ height: `${Math.max(8, (d.au / most) * 100)}%`, opacity: d.au ? 1 : 0.3 }} />)}</span>;
}

const WEEK_MS = 7 * 86_400_000;
/** The last applied review, for a week: one tap takes all of it back. */
function Recent({ plan }: { plan: Plan }) {
  const r = plan.data.settings.planChange;
  const [gone, setGone] = useState(false);
  const tc = t.planner.v2.recent;
  if (!r || plan.ctx.now - r.at > WEEK_MS) return null;
  const when = new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: plan.ctx.timeZone }).format(r.at);
  const undo = async () => { const u = await undoRecord(r); if (u.kept) setGone(true); else toast(t.planner.undone); };
  return (
    <div role="status" className="mt-2 flex flex-wrap items-center gap-x-3 border-t border-line pt-1 text-[15px]">
      <span className="min-w-0 flex-1 text-muted">{gone ? tc.gone : tc.text(r.rows.length + r.blocks.length, when)}</span>
      {!gone && <button type="button" onClick={() => void undo()} className="min-h-11 font-semibold text-accent">{tc.undo}</button>}
      <button type="button" onClick={() => void keepRecord(undefined)} className="min-h-11 text-muted">{tc.hide}</button>
    </div>
  );
}
