import { useDraggable, useDroppable } from '@dnd-kit/core';
import { isRestDay } from '../../domain/calendar/day';
import { firstOfMonth, plusDays, plusMonths } from '../../domain/calendar/time';
import type { PlanItem } from '../../domain/planner/plan';
import { planStats } from '../../domain/planner/stats';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Icon } from '../../ui/Icon';
import { fmtDay } from '../calendar/calendarUI';
import { DayPlan, sessionsOn } from './DayPlan';
import { lookOf, markOf } from './look';
import { briefName } from './PlanCard';
import { short } from './WeekBoard';
import { openPlanner, type Plan } from './plannerUI';
import { Fragment } from 'react';
import { levelOf } from '../../domain/planner/levels';
import { loadFor } from '../../domain/planner/load';
import { plannerV2On } from './flag';
import { LevelBars, loadName } from './Levels';
import { loadText } from './LoadSheet';
import { reasonText } from './reasons';
import { weekRange } from './WeekSummary';

const tp = t.planner;
/** Whole weeks around a month, as many as it needs. */
export function monthDays(date: string, weekOf: (d: string) => string): string[] {
  const first = firstOfMonth(date);
  const last = plusDays(plusMonths(first, 1), -1);
  const out: string[] = [];
  for (let d = weekOf(first); d <= plusDays(weekOf(last), 6); d = plusDays(d, 1)) out.push(d);
  return out;
}

function Mark({ i, warn }: { i: PlanItem; warn: boolean }) {
  const can = i.source === 'app' && !i.locked;
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: i.id, disabled: !can });
  const look = lookOf(i);
  return (
    <span ref={setNodeRef} {...(can ? listeners : {})} className={`pointer-events-auto flex items-center gap-1 truncate rounded-md border px-1 py-0.5 text-[13px] leading-5 font-semibold ${can ? 'cursor-grab' : ''} ${isDragging ? 'opacity-30' : i.status === 'skipped' ? 'line-through opacity-60' : ''}`} style={{ ...look.card, color: look.ink }}>
      <Icon name={i.status === 'completed' ? 'check' : look.icon} className="size-4 shrink-0" /><span className="truncate">{i.startTime && <span className="tabular-nums max-[1599px]:hidden">{i.startTime} </span>}{briefName(i)}</span>{warn && <span className="ml-auto shrink-0 text-ready">⚠</span>}{i.locked && i.source === 'app' && <Icon name="lock" className={`size-3.5 shrink-0 ${warn ? '' : 'ml-auto'}`} />}
    </span>
  );
}

