import { Link } from 'react-router-dom';
import { closest } from '../../domain/quests/progress';
import { t } from '../../i18n/en';
import type { CalendarData } from '../calendar/calendarUI';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { short } from './format';
import { Bar, ofTarget } from './parts';
import { useQuests, type QuestsData } from './useQuests';

const tq = t.quests;
export interface QuestInfo { name: string; to: string; line: string; pct: number; kind: string }

/** The one challenge or quest Today shows: the running one closest to its target or its end. */
export function todayQuest(all: QuestsData | undefined): QuestInfo | undefined {
  const j = all && closest(all.joined);
  if (!j) return undefined;
  const m = j.def.measure;
  return {
    name: j.def.name, to: `/challenges/${j.q.id}`, pct: j.p.pct, kind: tq.kind[j.def.kind],
    line: [`${short(m, j.p.value)} ${ofTarget(j.def, j.p)}`, j.p.daysLeft !== undefined && tq.daysLeft(j.p.daysLeft)].filter(Boolean).join(' · '),
  };
}

/** On Today, only while something is running. */
export function TodayQuest({ data }: { data: CalendarData }) {
  const all = useQuests(data);
  const v = todayQuest(all);
  const j = all && closest(all.joined);
  if (!v || !j) return null;
  return (
    <section>
      <div className="flex min-h-11 items-center">
        <h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{v.kind}</h2>
        <Link to="/challenges" className="flex min-h-11 items-center px-2 text-sm font-semibold text-muted">{tq.allChallenges} ›</Link>
      </div>
      <Link to={v.to} className="block rounded-2xl bg-surface p-4">
        <span className="flex items-center gap-3"><JourneyIcon icon={j.def.icon} tint={journeyTint(j.def)} className="size-10" /><span className="min-w-0"><span className="block truncate text-[17px] font-bold">{v.name}</span><span className="block text-sm text-muted">{v.line}</span></span></span>
        <div className="mt-3"><Bar pct={v.pct} tint={journeyTint(j.def)} name={v.name} text={v.line} /></div>
      </Link>
    </section>
  );
}
