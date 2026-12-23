import { useMemo } from 'react';
import { useEquipment } from '../../data/hooks';
import { settingsRepo } from '../../data/repositories';
import { balanceScore, balanceStat, findings, trainedRows, type BalanceStat } from '../../domain/balance/analysis';
import { goalsOf, type BalanceSettings } from '../../domain/balance/goals';
import { candidatesOf } from '../../domain/balance/recommend';
import { defaultProfile } from '../../domain/coach/types';
import type { SuggestInput } from '../../domain/coach/suggest';
import { diffDays, plusDays } from '../../domain/calendar/time';
import { periodRange, toLog, type DateRange, type PeriodKey } from '../../domain/history/analytics';
import { useCalendarData, type CalendarData } from '../calendar/calendarUI';

/** Your completed workouts split over the six areas, with your goals beside them. */
export function balanceOf(data: CalendarData) {
  const log = toLog(data.sessions, data.cal.timeZone);
  return { data, log, rows: trainedRows(log, data.exMap), goals: goalsOf(data.settings), profile: data.settings.coach ?? defaultProfile() };
}
export type BalanceBase = ReturnType<typeof balanceOf>;

/** Also every workout that could be suggested, and what you have for it. */
export function useBalance() {
  const data = useCalendarData();
  const equipment = useEquipment();
  const base = useMemo(() => data && balanceOf(data), [data]);
  const candidates = useMemo(() => data && candidatesOf(data.circuits.values(), data.exMap), [data]);
  const available = useMemo(() => new Set(['bodyweight', ...(equipment ?? []).filter((e) => e.available && !e.deletedAt).map((e) => e.key)]), [equipment]);
  return useMemo(() => (base && candidates && equipment ? { ...base, candidates, available } : undefined), [base, candidates, equipment, available]);
}
export type BalanceData = NonNullable<ReturnType<typeof useBalance>>;

export interface PeriodView { range: DateRange; days: number; stat: BalanceStat; score?: number; found: ReturnType<typeof findings>; /** Missing when you had not started training by the start of the earlier period. */ before?: BalanceStat }
export function periodView(b: BalanceBase, period: PeriodKey): PeriodView {
  const range = periodRange(period, b.data.today);
  const days = diffDays(range.from, range.to) + 1;
  const stat = balanceStat(b.rows, range);
  const from = plusDays(range.from, -days);
  return {
    range, days, stat, score: balanceScore(stat, b.goals.targets), found: findings(stat, b.goals.targets, b.goals.areas),
    before: b.log.length && b.log[0].date <= from ? balanceStat(b.rows, { from, to: plusDays(range.from, -1) }) : undefined,
  };
}

export const dayInput = (b: BalanceBase): SuggestInput => {
  const { data } = b;
  return { today: data.today, timeZone: data.cal.timeZone, now: Date.now(), circuits: data.circuits, journeys: data.journeys, schedule: data.schedule, sessions: data.sessions, exMap: data.exMap, profile: b.profile };
};
export const saveBalance = (b: BalanceBase, patch: Partial<BalanceSettings>) => settingsRepo.update({ balance: { ...b.data.settings.balance, ...patch } });
