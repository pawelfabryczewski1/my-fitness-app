import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ulid } from 'ulid';
import { questsRepo } from '../../data/questsRepo';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { diffDays, plusDays } from '../../domain/calendar/time';
import { BY_EXERCISE, countedIds, NEEDS_EXERCISES } from '../../domain/quests/count';
import { FAMILIES } from '../../domain/quests/families';
import { impossible, questProgress } from '../../domain/quests/progress';
import { MEASURES, type Measure, type MeasureKind, type Quest, type QuestDef } from '../../domain/quests/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Loading } from '../../ui/Loading';
import { AlertBox, Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { useCalendarData } from '../calendar/calendarUI';
import { ColorPicker, IconPicker } from '../journeys/LookPickers';
import { journeyTint } from '../journeys/tint';
import { CountedExercises, countedText } from './CountedExercises';
import { amount, short } from './format';
import { draftQuest, EarlierChoice } from './JoinSheet';
import { field, label, main, NumberInput, PaceNote } from './parts';
import { useQuests, type QuestsData } from './useQuests';

const tq = t.quests;
const DAYS = 30;
/** Time is kept in seconds and typed in minutes. */
const scale = (m: Measure) => (m.kind === 'time' ? 60 : 1);

function Part({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl bg-surface p-4">
      <div><h2 className="text-lg font-bold">{title}</h2>{hint && <p className="text-sm text-muted">{hint}</p>}</div>
      {children}
    </section>
  );
}

function Editor({ all, def: from, quest }: { all: QuestsData; def?: QuestDef; quest?: Quest }) {
  const navigate = useNavigate();
  const { h } = all;
  const isNew = !from;
  const [def, setDef] = useState<QuestDef>(() => from ?? { id: ulid(), kind: 'challenge', name: '', icon: '🎯', color: 'accent', goal: 'custom', measure: { kind: 'reps', families: ['pushups'] }, levels: [], days: DAYS, createdAt: Date.now(), updatedAt: Date.now() });
  /** Targets as typed, so an empty field can stay empty. */
  const [levels, setLevels] = useState<(number | undefined)[]>(() => (from ? from.levels.map((n) => n / scale(from.measure)) : [undefined]));
  // A new one is joined when you save it; an own one you haven't joined only has a length.
  const [q, setQ] = useState<Quest | undefined>(() => quest ?? (isNew ? draftQuest({ id: ulid(), startDate: h.today, endDate: plusDays(h.today, DAYS - 1) }) : undefined));
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string>();
  const [change, setChange] = useState<{ def: QuestDef; q: Quest }>();
  const alert = useRef<HTMLParagraphElement>(null);
  const { kind, measure: m } = def;
  const set = (patch: Partial<QuestDef>) => { setError(undefined); setDef({ ...def, ...patch }); };
  const setKind = (k: QuestDef['kind']) => {
    set({ kind: k });
    if (k === 'challenge') { setLevels([levels.findLast((n) => n)]); if (q && !q.endDate) setQ({ ...q, endDate: plusDays(q.startDate, (def.days ?? DAYS) - 1) }); }
    else if (isNew && q) setQ({ ...q, endDate: undefined });
  };
  const setMeasure = (k: MeasureKind) => {
    set({ measure: { ...m, kind: k, ...(NEEDS_EXERCISES.includes(k) && !countedIds({ ...m, kind: k })?.size && { families: [k === 'time' ? 'planks' as const : 'pushups' as const], add: undefined, remove: undefined }) } });
  };
  const days = q?.endDate ? diffDays(q.startDate, q.endDate) + 1 : kind === 'challenge' && !q ? def.days : undefined;
  const ready: QuestDef = useMemo(() => {
    const { families, add, remove, areas } = m;
    const by = BY_EXERCISE.includes(m.kind);
    const measure: Measure = { kind: m.kind, ...(by ? { ...(families?.length && { families }), ...(add?.length && { add }), ...(remove?.length && { remove }) } : (m.kind === 'workouts' || m.kind === 'minutes') && areas?.length ? { areas } : {}) };
    return { ...def, measure, levels: levels.filter((n): n is number => !!n).map((n) => n * scale(m)), days: kind === 'challenge' ? days ?? DAYS : undefined };
  }, [def, levels, m, kind, days]);

  const problem = (): string | undefined => {
    const e = tq.errors;
    if (!def.name.trim()) return e.name;
    if (NEEDS_EXERCISES.includes(m.kind) && !countedIds(m)?.size) return e.exercises;
    if (levels.some((n) => !n)) return e.target;
    if (ready.levels.some((n, i) => i > 0 && n <= ready.levels[i - 1])) return e.levels;
    if (q && kind === 'challenge' && !q.endDate) return e.noEnd;
    if (q?.endDate && q.endDate < q.startDate) return e.end;
    const no = impossible(ready.measure, ready.levels.at(-1)!, days);
    return no && e[no];
  };
  const store = async (d: QuestDef, x: Quest | undefined) => {
    const id = await questsRepo.save(d, x && (isNew ? { ...x, createdAt: Date.now() } : x));
    toast(isNew ? tq.toast.joined(d.name.trim()) : tq.toast.saved(d.name.trim()));
    navigate(`/challenges/${id}`, { replace: true });
  };
  const save = () => {
    const no = problem();
    setError(no);
    if (no) { requestAnimationFrame(() => alert.current?.scrollIntoView({ block: 'center' })); return; }
    const x = q && { ...q, countFrom: q.countFrom && q.countFrom < q.startDate ? q.countFrom : undefined };
    if (quest && x) {
      const [a, b] = [questProgress(quest, from!, h), questProgress(x, ready, h)];
      if (a.value !== b.value || a.pct !== b.pct || a.level !== b.level || a.status !== b.status || from!.measure.kind !== m.kind) return setChange({ def: ready, q: x });
    }
    void store(ready, x);
  };
  const state = (d: QuestDef, x: Quest) => { const p = questProgress(x, d, h); return `${tq.of(short(d.measure, p.value), amount(d.measure, p.target))} (${Math.floor(p.pct * 100)}%)${p.status === 'done' || p.status === 'expired' ? `, ${tq.status[p.status].toLowerCase()}` : ''}`; };
  const draft = q && ready.levels.length > 0 && q.startDate ? questProgress(q, ready, h) : undefined;
  const toggle = <T,>(list: T[] | undefined, x: T) => (list?.includes(x) ? list.filter((y) => y !== x) : [...(list ?? []), x]);
  const title = isNew ? tq.newTitle[kind] : tq.editTitle[kind];

  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-2 border-b border-line px-2 pb-2">
        <button onClick={() => navigate(-1)} className="min-h-12 px-2 text-lg text-accent">{t.ui.cancel}</button>
        <h1 className="min-w-0 flex-1 truncate text-center text-lg font-bold">{title}</h1>
        <button onClick={save} className="min-h-12 rounded-xl bg-accent px-4 font-bold text-on-accent">{tq.save}</button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <div>
            <div role="group" aria-label={tq.type} className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
              {(['challenge', 'quest'] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-11 rounded-xl font-semibold ${kind === k ? 'bg-accent text-on-accent' : 'text-muted'}`}>{tq.kind[k]}</button>)}
            </div>
            <p className="mt-1 text-sm text-muted">{tq.typeHint[kind]}</p>
          </div>

          <Part title={tq.counted}>
            <div role="group" aria-label={tq.counted} className="flex flex-wrap gap-2">{MEASURES.map((k) => <Chip key={k} active={m.kind === k} onClick={() => setMeasure(k)}>{tq.measure[k]}</Chip>)}</div>
            <p className="text-[15px] text-muted">{tq.what[m.kind]}</p>
            {BY_EXERCISE.includes(m.kind) && (
              <div>
                <span className={label}>{tq.exercises}</span>
                <p className="mb-2 text-sm text-muted">{tq.exercisesHint}{NEEDS_EXERCISES.includes(m.kind) ? '' : ` ${tq.exercisesAll}`}</p>
                <div role="group" aria-label={tq.exercises} className="flex flex-wrap gap-2">{FAMILIES.map((f) => <Chip key={f} active={!!m.families?.includes(f)} onClick={() => set({ measure: { ...m, families: toggle(m.families, f) } })}>{tq.familyName[f]}</Chip>)}</div>
                <button type="button" onClick={() => setPicking(true)} className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 text-left"><span className="min-w-0 flex-1"><span className="block font-semibold">{tq.which}</span><span className="block text-sm text-muted">{countedText(m)}</span></span><span aria-hidden className="text-xl text-muted">›</span></button>
              </div>
            )}
            {(m.kind === 'workouts' || m.kind === 'minutes') && (
              <div>
                <span className={label}>{tq.areas}</span>
                <div role="group" aria-label={tq.areas} className="flex flex-wrap gap-2">
                  <Chip active={!m.areas?.length} onClick={() => set({ measure: { ...m, areas: undefined } })}>{tq.anyArea}</Chip>
                  {DIMENSIONS.map((d) => <Chip key={d} active={!!m.areas?.includes(d)} onClick={() => set({ measure: { ...m, areas: toggle(m.areas, d) } })}>{t.balance.areas[d]}</Chip>)}
                </div>
              </div>
            )}
          </Part>

          <Part title={kind === 'challenge' ? tq.target : tq.targets}>
            <ul className="space-y-2">
              {levels.map((n, i) => (
                <li key={i} className="flex items-center gap-2">
                  {kind === 'quest' && <span className="w-16 shrink-0 text-sm font-semibold text-muted">{tq.level(i + 1)}</span>}
                  <NumberInput value={n} onChange={(v) => { setError(undefined); setLevels(levels.map((x, k) => (k === i ? v : x))); }} aria-label={`${kind === 'quest' ? tq.level(i + 1) : tq.target}, ${tq.unit[m.kind]}`} />
                  <span className="shrink-0 text-muted">{tq.unit[m.kind]}</span>
                  {kind === 'quest' && levels.length > 1 && <button type="button" onClick={() => setLevels(levels.filter((_, k) => k !== i))} aria-label={tq.removeLevel(i + 1)} className="size-11 shrink-0 text-xl text-danger">✕</button>}
                </li>
              ))}
            </ul>
            {kind === 'quest' && levels.length < 10 && <button type="button" onClick={() => setLevels([...levels, undefined])} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{tq.addLevel}</button>}
          </Part>

          {(q || kind === 'challenge') && (
            <Part title={tq.when}>
              {q ? (
                <>
                  <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
                    <div className="min-w-0"><label className={label} htmlFor="qs">{tq.start}</label><input id="qs" type="date" value={q.startDate} className={field}
                      onChange={(e) => { const d = e.target.value; if (d) setQ({ ...q, startDate: d, endDate: q.endDate && isNew ? plusDays(d, diffDays(q.startDate, q.endDate)) : q.endDate }); }} /></div>
                    <div className="min-w-0"><label className={label} htmlFor="qe">{kind === 'quest' ? tq.endOptional : tq.end}</label><input id="qe" type="date" min={q.startDate} value={q.endDate ?? ''} className={field}
                      onChange={(e) => { setError(undefined); setQ({ ...q, endDate: e.target.value || undefined }); }} /></div>
                  </div>
                  {days !== undefined && days > 0 && <p className="text-sm text-muted">{tq.length}: {tq.days(days)}</p>}
                  {ready.levels.length > 0 && <EarlierChoice def={ready} q={q} h={h} onChange={(countFrom) => setQ({ ...q, countFrom })} />}
                  {draft && <PaceNote p={draft} m={ready.measure} h={h} />}
                </>
              ) : <Stepper label={tq.length} value={def.days ?? DAYS} min={1} max={365} onChange={(n) => set({ days: n })} format={tq.days} />}
            </Part>
          )}

          <Part title={tq.name}>
            <input className={field} aria-label={tq.name} value={def.name} onChange={(e) => set({ name: e.target.value })} placeholder={tq.namePlaceholder[kind]} />
            <div><label className={label} htmlFor="qd">{tq.description}</label><textarea id="qd" rows={2} className="w-full rounded-xl border border-line bg-bg p-3 text-[17px]" value={def.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></div>
            <div><span className={label}>{t.journeys.icon}</span><IconPicker icon={def.icon} tint={journeyTint(def)} onPick={(icon) => set({ icon })} /></div>
            <div><span className={label}>{tq.color}</span><ColorPicker plain color={def.color} goal={def.goal} onPick={(color) => set({ color })} /></div>
          </Part>
          {error && <p ref={alert} role="alert" className="font-semibold text-danger">{error}</p>}
          <button onClick={save} className={main}>{isNew ? tq.saveNew : tq.changeSave}</button>
        </div>
      </div>
      {picking && <Sheet title={tq.which} onClose={() => setPicking(false)}><CountedExercises m={m} exMap={h.exMap} onChange={(measure) => set({ measure })} /></Sheet>}
      {change && quest && (
        <AlertBox title={tq.changeTitle} onCancel={() => setChange(undefined)}>
          <dl className="mt-3 space-y-2">{([[tq.changeNow, state(from!, quest)], [tq.changeAfter, state(change.def, change.q)]] as const).map(([k, v]) => <div key={k} className="rounded-2xl bg-surface-2 p-3"><dt className="text-sm text-muted">{k}</dt><dd className="font-bold">{v}</dd></div>)}</dl>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button data-autofocus onClick={() => setChange(undefined)} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.ui.cancel}</button>
            <button onClick={() => void store(change.def, change.q)} className="min-h-14 rounded-2xl bg-accent font-semibold text-on-accent">{tq.changeSave}</button>
          </div>
        </AlertBox>
      )}
    </div>
  );
}

/** Make a challenge or quest, or change one. Changing a ready-made one gives you your own version. */
export function ChallengeEditorPage() {
  const { id } = useParams();
  const all = useQuests(useCalendarData());
  if (!all) return <Loading />;
  if (!id) return <Editor all={all} />;
  const j = all.joined.find((x) => x.q.id === id);
  const def = j?.def ?? all.defs.get(id);
  if (!def || (!j && def.deletedAt)) return <div className="pt-safe"><EmptyState page icon="target" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: tq.back, to: '/challenges' }]} /></div>;
  return <Editor key={id} all={all} def={def} quest={j?.q} />;
}
