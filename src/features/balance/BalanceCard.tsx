import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { shareOf } from '../../domain/balance/analysis';
import { toPercent } from '../../domain/balance/goals';
import { t } from '../../i18n/en';
import type { CalendarData } from '../calendar/calendarUI';
import { listOf } from '../coach/reasons';
import { balanceOf, periodView } from './useBalance';

const tb = t.balance;

/** On Today: the score of the last 30 days, what gets little, and the way to the whole page. */
export function BalanceCard({ data }: { data: CalendarData }) {
  const { v, now, target } = useMemo(() => {
    const b = balanceOf(data);
    const view = periodView(b, '30d');
    return { v: view, now: toPercent(shareOf(view.stat)), target: toPercent(b.goals.targets) };
  }, [data]);
  const low = [...new Set(v.found.map((f) => f.dimension))].filter((d) => v.found.some((f) => f.kind === 'low' && f.dimension === d)).slice(0, 2);
  const top = Math.max(...DIMENSIONS.flatMap((d) => [now[d], target[d]]), 1);
  return (
    <Link to="/balance" className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
      {v.score !== undefined && (
        <span aria-hidden className="flex h-16 shrink-0 items-end gap-1">
          {DIMENSIONS.map((d) => <span key={d} className="relative h-full w-2.5 rounded-sm bg-surface-2"><span className="absolute inset-x-0 bottom-0 rounded-t-sm bg-accent" style={{ height: `${(now[d] / top) * 100}%` }} /><span className="absolute -inset-x-0.5 h-0.5 bg-text" style={{ bottom: `calc(${(target[d] / top) * 100}% - 1px)` }} /></span>)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">{tb.title}</span>
        <span className="block text-[15px] text-muted">{v.score === undefined ? tb.cardEmpty : `${tb.card(v.score, tb.periodWords['30d'])}. ${low.length ? tb.cardLow(listOf(low.map(tb.low))) : tb.cardFine}`}</span>
      </span>
      <span aria-hidden className="text-xl text-muted">›</span>
    </Link>
  );
}
