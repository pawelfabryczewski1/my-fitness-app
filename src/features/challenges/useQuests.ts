import { useMemo } from 'react';
import { useQuestData } from '../../data/hooks';
import { isRestDay } from '../../domain/calendar/day';
import type { History } from '../../domain/quests/count';
import { questProgress, type Joined } from '../../domain/quests/progress';
import type { QuestDef } from '../../domain/quests/types';
import type { CalendarData } from '../calendar/calendarUI';

export interface QuestsData {
  /** What progress is worked out from. */
  h: History;
  /** The ones you take part in, with their progress. */
  joined: Joined[];
  /** Ready-made and your own, not joined yet. */
  available: QuestDef[];
  defs: Map<string, QuestDef>;
}

/** Challenges and quests, worked out again whenever History or anything about them changes. */
export function useQuests(data: CalendarData | undefined): QuestsData | undefined {
  const all = useQuestData();
  return useMemo(() => {
    if (!data || !all) return undefined;
    const h: History = { sessions: data.sessions, activities: all.activities, exMap: data.exMap, timeZone: data.cal.timeZone, today: data.today, isRest: (d) => isRestDay(d, data.cal) };
    const joined = all.quests.flatMap((q): Joined[] => { const def = all.defs.get(q.defId); return def ? [{ q, def, p: questProgress(q, def, h) }] : []; }).sort((a, b) => b.q.createdAt - a.q.createdAt);
    const taken = new Set(joined.flatMap((j) => [j.def.id, j.def.basedOn]));
    return { h, joined, defs: all.defs, available: [...all.defs.values()].filter((d) => !d.deletedAt && !taken.has(d.id)) };
  }, [data, all]);
}
