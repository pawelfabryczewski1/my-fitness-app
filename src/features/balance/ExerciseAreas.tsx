import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { classOf } from '../../domain/balance/analysis';
import { dimensionOf, type TrainingArea } from '../../domain/balance/taxonomy';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { areaLink } from './parts';

const tb = t.balance;

/** Which of the six areas an exercise trains, first and besides. */
export function ExerciseAreas({ ex }: { ex: Exercise }) {
  const canOpen = useCan('training.personal');
  const c = classOf(ex);
  const row = (label: string, list: TrainingArea[]) => list.length > 0 && (
    <div className="flex gap-3">
      <dt className="w-14 shrink-0 py-2.5 text-sm text-muted">{label}</dt>
      <dd className="flex min-w-0 flex-wrap gap-x-4">
        {list.map((a) => (!canOpen ? <span key={a} className="flex min-h-11 items-center font-semibold">{tb.kinds[a]}</span> : <Link key={a} to={`${areaLink(dimensionOf(a))}&kind=${a}`} className="flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4">{tb.kinds[a]}</Link>))}
      </dd>
    </div>
  );
  return (
    <section className="mt-3 rounded-2xl bg-surface p-4">
      <h2 className="text-lg font-semibold">{tb.exerciseTitle}: {tb.areas[c.main]}</h2>
      <dl>{row(tb.primary, c.primary)}{row(tb.secondary, c.secondary)}</dl>
    </section>
  );
}
