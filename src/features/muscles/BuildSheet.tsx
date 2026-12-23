import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { buildFromRequest, saveCoachSession } from '../../data/coachRepo';
import type { Built } from '../../domain/coach/compose';
import { emptyRequest } from '../../domain/coach/request';
import type { MuscleGroupDef } from '../../domain/muscles/taxonomy';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Sheet } from '../../ui/Sheet';
import { ChipRow } from '../coach/coachParts';
import { ReasonRow } from '../coach/reasons';

const tm = t.muscles;
const TIMES = [15, 20, 30, 45, 60];

/** A workout from the muscles you pick: choose, look it over, save, and change it in the normal editor. */
export function BuildSheet({ groups, start, onClose }: { groups: MuscleGroupDef[]; start: string[]; onClose: () => void }) {
  const navigate = useNavigate();
  const [picked, setPicked] = useState(start);
  const [kind, setKind] = useState<'strength' | 'mobility'>('strength');
  const [minutes, setMinutes] = useState(30);
  const [built, setBuilt] = useState<Built>();
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const change = (fn: () => void) => { fn(); setBuilt(undefined); setTurn(0); };
  const build = async (n: number) => {
    const chosen = groups.filter((g) => picked.includes(g.key));
    setBusy(true);
    setBuilt(await buildFromRequest(emptyRequest({ theme: kind, minutes, muscles: { keys: chosen.flatMap((g) => g.muscles), names: chosen.map((g) => g.name) } }), n));
    setTurn(n);
    setBusy(false);
  };
  const session = built?.plan.sessions[0];
  const save = async () => {
    if (!session || busy) return;
    setBusy(true);
    const { circuit } = await saveCoachSession(session, { folderId: null });
    toast(tm.buildSaved(circuit.name));
    navigate(`/circuits/${circuit.id}`);
  };
  const button = 'min-h-14 w-full rounded-2xl px-3 text-lg font-bold disabled:opacity-40';
  return (
    <Sheet title={tm.build} onClose={onClose} footer={(
      <div className={`pb-2 ${session ? 'grid grid-cols-2 gap-2' : ''}`}>
        {session && <button disabled={busy} onClick={() => void build(turn + 1)} className={`${button} bg-surface-2`}>{tm.buildOther}</button>}
        {session ? <button disabled={busy} onClick={() => void save()} className={`${button} bg-accent text-on-accent`}>{tm.buildSave}</button>
          : <button disabled={busy || !picked.length} onClick={() => void build(0)} className={`${button} bg-accent text-on-accent`}>{tm.buildGo}</button>}
      </div>
    )}>
      <div className="space-y-4 pb-4">
        {session ? <button type="button" onClick={() => setBuilt(undefined)} className="min-h-11 font-semibold text-accent">‹ {tm.buildChange}</button> : (<>
        <ChipRow label={tm.buildMuscles} active={picked} options={groups.map((g) => ({ key: g.key, label: g.name }))} onPick={(k) => change(() => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k])))} />
        {!picked.length && <p className="text-muted">{tm.buildPick}</p>}
        <ChipRow label={tm.buildKind} active={kind} options={(['strength', 'mobility'] as const).map((k) => ({ key: k, label: tm.kinds[k] }))} onPick={(k) => change(() => setKind(k))} />
        <ChipRow label={tm.buildTime} active={minutes} scroll options={TIMES.map((m) => ({ key: m, label: t.history.minutes(m) }))} onPick={(m) => change(() => setMinutes(m))} />
        </>)}
        <div aria-live="polite">
          {!built && <p className="text-sm text-muted">{tm.buildFrom}</p>}
          {built && !session && <p>{built.plan.summary}</p>}
          {built && built.plan.safety_notes.length > 0 && <ul className="mb-2 rounded-xl border border-danger/50 bg-danger/10 p-3 text-[15px]">{built.plan.safety_notes.map((x) => <li key={x}>{x}</li>)}</ul>}
          {session && (
            <>
              <h3 className="text-lg font-bold">{session.title}</h3>
              {session.blocks.map((b) => (
                <div key={b.name} className="mt-2">
                  <h4 className="text-sm font-bold uppercase tracking-wide text-muted">{b.name}</h4>
                  <ul>{b.exercises.map((x) => <li key={x.library_id ?? x.name} className="flex justify-between gap-3 border-b border-line py-2"><span className="min-w-0">{x.name}</span><span className="shrink-0 text-muted tabular-nums">{x.sets && x.sets > 1 ? `${x.sets} × ` : ''}{x.duration_sec ? `${x.duration_sec} s` : x.reps}</span></li>)}</ul>
                </div>
              ))}
              <ul className="mt-3 space-y-1 text-[15px]">{built!.why.map((w) => <ReasonRow key={w.text} text={w.text} caution={w.caution} />)}</ul>
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}
