import type { Journey } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { JourneyGlyph } from '../JourneyIcon';
import { journeyTint, type Tinted } from '../tint';

/** The medal for a finished journey, in its colour and with its icon. */
export function Medal({ j, className = 'size-28' }: { j: Tinted & { icon: string }; className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden>
      <path d="M32 70 22 114l16-8 9 12 6-44zM68 70l10 44-16-8-9 12-6-44z" fill={journeyTint(j)} opacity="0.55" />
      <circle cx="50" cy="46" r="42" fill={journeyTint(j)} />
      <circle cx="50" cy="46" r="36.5" fill="none" stroke="#ffffff" strokeWidth="2.5" />
      <svg x="27" y="23" width="46" height="46" viewBox="0 0 24 24"><JourneyGlyph icon={j.icon} tint={journeyTint(j)} /></svg>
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
