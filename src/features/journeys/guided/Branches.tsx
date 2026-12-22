import { useState } from 'react';
import { guidedRepo } from '../../../data/guidedRepo';
import type { ChallengeState, TrackState } from '../../../domain/journey/engine/engine';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { Icon } from '../../../ui/Icon';
import { Sheet } from '../../../ui/Sheet';
import { LevelBadge } from '../../workouts/WorkoutMeta';
import { StepSheet, WorkoutGrid, stepName, type MapProps } from './StageMap';
import { trackWhyText } from './words';

const g = t.guided;
const f = g.fork;

export interface Branch { key: string; name: string; text?: string; yours?: boolean; recommended?: boolean; onOpen: () => void }

/** Several ways leaving one line: yours is solid, the others are dashed but can be opened. */
export function Branches({ label, list }: { label: string; list: Branch[] }) {
  return (
    <ul aria-label={label} className="relative">
      {list.map((b, i) => {
        const chosenBelow = list.slice(i + 1).some((x) => x.yours);
        return (
          <li key={b.key} className="relative pb-2 pl-7">
            {/* The trunk down to the last branch, and the curve into this one. */}
            {i < list.length - 1 && <span aria-hidden className={`absolute top-0 bottom-0 left-1 border-l-2 ${chosenBelow ? 'border-accent' : 'border-dashed border-muted'}`} />}
            <span aria-hidden className={`absolute top-0 left-1 h-8 w-6 rounded-bl-2xl border-b-2 border-l-2 ${b.yours ? 'border-accent' : `border-dashed border-muted ${chosenBelow ? 'border-l-transparent' : ''}`}`} />
            <button onClick={b.onOpen} aria-current={b.yours || undefined} className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${b.yours ? 'border-accent bg-accent/10' : 'border-line bg-surface'}`}>
              <span className="min-w-0 flex-1">
                <span className="block font-bold leading-tight break-words">{b.name}</span>
                {(b.yours || b.recommended) && <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm font-semibold">{b.yours && <span className="text-accent">{f.yours}</span>}{b.recommended && <span className="text-done">{g.recommended}</span>}</span>}
                {b.text && <span className="mt-0.5 block text-sm text-muted">{b.text}</span>}
              </span>
              {b.yours && <Icon name="check" className="size-6 shrink-0 text-accent" />}
              <span aria-hidden className="shrink-0 text-xl text-muted">›</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One way through a challenge: what it develops, why it would suit you, its workouts, and the choice. */
function TrackSheet({ c, track, p, onClose }: { c: ChallengeState; track: TrackState; p: MapProps; onClose: () => void }) {
  const toast = useToast((s) => s.show);
  const [pick, setPick] = useState<string>();
  const steps = c.steps.filter((s) => track.def.steps.includes(s.def.id));
  const picked = steps.find((s) => s.def.id === pick);
  if (picked) return <StepSheet c={c} s={picked} p={p} onClose={() => setPick(undefined)} />;
  const choose = async () => { await guidedRepo.chooseTrack(p.j.id, c.def.id, track.def.id); toast(f.set(track.def.name)); onClose(); };
  const can = p.canStart && !p.preview && !track.chosen && c.status !== 'done' && c.status !== 'locked';
  return (
    <Sheet title={track.def.name} onClose={onClose} footer={can && <button onClick={() => void choose()} className="mb-3 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{c.track ? f.switch : g.accept}</button>}>
      <div className="space-y-4 pb-4">
        <p>{track.def.description}</p>
        {!p.preview && track.recommended && <p className="rounded-2xl bg-surface-2 p-3"><strong className="text-done">{g.recommended}. </strong>{trackWhyText(track.recommended)}</p>}
        <div>
          <h3 className="mb-1 text-sm font-semibold text-muted">{f.develops}</h3>
          <ul className="space-y-1">{track.def.areas.map((x) => { const level = p.state.areas.find((y) => y.area === x)?.level; return <li key={x} className="flex justify-between gap-3"><span>{g.areas[x]}</span>{!p.preview && <span className="text-sm text-muted">{level ? <LevelBadge level={level} /> : g.notTested}</span>}</li>; })}</ul>
        </div>
        <div><h3 className="mb-2 text-sm font-semibold text-muted">{g.workouts}</h3><WorkoutGrid steps={steps} name={(s) => stepName(s.def, p)} preview={p.preview} onPick={(s) => setPick(s.def.id)} /></div>
        {can && c.workouts > 0 && <p className="text-sm text-muted">{f.keeps(c.workouts)}</p>}
        {c.status === 'locked' && !p.preview && <p className="text-sm text-muted">{f.later}</p>}
      </div>
    </Sheet>
  );
}

export function TrackFork({ c, p }: { c: ChallengeState; p: MapProps }) {
  const [open, setOpen] = useState<string>();
  const shown = c.tracks.find((x) => x.def.id === open);
  return (
    <div>
      <h4 className="mb-1 text-sm font-semibold text-muted">{c.track || p.preview ? f.ways : f.choose}</h4>
      <Branches label={f.ways} list={c.tracks.map((x) => ({
        key: x.def.id, name: x.def.name, yours: x.chosen && !p.preview, recommended: !!x.recommended && !p.preview, onOpen: () => setOpen(x.def.id),
        text: !p.preview && x.recommended ? trackWhyText(x.recommended) : x.chosen && x.workouts ? f.done(x.workouts) : x.def.areas.map((y) => g.areas[y]).join(', '),
      }))} />
      {shown && <TrackSheet c={c} track={shown} p={p} onClose={() => setOpen(undefined)} />}
    </div>
  );
}
