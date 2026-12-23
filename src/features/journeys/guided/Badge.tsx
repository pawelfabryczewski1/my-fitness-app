import type { Journey } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { colorVar } from '../parts';
import { JourneyIcon } from '../JourneyIcon';

/** The medal for a finished journey, in its colour and with its icon. */
export function Medal({ j, className = 'size-28' }: { j: Pick<Journey, 'color' | 'icon'>; className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden>
      <path d="M32 70 22 114l16-8 9 12 6-44zM68 70l10 44-16-8-9 12-6-44z" fill={colorVar(j.color)} opacity="0.55" />
      <circle cx="50" cy="46" r="42" fill={colorVar(j.color)} />
      <circle cx="50" cy="46" r="33" fill="var(--color-surface)" />
      <svg x="30" y="26" width="40" height="40"><JourneyIcon icon={j.icon} color={j.color} className="" /></svg>
    </svg>
  );
}

const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Every badge you earned, newest first. */
export function Badges({ journeys }: { journeys: Journey[] }) {
  const earned = journeys.filter((j) => j.completedAt && j.run).sort((a, b) => b.completedAt! - a.completedAt!);
  if (!earned.length) return null;
  return (
    <section className="mb-5">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{t.guided.badges}</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3">
        {earned.map((j) => (
          <li key={j.id} className="flex flex-col items-center rounded-2xl border border-line bg-surface p-3 text-center">
            <Medal j={j} className="size-16" /><span className="mt-1 text-sm font-semibold leading-tight">{j.name}</span><span className="text-xs text-muted">{day(j.completedAt!)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
