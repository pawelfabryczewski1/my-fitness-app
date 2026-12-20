import { useEffect, useMemo, useState } from 'react';
import { exerciseMediaRepo } from '../../data/exerciseMedia';
import { planImport, summarize, type ExerciseVisuals, type ImportOutcome, type ImportSummary, type PlannedImport } from '../../domain/media/exerciseMedia';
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
}

function statusOf(r: Row): keyof typeof t.media.status {
  if (!r.plan.kind) return 'unsupported';
  if (r.plan.duplicateOf) return 'duplicate';
  return r.plan.match.status;
}

/** Bulk import: match files to exercises, let the admin check and fix them, then save and summarise. */
export function BulkImportSheet({ files, exercises, visuals, onClose }: { files: File[]; exercises: Exercise[]; visuals: Map<string, ExerciseVisuals> | undefined; onClose: () => void }) {
  const byName = useMemo(() => new Map(exercises.map((e) => [e.name.toLowerCase(), e.id])), [exercises]);
  const nameOf = useMemo(() => new Map(exercises.map((e) => [e.id, e.name])), [exercises]);
  const [rows, setRows] = useState<Row[]>(() => {
    const plans = planImport(files.map((f) => ({ fileName: f.name, size: f.size })), exercises);
    return plans.map((plan, i) => {
      const exerciseId = plan.match.status === 'matched' ? plan.match.exerciseId : undefined;
      return { file: files[i], plan, url: URL.createObjectURL(files[i]), exerciseId, include: !!exerciseId && !!plan.kind && !plan.duplicateOf };
    });
  });
  useEffect(() => () => rows.forEach((r) => URL.revokeObjectURL(r.url)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [progress, setProgress] = useState<number>();
  const [summary, setSummary] = useState<ImportSummary & { failedFiles: string[] }>();

  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const chosen = rows.filter((r) => r.include && r.exerciseId && r.plan.kind);

  const run = async () => {
    const outcomes: { outcome: ImportOutcome; autoMatched: boolean }[] = [];
    const failedFiles: string[] = [];
    let n = 0;
    for (const r of rows) {
      const auto = r.plan.match.status === 'matched' && r.exerciseId === r.plan.match.exerciseId;
      if (!r.plan.kind) { outcomes.push({ outcome: 'unmatched', autoMatched: false }); continue; }
      if (!r.include) { outcomes.push({ outcome: r.plan.duplicateOf ? 'duplicate' : !r.exerciseId ? 'unmatched' : 'skipped', autoMatched: false }); continue; }
      if (!r.exerciseId) { outcomes.push({ outcome: 'unmatched', autoMatched: false }); continue; }
      setProgress(++n);
      try {
        await exerciseMediaRepo.assign(r.exerciseId, r.plan.kind, await processMediaFile(r.file, r.plan.kind));
        outcomes.push({ outcome: 'imported', autoMatched: auto });
      } catch {
        outcomes.push({ outcome: 'failed', autoMatched: auto });
        failedFiles.push(r.file.name);
      }
    }
    setProgress(undefined);
    setSummary({ ...summarize(outcomes), failedFiles });
  };

  if (summary) {
    return (
      <Sheet title={t.media.summaryTitle} onClose={onClose}>
        <dl className="mb-3 space-y-1 text-[17px]">
          {(Object.keys(t.media.summary) as (keyof ImportSummary)[]).map((k) => (
            <div key={k} className="flex justify-between border-b border-line py-2"><dt>{t.media.summary[k]}</dt><dd className="font-bold tabular-nums">{summary[k]}</dd></div>
          ))}
        </dl>
        {summary.failedFiles.length > 0 && <p className="mb-3 text-sm text-danger">{summary.failedFiles.join(', ')}</p>}
        <button onClick={onClose} className="mb-4 min-h-14 w-full rounded-2xl bg-accent font-bold text-on-accent">{t.media.done}</button>
      </Sheet>
    );
  }

  return (
    <Sheet title={t.media.reviewTitle(rows.length)} onClose={progress ? () => undefined : onClose}>
      <p className="mb-3 text-sm text-muted">{t.media.reviewHelp}</p>
      <datalist id="media-exercise-names">{exercises.map((e) => <option key={e.id} value={e.name} />)}</datalist>
      <ul className="space-y-3">
        {rows.map((r, i) => {
          const st = statusOf(r);
          const existing = r.exerciseId && r.plan.kind ? visuals?.get(r.exerciseId)?.[r.plan.kind] : undefined;
          return (
            <li key={i} className="rounded-2xl bg-surface-2 p-3">
              <div className="flex gap-3">
                <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-white">
                  {r.plan.kind === 'video' ? <video src={r.url} muted playsInline preload="metadata" className="size-full object-contain" />
                    : r.plan.kind === 'illustration' ? <img src={r.url} alt="" loading="lazy" className="size-full object-contain" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{r.file.name}</div>
                  <div className={`text-sm ${st === 'matched' ? 'text-done' : st === 'duplicate' || st === 'unsupported' ? 'text-muted' : 'text-ready'}`}>
                    {r.plan.kind ? `${t.media.kindShort[r.plan.kind]} · ` : ''}{t.media.status[st]}{r.plan.duplicateOf ? ` (${r.plan.duplicateOf})` : ''}
                  </div>
                  {r.exerciseId && <div className="truncate text-[15px]">{nameOf.get(r.exerciseId)}{existing ? <span className="text-muted"> · {t.media.replacesExisting}</span> : null}</div>}
                </div>
                {r.plan.kind && (
                  <label className="flex shrink-0 flex-col items-center text-xs text-muted">
                    <input type="checkbox" checked={r.include} disabled={!r.exerciseId} onChange={(e) => set(i, { include: e.target.checked })} className="size-6 accent-[var(--color-accent)]" />
                    {t.media.include}
                  </label>
                )}
              </div>
              {r.plan.kind && r.plan.match.status === 'ambiguous' && (
                <select value={r.exerciseId ?? ''} onChange={(e) => set(i, { exerciseId: e.target.value || undefined, include: !!e.target.value })}
                  className="mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3">
                  <option value="">{t.media.pickExercise}</option>
                  {r.plan.match.candidates.map((id) => <option key={id} value={id}>{nameOf.get(id) ?? id}</option>)}
                </select>
              )}
              {r.plan.kind && r.plan.match.status === 'unmatched' && (
                <input list="media-exercise-names" placeholder={t.media.pickExercise} aria-label={t.media.pickExercise}
                  onChange={(e) => { const id = byName.get(e.target.value.toLowerCase()); set(i, { exerciseId: id, include: !!id }); }}
                  className="mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3 placeholder:text-muted" />
              )}
            </li>
          );
        })}
      </ul>
      <div className="pb-safe sticky bottom-0 mt-3 grid grid-cols-2 gap-2 bg-surface py-3">
        <button disabled={!!progress} onClick={onClose} className="min-h-14 rounded-2xl bg-surface-2 font-semibold disabled:opacity-50">{t.media.cancel}</button>
        <button disabled={!!progress || chosen.length === 0} onClick={run} className="min-h-14 rounded-2xl bg-done font-bold text-on-done disabled:opacity-50">
          {progress ? t.media.importing(progress, chosen.length) : t.media.confirm(chosen.length)}
        </button>
      </div>
    </Sheet>
  );
}
