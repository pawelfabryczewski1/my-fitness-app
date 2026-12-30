import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Joined } from '../../domain/quests/progress';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Loading } from '../../ui/Loading';
import { ScrollRow } from '../../ui/ScrollRow';
import { useCalendarData } from '../calendar/calendarUI';
import { Medal } from '../journeys/guided/Badge';
import { amount, dayLong, reachedLevels } from './format';
import { OfferCard, QuestCard, SectionTitle } from './parts';
import { useQuests } from './useQuests';
import { tour } from '../../ui/tour';

const tq = t.quests;
const TABS = ['active', 'available', 'completed'] as const;
type Tab = (typeof TABS)[number];

/** One medal for each challenge or quest with something reached, at its highest level. They come from History, so a deleted workout can take one back. */
function QuestBadges({ list, today }: { list: Joined[]; today: string }) {
  const earned = list.filter(({ p }) => reachedLevels(p) > 0);
  if (!earned.length) return null;
  return (
    <section className="mb-5">
      <SectionTitle>{tq.badges}</SectionTitle>
      <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3">
        {earned.map(({ q, def, p }) => {
          const n = reachedLevels(p);
          return (
            <li key={q.id}>
              <Link to={`/challenges/${q.id}`} className="flex h-full flex-col items-center rounded-2xl border border-line bg-surface p-3 text-center">
                <Medal j={def} className="size-16" /><span className="mt-1 text-sm leading-tight font-semibold">{def.name}</span>
                <span className="text-xs text-muted">{def.levels.length > 1 ? `${tq.level(n)}, ${amount(def.measure, p.levels[n - 1].target)}` : dayLong(p.levels[0].on!, today)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Challenges and quests: what you take part in, what there is, and what you finished. */
export function ChallengesPage() {
  const data = useCalendarData();
  const all = useQuests(data);
  const [params] = useSearchParams();
  const [picked, setTab] = useState<Tab | null>(TABS.find((x) => x === params.get('show')) ?? null);
  if (!all) return <Loading />;
  const done = all.joined.filter((j) => j.p.status === 'done');
  // One whose time is up waits here for your choice: more time, again, or leave.
  const active = all.joined.filter((j) => j.p.status !== 'done');
  const counts: Record<Tab, number> = { active: active.length, available: all.available.length, completed: done.length };
  const tab: Tab = picked ?? (active.length ? 'active' : 'available');
  const list = tab === 'active' ? active : done;
  const badges = tab === 'completed' && all.joined.some((j) => reachedLevels(j.p) > 0);
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-line px-4 pb-3 pc:px-8">
        <div className="flex items-center justify-between gap-2">
          <h1 className="min-w-0 text-2xl font-bold">{tq.title}</h1>
          <Link {...tour('quests.new')} to="/challenges/new" className="flex min-h-12 shrink-0 items-center rounded-2xl bg-accent px-5 text-lg font-bold text-on-accent">+ {tq.new}</Link>
        </div>
        <ScrollRow className="-mx-4 mt-2" label={tq.title}>
          {TABS.map((x) => <Chip key={x} {...tour(`quests.tab-${x}`)} active={tab === x} onClick={() => setTab(x)}>{tq.tabs[x]}{counts[x] ? ` · ${counts[x]}` : ''}</Chip>)}
        </ScrollRow>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4 pc:px-8">
        {tab === 'available' ? (
          <div className="space-y-6">
            <p className="text-muted">{tq.intro}</p>
            {all.available.length === 0 && <EmptyState icon="target" title={tq.empty.available[0]} text={tq.empty.available[1]} actions={[{ label: tq.makeOwn, to: '/challenges/new' }]} />}
            {(['challenge', 'quest'] as const).map((kind) => {
              const defs = all.available.filter((d) => d.kind === kind).sort((a, b) => b.createdAt - a.createdAt);
              return defs.length > 0 && (
                <section key={kind}>
                  <SectionTitle>{kind === 'challenge' ? tq.challenges : tq.quests}</SectionTitle>
                  <p className="mb-2 text-sm text-muted">{kind === 'challenge' ? tq.challengesHint : tq.questsHint}</p>
                  <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 pc:min-[1500px]:grid-cols-3">{defs.map((d) => <li key={d.id} className="min-w-0"><OfferCard def={d} /></li>)}</ul>
                </section>
              );
            })}
          </div>
        ) : (
          <>
            {tab === 'completed' && <QuestBadges list={all.joined} today={all.h.today} />}
            {list.length === 0
              ? !badges && <EmptyState icon="target" title={tq.empty[tab][0]} text={tq.empty[tab][1]} actions={[{ label: tq.seeAvailable, onClick: () => setTab('available') }]} />
              : <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 pc:min-[1500px]:grid-cols-3">{list.map((j) => <li key={j.q.id} className="min-w-0"><QuestCard j={j} h={all.h} /></li>)}</ul>}
          </>
        )}
      </div>
    </div>
  );
}
