import { useCallback, useEffect, useMemo, useState } from 'react';
import { exerciseMediaRepo, realisticState } from '../../data/exerciseMedia';
import { fingerprint, planImport, summarize, type ExerciseVisuals, type ImportOutcome, type ImportSummary, type PictureStyle, type PlannedImport, type RealisticState } from '../../domain/media/exerciseMedia';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';
import { processMediaFile } from './processMediaFile';

interface Row {
  file: File;
  plan: PlannedImport;
  url: string;
  /** Chosen exercise: the automatic match, or what the admin picked. */
  exerciseId?: string;
  include: boolean;
  /** Realistic files: how the file compares with the one already there. Missing = still being checked. */
  state?: RealisticState;
}

function statusOf(r: Row): keyof typeof t.media.status {
  if (!r.plan.kind) return 'unsupported';
  if (r.plan.duplicateOf) return 'duplicate';
  return r.plan.match.status;
}

/** Bulk import: match files to exercises, let the admin check and fix them, then save and summarise. */
export function BulkImportSheet({ files, style, exercises, visuals, onClose }: { files: File[]; style: PictureStyle; exercises: Exercise[]; visuals: Map<string, ExerciseVisuals> | undefined; onClose: () => void }) {
  const realistic = style === 'realistic';
  const byName = useMemo(() => new Map(exercises.map((e) => [e.name.toLowerCase(), e.id])), [exercises]);
  const nameOf = useMemo(() => new Map(exercises.map((e) => [e.id, e.name])), [exercises]);
  const [rows, setRows] = useState<Row[]>(() => {
    const plans = planImport(files.map((f) => ({ fileName: f.name, size: f.size })), exercises, style);
    return plans.map((plan, i) => {
      const exerciseId = plan.match.status === 'matched' ? plan.match.exerciseId : undefined;
      return { file: files[i], plan, url: URL.createObjectURL(files[i]), exerciseId, include: !realistic && !!exerciseId && !!plan.kind && !plan.duplicateOf };
    });
  });
  useEffect(() => () => rows.forEach((r) => URL.revokeObjectURL(r.url)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [progress, setProgress] = useState<number>();
  const [summary, setSummary] = useState<ImportSummary & { failedFiles: string[]; unchanged: number; leftOut: number }>();

  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  // Realistic files: a new one is ticked, one that would replace another waits for your tick, the same file again is left out.
  const check = useCallback(async (i: number, file: File, exerciseId: string, kind: NonNullable<PlannedImport['kind']>, duplicate: boolean) => {
    const state = await fingerprint(await file.arrayBuffer()).then((hash) => realisticState(exerciseId, kind, hash)).catch((): RealisticState => 'replaces');
    setRows((rs) => rs.map((r, j) => (j === i && r.exerciseId === exerciseId ? { ...r, state, include: state === 'new' && !duplicate } : r)));
  }, []);
  useEffect(() => {
    if (!realistic) return;
    // One after the other: a batch of videos should not be in memory all at once.
    void (async () => { for (const [i, r] of rows.entries()) if (r.exerciseId && r.plan.kind) await check(i, r.file, r.exerciseId, r.plan.kind, !!r.plan.duplicateOf); })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (i: number, id: string | undefined) => {
    set(i, { exerciseId: id, include: !!id && !realistic, state: undefined });
    const { file, plan } = rows[i];
    if (id && realistic && plan.kind) void check(i, file, id, plan.kind, false);
  };
  const checking = realistic && rows.some((r) => r.exerciseId && r.plan.kind && !r.state);
  const chosen = rows.filter((r) => r.include && r.exerciseId && r.plan.kind);

  const run = async () => {
    const outcomes: { outcome: ImportOutcome; autoMatched: boolean }[] = [];
    const failedFiles: string[] = [];
    let n = 0;
    let unchanged = 0;
    let leftOut = 0;
    for (const r of rows) {
      const auto = r.plan.match.status === 'matched' && r.exerciseId === r.plan.match.exerciseId;
      if (!r.plan.kind) { outcomes.push({ outcome: 'unmatched', autoMatched: false }); continue; }
      if (!r.include && r.exerciseId && !r.plan.duplicateOf) { if (r.state === 'unchanged') unchanged++; else leftOut++; }
      if (!r.include) { outcomes.push({ outcome: r.plan.duplicateOf ? 'duplicate' : !r.exerciseId ? 'unmatched' : 'skipped', autoMatched: false }); continue; }
      if (!r.exerciseId) { outcomes.push({ outcome: 'unmatched', autoMatched: false }); continue; }
      setProgress(++n);
      try {
        await exerciseMediaRepo.assign(r.exerciseId, r.plan.kind, await processMediaFile(r.file, r.plan.kind, style), style);
        outcomes.push({ outcome: 'imported', autoMatched: auto });
      } catch {
        outcomes.push({ outcome: 'failed', autoMatched: auto });
        failedFiles.push(r.file.name);
      }
    }
    setProgress(undefined);
    setSummary({ ...summarize(outcomes), failedFiles, unchanged, leftOut });
  };

  if (summary) {
    return (
      <Sheet title={t.media.summaryTitle} onClose={onClose}>
        <dl className="mb-3 space-y-1 text-[17px]">
          {(Object.keys(t.media.summary) as (keyof ImportSummary)[]).map((k) => (
            <div key={k} className="flex justify-between border-b border-line py-2"><dt>{t.media.summary[k]}</dt><dd className="font-bold tabular-nums">{summary[k]}</dd></div>
          ))}
          {realistic && ([[t.media.unchangedCount, summary.unchanged], [t.media.leftOut, summary.leftOut]] as const).map(([label, count]) => (
            <div key={label} className="flex justify-between border-b border-line py-2"><dt>{label}</dt><dd className="font-bold tabular-nums">{count}</dd></div>
          ))}
        </dl>
        {summary.failedFiles.length > 0 && <p className="mb-3 text-sm text-danger">{summary.failedFiles.join(', ')}</p>}
        <p className="mb-3 text-sm text-muted">{t.media.onDevice}</p>
        <button onClick={onClose} className="mb-4 min-h-14 w-full rounded-2xl bg-accent font-bold text-on-accent">{t.media.done}</button>
      </Sheet>
    );
  }

  return (
    <Sheet title={(realistic ? t.media.reviewTitleRealistic : t.media.reviewTitle)(rows.length)} onClose={progress ? () => undefined : onClose}>
      <p className="mb-3 text-sm text-muted">{realistic ? t.media.reviewHelpRealistic : t.media.reviewHelp}</p>
      <p className="mb-3 rounded-xl bg-surface-2 px-3 py-2 text-sm font-semibold">{t.media.onDevice}</p>
      <datalist id="media-exercise-names">{exercises.map((e) => <option key={e.id} value={e.name} />)}</datalist>
      <ul className="space-y-3">
        {rows.map((r, i) => {
          const st = statusOf(r);
          const existing = r.exerciseId && r.plan.kind ? visuals?.get(r.exerciseId)?.[r.plan.kind] : undefined;
          return (
            <li key={i} className="rounded-2xl bg-surface-2 p-3">
              <div className="flex gap-3">
                <div className={`${realistic ? 'h-24 w-20' : 'h-16 w-28 bg-white'} shrink-0 overflow-hidden rounded-lg`}>
                  {r.plan.kind === 'video' ? <video src={r.url} muted playsInline preload="metadata" className="size-full object-contain" />
                    : r.plan.kind === 'illustration' ? <img src={r.url} alt="" loading="lazy" className="size-full object-contain" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{r.file.name}</div>
                  <div className={`text-sm ${st === 'matched' ? 'text-done' : st === 'duplicate' || st === 'unsupported' ? 'text-muted' : 'text-ready'}`}>
                    {r.plan.kind ? `${t.media.kindShort[r.plan.kind]} · ` : ''}{t.media.status[st]}{r.plan.duplicateOf ? ` (${r.plan.duplicateOf})` : ''}
                  </div>
                  {r.exerciseId && <div className="truncate text-[15px]">{nameOf.get(r.exerciseId)}{existing && !realistic ? <span className="text-muted"> · {t.media.replacesExisting}</span> : null}</div>}
                  {realistic && r.exerciseId && r.plan.kind && <div className={`text-sm ${r.state === 'replaces' ? 'text-ready' : 'text-muted'}`}>{r.state ? t.media.state[r.state] : t.media.checking}</div>}
                </div>
                {r.plan.kind && (
                  <label className="flex shrink-0 flex-col items-center text-xs text-muted">
                    <input type="checkbox" checked={r.include} disabled={!r.exerciseId || (realistic && (!r.state || r.state === 'unchanged'))} onChange={(e) => set(i, { include: e.target.checked })} className="size-6 accent-[var(--color-accent)]" />
                    {t.media.include}
                  </label>
                )}
              </div>
              {r.plan.kind && r.plan.match.status === 'ambiguous' && (
                <select value={r.exerciseId ?? ''} onChange={(e) => pick(i, e.target.value || undefined)}
                  className="mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3">
                  <option value="">{t.media.pickExercise}</option>
                  {r.plan.match.candidates.map((id) => <option key={id} value={id}>{nameOf.get(id) ?? id}</option>)}
                </select>
              )}
              {r.plan.kind && r.plan.match.status === 'unmatched' && (
                <input list="media-exercise-names" placeholder={t.media.pickExercise} aria-label={t.media.pickExercise}
                  onChange={(e) => pick(i, byName.get(e.target.value.toLowerCase()))}
                  className="mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3 placeholder:text-muted" />
              )}
            </li>
          );
        })}
      </ul>
      <div className="pb-safe sticky bottom-0 mt-3 grid grid-cols-2 gap-2 bg-surface py-3">
        <button disabled={!!progress} onClick={onClose} className="min-h-14 rounded-2xl bg-surface-2 font-semibold disabled:opacity-50">{t.media.cancel}</button>
        <button disabled={!!progress || checking || chosen.length === 0} onClick={run} className="min-h-14 rounded-2xl bg-done font-bold text-on-done disabled:opacity-50">
          {progress ? t.media.importing(progress, chosen.length) : t.media.confirm(chosen.length)}
        </button>
      </div>
    </Sheet>
  );
}
