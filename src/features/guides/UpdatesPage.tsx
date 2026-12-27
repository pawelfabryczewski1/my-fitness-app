import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { fmtDay } from '../calendar/calendarUI';
import { PageHeader } from '../admin/ui';
import { guideOf } from './content';
import { areaName, screen } from './registry';
import type { AppAnnouncement } from './releases';
import { readUpdates, useGuides } from './store';
import { useMyGuides, useStartGuide, useUpdates } from './useGuidesHere';

const tg = t.guides;
/** Below this many notes a filter by area is only in the way. */
const FILTER_FROM = 8;

/** Everything that changed, newest first. Looking at the list marks nothing as read. */
export function UpdatesPage() {
  const { list, unread, releases } = useUpdates();
  const badges = useGuides((s) => s.prefs.badges);
  const [only, setOnly] = useState<'all' | 'unread'>('all');
  const [area, setArea] = useState('');
  const isNew = (n: AppAnnouncement) => unread.includes(n);
  const shown = list.filter((n) => (only === 'all' || isNew(n)) && (!area || n.area === area));
  const groups = releases.filter((r) => shown.some((n) => n.release === r.key)).sort((a, b) => b.date.localeCompare(a.date) || b.build - a.build);
  return (
    <div className="h-full overflow-y-auto pb-10">
      <PageHeader title={tg.news} back="/settings/guides" />
      {list.length === 0 ? <EmptyState icon="today" title={tg.noNews} text={tg.noNewsText} /> : (
        <>
          <div className="flex flex-wrap items-center gap-2 px-4 pt-1 pb-2">
            {(['all', 'unread'] as const).map((x) => <Chip key={x} active={only === x} onClick={() => setOnly(x)}>{tg.filters[x]}</Chip>)}
            {list.length >= FILTER_FROM && (
              <select value={area} aria-label={tg.areaFilter} onChange={(e) => setArea(e.target.value)} className="h-11 rounded-xl border border-line bg-surface px-2 text-[15px] font-medium">
                <option value="">{tg.allAreas}</option>
                {[...new Set(list.map((n) => n.area))].map((a) => <option key={a} value={a}>{areaName(a)}</option>)}
              </select>
            )}
          </div>
          {groups.length === 0 && <EmptyState icon="check" title={tg.upToDate} text={tg.upToDateText} actions={[{ label: tg.seeAll, onClick: () => { setOnly('all'); setArea(''); } }]} />}
          {groups.map((r) => (
            <section key={r.key} className="px-4 pt-3">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{fmtDay(r.date, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
              <ul className="space-y-3">{shown.filter((n) => n.release === r.key).map((n) => <Note key={n.id} n={n} mark={badges && isNew(n)} />)}</ul>
            </section>
          ))}
          {unread.length > 0 && <div className="px-4 pt-6"><button type="button" onClick={() => { readUpdates(unread.map((n) => n.id)); toast(tg.marked); }} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{tg.markAll}</button></div>}
        </>
      )}
    </div>
  );
}

function Note({ n, mark }: { n: AppAnnouncement; mark: boolean }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const start = useStartGuide();
  const mine = useMyGuides();
  const guide = n.action?.type === 'start-guide' ? guideOf(n.action.guideId) : undefined;
  const run = async () => {
    // Read only when it really opened.
    if (n.action?.type === 'open') { navigate(screen(n.action.route).path!); readUpdates([n.id]); }
    else if (guide && await start(guide, 'update')) readUpdates([n.id]);
  };
  const usable = n.action && !n.retired && (n.action.type === 'open' || (guide && mine.includes(guide)));
  const title = tg.copy[n.title];
  return (
    <li className="rounded-2xl border border-line bg-surface p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-muted"><span className={n.category === 'new' ? 'text-accent' : 'text-text'}>{tg.category[n.category]}</span><span aria-hidden>·</span><span className="flex-1">{areaName(n.area)}</span>
        {mark && <span className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-accent" />{tg.unreadMark}</span>}</p>
      <h3 className="mt-1 text-lg leading-snug font-bold">{title}</h3>
      <p className="mt-1">{tg.copy[n.body]}</p>
      {open && n.details && <p className="mt-2 text-muted">{tg.copy[n.details]}</p>}
      {n.action && !usable && <p className="mt-2 text-sm text-muted">{n.retired ? tg.gone : tg.notHere}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {usable && <button type="button" onClick={() => void run()} aria-label={tg.named(guide ? tg.showMe : tg.open, title)} className="min-h-11 rounded-xl bg-accent px-5 font-semibold text-on-accent">{guide ? tg.showMe : tg.open}</button>}
        {n.details && <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); if (!open) readUpdates([n.id]); }} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">{open ? tg.less : tg.details}</button>}
      </div>
    </li>
  );
}
