import { useState } from 'react';
import { ulid } from 'ulid';
import { WEEKDAYS } from '../../domain/coach/context';
import { coachLevel, type CoachGoal, type CoachLevel, type CoachProfile, type CommitmentKind, type ScreenFlag } from '../../domain/coach/types';
import { BODY_AREAS, careOf, readsWarning } from '../../domain/coach/safety';
import { Chip } from '../../ui/Chip';
import { t } from '../../i18n/en';

const tp = t.coach.profile;
const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]';
const area = 'w-full rounded-xl border border-line bg-bg p-3 text-[17px]';
const label = 'mb-1 block text-sm font-semibold uppercase tracking-wide text-muted';
const GOALS = Object.keys(tp.goals) as CoachGoal[];
const LEVELS: CoachLevel[] = ['beginner', 'intermediate', 'advanced'];
const KINDS: CommitmentKind[] = ['practice', 'match', 'shift', 'other'];
const FLAGS = Object.keys(tp.screenFlags) as ScreenFlag[];
const numOrUndef = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? undefined : Number(v));

export function ProfileForm({ profile, onChange }: { profile: CoachProfile; onChange: (p: CoachProfile) => void }) {
  const p = profile;
  const set = (patch: Partial<CoachProfile>) => onChange({ ...p, ...patch });
  const [flags, setFlags] = useState<ScreenFlag[]>(p.screen?.flags ?? []);
  const [redo, setRedo] = useState(!p.screen);
  const care = careOf(p);
  const auto = coachLevel({ monthsTraining: p.monthsTraining });

  return (
    <div className="space-y-6 px-4 py-4">
      <div>
        <span className={label}>{tp.goal}</span>
        <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} active={p.goal === g} onClick={() => set({ goal: g })}>{tp.goals[g]}</Chip>)}</div>
        <label className={`${label} mt-3`} htmlFor="cg">{tp.goalNote}</label>
        <input id="cg" className={field} value={p.goalNote ?? ''} placeholder={tp.goalNotePlaceholder} onChange={(e) => set({ goalNote: e.target.value })} />
      </div>

      <div>
        <label className={label} htmlFor="cm">{tp.months}</label>
        <input id="cm" className={field} type="number" inputMode="numeric" min={0} value={p.monthsTraining ?? ''} onChange={(e) => set({ monthsTraining: numOrUndef(e.target.value) })} />
        <span className={`${label} mt-3`}>{tp.level}</span>
        <div className="flex flex-wrap gap-2">
          <Chip active={!p.levelOverride} onClick={() => set({ levelOverride: undefined })}>{tp.levelAuto(tp.levels[auto])}</Chip>
          {LEVELS.map((l) => <Chip key={l} active={p.levelOverride === l} onClick={() => set({ levelOverride: l })}>{tp.levels[l]}</Chip>)}
        </div>
      </div>

      <div>
        <span className={label}>{tp.freeDays}</span>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d, i) => (
            <Chip key={d} active={p.freeDays.includes(i)} onClick={() => set({ freeDays: p.freeDays.includes(i) ? p.freeDays.filter((x) => x !== i) : [...p.freeDays, i].sort() })}>{d}</Chip>
          ))}
        </div>
        <label className={`${label} mt-3`} htmlFor="cmin">{tp.sessionMinutes}</label>
        <input id="cmin" className={field} type="number" inputMode="numeric" min={10} max={180} value={p.sessionMinutes}
          onChange={(e) => set({ sessionMinutes: Math.max(10, Math.min(180, Number(e.target.value) || 45)) })} />
      </div>

      <div>
        <span className={label}>{tp.commitments}</span>
        <p className="mb-2 text-sm text-muted">{tp.commitmentsHelp}</p>
        <ul className="space-y-2">
          {p.commitments.map((c) => {
            const upd = (patch: Partial<typeof c>) => set({ commitments: p.commitments.map((x) => (x.id === c.id ? { ...x, ...patch } : x)) });
            return (
              <li key={c.id} className="space-y-2 rounded-xl bg-surface-2 p-3">
                <div className="grid grid-cols-3 gap-2">
                  <select aria-label="Day" className={field} value={c.day} onChange={(e) => upd({ day: Number(e.target.value) })}>
                    {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                  </select>
                  <select aria-label="Kind" className={field} value={c.kind} onChange={(e) => upd({ kind: e.target.value as CommitmentKind })}>
                    {KINDS.map((k) => <option key={k} value={k}>{tp.kinds[k]}</option>)}
                  </select>
                  <input aria-label="Time" type="time" className={field} value={c.time ?? ''} onChange={(e) => upd({ time: e.target.value || undefined })} />
                </div>
                <div className="flex gap-2">
                  <input aria-label="Label" className={field} value={c.label} placeholder={tp.labelPlaceholder} onChange={(e) => upd({ label: e.target.value })} />
                  <button className="shrink-0 px-2 text-danger" onClick={() => set({ commitments: p.commitments.filter((x) => x.id !== c.id) })}>{tp.remove}</button>
                </div>
              </li>
            );
          })}
        </ul>
        <button className="mt-2 min-h-12 font-semibold text-accent" onClick={() => set({ commitments: [...p.commitments, { id: ulid(), day: 1, kind: 'practice', label: '' }] })}>{tp.addCommitment}</button>
      </div>

      <div>
        <label className={label} htmlFor="cl">{tp.location}</label>
        <input id="cl" className={field} value={p.location ?? ''} placeholder={tp.locationPlaceholder} onChange={(e) => set({ location: e.target.value })} />
        <p className="mt-1 text-sm text-muted">{tp.equipmentNote}</p>
      </div>

      <div>
        <label className={label} htmlFor="ci">{tp.injuries}</label>
        <textarea id="ci" rows={2} className={area} value={p.injuries ?? ''} onChange={(e) => set({ injuries: e.target.value })} aria-describedby="ci-help" />
        <p id="ci-help" className="mt-1 text-sm text-muted">{tp.injuriesHelp}</p>
        {readsWarning(p.injuries) && <p role="alert" className="mt-1 font-semibold text-danger">{tp.warningRead}</p>}
        <span className={`${label} mt-3`}>{tp.care}</span>
        <div role="group" aria-label={tp.care} className="flex flex-wrap gap-2">
          {BODY_AREAS.map((a) => (
            <Chip key={a} active={care.areas.includes(a)} onClick={() => set({ careAreas: care.areas.includes(a) ? care.areas.filter((x) => x !== a) : [...care.areas, a] })}>{tp.areas[a]}</Chip>
          ))}
          <Chip active={care.noJumps} onClick={() => set({ noJumps: !care.noJumps })}>{tp.noJumps}</Chip>
        </div>
        <p className="mt-1 text-sm text-muted">{tp.careHelp}</p>
        <label className={`${label} mt-3`} htmlFor="clk">{tp.likes}</label>
        <input id="clk" className={field} value={p.likes ?? ''} onChange={(e) => set({ likes: e.target.value })} />
        <label className={`${label} mt-3`} htmlFor="cdl">{tp.dislikes}</label>
        <input id="cdl" className={field} value={p.dislikes ?? ''} onChange={(e) => set({ dislikes: e.target.value })} />
      </div>

      <div>
        <span className={label}>{tp.screen}</span>
        {!redo && p.screen ? (
          <div className="rounded-xl bg-surface-2 p-3">
            <p>{tp.screenDone(new Date(p.screen.answeredAt).toLocaleDateString())}: {p.screen.flags.length ? p.screen.flags.map((f) => tp.screenFlags[f]).join('; ') : tp.screenNone}</p>
            {p.screen.flags.includes('chestPain') ? <p className="mt-2 font-semibold text-danger">{tp.redFlag}</p> : p.screen.flags.length > 0 && <p className="mt-2 text-danger">{tp.clearance}</p>}
            <button className="mt-2 min-h-11 font-semibold text-accent" onClick={() => setRedo(true)}>{tp.screenRedo}</button>
          </div>
        ) : (
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="mb-2 text-sm text-muted">{tp.screenHelp}</p>
            {FLAGS.map((f) => (
              <label key={f} className="flex min-h-11 items-center gap-3">
                <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={flags.includes(f)} onChange={() => setFlags(flags.includes(f) ? flags.filter((x) => x !== f) : [...flags, f])} />
                <span>{tp.screenFlags[f]}</span>
              </label>
            ))}
            <button className="mt-2 min-h-12 w-full rounded-2xl bg-accent font-bold text-on-accent" onClick={() => { set({ screen: { answeredAt: Date.now(), flags } }); setRedo(false); }}>
              {flags.length ? tp.screenSave : tp.screenNone}
            </button>
          </div>
        )}
      </div>

      <div>
        <span className={label}>{tp.about}</span>
        <div className="grid grid-cols-2 gap-2">
          <select aria-label={tp.ageRange} className={field} value={p.ageRange ?? ''} onChange={(e) => set({ ageRange: e.target.value || undefined })}>
            <option value="">{tp.ageRange}</option>
            {tp.ages.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input aria-label={tp.sex} placeholder={tp.sex} className={field} value={p.sex ?? ''} onChange={(e) => set({ sex: e.target.value || undefined })} />
          <input aria-label={tp.height} placeholder={tp.height} type="number" inputMode="numeric" className={field} value={p.heightCm ?? ''} onChange={(e) => set({ heightCm: numOrUndef(e.target.value) })} />
          <input aria-label={tp.weight} placeholder={tp.weight} type="number" inputMode="decimal" className={field} value={p.weightKg ?? ''} onChange={(e) => set({ weightKg: numOrUndef(e.target.value) })} />
        </div>
      </div>

      <div>
        <span className={label}>{tp.library}</span>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={p.includeLibrary !== false} onChange={(e) => set({ includeLibrary: e.target.checked })} />
          <span>{tp.includeLibrary}</span>
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={p.onlyMyEquipment !== false} onChange={(e) => set({ onlyMyEquipment: e.target.checked })} />
          <span>{tp.onlyMine}</span>
        </label>
      </div>
    </div>
  );
}
