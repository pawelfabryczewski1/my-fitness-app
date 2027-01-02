// Training load of a day, a week or a month: its level on your own scale, what is done and what is expected, and the target.
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isRestDay } from '../../domain/calendar/day';
import { firstOfMonth, plusDays, plusMonths, weekdayOf } from '../../domain/calendar/time';
import { daysPerLevel, hasTargets, levelOf, progressOf, sumOf, type LevelsAt, type Progress, type Range } from '../../domain/planner/levels';
import { hardDays, loadFor, SERIES, type Load, type LoadRow, type Series } from '../../domain/planner/load';
import type { PlanItem } from '../../domain/planner/plan';
import { LOAD_LEVELS, type LoadSteps } from '../../domain/planner/types';
import { hardFrom, prefsOf } from '../../domain/planner/week';
import { t } from '../../i18n/en';
import { auNum } from '../../i18n/plannerV2.en';
import { Icon } from '../../ui/Icon';
import { ScreenDialog } from '../../ui/ScreenDialog';
import { fmtDay } from '../calendar/calendarUI';
import { bandName, sourceText } from './Effort';
import { canSetEffort } from './EffortSheet';
import { choice } from './fields';
import { LoadLevelsSheet } from './LevelsSheet';
import { LevelBadge, LevelBars, levelCell, LoadScaleBar, loadName, Legend, resultText } from './Levels';
import { LoadHelp } from './LoadHelp';
import { sumText } from './loadWords';
import { Compare, PastWeeks } from './LoadSheet';
import { LogSheet } from './LogSheet';
import { lookOf, STRIPES } from './look';
import { openItem, openPlanner, type LoadScope, type Plan } from './plannerUI';
import { LoadTargetsSheet } from './TargetsSheet';

