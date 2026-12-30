import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCan } from '../../access/session';
import { useDefinitions } from '../../data/hooks';
import { journeysRepo } from '../../data/repositories';
import { JOURNEY_TEMPLATES, journeyMilestones, liveWorkoutIds } from '../../domain/journey/journey';
import { ROAD_JOURNEYS } from '../../domain/journey/roads';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { toast } from '../../state/toastStore';
import { Sheet, SheetButton } from '../../ui/Sheet';
import { useCalendarData } from '../calendar/calendarUI';
import { Stat } from '../history/HistoryPage';
import { Badges } from './guided/Badge';
import { GuidedList } from './guided/GuidedList';
import { JourneyCard, journeyView } from './JourneyCard';
import { t } from '../../i18n/en';
import { JourneyIcon } from './JourneyIcon';
import { journeyTint } from './tint';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';

const GROUPS = ['active', 'notStarted', 'paused', 'completed', 'archived'] as const;
type Group = (typeof GROUPS)[number];

/** Journey dashboard: every long-term goal with its progress and next workout. */
export function JourneysPage() {
  const data = useCalendarData();
  const navigate = useNavigate();
  const defs = useDefinitions();
  const canEdit = useCan('journeys.edit');
  const canTrain = useCan('training.personal');
  const [picked, setGroup] = useState<Group | null>(null);
  const [showNew, setShowNew] = useState(false);
  const rows = useMemo(() => {
    if (!data) return [];
    const liveIds = liveWorkoutIds(data.circuits.values());
    return [...data.journeys.values()].map((j) => {
      const v = journeyView(j, data, liveIds);
      return { v, group: (v.state.kind === 'notStarted' ? 'notStarted' : j.status) as Group };
    });
  }, [data]);
  if (!data) return <Loading />;
  const counts = Object.fromEntries(GROUPS.map((g) => [g, rows.filter((r) => r.group === g).length])) as Record<Group, number>;
  // Open on Active, or on the first group with something in it (ready-made journeys wait under Not started).
  const group: Group = picked ?? GROUPS.find((g) => counts[g]) ?? 'active';
  const visible = rows.filter((r) => r.group === group);
  const running = new Set(rows.filter((r) => r.group === 'active' || r.group === 'paused' || r.group === 'notStarted').map((r) => r.v.j.defId));
  const offered = (defs ?? []).filter((d) => d.publication === 'published' && !running.has(d.id));
  const active = rows.filter((r) => r.group === 'active').map((r) => r.v);
  const sum = (f: (v: (typeof active)[number]) => number) => active.reduce((a, v) => a + f(v), 0);

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe border-b border-line px-4 pb-3 pc:px-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t.journeys.title}</h1>
          <button {...tour('journeys.new')} onClick={() => setShowNew(true)} className="min-h-12 rounded-2xl bg-accent px-5 text-lg font-bold text-on-accent">+ {t.journeys.new}</button>
        </div>
        <ScrollRow className="-mx-4 mt-2" label={t.journeys.title}>
          {GROUPS.map((g) => (
            <Chip key={g} active={group === g} onClick={() => setGroup(g)}>{t.journeys.tabs[g]}{counts[g] ? ` · ${counts[g]}` : ''}</Chip>
          ))}
        </ScrollRow>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4 pc:px-8">
        {group === 'active' && active.length > 0 && (
          <div className="mb-3 grid grid-cols-3 gap-2">
            <Stat label={t.journeys.last7} value={t.journeys.ofPlan(sum((v) => v.p.thisWeek), sum((v) => v.p.weekly))} sub={t.journeys.workouts.toLowerCase()} />
            <Stat label={t.journeys.completed} value={String(sum((v) => v.p.done))} sub={t.journeys.workouts.toLowerCase()} />
            <Stat label={t.journeys.milestones.title} value={String(sum((v) => journeyMilestones(v.j, v.p, data.sessions).filter((m) => m.at).length))} sub={t.journeys.milestones.reached} />
          </div>
        )}
        {group === 'completed' && <Badges journeys={rows.map((r) => r.v.j)} />}
        {group === 'notStarted' && <GuidedList defs={offered} canEdit={canEdit} />}
        {group !== 'notStarted' && visible.length === 0 ? (
          <EmptyState icon="target" title={t.ui.empty.journeys[group][0]} text={t.ui.empty.journeys[group][1]}
            actions={[canTrain && (group === 'active' || !counts.active) ? { label: t.ui.empty.newJourney, onClick: () => setShowNew(true) } : { label: t.ui.empty.showActive, onClick: () => setGroup('active') }]} />
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 pc:min-[1500px]:grid-cols-3">{visible.map(({ v }) => <li key={v.j.id} className="min-w-0"><JourneyCard v={v} /></li>)}</ul>
        )}
        {group === 'active' && <GuidedList defs={offered} canEdit={canEdit} />}
      </div>
      {showNew && (
        <Sheet title={t.journeys.newTitle} onClose={() => setShowNew(false)}>
          <SheetButton onClick={() => navigate('/journeys/new')}>
            <span>
              <span className="block font-semibold">{t.journeys.blank}</span>
              <span className="block text-sm text-muted">{t.journeys.blankHint}</span>
            </span>
          </SheetButton>
          {offered.length > 0 && <h3 className="mt-4 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.guided.title}</h3>}
          {offered.map((d) => <SheetButton key={d.id} onClick={() => navigate(`/journeys/guided/${d.id}`)}><JourneyIcon icon={d.icon} tint={journeyTint(d)} className="mr-3 size-10" /><span><span className="block font-semibold">{d.name}</span><span className="line-clamp-2 block text-sm text-muted">{d.description}</span></span></SheetButton>)}
          <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-muted">{t.journeys.templates}</h3>
          <p className="mb-2 text-sm text-muted">{t.journeys.templatesHint}</p>
          {[...JOURNEY_TEMPLATES, ...ROAD_JOURNEYS].map((tpl) => (
            <SheetButton key={tpl.key} onClick={async () => { const j = await journeysRepo.fromTemplate(tpl); setShowNew(false); toast(t.ui.done.journeyCreated(j.name)); navigate(`/journeys/${j.id}?plan=1`); }}>
              <JourneyIcon icon={tpl.icon} tint={journeyTint(tpl)} className="mr-3 size-10" />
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
