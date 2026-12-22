import { ScrollRow } from '../../ui/ScrollRow';
import type { ReactNode } from 'react';
import type { CoachProfile } from '../../domain/coach/types';
import { t } from '../../i18n/en';
import { TIME_CHOICES } from '../../state/workoutsStore';
import { Chip } from '../../ui/Chip';

const tc = t.coach;

export interface ViewProps { profile: CoachProfile; onProfile: (p: CoachProfile) => void; openProfile: () => void }

export const card = 'space-y-4 rounded-2xl border border-line bg-surface p-4';
export const primary = 'min-h-14 w-full rounded-2xl bg-accent px-3 text-lg font-bold text-on-accent disabled:opacity-40';
export const secondary = 'flex min-h-12 w-full items-center justify-center rounded-2xl bg-surface-2 px-3 text-center font-semibold disabled:opacity-40';

export const Heading = ({ children }: { children: ReactNode }) => <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{children}</h2>;

/** One question with its answers as chips. `scroll` keeps a long list on one line. */
export function ChipRow<T extends string | number>({ label, options, active, onPick, scroll }: { label: string; options: { key: T; label: string }[]; active: T | T[]; onPick: (key: T) => void; scroll?: boolean }) {
  const on = Array.isArray(active) ? active : [active];
  const chips = options.map((o) => <Chip key={o.key} active={on.includes(o.key)} onClick={() => onPick(o.key)}>{o.label}</Chip>);
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1 block text-sm font-semibold text-muted">{label}</span>
      {scroll ? <ScrollRow>{chips}</ScrollRow> : <div className="flex flex-wrap gap-2">{chips}</div>}
    </div>
  );
}

/** 0 = any. */
export const TimeRow = ({ value, onPick, any = tc.anyTime, choices = TIME_CHOICES }: { value: number; onPick: (m: number) => void; any?: string | null; choices?: number[] }) => (
  <ChipRow label={tc.time} active={value} onPick={onPick} scroll options={[...(any ? [{ key: 0, label: any }] : []), ...choices.map((m) => ({ key: m, label: t.history.minutes(m) }))]} />
);

/** Asks for the profile once, while the answers that shape every plan are missing. */
export function ProfileHint({ profile, openProfile }: Pick<ViewProps, 'profile' | 'openProfile'>) {
  if (profile.screen && profile.freeDays.length) return null;
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-3">
      <p>{tc.setupFirst}</p>
      <button onClick={openProfile} className="min-h-11 font-semibold text-accent">{tc.openProfile} ›</button>
    </div>
  );
}
