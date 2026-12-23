import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ulid } from 'ulid';
import { useCan } from '../../../access/session';
import { db } from '../../../data/db';
import { definitions, definitionsRepo, refKnown, refName, refsOf, resolveRefs } from '../../../data/guidedRepo';
import { useCircuits, useExercises } from '../../../data/hooks';
import { LEVELS } from '../../../domain/circuit/profile';
import { newMediaAsset } from '../../../domain/exercise/custom';
import { COLORS, GOALS, ICONS } from '../../../domain/journey/journey';
import { problems } from '../../../domain/journey/engine/validate';
import { DEFAULT_ADAPTIVE, type Area, type JourneyDefinition, type MeasureKind, type TestDef } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { useToast } from '../../../state/toastStore';
import { Chip } from '../../../ui/Chip';
import { ConfirmDialog } from '../../../ui/Sheet';
import { Stepper } from '../../../ui/Stepper';
import { ExercisePicker } from '../../builder/ExercisePicker';
import { processIllustration } from '../../media/processMediaFile';
import { Cover } from '../guided/Cover';
import { colorVar } from '../parts';
import { AREAS, ChallengeEditor } from './ChallengeEditor';
import { Check, Group, input, Labelled, moved, Moves, NumberInput, replaced, Select, small } from './fields';
import { JourneyIcon, journeyIconName } from '../JourneyIcon';

const g = t.guided;
const a = g.admin;
const KINDS = Object.keys(g.kinds) as MeasureKind[];
const UNITS: Record<MeasureKind, string> = { reps: 'reps', time: 's', distance: 'm', weight: 'kg', height: 'cm', flexibility: 'cm', angle: '°', score: 'points', skill: '' };
const card = 'space-y-4 rounded-3xl border border-line bg-surface p-4';

const blank = (): JourneyDefinition => ({
  id: `def_${ulid()}`, name: '', description: '', category: 'custom', icon: '🎯', color: 'accent', weeks: 6, perWeek: 3, outcomes: [], publication: 'draft', path: 'fixed', tests: [],
  challenges: [{ id: ulid(), name: '', description: '', mode: 'sequential', steps: [], milestones: [] }], createdAt: Date.now(), updatedAt: Date.now(),
});

