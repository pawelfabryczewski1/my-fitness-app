import { loadOf } from '../../domain/planner/effort';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { auNum } from '../../i18n/plannerV2.en';

/** "Planned 6/10 for 120 min · Reported 8/10 for 105 min · 120 AU above plan", with what is missing named. */
export function compareText(i: Pick<PlanItem, 'plan' | 'reported' | 'actualSec' | 'au'>): { line: string; diff: string; planned?: number; logged?: number } {
  const tr = t.planner.v2.rate;
  const planned = i.plan?.effort === undefined ? undefined : loadOf(i.plan.effort, i.plan.seconds);
  const logged = i.au !== undefined ? i.au : i.reported === undefined || i.actualSec === undefined ? undefined : loadOf(i.reported, i.actualSec);
  const line = [i.plan && tr.planned(i.plan.effort === undefined ? '–' : `${i.plan.effort}/10`, planLen(i.plan.seconds)), i.au !== undefined ? `${t.planner.v2.levels.au(i.au)}, ${t.planner.v2.levels.entered.toLowerCase()}` : (i.reported !== undefined || i.actualSec !== undefined) && tr.reported(i.reported === undefined ? '–' : `${i.reported}/10`, i.actualSec === undefined ? '–' : planLen(i.actualSec))].filter(Boolean).join(' · ');
  const d = planned !== undefined && logged !== undefined ? Math.round(logged - planned) : undefined;
  return { line, planned, logged, diff: i.au === undefined && i.reported === undefined ? tr.noRating : i.au === undefined && i.actualSec === undefined ? tr.noMinutes : d === undefined ? tr.noPlan : d > 0 ? tr.above(auNum(d)) : d < 0 ? tr.below(auNum(-d)) : tr.equal };
}