const tl = t.planner.v2.load;
const tv = t.planner.v2.levels;
const Card = ({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) => <section aria-label={title} className={`min-w-0 rounded-3xl border border-line bg-surface p-4 ${className}`}>{children}</section>;
const soft = 'min-h-12 w-full rounded-2xl bg-surface-2 px-4 font-semibold';
const weekday = (d: string) => fmtDay(d, { weekday: 'long' });
const long = (d: string) => fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long' });

export function LoadWindow({ plan, date, scope: first = 'week', onClose }: { plan: Plan; date: string; scope?: LoadScope; onClose: () => void }) {
  const { ctx, data } = plan;
  const navigate = useNavigate();
  const levels = ctx.levels!;
  const [series, setSeries] = useState<Series>('forecast');
  const [scope, setScope] = useState<LoadScope>(first);
  const [at, setAt] = useState(date);
  const [panel, setPanel] = useState<'help' | 'log' | 'levels' | 'targets'>();
  const week = plan.weekOf(at);
  const [from, to] = scope === 'day' ? [at, at] : scope === 'week' ? [week, plusDays(week, 6)] : [firstOfMonth(at), plusDays(plusMonths(firstOfMonth(at), 1), -1)];
  const items = plan.counted(from, to);
  const p = progressOf(items, from, to, ctx.timeZone, data.today, ctx.now);
  const l = series === 'forecast' ? p.expected : series === 'logged' ? p.done : loadFor(items, from, to, ctx.timeZone, 'planned');
  const steps = scope === 'day' ? levels.scale(at).day : scope === 'week' ? levels.scale(at).week : levels.monthScale(at).month;
  const target = levels[scope](at);
  const rest = (d: string) => isRestDay(d, data.cal, data.schedule.filter((e) => e.date === d));
  const move = (dir: 1 | -1) => setAt(scope === 'month' ? plusMonths(firstOfMonth(at), dir) : plusDays(at, dir * (scope === 'day' ? 1 : 7)));
  const range = scope === 'day' ? fmtDay(at, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : scope === 'month' ? fmtDay(from, { month: 'long', year: 'numeric' }) : `${fmtDay(from, { day: 'numeric', month: 'short' })} – ${fmtDay(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const hard = hardFrom(prefsOf(data.cal.planner, week));
  const open = (i: PlanItem) => { if (i.session) { onClose(); navigate(`/history/${i.session.id}`); } else openItem(i); };
  const rate = (i: PlanItem) => (canSetEffort(i) && (i.source === 'app' || (i.end !== undefined && i.end > ctx.now)) ? openPlanner({ is: 'effort', id: i.id, date: i.date }) : open(i));
  // Without a known load: not rated, or over and elsewhere without a word about it.
  const unknown = [...new Map([...l.days.flatMap((d) => d.rows).filter((r) => r.au === undefined).map((r) => [r.i.id, r.i] as const), ...(p.over && series !== 'planned' ? items.filter((i) => i.source === 'external' && i.status === 'planned' && i.end !== undefined && i.end <= ctx.now).map((i) => [i.id, i] as const) : [])]).values()];
  const go = (d: string) => { setAt(d); setScope('day'); };
  const anyTarget = hasTargets(levels.targets(at)) || !!levels.month(at);
  return (
    <ScreenDialog label={tl.title} onClose={onClose}>
      <header className="pt-safe shrink-0 border-b border-line px-4 pb-2">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center"><h2 className="min-w-0 flex-1 text-xl font-bold">{tl.title}</h2><button type="button" onClick={() => setPanel('help')} aria-label={tl.help} title={tl.help} className="flex size-12 items-center justify-center text-muted"><Icon name="help" /></button><button type="button" onClick={() => setPanel('levels')} aria-label={tv.levels} title={tv.levels} className="flex size-12 items-center justify-center text-muted"><Icon name="settings" /></button><button type="button" onClick={onClose} aria-label={t.ui.close} className="flex size-12 items-center justify-center text-xl text-muted">✕</button></div>
          <div role="group" aria-label={t.planner.stats.scope} className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-0.5">{(['day', 'week', 'month'] as const).map((x) => <button key={x} type="button" aria-pressed={scope === x} onClick={() => setScope(x)} className={`min-h-11 rounded-lg px-3 font-semibold ${scope === x ? 'bg-accent text-on-accent' : ''}`}>{tv.scopes[x]}</button>)}</div>
          <div className="mt-1 flex items-center"><button type="button" onClick={() => move(-1)} aria-label={t.calendar.prev} className="size-11 text-2xl text-muted">‹</button><span className="flex-1 text-center font-semibold" role="status">{range}</span><button type="button" onClick={() => move(1)} aria-label={t.calendar.next} className="size-11 text-2xl text-muted">›</button></div>
        </div>
      </header>
      <div className="pb-safe flex-1 overflow-y-auto px-4 pt-3">
        <div className="mx-auto max-w-5xl space-y-4">
          <div role="group" aria-label={tl.title} className="grid grid-cols-3 gap-2">{([...SERIES].reverse()).map((s) => <button key={s} type="button" aria-pressed={series === s} onClick={() => setSeries(s)} className={choice(series === s)}>{tl.series[s]}</button>)}</div>
          <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
            <div className="min-w-0 space-y-4">
              <Hero p={p} l={l} series={series} steps={steps} target={target} day={scope === 'day' ? at : undefined} rest={scope === 'day' && rest(at)} levels={levels} unknown={unknown} onRate={rate} onTarget={() => setPanel('targets')}>
                {l.au > 0 && scope !== 'day' && <p className="mt-3 border-t border-line pt-3 text-[15px] tabular-nums">{tv.split(tv.au(l.appAu), tv.au(l.au - l.appAu)).map((x, k) => (k % 2 ? <b key={k}>{x}</b> : x))}</p>}
                <p className="mt-2 text-sm text-muted">{tl.seriesHelp[series]}{series !== 'logged' && l.days.some((d) => d.rows.some((r) => !r.logged && r.i.expected?.provisional)) && ` ${tl.provisional}`}</p>
                <button type="button" onClick={() => setPanel('log')} className={`mt-3 ${soft}`}>+ {tv.log}</button>
              </Hero>
              {scope === 'day' && anyTarget && <button type="button" onClick={() => setPanel('targets')} className={soft}>{tv.change}</button>}
            </div>
            <div className="min-w-0 space-y-4">
              {scope === 'day' && <Sessions l={l} onOpen={open} onRate={rate} />}
              {scope === 'week' && <WeekChart l={l} levels={levels} rest={rest} today={data.today} onDay={go} />}
              {scope === 'week' && <PerLevel l={p.over ? p.done : p.expected} levels={levels} week={week} hard={tl.hard(hardDays(l, hard))} onTargets={() => setPanel('targets')} />}
              {scope === 'month' && <MonthGrid l={l} plan={plan} levels={levels} today={data.today} onDay={go} />}
              {scope === 'month' && <MonthWeeks plan={plan} levels={levels} from={from} to={to} onWeek={(d) => { setAt(d); setScope('week'); }} />}
            </div>
          </div>
          {scope === 'week' && <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
            <PastWeeks plan={plan} week={week} series={series === 'forecast' ? 'logged' : series} onWeek={setAt} />
            <Card title={tl.compare}><h3 className="mb-2 font-bold">{tl.compare}</h3>{(() => { const done = items.filter((i) => i.status === 'completed' && !i.session && !i.adhoc); return done.length ? <ul className="space-y-3">{done.map((i) => <Compare key={i.id} i={i} />)}</ul> : <p className="text-muted">{tl.compareNone}</p>; })()}</Card>
          </div>}
          <p className="pb-4 text-sm text-muted">{tv.settingsSheet.intro} {tv.settingsSheet.note}</p>
        </div>
      </div>
      {panel === 'help' && <LoadHelp hard={hard} scale={levels.scale(data.today)} onClose={() => setPanel(undefined)} />}
      {panel === 'log' && <LogSheet plan={plan} date={scope === 'day' && at <= data.today ? at : undefined} onClose={() => setPanel(undefined)} />}
      {panel === 'levels' && <LoadLevelsSheet cal={data.cal} onClose={() => setPanel(undefined)} onTargets={() => setPanel('targets')} />}
      {panel === 'targets' && <LoadTargetsSheet cal={data.cal} date={at} onClose={() => setPanel(undefined)} />}
    </ScreenDialog>
  );
}

function Hero({ p, l, series, steps, target, day, rest, levels, unknown, onRate, onTarget, children }: { p: Progress; l: Load; series: Series; steps: LoadSteps; target: Range | 'rest' | undefined; day?: string; rest: boolean; levels: LevelsAt; unknown: PlanItem[]; onRate: (i: PlanItem) => void; onTarget: () => void; children: ReactNode }) {
  // Of something that is over, the result is what was done; what was only planned is said beside it.
  const shown = series === 'forecast' ? sumOf(p) : l;
  const level = levelOf(shown.au, steps);
  const provisional = (series === 'planned' || (series === 'forecast' && !p.over)) && l.days.some((d) => d.rows.some((r) => !r.logged && r.au !== undefined && r.i.expected?.provisional));
  const [done, planned] = series === 'planned' ? [0, l.au] : [p.done.au, series === 'logged' ? 0 : p.expected.au - p.done.au];
  const big = series === 'planned' ? l.au : p.done.au;
  const missing = series === 'forecast' ? p.missing : l.n - l.rated;
  const wanted = day && target && target !== 'rest' ? levels.targets(day).weekdays?.[weekdayOf(day)] : undefined;
  return (
    <Card title={tl.total}>
      {level ? <LevelBadge level={level} lead={tv.lead[p.over && series === 'forecast' ? 'logged' : series]} atLeast={missing > 0} provisional={provisional} /> : <p className={`font-semibold ${rest ? 'text-rest' : 'text-muted'}`}>{l.n ? tl.unrated : rest ? `☾ ${tl.rest}` : tl.empty}</p>}
      <p className="mt-1 tabular-nums" role="status"><span className="text-3xl font-black">{tv.au(big)}</span> <span className="text-muted">{series === 'planned' ? tv.planned : series === 'logged' || planned <= 0 ? tv.done : (p.over ? tv.doneOpen : tv.doneExpected)(tv.au(p.expected.au))}</span></p>
      <div className="mt-2"><LoadScaleBar done={done} planned={planned} steps={steps} target={target === 'rest' ? undefined : target} /></div>
      {series === 'forecast' && planned > 0 && <div className="mt-1"><Legend over={p.over} /></div>}
      <p className="mt-2">{target === undefined ? <><span className="text-muted">{tv.noTarget}</span> <button type="button" onClick={onTarget} className="min-h-11 font-semibold text-accent">{tv.setTarget}</button></> : <><b>{resultText(target, p)}</b>{target !== 'rest' && ` ${day ? tv.dayTarget(weekday(day), wanted && wanted !== 'rest' && 'level' in wanted ? tv.names[wanted.level] : undefined, tv.range(target)) : tv.yourTarget(tv.range(target))}`}</>}</p>
      {unknown.length > 0 && <div className="mt-2 rounded-2xl bg-surface-2 p-3 text-[15px]"><p>{tv.missing(unknown.length)}</p><p className="flex flex-wrap items-center justify-between gap-x-3"><span className="min-w-0 font-semibold">{fmtDay(unknown[0].date, { weekday: 'short' })}: {unknown[0].name}</span><button type="button" onClick={() => onRate(unknown[0])} className="min-h-11 font-semibold text-accent">{tv.setEffort}</button></p></div>}
      {children}
    </Card>
  );
}

function Sessions({ l, onOpen, onRate }: { l: Load; onOpen: (i: PlanItem) => void; onRate: (i: PlanItem) => void }) {
  const rows = l.days[0]?.rows ?? [];
  const steps = (r: LoadRow) => r.i.scale!.day;
  return (
    <Card title={tv.addsUp}>
      <h3 className="font-bold">{tv.addsUp}</h3>
      {!rows.length && <p className="mt-1 text-muted">{tv.none}</p>}
      <ul>{rows.map((r) => {
        const { i } = r;
        const level = r.au === undefined ? undefined : levelOf(r.au, steps(r));
        return (
          <li key={i.id} className="mt-3 border-t border-line pt-3 text-[15px] tabular-nums">
            <p className="flex gap-2 text-base font-semibold"><Icon name={lookOf(i).icon} className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 flex-1 break-words">{i.name}</span><span className="whitespace-nowrap">{r.au === undefined ? '–' : tv.au(r.au)}</span></p>
            <p className="text-muted">{sumText(i, r.effort, r.seconds, r.logged)}</p>
            <p className="flex flex-wrap items-center gap-x-3">{level && <LevelBadge level={level} provisional={!r.logged && i.expected?.provisional} />}{r.effort !== undefined && <span>{tv.effort(r.effort, bandName(r.effort))}</span>}{i.au !== undefined && <span>{tv.entered}</span>}</p>
            <p className="text-muted">{[i.startTime, r.logged ? tv.done : tv.stillPlanned].filter(Boolean).join(', ')}{!r.logged && r.effort !== undefined && `. ${sourceText(i.expected, i.source === 'external')}`}</p>
            <p className="flex gap-4">{r.au === undefined ? <button type="button" onClick={() => onRate(i)} className="min-h-11 font-semibold text-accent">{tv.setEffort}</button> : !r.logged && canSetEffort(i) && <button type="button" onClick={() => openPlanner({ is: 'effort', id: i.id, date: i.date })} className="min-h-11 font-semibold text-accent">{i.source === 'external' ? tl.try : t.planner.v2.effort.change}</button>}<button type="button" onClick={() => onOpen(i)} aria-label={`${tv.openSession}: ${i.name}`} className="min-h-11 font-semibold text-accent">{tv.openSession}</button></p>
          </li>
        );
      })}</ul>
    </Card>
  );
}

const doneOf = (d: Load['days'][number]) => d.rows.reduce((n, r) => n + (r.logged ? r.au ?? 0 : 0), 0);
function dayWords(d: Load['days'][number], steps: LoadSteps, rest: boolean): string {
  if (!d.rows.length) return rest ? tl.rest : tl.empty;
  const level = levelOf(d.au, steps);
  return [level ? (d.rated < d.n ? tv.atLeast(loadName(level)) : loadName(level)) : tl.missing, d.rated > 0 && tv.au(d.au), d.rows.some((r) => !r.logged) && tv.stillPlanned].filter(Boolean).join(', ');
}

const H = 150;
/** A bar per day with a line where Medium, High and Very high begin. */
function WeekChart({ l, levels, rest, today, onDay }: { l: Load; levels: LevelsAt; rest: (d: string) => boolean; today: string; onDay: (d: string) => void }) {
  const steps = levels.scale(l.days[0].date).day;
  const most = Math.max(steps.veryHigh * 1.08, ...l.days.map((d) => d.au));
  const y = (n: number) => (n / most) * H;
  // The words of two lines close together are kept apart.
  const names: { k: 'medium' | 'high' | 'veryHigh'; at: number }[] = [];
  for (const k of ['medium', 'high', 'veryHigh'] as const) names.push({ k, at: Math.max(y(steps[k]), (names.at(-1)?.at ?? -99) + 15) });
  return (
    <Card title={tv.perDay}>
      <h3 className="font-bold">{tv.perDay}</h3>
      <div className="relative mt-6 pr-16">
        <div aria-hidden className="absolute inset-x-0 top-0" style={{ height: H }}>
          {(['medium', 'high', 'veryHigh'] as const).map((k) => <span key={k} className="absolute right-16 left-0 border-t border-dashed border-muted/60" style={{ bottom: y(steps[k]) }} />)}
          {names.map(({ k, at }) => <span key={k} className="absolute right-0 w-15 translate-y-1/2 text-[12px] leading-4 text-muted" style={{ bottom: at }}>{tv.names[k]}</span>)}
        </div>
        <div className="relative grid grid-cols-7 gap-1">
          {l.days.map((d) => {
            const done = doneOf(d);
            const level = levelOf(d.au, steps);
            const quiet = rest(d.date);
            return (
              <button key={d.date} type="button" onClick={() => onDay(d.date)} aria-label={`${long(d.date)}: ${dayWords(d, steps, quiet)}`} className={`flex min-w-0 flex-col items-center rounded-lg pb-1 ${d.date === today ? 'bg-accent/10' : ''}`}>
                <span aria-hidden className="flex w-full flex-col items-center justify-end border-b-2 border-text/70" style={{ height: H }}>
                  <span className="text-[12px] leading-4 font-semibold tabular-nums">{d.rated ? `${d.rated < d.n ? '≥' : ''}${auNum(d.au)}` : d.rows.length ? '?' : ''}</span>
                  <span className="w-4/5 max-w-10 overflow-hidden rounded-t" style={{ height: Math.max(0, y(d.au)) }}><span className="block" style={{ height: y(d.au - done), background: STRIPES }} /><span className="block bg-accent" style={{ height: y(done) }} /></span>
                </span>
                <span aria-hidden className={`mt-1 text-[13px] font-semibold ${d.date === today ? 'text-accent' : ''}`}>{fmtDay(d.date, { weekday: 'short' })}</span><span aria-hidden className="text-[13px] tabular-nums">{Number(d.date.slice(8))}</span>
                <span aria-hidden className="flex h-5 items-center">{!d.rows.length && quiet ? <span className="text-sm font-bold text-rest">☾</span> : <LevelBars level={level} />}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">{tv.tapDay}</p>
    </Card>
  );
}

function PerLevel({ l, levels, week, hard, onTargets }: { l: Load; levels: LevelsAt; week: string; hard: string; onTargets: () => void }) {
  const have = daysPerLevel(l, levels.scale);
  const want = levels.targets(week).days;
  const some = LOAD_LEVELS.some((x) => want?.[x]);
  const short = LOAD_LEVELS.map((x) => ({ x, n: (want?.[x] ?? 0) - have[x].done - have[x].planned })).filter((x) => x.n > 0);
  const box = 'size-4 rounded';
  return (
    <Card title={tv.daysTitle}>
      <h3 className="font-bold">{tv.daysTitle}</h3>
      <ul className="mt-2">{LOAD_LEVELS.map((x) => {
        const { done, planned } = have[x];
        const n = want?.[x] ?? 0;
        return (
          <li key={x} className="flex min-h-9 items-center gap-2 tabular-nums"><span className="sr-only">{tv.daySay(loadName(x), done, planned, n)}</span>
            <span aria-hidden className="flex w-28 shrink-0 items-center gap-2"><LevelBars level={x} />{tv.names[x]}</span>
            <span aria-hidden className="flex flex-1 flex-wrap gap-1">{Array.from({ length: done }, (_, k) => <span key={k} className={`${box} bg-accent`} />)}{Array.from({ length: planned }, (_, k) => <span key={`p${k}`} className={box} style={{ background: STRIPES }} />)}{Array.from({ length: Math.max(0, n - done - planned) }, (_, k) => <span key={`w${k}`} className={`${box} border-2 border-muted`} />)}</span>
            <span aria-hidden className="font-semibold">{n ? tv.daysOf(done + planned, n) : done + planned}</span>
          </li>
        );
      })}</ul>
      <p className="mt-1 text-[15px] text-muted">{some ? (short.length ? short.map(({ x, n }) => tv.daysMore(n, tv.names[x])).join(' ') : tv.daysAll) : tv.daysHelp} {hard}.</p>
      <button type="button" onClick={onTargets} className={`mt-3 ${soft}`}>{hasTargets(levels.targets(week)) ? tv.change : tv.setTarget}</button>
    </Card>
  );
}

function MonthGrid({ l, plan, levels, today, onDay }: { l: Load; plan: Plan; levels: LevelsAt; today: string; onDay: (d: string) => void }) {
  const first = l.days[0].date;
  const lead = Array.from({ length: 7 }, (_, k) => plusDays(plan.weekOf(first), k));
  const gap = lead.indexOf(first);
  return (
    <Card title={tv.everyDay} className="px-3!">
      <h3 className="px-1 font-bold">{tv.everyDay}</h3>
      <div aria-hidden className="mt-2 grid grid-cols-7 text-center text-[13px] text-muted">{lead.map((d) => <span key={d}>{fmtDay(d, { weekday: 'short' })}</span>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: gap }, (_, k) => <span key={k} />)}
        {l.days.map((d) => {
          const steps = levels.scale(d.date).day;
          const level = levelOf(d.au, steps);
          const open = d.rows.some((r) => !r.logged);
          return (
            <button key={d.date} type="button" onClick={() => onDay(d.date)} aria-label={`${long(d.date)}: ${dayWords(d, steps, false)}`} aria-current={d.date === today ? 'date' : undefined} style={level && levelCell(level)}
              className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-xl leading-tight tabular-nums ${level ? '' : 'bg-surface-2'} ${open ? 'border-2 border-dashed border-current' : ''} ${d.date === today ? 'outline-2 outline-offset-1 outline-text' : ''}`}>
              <span className="text-[15px] font-bold">{Number(d.date.slice(8))}</span><span className="text-[12px]">{d.rated ? `${d.rated < d.n ? '≥' : ''}${auNum(d.au)}` : d.rows.length ? '?' : '–'}</span>
            </button>
          );
        })}
      </div>
      <p aria-hidden className="mt-3 flex flex-wrap gap-x-3 gap-y-1 px-1 text-[13px]">{LOAD_LEVELS.map((x) => <span key={x} className="inline-flex items-center gap-1.5"><span className="size-4 rounded" style={levelCell(x)} />{tv.names[x]}</span>)}</p>
      <p className="mt-1 px-1 text-[13px] text-muted">{tv.dashed}</p>
    </Card>
  );
}

