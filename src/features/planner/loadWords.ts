import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { bandName } from './Effort';

const tv = t.planner.v2.levels;
/** "120 min, 100 productive × effort 6". */
export function sumText(i: PlanItem, effort: number | undefined, seconds: number | undefined, logged: boolean): string {
  if (effort === undefined) return seconds === undefined ? tv.timeUnknown : logged ? tv.minutes(planLen(seconds)) : planLen(i.seconds);
  if (seconds === undefined) return `${tv.effort(effort, bandName(effort))}, ${tv.timeUnknown}`;
  return !logged && Math.round(seconds) < Math.round(i.seconds) ? tv.sumPart(planLen(i.seconds), planLen(seconds), effort) : tv.sum(planLen(seconds), effort);
}

