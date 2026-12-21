import { useMemo, useState } from 'react';
import type { Circuit, Journey, JourneyColor } from '../../domain/types';
import type { JourneyProgress, JourneyState } from '../../domain/journey/journey';
import { Sheet } from '../../ui/Sheet';
import { t } from '../../i18n/en';

export const colorVar = (c: JourneyColor) => `var(--color-${c})`;

/** Small journey label for workout cards. */
export function JourneyBadge({ j }: { j: Journey }) {
  return (
    <span className="inline-flex max-w-44 items-center gap-1 rounded-md border px-2 py-0.5 text-[13px] font-semibold" style={{ borderColor: colorVar(j.color), color: colorVar(j.color) }}>
      <span aria-hidden>{j.icon}</span><span className="truncate">{j.name}</span>
    </span>
  );
}

/** On track, behind, not started… in words, with colour as support only. */
export function StateLabel({ s }: { s: JourneyState }) {
  const tone = s.kind === 'behind' || s.kind === 'ended' ? 'text-ready' : s.kind === 'onTrack' || s.kind === 'finished' || s.kind === 'completed' ? 'text-done' : 'text-muted';
  const mark = s.kind === 'behind' || s.kind === 'ended' ? '!' : tone === 'text-done' ? '✓' : '';
  return <span className={`font-semibold ${tone}`}>{mark && <span aria-hidden>{mark} </span>}{s.kind === 'behind' ? t.journeys.behind(s.by) : t.journeys.state[s.kind]}</span>;
}

export function ProgressBar({ p, color }: { p: JourneyProgress; color: JourneyColor }) {
  const pct = p.pct ?? (p.weekly ? Math.min(1, p.thisWeek / p.weekly) : 0);
  return (
    <div className="h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}>
      <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: colorVar(color) }} />
    </div>
  );
}

/** Searchable multi-select of saved workouts. */
export function WorkoutPicker({ circuits, exclude, onAdd, onClose }: { circuits: Circuit[]; exclude: string[]; onAdd: (ids: string[]) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return circuits.filter((c) => !c.isDraft && (!n || c.name.toLowerCase().includes(n) || c.tags.some((tg) => tg.toLowerCase().includes(n)))).sort((a, b) => a.name.localeCompare(b.name));
  }, [circuits, q]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Sheet title={t.journeys.pickTitle} onClose={onClose}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.journeys.search} type="search"
        className="mb-2 h-12 w-full rounded-xl border border-line bg-bg px-3" />
      <ul className="mb-3 max-h-[45vh] overflow-y-auto rounded-xl bg-surface-2">
        {list.map((c) => {
          const already = exclude.includes(c.id);
          return (
            <li key={c.id}>
              <label className={`flex min-h-14 items-center gap-3 px-3 ${already ? 'opacity-50' : ''}`}>
                <input type="checkbox" className="size-6 accent-[var(--color-accent)]" disabled={already} checked={already || picked.includes(c.id)} onChange={() => toggle(c.id)} />
                <span className="min-w-0 flex-1 truncate text-[17px]">{c.name}</span>
                {already && <span className="text-sm text-muted">{t.journeys.alreadyIn}</span>}
              </label>
            </li>
          );
        })}
      </ul>
      <button disabled={!picked.length} onClick={() => onAdd(picked)} className="mb-4 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">
        {t.journeys.addN(picked.length)}
      </button>
    </Sheet>
  );
}
