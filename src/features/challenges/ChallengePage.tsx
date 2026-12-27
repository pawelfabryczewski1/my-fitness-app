import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { questsRepo } from '../../data/questsRepo';
import { DIMENSIONS } from '../../domain/balance/taxonomy';
import { dateIn, plusDays } from '../../domain/calendar/time';
import { BY_EXERCISE, type Contribution, type History } from '../../domain/quests/count';
import type { Joined } from '../../domain/quests/progress';
import type { Activity, Measure, QuestDef } from '../../domain/quests/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { AlertBox, ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { EmptyState } from '../../ui/EmptyState';
import { Loading } from '../../ui/Loading';
import { useCalendarData } from '../calendar/calendarUI';
import { Medal } from '../journeys/guided/Badge';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { ActivitySheet } from './ActivitySheet';
import { CountedExercises, countedText } from './CountedExercises';
import { amount, day, dayLong, offer, short, subtitle } from './format';
import { JoinSheet } from './JoinSheet';
import { Levels, main, Numbers, PaceNote, SectionTitle, side } from './parts';
import { useQuests } from './useQuests';
import { tour } from '../../ui/tour';

const tq = t.quests;
const FIRST = 8;
const areaWords = (m: Measure) => DIMENSIONS.filter((d) => m.areas?.includes(d)).map((d) => t.balance.low(d)).join(' or ');

