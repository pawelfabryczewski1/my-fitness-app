// What a day becomes with a training on it, before anything is saved.
import { levelOf, progressOf, sumOf } from '../../domain/planner/levels';
import { countedItems } from '../../domain/planner/plan';
import type { PlanContext } from '../../domain/planner/changes';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';
import { LevelBars, LoadScaleBar, resultText } from './Levels';
import type { Plan } from './plannerUI';

const tv = t.planner.v2.levels;
/** `ctx`: the plan without the training, where it is being moved. `au` missing = its effort isn't known. */
export function DayPreview({ plan, ctx = plan.ctx, date, au }: { plan: Plan; ctx?: PlanContext; date: string; au?: number }) {
  const levels = ctx.levels;
  if (!levels || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const p = progressOf(countedItems(ctx, date, date), date, date, ctx.timeZone, plan.data.today, ctx.now);
  const now = sumOf(p);
  const day = fmtDay(date, { weekday: 'long' });
  const steps = levels.scale(date).day;
  const target = levels.day(date);
  if (au === undefined) return <p role="status" className="text-[15px] text-muted">{tv.previewUnknown(day)}</p>;
  const level = levelOf(now.au + au, steps);
  const next = { ...p, over: false, expected: { ...p.expected, au: now.au + au, n: now.n + 1, rated: now.rated + 1 } };
  return (
    <div role="status" className="rounded-2xl border border-line p-3 text-[15px]">
      {level && <p className="flex gap-2"><LevelBars level={level} className="mt-0.5 size-5" /><span><b>{(level === levelOf(now.au, steps) ? tv.previewStays : tv.preview)(day, tv.names[level])}</b> {tv.previewSum(tv.au(now.au), tv.au(now.au + au))}{now.rated < now.n && ` ${tv.previewAtLeast}`}</span></p>}
      <div className="mt-2"><LoadScaleBar done={p.done.au} planned={now.au - p.done.au + au} steps={steps} target={target === 'rest' ? undefined : target} /></div>
      {target && <p>{resultText(target, next)}</p>}
    </div>
  );
}
