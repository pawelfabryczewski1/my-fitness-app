import type { Comparison, DateRange, Totals } from '../../domain/history/analytics';
import { t } from '../../i18n/en';
import { fmtDay } from '../calendar/calendarUI';

const days = ({ from, to }: DateRange) => {
  const short = { day: 'numeric', month: 'short' } as const;
  return from === to ? fmtDay(from, short) : `${fmtDay(from, short)} – ${fmtDay(to, short)}`;
};

/** The difference in the same unit; no percentages, which mislead with a handful of workouts. */
function change(now: number, before: number, format: (v: number) => string, less: (x: string) => string) {
  const d = now - before;
  if (format(Math.abs(d)) === format(0)) return { text: t.stats.same, sign: '=' };
  return d > 0 ? { text: t.stats.more(format(d)), sign: '▲' } : { text: less(format(-d)), sign: '▼' };
}

export function Comparisons({ items, first, time }: { items: { title: string; c: Comparison }[]; /** Day of the first workout. */ first: string; time: (ms: number) => string }) {
  return (
    <div className="px-4">
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {items.map(({ title, c }) => (
          <li key={title} className="rounded-2xl bg-surface p-4">
            <h3 className="text-[17px] font-semibold">{title}</h3>
            {c.previous ? <Table c={c} previous={c.previous} time={time} /> : (
              <p className="mt-1 text-[15px] text-muted">{t.stats.notYet(fmtDay(first, { day: 'numeric', month: 'short', year: 'numeric' }))}</p>
            )}
          </li>
        ))}
      </ul>
      <p className="pt-2 text-sm text-muted">{t.stats.sameDays}</p>
    </div>
  );
}

function Table({ c, previous, time }: { c: Comparison; previous: Totals; time: (ms: number) => string }) {
  const rows = [
    { label: t.stats.total, now: String(c.current.workouts), before: String(previous.workouts), diff: change(c.current.workouts, previous.workouts, String, t.stats.fewer) },
    { label: t.stats.time, now: time(c.current.ms), before: time(previous.ms), diff: change(c.current.ms, previous.ms, time, t.stats.less) },
  ];
  return (
    <table className="mt-2 w-full text-left tabular-nums">
      <thead className="text-sm text-muted">
        <tr>
          <td />
          <th scope="col" className="pb-1 pr-2 font-normal">{t.stats.now}<span className="block">{days(c.now)}</span></th>
          <th scope="col" className="pb-1 font-normal">{t.stats.before}<span className="block">{days(c.before)}</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-t border-line align-top">
            <th scope="row" className="py-2 pr-2 text-sm font-normal text-muted">{r.label}</th>
            <td className="py-2 pr-2 font-bold">{r.now}<span className={`block text-sm font-semibold ${r.diff.sign === '▲' ? 'text-done' : 'text-muted'}`}><span aria-hidden>{r.diff.sign} </span>{r.diff.text}</span></td>
            <td className="py-2">{r.before}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
