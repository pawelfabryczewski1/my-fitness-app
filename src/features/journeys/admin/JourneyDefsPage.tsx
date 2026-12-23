import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { useCan } from '../../../access/session';
import { db } from '../../../data/db';
import { definitionsRepo, isShipped } from '../../../data/guidedRepo';
import { useCircuits, useDefinitions } from '../../../data/hooks';
import { problems } from '../../../domain/journey/engine/validate';
import { refKnown, refsOf, resolveRefs } from '../../../data/guidedRepo';
import type { JourneyDefinition } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { ConfirmDialog, Sheet, SheetButton } from '../../../ui/Sheet';
import { PageHeader } from '../../admin/ui';
import { JourneyIcon } from '../JourneyIcon';
import { journeyTint } from '../tint';
import { Loading } from '../../../ui/Loading';

const a = t.guided.admin;

/** Every guided journey with its status; tap one for what you can do with it. */
export function JourneyDefsPage() {
  const navigate = useNavigate();
  const toast = useToast((s) => s.show);
  const canPublish = useCan('journeys.publish');
  const defs = useDefinitions();
  const circuits = useCircuits();
  const own = useLiveQuery(async () => new Set((await db.journeyDefs.toArray()).map((d) => d.id)), []);
  const [menu, setMenu] = useState<JourneyDefinition>();
  const [confirm, setConfirm] = useState<JourneyDefinition>();
  if (!defs || !circuits || !own) return <Loading />;
  const run = async (fn: () => Promise<unknown>) => { setMenu(undefined); await fn(); };
  const setStatus = async (d: JourneyDefinition, s: JourneyDefinition['publication']) => { await definitionsRepo.setPublication(d.id, s); toast(t.ui.done.status(d.name, a.status[s])); };
  const publish = (d: JourneyDefinition) => run(async () => {
    const refs = resolveRefs(refsOf(d.challenges), circuits);
    if (problems(d, (r) => refKnown(r, refs)).length) { toast(a.cantPublish, { tone: 'error' }); navigate(`/admin/journeys/${d.id}`); return; }
    await setStatus(d, 'published');
  });
  return (
    <div className="mx-auto h-full w-full max-w-3xl overflow-y-auto pb-8">
      <PageHeader title={a.title} back="/journeys" right={<button onClick={() => navigate('/admin/journeys/new')} className="min-h-12 shrink-0 rounded-2xl bg-accent px-4 font-bold text-on-accent">+ {a.new}</button>} />
      <div className="space-y-3 px-4">
        <p className="text-muted">{a.hint}</p>
        <p className="text-sm text-muted">{a.local}</p>
        <ul className="space-y-2">
          {defs.map((d) => (
            <li key={d.id}>
              <button onClick={() => setMenu(d)} aria-haspopup="dialog" className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2 text-left">
                <JourneyIcon icon={d.icon} tint={journeyTint(d)} className="size-10" />
                <span className="min-w-0 flex-1"><span className="block font-bold leading-tight break-words">{d.name}</span><span className="block text-sm text-muted">{[a.status[d.publication], isShipped(d.id) && (own.has(d.id) ? a.changed : a.shipped)].filter(Boolean).join(' · ')}</span></span>
                <span aria-hidden className="text-muted">⋯</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {menu && (
        <Sheet title={menu.name} onClose={() => setMenu(undefined)}>
          <SheetButton onClick={() => navigate(`/admin/journeys/${menu.id}`)}>{a.edit}</SheetButton>
          <SheetButton onClick={() => navigate(`/journeys/guided/${menu.id}`)}>{a.preview}</SheetButton>
          <SheetButton onClick={() => run(async () => { const id = await definitionsRepo.duplicate(menu.id, a.copyOf); if (id) navigate(`/admin/journeys/${id}`); })}>{a.duplicate}</SheetButton>
          {canPublish && menu.publication !== 'published' && <SheetButton onClick={() => publish(menu)}>{a.publish}</SheetButton>}
          {canPublish && menu.publication === 'published' && <SheetButton onClick={() => run(() => setStatus(menu, 'draft'))}>{a.unpublish}</SheetButton>}
          {canPublish && menu.publication !== 'archived' && <SheetButton onClick={() => run(() => setStatus(menu, 'archived'))}>{a.archive}</SheetButton>}
          {isShipped(menu.id) ? own.has(menu.id) && <SheetButton danger onClick={() => { setConfirm(menu); setMenu(undefined); }}>{a.reset}</SheetButton>
            : <SheetButton danger onClick={() => { setConfirm(menu); setMenu(undefined); }}>{a.delete}</SheetButton>}
        </Sheet>
      )}
      {confirm && <ConfirmDialog title={`${isShipped(confirm.id) ? a.reset : a.delete}?`} body={isShipped(confirm.id) ? a.resetBody : a.deleteBody} confirmLabel={isShipped(confirm.id) ? a.reset : a.delete}
        onCancel={() => setConfirm(undefined)} onConfirm={async () => { const d = confirm; setConfirm(undefined); if (await definitionsRepo.remove(d.id)) toast(isShipped(d.id) ? t.ui.done.journeySaved(d.name) : t.ui.done.journeyDeleted(d.name)); else toast(a.inUse, { tone: 'error' }); }} />}
    </div>
  );
}
