// Why something doesn't keep to what you asked for, in one sentence.
import type { Issue, Reason } from '../../domain/planner/week';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { gapLen } from '../../i18n/plannerV2.en';
import { fmtDay } from '../calendar/calendarUI';
import { briefName } from './PlanCard';

const tr = t.planner.v2.reason;
export function reasonText(r: Reason): string {
  switch (r.kind) {
    case 'overlap': return `${tr.overlap(r.with.name)}.`;
    case 'lost': return `${tr.lost}.`;
    case 'less': return `${tr.less(r.max)}.`;
    case 'light': return `${r.effort === undefined ? tr.lightUnknown : tr.light(`${r.effort}/10`, r.max)}.`;
    case 'match': return tr.match(gapLen(r.gapSec), tr.match_(fmtDay(r.game.date, { weekday: 'long' })), r.hours);
    case 'matchDay': return tr.matchDay;
    case 'rest': return tr.rest;
    case 'hours': return tr.hours;
    case 'timeNeeded': return tr.timeNeeded;
    case 'matchEffort': return tr.matchEffort(r.effort, r.max);
    case 'dayEffort': return tr.dayEffort(r.effort, r.max);
    case 'hardRun': return tr.hardRun(r.days, r.max);
    case 'unverified': return tr.unverified;
  }
}
export const sentence = (i: PlanItem, r: Reason) => tr.sentence(fmtDay(i.date, { weekday: 'long' }), briefName(i), reasonText(r));
export const issueText = (x: Issue) => `${sentence(x.item, x.reason)}${x.hold ? ` ${tr[x.hold]}` : ''}`;
