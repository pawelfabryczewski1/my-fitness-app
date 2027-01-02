import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { plusDays } from '../../domain/calendar/time';
import { levelOf, progressOf, sumOf } from '../../domain/planner/levels';
import { loadFor } from '../../domain/planner/load';
import { issuesOf, weekState, weekView } from '../../domain/planner/week';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Icon } from '../../ui/Icon';
import { primary } from './fields';
import { LevelBars, loadName, resultText } from './Levels';
import { loadText } from './LoadSheet';
import { openPlanner, type Plan } from './plannerUI';
import { FourReview, Frame } from './ReviewSheet';
import { TimeBar, weekRange } from './WeekSummary';

const tf = t.planner.v2.four;
/** Four weeks from the one in view, each with its own games, limits and targets. */
export function FourSheet({ plan, date, planning, onClose }: { plan: Plan; date: string; planning?: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const first = plan.weekOf(date);
  const weeks = useMemo(() => [0, 7, 14, 21].map((n) => plusDays(first, n)), [first]);
  const rows = useMemo(() => (planning ? [] : weeks.map((w) => ({ s: weekState(plan.ctx, w), issues: issuesOf(weekView(plan.ctx, w)).length, load: loadFor(plan.counted(w, plusDays(w, 6)), w, plusDays(w, 6), plan.ctx.timeZone), progress: plan.ctx.levels && progressOf(plan.counted(w, plusDays(w, 6)), w, plusDays(w, 6), plan.ctx.timeZone, plan.data.today, plan.ctx.now) }))), [plan, weeks, planning]);
  if (planning) return <FourReview plan={plan} weeks={weeks} onBack={() => openPlanner({ is: 'four', date })} onClose={onClose} />;
  const open = (w: string) => { onClose(); navigate(`/calendar?date=${w}`, { state: { four: date } }); };
  return (
    <Frame title={`${tf.title}: ${weekRange(first).split(' – ')[0]} – ${weekRange(weeks[3]).split(' – ')[1]}`} onClose={onClose} footer={<button type="button" onClick={() => openPlanner({ is: 'four', date, plan: true })} className={`${primary} mb-3`}>{tf.plan}</button>}>
      <ul className="space-y-3">
        {rows.map(({ s, issues, load, progress }) => {
          const levels = plan.ctx.levels;
          const l = progress ? sumOf(progress) : load;
          const level = levels && levelOf(l.au, levels.scale(s.week).week);
          const result = progress && resultText(levels?.week(s.week), progress);
          const own = !!plan.data.cal.planner?.weeks?.[s.week];
          const have = s.targets.reduce((n, x) => n + Math.min(x.have, x.n), 0);
          const all = s.targets.reduce((n, x) => n + x.n, 0);
          const range = weekRange(s.week);
          return (
            <li key={s.week}>
              <button type="button" onClick={() => open(s.week)} className="block w-full rounded-3xl border border-line bg-surface p-4 text-left tabular-nums">
                <span className="sr-only">{tf.open(range)}. </span>
                <span className="flex items-baseline gap-2"><span className="flex-1 text-lg font-bold">{range}{own && <span className="ml-2 text-[13px] font-normal text-muted">{tf.own}</span>}</span><span className="font-semibold">{planLen(s.stats.sec)}</span><span aria-hidden className="text-accent">›</span></span>
                <span className="my-2 block"><TimeBar s={s} /></span>
                <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[15px] text-muted">
                  <span>{t.planner.external} {planLen(s.stats.external.sec)}</span><span>{t.planner.app} {planLen(s.stats.app.sec)}</span>
                  {s.limit !== undefined && <span className={s.spent > s.limit ? 'font-semibold text-ready' : ''}>{s.spent > s.limit ? tf.over(planLen(s.spent - s.limit)) : tf.left(planLen(s.limit - s.spent))}</span>}
                  <span className="inline-flex items-center gap-1"><Icon name="trophy" className="size-4" />{tf.games(s.games)}</span><span>{all ? tf.targets(have, all) : tf.noTargets}</span>{l.n > 0 && <span className="inline-flex items-center gap-1.5">{level && <><LevelBars level={level} />{loadName(level)},</>} {loadText(l)}</span>}{l.n > 0 && result && <span>{result.replace(/\.$/, '')}</span>}
                  <span className={issues ? 'font-semibold text-text' : ''}>{issues > 0 && <span aria-hidden className="text-ready">⚠ </span>}{tf.issues(issues)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-[15px] text-muted tabular-nums">{tf.total}: <b className="text-text">{planLen(rows.reduce((n, r) => n + r.s.stats.sec, 0))}</b></p>
    </Frame>
  );
}
