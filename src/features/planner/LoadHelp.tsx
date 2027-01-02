// "What does AU mean?": a short article on training load, opened from the Training load window.
import { t } from '../../i18n/en';
import { bandName, Steps } from './Effort';
import { Frame } from './ReviewSheet';

const th = t.planner.v2.loadHelp;
/** One number of each band, to show its colour. */
const BANDS = [2, 4, 6, 8, 10] as const;

/** `hard`: from which effort you count a day as hard. */
export function LoadHelp({ hard, onClose }: { hard: number; onClose: () => void }) {
  return (
    <Frame title={th.title} onClose={onClose} onBack={onClose} backLabel={th.back}>
      <section className="rounded-3xl border border-line bg-surface p-4">
        <p>{th.what}</p>
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-center text-lg font-bold tabular-nums">{th.formula}</p>
        <ul className="mt-2 divide-y divide-line tabular-nums">{th.examples.map(([what, how, au]) => <li key={what} className="flex items-baseline gap-2 py-2"><span className="min-w-0 flex-1">{what}<span className="block text-[15px] text-muted">{how}</span></span><b className="whitespace-nowrap">{au}</b></li>)}</ul>
      </section>
      <section>
        <h3 className="mb-1 font-bold">{th.scaleTitle}</h3>
        <ul className="space-y-1 tabular-nums">{BANDS.map((n) => <li key={n} className="flex items-center gap-3"><Steps n={n} /><span className="w-12 shrink-0">{n === 2 ? 0 : n - 1}–{n}</span>{bandName(n)}</li>)}</ul>
        <p className="mt-2 text-[15px] text-muted">{th.hard(hard)}</p>
      </section>
      <section>
        <h3 className="mb-1 font-bold">{th.benchmarkTitle}</h3>
        <p>{th.benchmark}</p>
        <p className="mt-2">{th.scale} <a href={th.studyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">{th.study}</a></p>
      </section>
      <section>
        <h3 className="mb-1 font-bold">{th.readTitle}</h3>
        <dl className="space-y-3">{th.read.map(([term, text]) => <div key={term}><dt className="font-semibold">{term}</dt><dd className="text-muted">{text}</dd></div>)}</dl>
      </section>
      <section className="rounded-2xl bg-accent/10 p-3"><h3 className="font-bold">{th.nextTitle}</h3><p>{th.next}</p></section>
      <p className="text-sm text-muted">{th.limits}</p>
    </Frame>
  );
}
