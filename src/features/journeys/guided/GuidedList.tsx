import { Link } from 'react-router-dom';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { Cover } from './Cover';
import { JourneyIcon } from '../JourneyIcon';
import { journeyTint } from '../tint';

const g = t.guided;

/** Guided journeys you can start. */
export function GuidedList({ defs, canEdit }: { defs: JourneyDefinition[]; canEdit: boolean }) {
  if (!defs.length && !canEdit) return null;
  return (
    <section className="mb-6">
      <div className="flex min-h-11 items-center gap-3"><h2 className="flex-1 text-sm font-bold uppercase tracking-wide text-muted">{g.title}</h2>{canEdit && <Link to="/admin/journeys" className="flex min-h-11 items-center text-sm font-semibold text-accent">{g.admin.edit}</Link>}</div>
      <p className="mb-3 text-muted">{g.hint}</p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {defs.map((d) => (
          <li key={d.id} className="min-w-0">
            <Link to={`/journeys/guided/${d.id}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface active:bg-surface-2">
              <Cover def={d} className="h-32" />
              <span className="flex flex-1 flex-col p-4">
                <span className="text-xl font-bold leading-tight break-words"><JourneyIcon icon={d.icon} tint={journeyTint(d)} className="mr-2 size-6 align-[-0.25em]" />{d.name}</span>
                <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">{d.difficulty && <LevelBadge level={d.difficulty} />}<span>{g.weekPlan(d.weeks, d.perWeek)}</span><span>{d.path === 'adaptive' ? g.admin.paths.adaptive : [...new Set(d.challenges.map((c) => g.modes[c.mode]))].join(', ')}</span></span>
                <span className="mt-2 line-clamp-3 text-[15px]">{d.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
