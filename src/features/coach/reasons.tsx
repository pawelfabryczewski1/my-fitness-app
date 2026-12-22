import { regionLabel } from '../../domain/calendar/regions';
import { MUSCLE_GROUPS, TYPE_KINDS } from '../../domain/search/workoutFilters';
import type { Reason } from '../../domain/coach/suggest';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';

const ts = t.coach.suggest;
const tr = t.coach.reasons;
export const listOf = (words: string[], type: 'conjunction' | 'disjunction' = 'conjunction') => new Intl.ListFormat('en-GB', { type }).format(words);
const kindLabel = (k: string) => (TYPE_KINDS.find((x) => x.key === k)?.label ?? k.replace(/^tag:/, '')).toLowerCase();
const muscleGroup = (k: string) => (MUSCLE_GROUPS.find((g) => g.key === k)?.label ?? k).toLowerCase();

export function reasonText(r: Reason, equipmentLabel: (key: string) => string = (k) => k): string {
  switch (r.kind) {
    case 'planned': return ts.planned;
    case 'missed': return ts.missed(fmtDay(r.date, { weekday: 'long' }));
    case 'behind': return ts.behind(r.journey, r.by);
    case 'journey': return ts.journey(r.journey, r.done, r.perWeek);
    case 'lastDone': return ts.lastDone(r.days);
    case 'favourite': return ts.favourite;
    case 'fresh': return ts.fresh(listOf(r.yesterday.map(regionLabel)));
    case 'overlap': return ts.overlap(listOf(r.regions.map(regionLabel)));
    case 'hardYesterday': return ts.hardYesterday(r.rpe);
    case 'match': return ts.match[r.when];
    case 'neverDone': return tr.neverDone;
    case 'doneToday': return tr.doneToday;
    case 'time': return r.minutes <= r.have + 1 ? tr.fits(r.minutes, r.have) : tr.tooLong(r.minutes, r.have);
    case 'goal': return (r.ok ? tr.goal : tr.notGoal)(t.coach.profile.goals[r.goal].toLowerCase());
    case 'category': return (r.ok ? tr.category : tr.notCategory)(listOf(r.keys.map(kindLabel), r.ok ? 'conjunction' : 'disjunction'));
    case 'muscle': return (r.ok ? tr.muscle : tr.notMuscle)(listOf(r.keys.map(muscleGroup), r.ok ? 'conjunction' : 'disjunction'));
    case 'level': return r.level ? (r.ok ? tr.level : tr.notLevel)(t.difficulty[r.level].toLowerCase()) : tr.noLevel;
    case 'equipment': return r.keys.length ? tr.needs(listOf(r.keys.map(equipmentLabel))) : r.none ? tr.noGear : tr.haveGear;
    case 'miss': return reasonText(r.of, equipmentLabel);
  }
}

export function ReasonRow({ text, caution }: { text: string; caution?: boolean }) {
  return (
    <li className="flex gap-2">
      <span aria-hidden className={`w-3 shrink-0 text-center font-bold ${caution ? 'text-ready' : 'text-done'}`}>{caution ? '!' : '✓'}</span>
      <span className="min-w-0">{caution && <span className="sr-only">{tr.caution}: </span>}{text}</span>
    </li>
  );
}
