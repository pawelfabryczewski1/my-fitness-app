// "What does AU mean?": a short article on training load, opened from the Training load window.
import { t } from '../../i18n/en';
import type { Scale } from '../../domain/planner/levels';
import { LOAD_LEVELS } from '../../domain/planner/types';
import { auNum } from '../../i18n/plannerV2.en';
import { bandName, Steps } from './Effort';
import { LevelBadge } from './Levels';
import { Frame } from './ReviewSheet';

const th = t.planner.v2.loadHelp;
const tx = t.planner.v2.levels.help;
const ts = t.planner.v2.levels.settingsSheet;
/** One number of each band, to show its colour. */
const BANDS = [2, 4, 6, 8, 10] as const;

/** `hard`: from which effort you count a day as hard. */
export function LoadHelp({ hard, scale, onClose }: { hard: number; /** With load levels: your own scale. */ scale?: Scale; onClose: () => void }) {
  const read = scale ? [th.read[0], tx.readAtLeast, th.read[2], th.read[4]] : th.read;
  return (
    <Frame title={th.title} onClose={onClose} onBack={onClose} backLabel={th.back}>
      <section className="rounded-3xl border border-line bg-surface p-4">
        <p>{scale ? tx.what : th.what}</p>
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-center text-lg font-bold tabular-nums">{scale ? tx.formula : th.formula}</p>
        {scale && <p className="mt-3">{tx.productive}</p>}
        <ul className="mt-2 divide-y divide-line tabular-nums">{(scale ? tx.examples : th.examples).map(([what, how, au]) => <li key={what} className="flex items-baseline gap-2 py-2"><span className="min-w-0 flex-1">{what}<span className="block text-[15px] text-muted">{how}</span></span><b className="whitespace-nowrap">{au}</b></li>)}</ul>
      </section>
      {scale && (
        <section>
          <h3 className="mb-1 font-bold">{tx.levelsTitle}</h3>
          <p>{tx.levels}</p>
          <table className="mt-2 w-full tabular-nums">
            <thead><tr className="text-left text-sm text-muted">{[ts.from, t.planner.v2.levels.scopes.day, ts.week, ts.month].map((x, k) => <th key={x} scope="col" className={`py-1 font-semibold ${k ? 'text-right' : ''}`}>{x}</th>)}</tr></thead>
            <tbody>{LOAD_LEVELS.map((l) => <tr key={l} className="border-t border-line"><th scope="row" className="py-1.5 text-left"><LevelBadge level={l} /></th>{([scale.day, scale.week, scale.month]).map((s, k) => <td key={k} className="text-right">{l === 'low' ? 1 : auNum(s[l])}</td>)}</tr>)}</tbody>
          </table>
          <p className="mt-2 text-[15px] text-muted">{tx.levelsChange}</p>
        </section>
      )}
      {scale && ([[tx.targetsTitle, tx.targets], [tx.outsideTitle, tx.outside]] as const).map(([a, b]) => <section key={a}><h3 className="mb-1 font-bold">{a}</h3><p>{b}</p></section>)}
      <section>
        <h3 className="mb-1 font-bold">{th.scaleTitle}</h3>
        <ul className="space-y-1 tabular-nums">{BANDS.map((n) => <li key={n} className="flex items-center gap-3"><Steps n={n} /><span className="w-12 shrink-0">{n === 2 ? 0 : n - 1}–{n}</span>{bandName(n)}</li>)}</ul>
        <p className="mt-2 text-[15px] text-muted">{th.hard(hard)}</p>
      </section>
      {scale && <section><h3 className="mb-1 font-bold">{tx.hardTitle}</h3><p>{tx.hard(hard)}</p></section>}
      <section>
        <h3 className="mb-1 font-bold">{th.benchmarkTitle}</h3>
        <p>{scale ? tx.benchmark : th.benchmark}</p>
        <p className="mt-2">{th.scale} <a href={th.studyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">{th.study}</a></p>
      </section>
      <section>
        <h3 className="mb-1 font-bold">{th.readTitle}</h3>
        <dl className="space-y-3">{read.map(([term, text]) => <div key={term}><dt className="font-semibold">{term}</dt><dd className="text-muted">{text}</dd></div>)}</dl>
      </section>
      <section className="rounded-2xl bg-accent/10 p-3"><h3 className="font-bold">{th.nextTitle}</h3><p>{th.next}</p></section>
      <p className="text-sm text-muted">{scale ? tx.limits : th.limits}</p>
    </Frame>
  );
}
