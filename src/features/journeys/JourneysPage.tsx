import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCircuits, useJourneys, useSessions } from '../../data/hooks';
import { journeysRepo } from '../../data/repositories';
import { JOURNEY_TEMPLATES, durationWeeks, journeyProgress, journeyState } from '../../domain/journey/journey';
import { ROAD_JOURNEYS } from '../../domain/journey/roads';
import { Chip } from '../../ui/Chip';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { colorVar, ProgressBar, StateLabel } from './parts';
import { t } from '../../i18n/en';

const GROUPS = ['active', 'notStarted', 'paused', 'completed', 'archived'] as const;
type Group = (typeof GROUPS)[number];

export function JourneysPage() {
  const journeys = useJourneys();
  const sessions = useSessions();
  const circuits = useCircuits();
  const navigate = useNavigate();
  const [picked, setGroup] = useState<Group | null>(null);
  const [showNew, setShowNew] = useState(false);
  const liveIds = useMemo(() => new Set((circuits ?? []).map((c) => c.id)), [circuits]);
  if (!journeys || !sessions || !circuits) return <div className="p-6 text-muted">Loading…</div>;
  const rows = journeys.map((j) => {
    const p = journeyProgress(j, sessions, Date.now(), liveIds);
    const state = journeyState(j, p);
    return { j, p, state, group: (state.kind === 'notStarted' ? 'notStarted' : j.status) as Group };
  });
  const counts = Object.fromEntries(GROUPS.map((g) => [g, rows.filter((r) => r.group === g).length])) as Record<Group, number>;
  // Open on Active, or on the first group with something in it (ready-made journeys wait under Not started).
  const group: Group = picked ?? GROUPS.find((g) => counts[g]) ?? 'active';
  const visible = rows.filter((r) => r.group === group);

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t.journeys.title}</h1>
          <button onClick={() => setShowNew(true)} className="min-h-12 rounded-2xl bg-accent px-5 text-lg font-bold text-on-accent">+ {t.journeys.new}</button>
        </div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {GROUPS.map((g) => (
            <Chip key={g} active={group === g} onClick={() => setGroup(g)}>{t.journeys.tabs[g]}{counts[g] ? ` · ${counts[g]}` : ''}</Chip>
          ))}
        </div>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {visible.length === 0 ? <p className="py-8 text-center text-muted">{t.journeys.empty}</p> : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {visible.map(({ j, p, state }) => {
              return (
                <li key={j.id}>
                  <Link to={`/journeys/${j.id}`} className="flex overflow-hidden rounded-2xl border border-line bg-surface active:bg-surface-2">
                    <span className="w-2 shrink-0" style={{ background: colorVar(j.color) }} />
                    <div className="min-w-0 flex-1 p-4">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl" aria-hidden>{j.icon}</span>
                        <span className="min-w-0 flex-1 text-xl font-bold leading-tight">{j.name}</span>
                        <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-[13px] text-muted">{t.journeys.goal[j.goal]}</span>
                      </div>
                      {j.objective && <p className="mt-1 line-clamp-2 text-[15px] text-muted">{j.objective}</p>}
                      {state.kind === 'notStarted' ? (
                        <p className="mt-3 text-[15px] font-semibold">{t.journeys.size(p.planned, durationWeeks(j))}</p>
                      ) : (
                        <>
                          <div className="mt-3"><ProgressBar p={p} color={j.color} /></div>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                            <StateLabel s={state} />
                            <span className="font-semibold">{t.journeys.progress(p.done, p.planned)}</span>
                            {j.status === 'active' && <span className="text-muted">{t.journeys.day(p.day, p.totalDays)}</span>}
                            {p.streak > 0 && <span className="text-muted">🔥 {t.journeys.streak(p.streak)}</span>}
                          </div>
                        </>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {showNew && (
        <Sheet title={t.journeys.newTitle} onClose={() => setShowNew(false)}>
          <SheetButton onClick={() => navigate('/journeys/new')}>
            <span>
              <span className="block font-semibold">{t.journeys.blank}</span>
              <span className="block text-sm text-muted">{t.journeys.blankHint}</span>
            </span>
          </SheetButton>
          <h3 className="mt-4 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.journeys.templates}</h3>
          {[...ROAD_JOURNEYS, ...JOURNEY_TEMPLATES].map((tpl) => (
            <SheetButton key={tpl.key} onClick={async () => { const j = await journeysRepo.fromTemplate(tpl); setShowNew(false); navigate(`/journeys/${j.id}?plan=1`); }}>
              <span className="mr-3 text-2xl" aria-hidden>{tpl.icon}</span>
              <span>
                <span className="block font-semibold">{tpl.name}</span>
                <span className="line-clamp-3 block text-sm text-muted">{tpl.objective}</span>
              </span>
            </SheetButton>
          ))}
        </Sheet>
      )}
    </div>
  );
}
