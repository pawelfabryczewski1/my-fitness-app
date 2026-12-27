import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePermissions } from '../../access/session';
import { hasActivity, statusOf } from '../../domain/guides/progress';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { EmptyState } from '../../ui/EmptyState';
import { SearchField } from '../../ui/SearchField';
import { AlertBox, ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { tour } from '../../ui/tour';
import { PageHeader } from '../admin/ui';
import type { AppGuide } from './guides';
import { AREAS, areaName, mayOpen } from './registry';
import { resetGuides, setPrefs, startAgain, useGuides } from './store';
import { useMyGuides, useStartGuide, useUpdates } from './useGuidesHere';

const tg = t.guides;
const H2 = 'px-4 pt-6 pb-1 text-sm font-semibold uppercase tracking-wide text-muted';

function Switch({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 py-2">
      <span className="min-w-0"><span className="block text-[17px]">{label}</span>{help && <span className="block text-sm text-muted">{help}</span>}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-7 shrink-0" />
    </label>
  );
}

/** Settings → Guides & What's New. A switch here never changes another screen; a guide starts only when you tap it. */
export function GuidesPage() {
  const prefs = useGuides((s) => s.prefs);
  const perms = usePermissions();
  const { marked } = useUpdates();
  const guides = useMyGuides();
  const [choosing, setChoosing] = useState(false);
  const areas = AREAS.filter((a) => a.suggest && mayOpen(a.key, (p) => perms.has(p)));
  const chosen = areas.filter((a) => prefs.areas.includes(a.key));
  const all = areas.map((a) => a.key as string);
  const turnOn = (on: boolean) => { setPrefs({ suggest: on }); if (on && !chosen.length) setChoosing(true); };
  return (
    <div className="h-full overflow-y-auto pb-10">
      <PageHeader title={tg.title} back="/settings" />

      <h2 className={H2}>{tg.tours}</h2>
      <Switch label={tg.suggest} help={tg.suggestHelp} checked={prefs.suggest} onChange={turnOn} />

      <section {...tour('settings.areas')} aria-labelledby="guide-areas" className="scroll-mt-4 pt-4">
        <div className="flex items-start gap-2 px-4">
          <div className="min-w-0 flex-1">
            <h3 id="guide-areas" className="text-lg font-semibold">{tg.choose}</h3>
            <p className="text-sm text-muted">{tg.chooseHelp} {tg.chosen(chosen.length, areas.length)}.</p>
            {!prefs.suggest && chosen.length > 0 && <p className="mt-1 text-sm font-semibold text-ready">{tg.pausedNote}</p>}
          </div>
          <button type="button" onClick={() => setPrefs({ areas: chosen.length === areas.length ? [] : all })} className="min-h-11 shrink-0 px-2 font-semibold text-accent">{chosen.length === areas.length ? tg.selectNone : tg.selectAll}</button>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 px-4 pt-1 min-[600px]:grid-cols-3">
          {areas.map((a) => (
            <li key={a.key}>
              <label className="flex min-h-12 items-center justify-between gap-2 border-b border-line">
                <span className="min-w-0 break-words">{areaName(a.key)}</span>
                <input type="checkbox" checked={prefs.areas.includes(a.key)} onChange={(e) => setPrefs({ areas: e.target.checked ? [...prefs.areas, a.key] : prefs.areas.filter((x) => x !== a.key) })} className="size-7 shrink-0" />
              </label>
            </li>
          ))}
        </ul>
      </section>

      <GuideList guides={guides} />
      <ResetGuides guides={guides} />

      <h2 className={`${H2} pt-8`}>{tg.news}</h2>
      <Link to="/settings/guides/updates" className="flex min-h-16 items-center gap-3 border-b border-line px-4">
        <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{tg.seeAll}</span><span className="block text-sm text-muted">{marked ? tg.unread(marked) : tg.newsHelp}</span></span>
        {marked > 0 && <span aria-hidden className="size-2.5 rounded-full bg-accent" />}
        <span aria-hidden className="text-xl text-muted">›</span>
      </Link>
      <Switch label={tg.badges} help={tg.badgesHelp} checked={prefs.badges} onChange={(badges) => setPrefs({ badges })} />
      <Switch label={tg.previews} help={tg.previewsHelp} checked={prefs.previews} onChange={(previews) => setPrefs({ previews })} />

      {choosing && (
        <AlertBox title={tg.choose} body={tg.chooseHelp} onCancel={() => setChoosing(false)}>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={() => { setPrefs({ areas: all }); setChoosing(false); }} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{tg.selectAll}</button>
            <button data-autofocus onClick={() => { setChoosing(false); setTimeout(() => document.querySelector<HTMLInputElement>('[data-tour="settings.areas"] input')?.focus()); }} className="min-h-14 rounded-2xl bg-accent font-semibold text-on-accent">{tg.choose}</button>
          </div>
        </AlertBox>
      )}
    </div>
  );
}

function GuideList({ guides }: { guides: AppGuide[] }) {
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const q = query.trim().toLowerCase();
  const found = guides.filter((g) => (!area || g.area === area) && (!q || `${tg.copy[g.title]} ${tg.copy[g.outcome]} ${areaName(g.area)}`.toLowerCase().includes(q)));
  const shown = [...new Set(found.map((g) => g.area))];
  return (
    <section aria-labelledby="your-guides" className="pt-8">
      <h3 {...tour('settings.list')} id="your-guides" className="px-4 text-lg font-semibold">{tg.yours}</h3>
      <div className="flex gap-2 px-4 pt-2">
        <SearchField value={query} onChange={setQuery} placeholder={tg.search} className="min-w-0 flex-1" />
        <select value={area} aria-label={tg.areaFilter} onChange={(e) => setArea(e.target.value)} className="h-12 max-w-[40%] rounded-xl border border-line bg-surface px-2 text-[15px] font-medium">
          <option value="">{tg.allAreas}</option>
          {[...new Set(guides.map((g) => g.area))].map((a) => <option key={a} value={a}>{areaName(a)}</option>)}
        </select>
      </div>
      {!found.length && <EmptyState icon="search" title={tg.none} actions={[{ label: tg.allAreas, onClick: () => { setQuery(''); setArea(''); } }]} />}
      {shown.map((a) => (
        <div key={a}>
          <h4 className="px-4 pt-4 text-sm font-semibold text-muted">{areaName(a)}</h4>
          <ul>{found.filter((g) => g.area === a).map((g) => <GuideRow key={g.id} g={g} />)}</ul>
        </div>
      ))}
    </section>
  );
}

function GuideRow({ g }: { g: AppGuide }) {
  const activity = useGuides((s) => s.activity);
  const start = useStartGuide();
  const status = statusOf(g, activity);
  const at = status === 'paused' ? g.steps.findIndex((s) => s.id === activity.progress[g.id].paused!.stepId) + 1 : 0;
  const title = tg.copy[g.title];
  const action = status === 'paused' ? tg.resume : status === 'completed' ? tg.replay : tg.start;
  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[17px] leading-snug font-semibold">{title}</p>
        <p className="text-sm text-muted">{tg.copy[g.outcome]}</p>
        <p className="mt-0.5 text-sm text-muted">{tg.steps(g.steps.length)} · <span className={status === 'completed' ? 'font-semibold text-done' : status === 'paused' ? 'font-semibold text-ready' : ''}>{status === 'paused' ? (at ? tg.stepOf(at, g.steps.length) : tg.status.new) : `${status === 'completed' ? '✓ ' : ''}${tg.status[status]}`}</span></p>
      </div>
      <div className="flex shrink-0 flex-col items-stretch">
        <button type="button" onClick={() => void start(g, 'settings')} aria-label={tg.named(action, title)} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold text-accent">{action}</button>
        {status === 'paused' && <button type="button" onClick={() => { startAgain(g.id); void start(g, 'settings'); }} aria-label={tg.named(tg.over, title)} className="min-h-11 px-2 text-sm font-semibold text-muted">{tg.over}</button>}
      </div>
    </li>
  );
}