function TestEditor({ x, i, n, onChange, onMove, onRemove }: { x: TestDef; i: number; n: number; onChange: (t: TestDef) => void; onMove: (by: number) => void; onRemove: () => void }) {
  const set = (patch: Partial<TestDef>) => onChange({ ...x, ...patch });
  const title = x.name || a.test(i + 1);
  const [picking, setPicking] = useState(false);
  const exercise = useExercises()?.find((e) => e.id === x.exerciseId)?.name;
  return (
    <li className="space-y-3 rounded-2xl border border-line p-3">
      <div className="flex items-center justify-between"><strong>{a.test(i + 1)}</strong><Moves name={title} i={i} n={n} onMove={onMove} onRemove={onRemove} /></div>
      <Labelled label={a.name}><input className={input} value={x.name} onChange={(e) => set({ name: e.target.value })} /></Labelled>
      <div className="grid grid-cols-[1fr_6rem] gap-2">
        <Labelled label={a.kind}><Select label={a.kind} value={x.kind} onChange={(kind) => set({ kind, exerciseId: undefined, unit: UNITS[kind], levels: kind === 'skill' ? undefined : x.levels })} options={KINDS.map((k) => [k, g.kinds[k]])} /></Labelled>
        {x.kind !== 'skill' && <Labelled label={a.unit}><input className={input} value={x.unit} onChange={(e) => set({ unit: e.target.value })} /></Labelled>}
      </div>
      <Labelled label={a.howTo}><textarea rows={2} className={`${input} h-auto py-2`} value={x.how} onChange={(e) => set({ how: e.target.value })} /></Labelled>
      {(x.kind === 'reps' || x.kind === 'time' || x.kind === 'weight') && (
        <Group label={a.exercise}>
          <div className="flex items-center gap-2"><button type="button" onClick={() => setPicking(true)} className={`${small} min-w-0 flex-1 text-left`}>{exercise ?? a.choose}</button>
            {x.exerciseId && <button type="button" onClick={() => set({ exerciseId: undefined })} aria-label={`${a.remove}: ${exercise ?? ''}`} className="flex size-11 items-center justify-center text-xl text-danger">✕</button>}</div>
          <p className="mt-1 text-sm text-muted">{a.exerciseHint}</p>
        </Group>
      )}
      {picking && <ExercisePicker onCancel={() => setPicking(false)} onAdd={([ex]) => { setPicking(false); if (ex) set({ exerciseId: ex.id }); }} />}
      {x.kind !== 'skill' && <Check label={a.lower} checked={!!x.lowerIsBetter} onChange={(on) => set({ lowerIsBetter: on || undefined })} />}
      <Labelled label={a.area}><Select label={a.area} value={x.area ?? ''} onChange={(v) => set({ area: (v || undefined) as Area | undefined, levels: v && x.kind !== 'skill' ? x.levels ?? { intermediate: x.lowerIsBetter ? 20 : 10, advanced: x.lowerIsBetter ? 10 : 20 } : undefined })} options={[['', a.noArea], ...AREAS.map((k): [string, string] => [k, g.areas[k]])]} /></Labelled>
      {x.levels && (
        <Group label={a.levelFrom}>
          <div className="grid grid-cols-2 gap-2">
            {(['intermediate', 'advanced'] as const).map((l) => <Labelled key={l} label={t.difficulty[l]}><NumberInput label={t.difficulty[l]} value={x.levels![l]} onChange={(v) => set({ levels: { ...x.levels!, [l]: v } })} /></Labelled>)}
          </div>
        </Group>
      )}
    </li>
  );
}

