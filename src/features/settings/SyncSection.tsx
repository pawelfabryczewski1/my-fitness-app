// Settings: whether everything of yours is in your account, and what stays in this browser.
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { answerSettings, removeFromBrowser, saveNow, useSync } from '../../data/sync/sync';
import { t } from '../../i18n/en';
import { AlertBox, ConfirmDialog } from '../../ui/Sheet';
import { toast } from '../../state/toastStore';

const ts = t.sync;

/** What this browser holds, so it can be compared with another one. */
async function countHere() {
  const live = (x: { deletedAt?: number }) => !x.deletedAt;
  const [done, planned, journeys, challenges] = await Promise.all([
    db.sessions.filter(live).count(),
    db.schedule.filter((x) => live(x) && x.status === 'planned').count(),
    db.journeys.filter((x) => live(x) && x.status === 'active').count(),
    db.quests.filter(live).count(),
  ]);
  return { done, planned, journeys, challenges };
}

export function SyncSection() {
  const { status, at, waiting, kept } = useSync();
  const here = useLiveQuery(countHere, []);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  if (status === 'off') return null;
  const bad = status === 'error' || status === 'full';
  const text = status === 'saved' ? ts.status.saved(at ? new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '') : ts.status[status];
  return (
    <section className="mx-4 mb-3 rounded-2xl bg-surface p-4">
      <h2 className="text-lg font-semibold">{ts.title}</h2>
      <p role="status" className={`mt-1 text-sm ${bad ? 'text-danger' : status === 'saved' ? 'text-done' : 'text-muted'}`}>{text}{waiting > 0 && ` ${ts.waiting(waiting)}`}</p>
      {here && <p className="mt-1 text-sm">{ts.here(here)}</p>}
      {kept > 0 && <p className="mt-1 text-sm">{ts.kept(kept)}</p>}
      <p className="mt-2 text-sm text-muted">{ts.help}</p>
      <p className="mt-2 text-sm text-muted">{ts.deviceOnly}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button disabled={busy} onClick={async () => { setBusy(true); await saveNow(); setBusy(false); }} className="min-h-12 rounded-xl bg-surface-2 font-semibold disabled:opacity-40">{ts.now}</button>
        <button disabled={busy} onClick={() => setAsk(true)} className="min-h-12 rounded-xl px-3 font-semibold text-danger disabled:opacity-40">{ts.remove}</button>
      </div>
      {ask && <ConfirmDialog title={ts.removeTitle} body={kept ? `${ts.removeBody} ${ts.removeKept(kept)}` : ts.removeBody} confirmLabel={ts.removeConfirm} onCancel={() => setAsk(false)}
        onConfirm={async () => { setAsk(false); setBusy(true); if (!(await removeFromBrowser())) toast(ts.removeFailed, { tone: 'error' }); setBusy(false); }} />}
    </section>
  );
}

/** Asked once, when a browser that had settings of its own meets an account that has others. */
export function SettingsQuestion() {
  const ask = useSync((s) => s.ask);
  if (!ask) return null;
  return (
    <AlertBox title={ts.askTitle} body={ts.askBody} onCancel={() => void answerSettings(false)}>
      <div className="mt-5 grid gap-3">
        <button data-autofocus onClick={() => void answerSettings(false)} className="min-h-14 rounded-2xl bg-accent font-semibold text-on-accent">{ts.askAccount}</button>
        <button onClick={() => void answerSettings(true)} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{ts.askBrowser}</button>
      </div>
    </AlertBox>
  );
}