/** Clears tours and invitations only; asks first and says exactly what stays. */
function ResetGuides({ guides }: { guides: AppGuide[] }) {
  const activity = useGuides((s) => s.activity);
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<{ what: string; ids: string[] }>();
  const used = guides.filter((g) => hasActivity(activity, g.id));
  const areas = [...new Set(used.map((g) => g.area))];
  const pick = (what: string, ids: string[]) => { setOpen(false); setAsk({ what, ids }); };
  const heading = 'mt-4 mb-2 text-sm font-semibold uppercase tracking-wide text-muted';
  return (
    <div className="px-4 pt-5">
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{tg.reset}</button>
      {open && (
        <Sheet title={tg.reset} onClose={() => setOpen(false)}>
          <p className="mb-3 text-muted">{used.length ? tg.resetHelp : tg.resetNothing}</p>
          {used.length > 0 && (
            <>
              <SheetButton onClick={() => pick(tg.resetAll, Object.keys({ ...activity.progress, ...activity.invites }))}>{tg.resetAll}</SheetButton>
              <h3 className={heading}>{tg.resetArea}</h3>
              {areas.map((a) => <SheetButton key={a} onClick={() => pick(areaName(a), used.filter((g) => g.area === a).map((g) => g.id))}>{areaName(a)}</SheetButton>)}
              <h3 className={heading}>{tg.resetOne}</h3>
              {used.map((g) => <SheetButton key={g.id} onClick={() => pick(`“${tg.copy[g.title]}”`, [g.id])}>{tg.copy[g.title]}</SheetButton>)}
            </>
          )}
        </Sheet>
      )}
      {ask && <ConfirmDialog title={tg.resetTitle(ask.what)} body={tg.resetBody} confirmLabel={tg.resetGo} onCancel={() => setAsk(undefined)} onConfirm={() => { resetGuides(ask.ids); toast(tg.resetDone(ask.what)); setAsk(undefined); }} />}
    </div>
  );
}