function MonthWeeks({ plan, levels, from, to, onWeek }: { plan: Plan; levels: LevelsAt; from: string; to: string; onWeek: (d: string) => void }) {
  const { ctx, data } = plan;
  const rows: { a: string; b: string; week: string; p: Progress; target?: Range }[] = [];
  for (let w = plan.weekOf(from); w <= to; w = plusDays(w, 7)) {
    const a = w < from ? from : w, end = plusDays(w, 6), b = end > to ? to : end;
    rows.push({ a, b, week: w, p: progressOf(plan.counted(a, b), a, b, ctx.timeZone, data.today, ctx.now), target: levels.week(w) });
  }
  const most = Math.max(...rows.flatMap((r) => [r.p.expected.au, (r.target?.end ?? r.target?.min ?? 0) * 1.1]), 1);
  const x = (n: number) => `${Math.min(100, (n / most) * 100)}%`;
  const some = rows.some((r) => r.target);
  return (
    <Card title={some ? tv.byWeek : tv.byWeekPlain}>
      <h3 className="font-bold">{some ? tv.byWeek : tv.byWeekPlain}</h3>
      <ul>{rows.map(({ a, b, week, p, target }) => {
        const whole = a === week && b === plusDays(week, 6);
        const l = sumOf(p);
        const level = whole ? levelOf(l.au, levels.scale(week).week) : undefined;
        const words = !whole ? tv.part : [level ? `${tv.lead[p.over ? 'logged' : 'forecast']}: ${p.missing ? tv.atLeast(loadName(level)) : loadName(level)}.` : l.n ? `${tl.unrated}.` : `${tl.empty}.`, l.n || p.over ? resultText(target, p) : undefined].filter(Boolean).join(' ');
        return (
          <li key={week} className="border-t border-line py-2 first:border-0">
            <button type="button" onClick={() => onWeek(week < from ? from : week)} className="block min-h-11 w-full text-left tabular-nums">
              <span className="flex justify-between gap-2 font-semibold"><span>{a === b ? fmtDay(a, { day: 'numeric', month: 'short' }) : `${Number(a.slice(8))} – ${fmtDay(b, { day: 'numeric', month: 'short' })}`}</span><span>{tv.au(l.au)}</span></span>
              <span aria-hidden className="relative mt-1 block h-2.5 overflow-hidden rounded bg-surface-2"><span className="absolute inset-y-0 left-0 flex" style={{ width: x(p.expected.au) }}><span className="bg-accent" style={{ flexGrow: p.done.au }} /><span style={{ flexGrow: p.expected.au - p.done.au, background: STRIPES }} /></span>{whole && target && [target.min, target.end].map((n) => n !== undefined && <span key={n} className="absolute inset-y-0 w-0.5 bg-text" style={{ left: x(n) }} />)}</span>
              <span className="mt-0.5 block text-[15px] text-muted">{words}</span>
            </button>
          </li>
        );
      })}</ul>
      {some && <p className="mt-1 text-sm text-muted">{tv.between}</p>}
    </Card>
  );
}