function Cell({ plan, date, inMonth, items, board, chosen, onPick }: { plan: Plan; date: string; inMonth: boolean; items: PlanItem[]; board: boolean; chosen: boolean; onPick: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}` });
  const { data, ctx } = plan;
  const sec = planStats(plan.counted(date, date), date, date, ctx.timeZone).sec;
  const rest = isRestDay(date, data.cal, data.schedule.filter((e) => e.date === date));
  const today = date === data.today;
  const extra = sessionsOn(plan, date).length;
  const most = board ? 3 : 4;
  const protectedDay = items.some((i) => i.source !== 'app');
  const label = [fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' }), rest && t.calendar.restDay, sec > 0 && tp.dayTotal(planLen(sec)), items.map((i) => { const w = plan.warn(i); return `${i.name}${i.locked && i.source === 'app' ? ` (${tp.locked})` : ''}${w ? ` ${reasonText(w)}` : ''}`; }).join(', ') || tp.nothing].filter(Boolean).join(', ');
  return (
    <div ref={setNodeRef} className={`relative min-w-0 rounded-lg border ${board ? 'min-h-28 rounded-xl' : 'min-h-17'} ${chosen ? 'border-accent ring-1 ring-accent' : 'border-line'} ${today ? 'bg-accent/10' : inMonth ? 'bg-surface' : 'bg-transparent opacity-55'} ${isOver ? 'ring-2 ring-accent' : ''}`}>
      <button type="button" onClick={onPick} aria-label={label} aria-pressed={chosen} aria-current={today ? 'date' : undefined} className="absolute inset-0 rounded-[inherit]" />
      <div className={`pointer-events-none relative ${board ? 'space-y-1 p-1.5' : 'p-1'}`} aria-hidden>
        <div className={`flex items-center justify-between ${board ? 'text-[15px]' : 'text-[13px]'}`}><span className={today ? 'font-bold text-accent' : 'font-semibold'}>{Number(date.slice(8))}{!board && items.some((i) => plan.warn(i)) && <span className="ml-0.5 text-ready">⚠</span>}</span>{rest ? <span className="font-bold text-rest">☾</span> : !board && protectedDay ? <Icon name={items.some((i) => i.kind === 'game') ? 'trophy' : 'lock'} className="size-3.5 text-muted" /> : board && sec > 0 && <span className="text-[13px] text-muted tabular-nums">{planLen(sec)}</span>}</div>
        {board ? items.slice(0, most).map((i) => <Mark key={i.id} i={i} warn={!!plan.warn(i)} />) : <div className="mt-0.5 flex flex-wrap gap-0.5">{items.slice(0, most).map((i) => <span key={i.id} className={`size-2.5 ${i.source === 'app' ? 'rounded-full' : 'rounded-xs'}`} style={{ background: markOf(i) }} />)}</div>}
        {items.length > most && <span className="block text-xs font-semibold text-muted">+{items.length - most}</span>}
        {extra > 0 && <span className="block text-xs font-semibold text-done">✓ {extra}</span>}
        {!board && sec > 0 && <span className="block text-[11px] leading-4 text-muted tabular-nums">{short(sec)}</span>}
      </div>
    </div>
  );
}

/** The week of a row in one line, and the way to look at it. */
function WeekLine({ plan, week }: { plan: Plan; week: string }) {
  const to = plusDays(week, 6);
  const items = plan.counted(week, to);
  const l = loadFor(items, week, to, plan.ctx.timeZone, to < plan.data.today ? 'logged' : week <= plan.data.today ? 'forecast' : 'planned');
  const n = items.filter((i) => plan.warn(i)).length;
  if (!l.n) return null;
  const level = plan.ctx.levels && levelOf(l.au, plan.ctx.levels.scale(week).week);
  const over = to < plan.data.today;
  return (
    <button type="button" onClick={() => openPlanner(over ? { is: 'load', date: week } : { is: 'review', week })} aria-label={`${over ? tp.v2.load.title : tp.v2.summary.review}: ${weekRange(week)}, ${planLen(l.seconds)}, ${[level && loadName(level), loadText(l)].filter(Boolean).join(', ')}, ${tp.v2.four.issues(n)}`}
      className="col-span-7 mb-1 flex min-h-9 items-center justify-end gap-x-3 rounded-lg px-2 text-[13px] text-muted tabular-nums"><span>{planLen(l.seconds)}</span>{level && <LevelBars level={level} />}<span>{level && `${t.planner.v2.levels.names[level]} · `}{loadText(l)}</span>{n > 0 && <span className="font-semibold text-text"><span className="text-ready">⚠</span> {n}</span>}<span className="text-accent">›</span></button>
  );
}

/** A month at a glance; the chosen day opens beside it, or below it on a phone. */
export function MonthBoard({ plan, date, show, onOpen, onDay, board }: { plan: Plan; date: string; show: (i: PlanItem) => boolean; onOpen: (i: PlanItem) => void; onDay: (d: string) => void; board: boolean }) {
  const cells = monthDays(date, plan.weekOf);
  const items = plan.items(cells[0], cells.at(-1)!).filter(show);
  return (
    <div className={board ? 'grid grid-cols-[minmax(0,1fr)_clamp(300px,27%,400px)] items-start gap-5' : ''}>
      <div className="min-w-0">
        <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-[13px] text-muted">{cells.slice(0, 7).map((d) => <span key={d}>{fmtDay(d, { weekday: board ? 'short' : 'narrow' })}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, k) => <Fragment key={d}><Cell plan={plan} date={d} inMonth={d.slice(0, 7) === date.slice(0, 7)} items={items.filter((i) => i.date === d)} board={board} chosen={d === date} onPick={() => onDay(d)} />{k % 7 === 6 && plannerV2On() && <WeekLine plan={plan} week={cells[k - 6]} />}</Fragment>)}
        </div>
      </div>
      <div className={board ? 'sticky top-0 rounded-3xl border border-line bg-surface/40 p-3' : 'mt-4'}><DayPlan key={date} plan={plan} date={date} show={show} onOpen={onOpen} stacked={board} /></div>
    </div>
  );
}