/** Build and change guided journeys without code. */
export function JourneyDefEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast((s) => s.show);
  const canPublish = useCan('journeys.publish');
  const circuits = useCircuits();
  const isNew = id === 'new';
  const [d, setD] = useState<JourneyDefinition | null>(() => (isNew ? blank() : null));
  const [saved, setSaved] = useState('');
  const [missing, setMissing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (isNew) return;
    void definitions().then((all) => { const x = all.find((y) => y.id === id); if (x) { setD(structuredClone(x)); setSaved(JSON.stringify(x)); } else setMissing(true); });
  }, [id, isNew]);
  const byId = useMemo(() => new Map((circuits ?? []).map((c) => [c.id, c])), [circuits]);
  if (missing) return <div className="p-6 text-muted">{g.notFound}</div>;
  if (!d || !circuits) return <div className="p-6 text-muted">Loading…</div>;

  const refs = resolveRefs(refsOf(d.challenges), circuits);
  const set = (patch: Partial<JourneyDefinition>) => setD({ ...d, ...patch });
  const rules = { ...DEFAULT_ADAPTIVE, ...d.adaptive };
  const setRule = (patch: Partial<typeof rules>) => set({ adaptive: { ...d.adaptive, ...patch } });
  const issues = problems(d, (ref) => refKnown(ref, refs));
  const dirty = isNew || JSON.stringify(d) !== saved;
  const back = () => navigate('/admin/journeys', { replace: true });
  const save = async (publication: JourneyDefinition['publication']) => {
    // A live journey must never become impossible to finish.
    if (publication === 'published' && issues.length) { setTried(true); toast(a.cantPublish, { tone: 'error' }); return; }
    await definitionsRepo.save({ ...d, publication, name: d.name.trim() || t.journeys.untitled, description: d.description.trim(), outcomes: d.outcomes.map((x) => x.trim()).filter(Boolean) });
    toast(a.saved);
    back();
  };
  const upload = async (file: File) => {
    try {
      const m = await processIllustration(file);
      const asset = newMediaAsset(m.blob, { type: 'own-upload' });
      await db.media.add(asset);
      set({ cover: { assetId: asset.id } });
    } catch { toast(a.coverFailed, { tone: 'error' }); }
  };
  const issueText = (p: (typeof issues)[number]) => a.problems[p.kind]('name' in p ? p.name : 'n' in p ? String(p.n) : '');

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <button onClick={() => (dirty ? setLeaving(true) : back())} className="min-h-12 px-2 text-lg text-accent">{a.cancel}</button>
        <h1 className="min-w-0 flex-1 truncate text-center text-lg font-bold">{d.name || a.new}</h1>
        <button onClick={() => void save(d.publication)} className="min-h-12 rounded-xl bg-accent px-4 font-bold text-on-accent">{a.save}</button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <section className={card}>
            <h2 className="text-lg font-bold">{a.basics}</h2>
            <Labelled label={a.name}><input className={input} value={d.name} onChange={(e) => set({ name: e.target.value })} /></Labelled>
            <Labelled label={a.description}><textarea rows={3} className={`${input} h-auto py-2`} value={d.description} onChange={(e) => set({ description: e.target.value })} /></Labelled>
            <Group label={a.cover}>
              <Cover def={d} className="mb-2 h-36 rounded-2xl" />
              <div className="flex flex-wrap gap-2">
                <label className={`${small} flex cursor-pointer items-center has-focus-visible:outline-2`}>{a.upload}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f); }} /></label>
                {d.cover && <button onClick={() => set({ cover: undefined })} className={small}>{a.noCover}</button>}
              </div>
            </Group>
            <Group label={a.icon}><div className="flex flex-wrap gap-2">{[...new Set([...ICONS, d.icon])].map((x) => <button key={x} onClick={() => set({ icon: x })} aria-pressed={d.icon === x} aria-label={`${a.icon}: ${journeyIconName(x)}`} className={`flex size-12 items-center justify-center rounded-xl ${d.icon === x ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}><JourneyIcon icon={x} className="size-7" /></button>)}</div></Group>
            <Group label={a.color}><div className="flex flex-wrap gap-3">{COLORS.map((c) => <button key={c} onClick={() => set({ color: c })} aria-label={c} aria-pressed={d.color === c} className={`size-12 rounded-full border-4 ${d.color === c ? 'border-text' : 'border-transparent'}`} style={{ background: colorVar(c) }} />)}</div></Group>
            <Group label={a.category}><div className="flex flex-wrap gap-2">{GOALS.map((x) => <Chip key={x} active={d.category === x} onClick={() => set({ category: x })}>{t.journeys.goal[x]}</Chip>)}</div></Group>
            <Group label={a.difficulty}><div className="flex flex-wrap gap-2"><Chip active={!d.difficulty} onClick={() => set({ difficulty: undefined })}>{a.auto}</Chip>{LEVELS.map((l) => <Chip key={l} active={d.difficulty === l} onClick={() => set({ difficulty: l })}>{t.difficulty[l]}</Chip>)}</div></Group>
            <Stepper label={a.weeks} value={d.weeks} min={1} max={52} onChange={(weeks) => set({ weeks })} format={a.weeksN} />
            <Stepper label={a.perWeek} value={d.perWeek} min={1} max={7} onChange={(perWeek) => set({ perWeek })} />
            <Labelled label={a.outcomes}><textarea rows={3} className={`${input} h-auto py-2`} value={d.outcomes.join('\n')} onChange={(e) => set({ outcomes: e.target.value.split('\n') })} /></Labelled>
            <p className="text-sm text-muted">{a.equipment}.</p>
          </section>

          <section className={card}>
            <Group label={a.path}>
              <div className="flex flex-wrap gap-2">{(['fixed', 'adaptive'] as const).map((x) => <Chip key={x} active={d.path === x} onClick={() => set({ path: x })}>{a.paths[x]}</Chip>)}</div>
              <p className="mt-1 text-sm text-muted">{a.pathHint[d.path]}</p>
            </Group>
          </section>

          <section className={card}>
            <div><h2 className="text-lg font-bold">{a.tests}</h2><p className="text-sm text-muted">{a.testsHint}</p></div>
            {d.tests.length > 0 && <ol className="space-y-3">{d.tests.map((x, i) => <TestEditor key={x.id} x={x} i={i} n={d.tests.length} onChange={(y) => set({ tests: replaced(d.tests, i, y) })} onMove={(by) => set({ tests: moved(d.tests, i, by) })} onRemove={() => set({ tests: d.tests.filter((_, k) => k !== i) })} />)}</ol>}
            <button onClick={() => set({ tests: [...d.tests, { id: ulid(), name: '', kind: 'reps', unit: 'reps', how: '' }] })} className={`${small} w-full`}>{a.addTest}</button>
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold">{a.challenges}</h2>
            <ol className="space-y-3">
              {d.challenges.map((c, i) => (
                <ChallengeEditor key={c.id} d={d} c={c} i={i} circuits={circuits} startOpen={isNew} refName={(ref) => refName(ref, byId, refs)}
                  toRef={(cid) => { const key = byId.get(cid)?.templateKey; const tpl = `tpl:${key}`; return key && resolveRefs([tpl], circuits).get(tpl) === cid ? tpl : cid; }}
                  onChange={(x) => set({ challenges: replaced(d.challenges, i, x) })} onMove={(by) => set({ challenges: moved(d.challenges, i, by) })}
                  onRemove={() => set({ challenges: d.challenges.filter((x) => x.id !== c.id).map((x) => (x.requires?.includes(c.id) ? { ...x, requires: x.requires.filter((y) => y !== c.id) } : x)) })} />
              ))}
            </ol>
            <button onClick={() => set({ challenges: [...d.challenges, { id: ulid(), name: '', description: '', mode: 'sequential', steps: [], milestones: [] }] })} className={`${small} w-full`}>{a.addChallenge}</button>
          </section>

          {(d.path === 'adaptive' || d.challenges.some((c) => c.mode === 'adaptive')) && (
            <section className={card}>
              <h2 className="text-lg font-bold">{a.rules}</h2>
              {d.path === 'adaptive' && <><Stepper label={a.weakestGets} value={rules.weakestGets} min={1} max={3} onChange={(weakestGets) => setRule({ weakestGets })} /><Stepper label={a.maxAreas} value={rules.maxAreas} min={1} max={8} onChange={(maxAreas) => setRule({ maxAreas })} /></>}
              <Stepper label={a.reassess} value={rules.reassessWeeks} min={1} max={26} onChange={(reassessWeeks) => setRule({ reassessWeeks })} format={a.weeksN} />
              <Stepper label={a.easy} value={Math.max(2, rules.easyToLevelUp)} min={2} max={6} onChange={(easyToLevelUp) => setRule({ easyToLevelUp })} />
              <Stepper label={a.hard} value={rules.hardToEase} min={2} max={6} onChange={(hardToEase) => setRule({ hardToEase })} />
              <Stepper label={a.skips} value={rules.skipsToSwap} min={2} max={6} onChange={(skipsToSwap) => setRule({ skipsToSwap })} />
            </section>
          )}

          {issues.length > 0 ? (
            <section className={`rounded-3xl border-2 p-4 ${tried ? 'border-danger' : 'border-line'}`} role={tried ? 'alert' : undefined}><h2 className="font-bold">{a.fix}</h2><ul className="mt-1 list-disc space-y-1 pl-5">{issues.map((p, i) => <li key={i}>{issueText(p)}</li>)}</ul></section>
          ) : <p className="font-semibold text-done">✓ {a.ready}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => void save('draft')} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{a.asDraft}</button>
            {canPublish && <button onClick={() => void save('published')} className="min-h-14 rounded-2xl bg-accent font-bold text-on-accent">{a.publish}</button>}
          </div>
        </div>
      </div>
      {leaving && <ConfirmDialog title={a.leave} body={a.leaveBody} confirmLabel={a.leaveYes} onCancel={() => setLeaving(false)} onConfirm={back} />}
    </div>
  );
}
