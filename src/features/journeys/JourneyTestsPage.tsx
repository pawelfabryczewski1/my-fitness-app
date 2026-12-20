import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useJourney, useSessions } from '../../data/hooks';
import { journeysRepo } from '../../data/repositories';
import { programmeOf } from '../../domain/journey/programmes';
import { bestLoggedSet, dueTestWeek, e1rm, resultKeys, testRows, type ProgrammeTest, type TestRow } from '../../domain/journey/programme';
import { dayKey } from '../../domain/history/stats';
import { t } from '../../i18n/en';

const H = 'mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-muted';
const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-lg';

const show = (v: number | undefined, unit: string) => (v === undefined ? '–' : `${Math.round(v * 10) / 10}${unit === '°' ? '°' : ` ${unit}`}`);
const signed = (v: number | undefined) => (v === undefined ? '' : `${v > 0 ? '+' : ''}${v}%`);

/** Programme tests (D104): enter a round, then compare start, previous and current with % change. */
export function JourneyTestsPage() {
  const { id } = useParams();
  const j = useJourney(id);
  const sessions = useSessions();
  const [params] = useSearchParams();
  const p = programmeOf(j ?? undefined);
  const [week, setWeek] = useState<number | null>(null);
  const [date, setDate] = useState(dayKey(Date.now()));
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const defaultWeek = useMemo(() => {
    if (!j || !p) return 0;
    const q = params.get('week');
    if (q !== null && p.testWeeks.includes(Number(q))) return Number(q);
    return dueTestWeek(p, j) ?? (j.assessments?.length ? j.assessments[j.assessments.length - 1].week : 0);
  }, [j, p, params]);
  const w = week ?? defaultWeek;
  const round = j?.assessments?.find((r) => r.week === w);
  const roundKey = round ? JSON.stringify(round) : '';
  useEffect(() => {
    setDraft(Object.fromEntries(Object.entries(round?.results ?? {}).map(([k, v]) => [k, String(v)])));
    setDate(round?.date ?? dayKey(Date.now()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, roundKey]);
  useEffect(() => setSaved(false), [w]);

  if (j === undefined || !sessions) return <div className="p-6 text-muted">Loading…</div>;
  if (!j || j.deletedAt || !p) return <div className="p-6 text-muted">Journey not found. <Link className="text-accent" to="/journeys">{t.journeys.back}</Link></div>;

  const rows = testRows(p, j.assessments);
  const set = (k: string, v: string) => { setDraft((d) => ({ ...d, [k]: v })); setSaved(false); };
  const save = async () => {
    const results: Record<string, number> = {};
    for (const test of p.tests) for (const k of resultKeys(test)) {
      const n = Number((draft[k] ?? '').replace(',', '.'));
      if (draft[k]?.trim() && Number.isFinite(n) && n >= 0) results[k] = test.max ? Math.min(test.max, n) : n;
    }
    await journeysRepo.saveAssessment(j.id, { week: w, date, results });
    setSaved(true);
  };

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <Link to={`/journeys/${j.id}`} className="flex min-h-12 shrink-0 items-center px-2 text-lg text-accent">‹ {j.name}</Link>
      </header>
      <div className="flex-1 overflow-y-auto px-4 pb-8">
        <h1 className="mt-4 text-2xl font-bold">{t.tests.title}</h1>
        <div className="mt-3 grid grid-cols-3 gap-2" role="tablist">
          {p.testWeeks.map((tw) => {
            const has = j.assessments?.some((r) => r.week === tw);
            return (
              <button key={tw} role="tab" aria-selected={tw === w} onClick={() => setWeek(tw)}
                className={`min-h-12 rounded-xl font-semibold ${tw === w ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>
                {has ? '✓ ' : ''}{t.tests.round(tw, p.weeks)}
              </button>
            );
          })}
        </div>

        <label className="mt-4 block"><span className="mb-1 block text-sm text-muted">{t.tests.date}</span>
          <input type="date" className={field} value={date} onChange={(e) => { setDate(e.target.value); setSaved(false); }} /></label>

        <ul className="mt-4 space-y-3">
          {p.tests.map((test) => <TestInput key={test.key} test={test} draft={draft} set={set} best={test.kind === 'load' && test.exerciseId ? bestLoggedSet(sessions, j.id, test.exerciseId) : undefined} />)}
        </ul>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={save} className="min-h-14 rounded-2xl bg-accent text-lg font-bold text-on-accent">{saved ? `✓ ${t.tests.saved}` : t.tests.save}</button>
          <button disabled={!round} onClick={() => journeysRepo.saveAssessment(j.id, { week: w, date, results: {} })} className="min-h-14 rounded-2xl bg-surface-2 font-semibold disabled:opacity-40">{t.tests.clear}</button>
        </div>

        <h2 className={H}>{t.tests.results}</h2>
        {!j.assessments?.length ? <p className="text-muted">{t.tests.none}</p> : <Results rows={rows} />}
      </div>
    </div>
  );
}

function TestInput({ test, draft, set, best }: { test: ProgrammeTest; draft: Record<string, string>; set: (k: string, v: string) => void; best?: { kg: number; reps: number } }) {
  const num = (k: string, label: string, unit: string) => (
    <label className="block min-w-0 flex-1"><span className="mb-1 block text-sm text-muted">{label}</span>
      <span className="flex items-center gap-2">
        <input inputMode="decimal" className={field} value={draft[k] ?? ''} onChange={(e) => set(k, e.target.value)} aria-label={`${test.name} ${label}`} />
        <span className="shrink-0 text-muted">{unit}</span>
      </span></label>
  );
  const kg = Number(draft[`${test.key}:kg`]), reps = Number(draft[`${test.key}:reps`]);
  return (
    <li className="rounded-2xl border border-line bg-surface p-3">
      <div className="font-bold">{test.name}</div>
      <div className="text-sm text-muted">{test.measures}</div>
      <details className="mt-1 text-[15px]"><summary className="cursor-pointer text-accent">{t.tests.how}</summary><p className="mt-1">{test.how}</p></details>
      <div className="mt-2 flex gap-3">
        {test.kind === 'load' ? (<>{num(`${test.key}:kg`, t.tests.kg, 'kg')}{num(`${test.key}:reps`, t.tests.reps, '×')}</>)
          : test.sides ? (<>{num(`${test.key}:L`, t.tests.left, test.unit)}{num(`${test.key}:R`, t.tests.right, test.unit)}</>)
          : num(test.key, t.tests.result, test.unit)}
      </div>
      {test.kind === 'load' && kg > 0 && reps > 0 && <p className="mt-1 text-sm text-muted">{t.tests.e1rm}: {e1rm(kg, reps)} kg</p>}
      {best && (
        <p className="mt-1 flex items-center gap-2 text-sm text-muted">
          <span className="flex-1">{t.tests.best(best.kg, best.reps)}</span>
          <button onClick={() => { set(`${test.key}:kg`, String(best.kg)); set(`${test.key}:reps`, String(best.reps)); }} className="min-h-10 rounded-lg bg-surface-2 px-3 font-semibold text-accent">{t.tests.use}</button>
        </p>
      )}
    </li>
  );
}

function Results({ rows }: { rows: TestRow[] }) {
  const cell = (label: string, v: string, strong = false, cls = '') => (
    <div className="min-w-0"><div className="text-xs text-muted">{label}</div><div className={`truncate ${strong ? 'font-bold' : ''} ${cls}`}>{v || '–'}</div></div>
  );
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {rows.map((r) => {
        const unit = r.test.kind === 'load' ? 'kg' : r.test.unit;
        const tone = r.change === undefined ? '' : r.change > 0 ? 'text-done' : r.change < 0 ? 'text-danger' : '';
        return (
          <li key={`${r.test.key}${r.side ?? ''}`} className="px-3 py-2">
            <div className="font-semibold">{r.test.name}{r.side ? ` · ${r.side === 'L' ? t.tests.left : t.tests.right}` : ''}{r.test.kind === 'load' && <span className="font-normal text-muted"> · {t.tests.e1rm}</span>}</div>
            <div className="mt-1 grid grid-cols-4 gap-2 text-[15px]">
              {cell(t.tests.start, show(r.start, unit))}
              {cell(t.tests.previous, show(r.previous, unit))}
              {cell(t.tests.currentCol, show(r.current, unit), true)}
              {cell(t.tests.change, signed(r.change), true, tone)}
            </div>
            {r.sincePrevious !== undefined && <div className="text-xs text-muted">{signed(r.sincePrevious)} vs previous</div>}
          </li>
        );
      })}
    </ul>
  );
}
