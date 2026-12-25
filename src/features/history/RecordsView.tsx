import { EmptyState } from '../../ui/EmptyState';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useExerciseMap } from '../../data/hooks';
import { exerciseHistories, formatBest, formatGain, type ExerciseHistory, type RecordKind } from '../../domain/history/records';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { allRuns } from '../../domain/running/runs';
import { RunRecords } from '../running/RunRecords';
import { Loading } from '../../ui/Loading';

const KINDS: RecordKind[] = ['weight', 'reps', 'time'];
const FIRST = 8;
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Best result per exercise, worked out from history; the newest record comes first. */
export function RecordsView({ sessions }: { sessions: WorkoutSession[] }) {
  const exercises = useExerciseMap();
  const [open, setOpen] = useState<RecordKind[]>([]);
  const all = useMemo(() => [...exerciseHistories(sessions).values()].sort((a, b) => b.record.at - a.record.at), [sessions]);
  if (!exercises) return <Loading className="p-4" />;
  // Exercises you deleted keep their sets in history, but have no page to open.
  // Free Run is about distance and pace, which have their own section.
  const runs = allRuns(sessions).length > 0;
  const shown = all.flatMap((h) => { const ex = exercises.get(h.exerciseId); return ex && !ex.deletedAt && !(ex.logsDistance && runs) ? [{ h, name: ex.name }] : []; });
  if (!shown.length && !runs) return <EmptyState icon="progress" title={t.ui.empty.records} text={t.ui.empty.recordsText} actions={[{ label: t.ui.empty.findWorkout, to: '/workouts' }]} />;

  return (
    <div className="px-4 pt-4">
      <RunRecords sessions={sessions} className="mb-5" />
      {shown.length > 0 && <p className="text-[15px] text-muted">{t.records.intro}</p>}
      {KINDS.map((kind) => {
        const rows = shown.filter((r) => r.h.kind === kind);
        if (!rows.length) return null;
        const visible = open.includes(kind) ? rows : rows.slice(0, FIRST);
        return (
          <section key={kind} className="mt-5">
            <h2 className="mb-2 text-lg font-semibold">{t.records.kind[kind]}</h2>
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {visible.map(({ h, name }) => <li key={h.exerciseId}><RecordRow h={h} name={name} /></li>)}
            </ul>
            {rows.length > visible.length && (
              <button onClick={() => setOpen([...open, kind])} className="mt-2 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.records.showAll(rows.length)}</button>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function RecordRow({ h, name }: { h: ExerciseHistory; name: string }) {
  const gain = formatGain(h);
  return (
    <Link to={`/library/${h.exerciseId}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-surface p-3">
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[17px] font-semibold leading-snug">{name}</span>
        <span className="block text-sm text-muted">{dateFmt.format(h.record.at)}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-bold tabular-nums">{formatBest(h.kind, h.record)}</span>
        {gain && <span className="block text-sm font-semibold text-done">{gain}</span>}
      </span>
      <span className="text-muted" aria-hidden>›</span>
    </Link>
  );
}
