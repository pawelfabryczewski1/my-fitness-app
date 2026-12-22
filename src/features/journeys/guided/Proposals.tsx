import { guidedRepo } from '../../../data/guidedRepo';
import type { Proposal } from '../../../domain/journey/engine/adapt';
import type { GuidedJourney } from '../../../domain/journey/engine/engine';
import type { Change } from '../../../domain/journey/engine/types';
import type { Circuit } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { activityDate } from '../JourneyCard';
import { proposalWhy } from './words';

const g = t.guided;
const a = g.adapt;
interface Props { j: GuidedJourney; workouts: Map<string, Circuit> }

function changeText(c: Change, { j, workouts }: Props): string {
  if (c.kind === 'pace') return a.pace(c.perWeek);
  const challenge = j.run.def.challenges.find((x) => x.id === c.challengeId);
  if (c.kind === 'level') return a.level(t.difficulty[c.level].toLowerCase(), challenge?.name ?? '');
  const step = challenge?.steps.find((s) => s.id === c.stepId);
  const name = step?.name ?? workouts.get(step?.workout ?? '')?.name ?? g.step.missing;
  return c.to ? a.swap(name, workouts.get(c.to)?.name ?? g.step.missing) : a.back(name);
}

/** Changes that would suit you, each with its reason and a yes or no. */
export function Proposals({ list, ...p }: Props & { list: Proposal[] }) {
  const toast = useToast((s) => s.show);
  const answer = async (x: Proposal, yes: boolean) => { await guidedRepo.adjust(p.j.id, x.change, yes, 'coach'); toast(yes ? a.accepted : a.declined); };
  return (
    <ul className="space-y-2">
      {list.map((x) => (
        <li key={x.change.kind} className="rounded-2xl border-2 border-accent bg-surface p-4">
          <p className="text-[17px] font-bold leading-tight">{changeText(x.change, p)}</p>
          <p className="mt-1 text-muted">{proposalWhy(x)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => void answer(x, false)} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{a.no}</button>
            <button onClick={() => void answer(x, true)} className="min-h-12 rounded-xl bg-accent font-bold text-on-accent">{a.yes}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Every change so far: path, ways, difficulty, workouts and pace. */
export function ChangeLog(p: Props) {
  const { def } = p.j.run;
  const rows = [
    ...(p.j.adjustments ?? []).map((x) => ({ at: x.at, text: changeText(x.change, p), who: x.by === 'you' ? a.byYou : x.accepted ? a.byAccepted : a.byDeclined })),
    ...Object.entries(p.j.tracks ?? {}).flatMap(([cid, x]) => { const c = def.challenges.find((y) => y.id === cid); const track = c?.tracks?.find((y) => y.id === x.id); return track ? [{ at: x.at, text: a.track(track.name, c!.name), who: a.byYou }] : []; }),
  ].sort((x, y) => y.at - x.at);
  if (!rows.length) return null;
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{a.log} ({rows.length})</summary>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">{rows.map((r, i) => <li key={i} className="py-2">{r.text}<span className="block text-sm text-muted">{activityDate(r.at)} · {r.who}</span></li>)}</ul>
    </details>
  );
}