/** What the measure counts, in one or two sentences, with the exact exercises a tap away. */
function WhatCounts({ def, h }: { def: QuestDef; h: History }) {
  const [open, setOpen] = useState(false);
  const m = def.measure;
  const text = m.areas?.length && (m.kind === 'workouts' || m.kind === 'minutes') ? tq.whatAreas[m.kind](areaWords(m)) : tq.what[m.kind];
  return (
    <>
      <p className="text-[15px] text-muted">{text}</p>
      {BY_EXERCISE.includes(m.kind) && (
        <button onClick={() => setOpen(true)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-left">
          <span className="min-w-0 flex-1"><span className="block font-semibold">{tq.which}</span><span className="block text-sm text-muted">{countedText(m)}</span></span><span aria-hidden className="text-xl text-muted">›</span>
        </button>
      )}
      {open && <Sheet title={tq.which} onClose={() => setOpen(false)}><CountedExercises m={m} exMap={h.exMap} /></Sheet>}
    </>
  );
}

/** Everything that added to it, newest first: workouts lead to History, what you added by hand can be changed. */
function Contributions({ list, m, h, onEdit }: { list: Contribution[]; m: Measure; h: History; onEdit: (a: Activity) => void }) {
  const [all, setAll] = useState(false);
  const rows = list.toReversed();
  if (!rows.length) return <p className="mt-1 text-muted">{tq.nothingYet}</p>;
  const plain = m.kind === 'days' || m.kind === 'streak' || m.kind === 'workouts';
  return (
    <>
      <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface px-4">
        {(all ? rows : rows.slice(0, FIRST)).map((c) => {
          const a = c.activity;
          const name = a ? (a.exerciseId ? h.exMap.get(a.exerciseId)?.name ?? '—' : a.area ? t.balance.areas[a.area] : tq.hand) : c.session!.circuitSnapshot?.name ?? '—';
          const inside = (
            <>
              <span className="min-w-0 flex-1"><span className="block font-semibold break-words">{name}</span><span className="block text-sm text-muted">{day(c.date)}{a && (a.exerciseId || a.area) ? ` · ${tq.hand}` : ''}{a?.note ? ` · ${a.note}` : ''}</span></span>
              {plain ? <span aria-hidden className="font-black text-done">✓</span> : <span className="shrink-0 font-black tabular-nums">{tq.gain(short(m, c.amount))}</span>}
              <span aria-hidden className="text-muted">›</span>
            </>
          );
          const look = 'flex min-h-14 w-full items-center gap-3 py-2 text-left';
          return <li key={c.id}>{a ? <button onClick={() => onEdit(a)} className={look}>{inside}</button> : <Link to={`/history/${c.id}`} className={look}>{inside}</Link>}</li>;
        })}
      </ul>
      {!all && rows.length > FIRST && <button onClick={() => setAll(true)} className="mt-2 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{tq.showAll(rows.length)}</button>}
    </>
  );
}

type Open = 'menu' | 'join' | 'add' | 'leave' | 'delete' | 'extend' | 'restart' | null;

/** One challenge or quest: how far you are, what is left and what counted. Before joining, what it asks. */
export function ChallengePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const data = useCalendarData();
  const all = useQuests(data);
  const [open, setOpen] = useState<Open>(null);
  const [editing, setEditing] = useState<Activity>();
  if (!all) return <Loading />;
  const j: Joined | undefined = all.joined.find((x) => x.q.id === id);
  const def = j?.def ?? all.defs.get(id ?? '');
  if (!def || (!j && def.deletedAt)) return <div className="pt-safe"><EmptyState page icon="target" title={t.ui.notFound} text={t.ui.notFoundText} actions={[{ label: tq.back, to: '/challenges' }]} /></div>;
  const { h } = all;
  const m = def.measure;
  const own = def.createdAt > 0;
  const p = j?.p;
  const tint = journeyTint(def);
  const undo = (run: () => unknown) => ({ action: { label: t.ui.undo, run } });

  const resume = async () => {
    const until = await questsRepo.resume(j!.q.id);
    toast(until && until !== j!.q.endDate ? tq.toast.resumedUntil(def.name, dayLong(until, h.today)) : tq.toast.resumed(def.name));
  };
  const pauseIt = async () => { setOpen(null); await questsRepo.pause(j!.q.id); toast(tq.toast.paused(def.name)); };
  const leave = async () => { setOpen(null); const qid = j!.q.id; await questsRepo.leave(qid); toast(tq.toast.left(def.name), undo(() => questsRepo.rejoin(qid))); navigate('/challenges', { replace: true }); };
  const remove = async () => { setOpen(null); await questsRepo.remove(def.id); toast(tq.toast.deleted(def.name), undo(() => questsRepo.restore(def.id))); navigate('/challenges', { replace: true }); };
  const copy = async () => { setOpen(null); const c = await questsRepo.duplicate(def, tq.copyName(def.name)); toast(tq.toast.copied(c.name)); navigate(`/challenges/${c.id}`); };
  const running = p && (p.status === 'active' || p.status === 'scheduled');

  return (
    <div className="h-full overflow-y-auto pb-10">
      <header className="pt-safe sticky top-0 z-10 flex items-center justify-between bg-bg/95 px-2 pb-1 backdrop-blur">
        <button onClick={() => navigate('/challenges')} className="min-h-12 px-3 text-lg text-accent">‹ {tq.back}</button>
        <button onClick={() => setOpen('menu')} className="size-12 text-2xl" aria-label={tq.menu}>⋯</button>
      </header>
      <div className="mx-auto max-w-2xl space-y-4 px-4">
        <div className="flex items-center gap-4">
          <JourneyIcon icon={def.icon} tint={tint} className="size-14" />
          <div className="min-w-0"><h1 className="text-3xl leading-tight font-bold break-words">{def.name}</h1><p className="text-muted">{j ? subtitle(j) : offer(def)}{j?.q.endDate && p?.status === 'active' ? ` · ${tq.until(day(j.q.endDate))}` : ''}</p></div>
        </div>
        {def.description && <p>{def.description}</p>}

        {p?.status === 'done' && (
          <section {...tour('quest.done')} className="rounded-3xl border-2 border-done bg-surface p-4 text-center">
            <Medal j={def} className="mx-auto size-28" />
            <h2 className="mt-2 text-2xl leading-tight font-black">{tq.doneTitle[def.kind]}</h2>
            <p className="text-muted">{tq.doneOn(dayLong(p.levels.at(-1)!.on!, h.today))}</p>
            <button onClick={() => setOpen('join')} className={`mt-3 ${side} w-full`}>{tq.again}</button>
          </section>
        )}
        {j && p?.status === 'expired' && (
          <section {...tour('quest.expired')} className="rounded-3xl border-2 border-ready bg-surface p-4">
            <h2 className="text-xl font-bold">{p.value ? tq.expiredTitle(amount(m, p.value)) : tq.status.expired}</h2>
            <p className="mt-1 text-muted">{p.value ? tq.expiredText(dayLong(j.q.endDate!, h.today), Math.floor(p.pct * 100)) : tq.expiredNone(dayLong(j.q.endDate!, h.today))}</p>
            <div className="mt-3 grid grid-cols-2 gap-2"><button onClick={() => setOpen('extend')} className="min-h-12 rounded-2xl bg-accent px-3 font-bold text-on-accent">{tq.extend}</button><button onClick={() => setOpen('restart')} className={side}>{tq.restart}</button></div>
          </section>
        )}
        {p?.status === 'paused' && <button onClick={() => void resume()} className={main}>{tq.resume}</button>}

        {j && p ? (
          <section {...tour('quest.progress')} aria-label={tq.progress} className="rounded-3xl border border-line bg-surface p-4">
            <Numbers j={j} h={h} big />
            {def.levels.length > 1 && <Levels def={def} p={p} />}
          </section>
        ) : (
          <section {...tour('quest.target')} aria-label={def.levels.length > 1 ? tq.levels : tq.target} className="rounded-3xl border border-line bg-surface p-4">
            {def.levels.length > 1
              ? <ol className="space-y-1">{def.levels.map((n, i) => <li key={i} className="flex items-baseline justify-between gap-3"><span className="text-muted">{tq.level(i + 1)}</span><span className="text-lg font-bold">{amount(m, n)}</span></li>)}</ol>
              : <p className="text-3xl font-black">{amount(m, def.levels[0])}</p>}
          </section>
        )}
        {running && <PaceNote p={p} m={m} h={h} />}
        {!j && <button {...tour('quest.join')} onClick={() => setOpen('join')} className={main}>{tq.join}</button>}

        {p && p.missing.length > 0 && p.status !== 'done' && (
          <section className="rounded-2xl bg-surface p-4">
            <p>{tq.missing(p.missing.length)}</p>
            <ul className="mt-1">{p.missing.slice(0, 3).map((s) => <li key={s.id}><Link to={`/history/${s.id}?correct=1`} className="flex min-h-11 items-center gap-2 font-semibold text-accent"><span className="min-w-0 flex-1 break-words">{tq.missingOpen(s.circuitSnapshot?.name ?? '—', day(dateIn(s.startedAt, h.timeZone)))}</span><span aria-hidden>›</span></Link></li>)}</ul>
          </section>
        )}

        <div {...tour('quest.rules')} className="space-y-4"><WhatCounts def={def} h={h} /></div>
        {p && (
          <section {...tour('quest.counted')}>
            <SectionTitle>{tq.contributing}</SectionTitle>
            <Contributions list={p.list} m={m} h={h} onEdit={setEditing} />
            {running && <button onClick={() => setOpen('add')} className={`mt-3 w-full ${side}`}>{tq.addHand}</button>}
          </section>
        )}
      </div>

      {open === 'menu' && (
        <Sheet title={def.name} onClose={() => setOpen(null)}>
          {running && <SheetButton onClick={() => void pauseIt()}><span><span className="block">{tq.pause}</span><span className="block text-sm font-normal text-muted">{tq.pauseHint}</span></span></SheetButton>}
          {p?.status === 'paused' && <SheetButton onClick={() => { setOpen(null); void resume(); }}>{tq.resume}</SheetButton>}
          <SheetButton onClick={() => navigate(`/challenges/${j?.q.id ?? def.id}/edit`)}><span><span className="block">{tq.edit}</span>{!own && <span className="block text-sm font-normal text-muted">{tq.editHint}</span>}</span></SheetButton>
          <SheetButton onClick={() => void copy()}>{tq.duplicate}</SheetButton>
          {j && <SheetButton onClick={() => setOpen('leave')}><span><span className="block">{tq.leave}</span><span className="block text-sm font-normal text-muted">{tq.leaveHint}</span></span></SheetButton>}
          {own && !def.deletedAt && <SheetButton danger onClick={() => setOpen('delete')}>{tq.delete}</SheetButton>}
        </Sheet>
      )}
      {open === 'join' && <JoinSheet def={def} h={h} onClose={() => setOpen(null)} />}
      {open === 'add' && <ActivitySheet m={m} exMap={h.exMap} today={h.today} onClose={() => setOpen(null)} />}
      {editing && <ActivitySheet m={m} exMap={h.exMap} today={h.today} edit={editing} onClose={() => setEditing(undefined)} />}
      {open === 'leave' && <ConfirmDialog title={tq.leaveTitle(def.name)} body={tq.leaveBody} confirmLabel={tq.leave} onCancel={() => setOpen(null)} onConfirm={() => void leave()} />}
      {open === 'delete' && <ConfirmDialog title={t.ui.deleteTitle(def.name)} body={tq.deleteBody} confirmLabel={t.ui.delete} onCancel={() => setOpen(null)} onConfirm={() => void remove()} />}
      {open === 'extend' && (
        <Sheet title={tq.extendTitle} onClose={() => setOpen(null)}>
          {[7, 14, 30].map((n) => {
            const end = plusDays(h.today, n - 1);
            return <SheetButton key={n} onClick={async () => { setOpen(null); await questsRepo.extend(j!.q.id, end); toast(tq.toast.extended(dayLong(end, h.today))); }}><span className="flex-1">{tq.extendBy[n]}</span><span className="text-sm font-normal text-muted">{tq.until(day(end))}</span></SheetButton>;
          })}
        </Sheet>
      )}
      {open === 'restart' && (
        <AlertBox title={tq.restartTitle} body={tq.restartBody} onCancel={() => setOpen(null)}>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button data-autofocus onClick={() => setOpen(null)} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.ui.cancel}</button>
            <button onClick={async () => { setOpen(null); await questsRepo.restart(j!.q.id, h.today); toast(tq.toast.restarted(def.name)); }} className="min-h-14 rounded-2xl bg-accent font-semibold text-on-accent">{tq.restart}</button>
          </div>
        </AlertBox>
      )}
    </div>
  );
}
