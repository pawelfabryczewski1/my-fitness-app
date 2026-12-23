import { balanceScore, balanceStat } from '../../domain/balance/analysis';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { compareMonth, comparePeriod, compareWeek, periodRange, type DateRange } from '../../domain/history/analytics';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';
import { box, H2, Segments, time } from './parts';
import type { BalanceData } from './useBalance';

const tb = t.balance;
const KEYS = ['week', 'month', 'quarter'] as const;
const short = { day: 'numeric', month: 'short' } as const;
const span = ({ from, to }: DateRange) => (from === to ? fmtDay(from, short) : `${fmtDay(from, short)} – ${fmtDay(to, short)}`);

/** This week, month or 90 days against the same number of days before, in time per area. */
export function Changes({ b, value, onPick }: { b: BalanceData; value: string | null; onPick: (k: string) => void }) {
  const key = KEYS.find((k) => k === value) ?? 'week';
  const { today } = b.data;
  const c = key === 'week' ? compareWeek(b.log, today) : key === 'month' ? compareMonth(b.log, today) : comparePeriod(b.log, periodRange('90d', today));
  const now = balanceStat(b.rows, c.now);
  const before = c.previous && balanceStat(b.rows, c.before);
  const scores = before && [balanceScore(now, b.goals.targets), balanceScore(before, b.goals.targets)];
  const rows = before ? [
    { label: tb.count, now: now.workouts, before: before.workouts, format: String },
    ...DIMENSIONS.map((d) => ({ label: tb.areas[d], now: now.by[d].ms, before: before.by[d].ms, format: time })),
  ] : [];
  return (
    <section className={`${box} mt-6`}>
      <h2 className={H2}>{tb.over}</h2>
      <div className="my-2 max-w-md"><Segments label={tb.over} options={KEYS} value={key} names={tb.overKeys} onPick={onPick} /></div>
      {!before ? <p className="text-[15px] text-muted">{t.stats.notYet(fmtDay(b.log[0].date, { ...short, year: 'numeric' }))}</p> : (
        <table className="w-full max-w-2xl text-left tabular-nums">
          <thead className="text-sm text-muted">
            <tr>
              <td />
              <th scope="col" className="pr-2 pb-1 font-normal">{t.stats.now}<span className="block">{span(c.now)}</span></th>
              <th scope="col" className="pb-1 font-normal">{t.stats.before}<span className="block">{span(c.before)}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const same = r.format(r.now) === r.format(r.before);
              const up = r.now > r.before;
              return (
                <tr key={r.label} className="border-t border-line align-top">
                  <th scope="row" className="py-2 pr-2 text-[15px] font-normal">{r.label}</th>
                  <td className="py-2 pr-2 font-bold"><span aria-hidden className="inline-block w-5 text-sm text-muted">{same ? '=' : up ? '▲' : '▼'}</span>{r.format(r.now)}</td>
                  <td className="py-2 text-muted">{r.format(r.before)}</td>
                </tr>
              );
            })}
            {scores?.every((s) => s !== undefined) && (
              <tr className="border-t border-line"><th scope="row" className="py-2 pr-2 text-[15px] font-normal">{tb.score}</th><td className="py-2 pr-2 font-bold"><span aria-hidden className="inline-block w-5" />{scores[0]}</td><td className="py-2 text-muted">{scores[1]}</td></tr>
            )}
          </tbody>
        </table>
      )}
      <p className="mt-2 text-sm text-muted">{tb.overHelp}</p>
    </section>
  );
}
