import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { periodRange, toLog } from '../../domain/history/analytics';
import { heatLevels, muscleStats } from '../../domain/muscles/analysis';
import { t } from '../../i18n/en';
import type { CalendarData } from '../calendar/calendarUI';
import { BodyFigure } from './BodyFigure';
import { heatFill } from './fills';
import { useGroups } from './useGroups';

const tm = t.muscles;

/** On Today: the last 30 days on the body, and the way to the whole map. */
export function MapCard({ data }: { data: CalendarData }) {
  const groups = useGroups();
  const { levels, trained } = useMemo(() => {
    const stats = muscleStats(toLog(data.sessions, data.cal.timeZone), data.exMap, groups, { range: periodRange('30d', data.today), today: data.today });
    return { levels: heatLevels(stats, 'frequency'), trained: [...stats.values()].filter((s) => s.workouts > 0).length };
  }, [data, groups]);
  return (
    <Link to="/muscles" className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
      <span aria-hidden className="flex shrink-0 gap-1">
        {(['front', 'back'] as const).map((v) => <BodyFigure key={v} view={v} label={tm.figure[v]} fillOf={(m) => (m === 'transverse' ? undefined : { fill: heatFill(levels.get(m) ?? 0) })} className="h-32 w-[67px]" />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">{tm.title}</span>
        <span className="block text-[15px] text-muted">{trained ? tm.cardTrained(trained, groups.length) : tm.cardEmpty}</span>
      </span>
      <span aria-hidden className="text-xl text-muted">›</span>
    </Link>
  );
}
