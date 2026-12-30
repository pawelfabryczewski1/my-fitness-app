import { Link } from 'react-router-dom';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { CoverTitle } from './Cover';
import { tour } from '../../../ui/tour';

const g = t.guided;

/** Guided journeys you can start. */
export function GuidedList({ defs, canEdit }: { defs: JourneyDefinition[]; canEdit: boolean }) {
  if (!defs.length && !canEdit) return null;
  return (
    <section className="mb-6">
      <div className="flex min-h-11 items-center gap-3"><h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{g.title}</h2>{canEdit && <Link to="/admin/journeys" className="flex min-h-11 items-center text-sm font-semibold text-accent">{g.admin.edit}</Link>}</div>
      <p className="mb-3 text-muted">{g.hint}</p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 pc:min-[1500px]:grid-cols-3">
        {defs.map((d) => (
          <li key={d.id} className="min-w-0">
            <Link {...tour('journeys.offer')} to={`/journeys/guided/${d.id}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface active:bg-surface-2">
              <CoverTitle def={d} meta={g.weekPlan(d.weeks, d.perWeek)} />
              <span className="flex flex-1 flex-col px-4 pt-2 pb-4">
                <span className="flex flex-wrap gap-x-3 text-sm text-muted">{d.difficulty && <LevelBadge level={d.difficulty} />}<span>{d.path === 'adaptive' ? g.admin.paths.adaptive : [...new Set(d.challenges.map((c) => g.modes[c.mode]))].join(', ')}</span></span>
                <span className="mt-2 line-clamp-3 text-[15px]">{d.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
