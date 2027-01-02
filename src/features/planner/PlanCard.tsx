import { Fragment, type ReactNode } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Icon } from '../../ui/Icon';
import { fmtDay } from '../calendar/calendarUI';
import { LevelBadge } from '../workouts/WorkoutMeta';
import { EffortMark, effortWords, shownEffort } from './Effort';
import { CardLoad, loadWords } from './Levels';
import { lookOf } from './look';
import { reasonText } from './reasons';
import type { Reason } from '../../domain/planner/week';

const tp = t.planner;
export const lenOf = (i: Pick<PlanItem, 'approx' | 'seconds'>) => `${i.approx ? tp.about : ''}${planLen(i.seconds)}`;
export const timeOf = (i: PlanItem) => (i.source === 'app' ? [i.startTime ?? t.calendar.anytime, lenOf(i)].join(' · ') : i.adhoc ? [i.startTime, i.actualSec ? planLen(i.actualSec) : t.planner.v2.levels.timeUnknown].filter(Boolean).join(' · ') : i.startTime ? `${i.startTime}–${i.endTime}` : tp.allDay);

/** Without "(Beginner)" at the end where the level stands beside it anyway. */
export const briefName = (i: PlanItem) => { const end = i.level && ` (${t.difficulty[i.level]})`; return end && i.name.endsWith(end) ? i.name.slice(0, -end.length) : i.name; };

/** All of it in words: full date, start and end, kind, level, state. */
export function spoken(i: PlanItem, warn?: Reason): string {
  const effort = shownEffort(i);
  return [
    i.name, lookOf(i).label, fmtDay(i.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), i.adhoc ? timeOf(i) : i.startTime ? tp.until(i.startTime, i.endTime!) : i.source === 'app' ? tp.noTime : tp.allDay,
    i.source === 'app' && lenOf(i), i.level && t.difficulty[i.level], t.calendar.status[i.status], i.repeats && tp.repeats, i.locked && i.status !== 'completed' && tp.locked, effort && effortWords(effort), loadWords(i), warn && reasonText(warn),
  ].filter(Boolean).join(', ');
}

/** Status, repeat and lock as signs of their own, so colour never says it alone. */
function Signs({ i, warn }: { i: PlanItem; warn?: Reason }) {
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1" aria-hidden>
      {warn && <span className="text-sm leading-none text-ready">⚠</span>}
      {i.review && <span className="font-black text-ready">!</span>}
      {i.status === 'completed' && <Icon name="check" className={`size-4.5 ${i.source === 'app' ? 'text-done' : ''}`} />}
      {i.locked && i.status !== 'completed' && <Icon name="lock" className="size-4" />}
    </span>
  );
}

/** One thing on the plan. `wide`: the row of a phone or a list, with the time at the side. */
export function PlanCard({ i, onOpen, wide, drag, extra, warn }: { i: PlanItem; warn?: Reason; onOpen: () => void; wide?: boolean; drag?: boolean; extra?: ReactNode }) {
  const look = lookOf(i);
  const can = !!drag && i.source === 'app' && !i.locked;
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: i.id, disabled: !can });
  const effort = shownEffort(i);
  const quiet = look.dark ? 'opacity-90' : 'text-muted';
  return (
    <button ref={setNodeRef} {...(can ? listeners : {})} type="button" onClick={onOpen} aria-label={spoken(i, warn)} data-plan={i.source} title={wide ? undefined : i.name}
      className={`@container block w-full rounded-xl border p-2 text-left ${can ? 'cursor-grab active:cursor-grabbing' : ''} ${isDragging ? 'opacity-30' : i.status === 'skipped' ? 'opacity-60' : ''}`} style={look.card}>
      <span className="flex items-center gap-1.5 text-[13px] leading-5 font-semibold" style={{ color: look.ink }}>
        <Icon name={look.icon} className="size-4.5 shrink-0" /><span className="min-w-0 truncate">{look.label}</span>
        {wide && <span className="ml-auto shrink-0 text-[15px] tabular-nums">{timeOf(i)}</span>}
        {wide ? <span className="contents [&>span]:ml-0"><Signs i={i} warn={warn} /></span> : <Signs i={i} warn={warn} />}
      </span>
      <span className={`mt-0.5 line-clamp-2 leading-snug font-bold break-words hyphens-auto ${wide ? 'text-[17px]' : 'text-[15px]'} ${i.status === 'skipped' ? 'line-through' : ''}`}>{(wide ? i.name : briefName(i)) || t.calendar.workoutGone}</span>
      {!wide && <span className="mt-1 block text-[13px] tabular-nums" style={{ color: look.ink }}>{timeOf(i).split(' · ').map((x, k, a) => <Fragment key={k}>{k > 0 && ' '}<span className="whitespace-nowrap">{x}{k < a.length - 1 && ' ·'}</span></Fragment>)}</span>}
      <span className={`mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] ${quiet}`}>
        {(i.status === 'missed' || i.status === 'skipped') && <span className={`rounded bg-surface px-1 text-xs font-bold ${i.status === 'missed' ? 'text-ready' : 'text-muted'}`}>{t.calendar.status[i.status]}</span>}
        {i.level && <span className="max-w-full overflow-hidden @max-[104px]:text-[10px] @max-[104px]:tracking-tight @max-[104px]:[&>span]:gap-0.5"><LevelBadge level={i.level} /></span>}
        {i.repeats && <span className="inline-flex items-center gap-1"><Icon name="repeat" className="size-3.5" />{i.source === 'app' ? tp.legend.repeats : tp.weekly}</span>}
        {i.occurrence && i.occurrence.beforeMin > 0 && <span>{tp.buffer.before(i.occurrence.beforeMin)}</span>}
        {i.occurrence && i.occurrence.afterMin > 0 && <span>{tp.buffer.after(i.occurrence.afterMin)}</span>}
        {i.status === 'completed' && !i.adhoc && i.actualSec !== undefined && <span className={look.dark ? '' : 'font-semibold text-done'}>{t.calendar.trainedFor(planLen(i.actualSec))}</span>}
        {extra}
      </span>
      <CardLoad i={i} wide={wide} plain={look.dark} />
      {effort && (wide || !i.scale || effort.value === undefined) && <span className={`mt-1 block text-[13px] ${look.dark ? '' : 'text-text'}`}><EffortMark e={effort} long={wide} /></span>}
    </button>
  );
}
