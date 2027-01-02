import { toast } from '../../state/toastStore';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { scheduleRepo } from '../../data/scheduleRepo';
import { displayStatus, EVENING_BEFORE, type EditScope } from '../../domain/calendar/schedule';
import { describe, parseRRule } from '../../domain/calendar/recurrence';
import type { ScheduledWorkout } from '../../domain/types';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { t } from '../../i18n/en';
import { fmtDay, useScheduleUI, type CalendarData } from './calendarUI';
import { JourneyMark, StatusPill, timeLabel } from './parts';
import { exportIcs } from './icsExport';
import { plannerOn } from '../planner/flag';
import { openPlanner } from '../planner/plannerUI';
import { setLocked } from '../../data/plannerRepo';
import { db } from '../../data/db';
import { plannedSeconds } from '../../domain/planner/plan';
import { reservedMinutes, snapshotOf } from '../../domain/planner/kinds';
import { planLen } from '../../i18n/planner.en';
import { Icon, type IconName } from '../../ui/Icon';

export function reminderLabel(o: number) {
  return t.calendar.reminderOptions[o] ?? (o === EVENING_BEFORE ? t.calendar.reminderOptions[-1] : `${o} min before`);
}

function Act({ icon, onClick, children }: { icon: IconName; onClick: () => void; children: string }) {
  return <button type="button" onClick={onClick} className="flex min-h-14 items-center gap-2.5 rounded-2xl bg-surface-2 px-3 text-left leading-tight font-semibold"><Icon name={icon} className="size-5 shrink-0 text-muted" />{children}</button>;
}

/** Details of one scheduled workout: Start, Reschedule, Skip, Remove. */
export function EntrySheet({ e, data, onClose, extra }: { e: ScheduledWorkout; data: CalendarData; onClose: () => void; /** From the planner: effort and load. */ extra?: ReactNode }) {
  const openSchedule = useScheduleUI((s) => s.open);
  const [askScope, setAskScope] = useState(false);
  const [removeMany, setRemoveMany] = useState<'following' | 'all'>();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [journeyChoice, setJourneyChoice] = useState(false);
  const c = data.circuits.get(e.workoutId);
  const name = c?.name ?? e.snap?.name ?? t.calendar.workoutGone;
  const j = e.journeyId ? data.journeys.get(e.journeyId) : undefined;
  const status = displayStatus(e, data.today);
  const done = status === 'completed' ? data.shown.find((x) => x.id === e.id) : undefined;
  const rule = e.recurrenceRule ? parseRRule(e.recurrenceRule) : null;
  const planner = plannerOn();
  const live = c && !c.isDraft ? snapshotOf(c, data.exMap) : undefined;
  const session = e.completedSessionId ? data.sessions.find((s) => s.id === e.completedSessionId) : undefined;
  const changed = status !== 'completed' && live && e.snap && live.seconds !== e.snap.seconds ? { was: planLen(e.snap.seconds), now: planLen(live.seconds) } : undefined;
  const plan = (s: Parameters<typeof openPlanner>[0]) => { onClose(); openPlanner(s); };
  const playUrl = `/circuits/${e.workoutId}/play?schedule=${e.id}${e.journeyId && j ? `&journey=${e.journeyId}` : ''}`;
  const remove = async (scope: EditScope) => { await scheduleRepo.remove(e, scope); onClose(); toast(scope === 'this' ? t.ui.done.entryRemoved(name) : t.ui.done.entriesRemoved); };
  const skip = async () => {
    await scheduleRepo.setStatus(e.id, 'skipped');
    if (e.journeyId) setJourneyChoice(true);
    else { onClose(); toast(t.ui.done.entrySkipped(name), { action: { label: t.ui.undo, run: () => scheduleRepo.setStatus(e.id, 'planned') } }); }
  };

  if (journeyChoice) {
    return (
      <Sheet title={t.calendar.missedTitle(c?.name ?? '')} onClose={onClose}>
        <p className="mb-3 text-muted">{t.calendar.missedBody}</p>
        <SheetButton onClick={async () => { toast(t.calendar.shifted((await scheduleRepo.shiftJourney(e)).length)); onClose(); }}>
          <span><span className="block font-semibold">{t.calendar.shiftPlan}</span><span className="block text-sm text-muted">{t.calendar.shiftPlanHelp}</span></span>
        </SheetButton>
        <SheetButton onClick={async () => { await scheduleRepo.setStatus(e.id, 'skipped'); toast(t.ui.done.entrySkipped(name)); onClose(); }}>{t.calendar.keepDates}</SheetButton>
        <SheetButton onClick={async () => { await scheduleRepo.setStatus(e.id, 'planned'); onClose(); openSchedule({ edit: { ...e, status: 'planned' } }); }}>{t.calendar.rescheduleOne}</SheetButton>
      </Sheet>
    );
  }

  return (
    <Sheet title={name} onClose={onClose}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <StatusPill s={status} />
        <span className="text-[17px]"><span className="font-semibold">{fmtDay(e.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span><span className="text-muted"> · {timeLabel(e)} · {planner ? planLen(plannedSeconds(e, e.snap ?? live)) : t.calendar.min(e.durationMin)}</span></span>
      </div>
      <dl className="mb-4 space-y-1 text-[15px]">
        {planner && session && <div className="font-semibold text-done">{t.planner.actual(planLen(session.activeDurationMs / 1000), planLen(plannedSeconds(e, e.snap ?? live)))}</div>}
        {done && <div className={planner ? 'text-muted' : 'font-semibold text-done'}>{t.calendar.trained(`${fmtDay(done.date)}, ${timeLabel(done)} · ${t.calendar.min(done.durationMin)}`)}</div>}
        {j && <div className="flex items-center gap-2"><dt className="text-muted">{t.calendar.journey}</dt><dd><JourneyMark j={j} /></dd></div>}
        {rule && <div className="flex gap-2"><dt className="text-muted">{t.calendar.repeats}</dt><dd>{describe(rule)}</dd></div>}
        <div className="flex gap-2"><dt className="text-muted">{t.calendar.reminders}</dt><dd>{e.reminderOffsets.length ? e.reminderOffsets.map(reminderLabel).join(', ') : t.calendar.noReminders}</dd></div>
        {e.note && <div className="flex gap-2"><dt className="text-muted">{t.calendar.note}</dt><dd className="whitespace-pre-wrap">{e.note}</dd></div>}
      </dl>
      {extra}
      {planner && status !== 'completed' && !live && <p role="note" className="mb-3 rounded-xl bg-ready/10 p-3">{t.planner.reviewGone}</p>}
      {planner && changed && (
        <div role="note" className="mb-3 rounded-xl bg-ready/10 p-3">
          <p>{t.planner.reviewChanged(changed.was, changed.now)}</p>
          <button type="button" onClick={() => void db.schedule.update(e.id, { snap: live, durationMin: reservedMinutes(live!.seconds), est: undefined, updatedAt: Date.now() })} className="min-h-11 font-semibold text-accent">{t.planner.keepNew}</button>
        </div>
      )}

      {status !== 'completed' && c && !c.isDraft && (
        <Link to={playUrl} onClick={onClose} className="mb-3 flex min-h-16 w-full items-center justify-center rounded-2xl bg-done text-xl font-black text-on-done">▶ {t.calendar.start}</Link>
      )}
      {status === 'completed' && e.completedSessionId && (
        <Link to={`/history/${e.completedSessionId}`} onClick={onClose} className="mb-3 flex min-h-14 w-full items-center justify-center rounded-2xl bg-surface-2 font-semibold">{t.calendar.openHistory}</Link>
      )}
      {(status === 'missed' && e.journeyId) && (
        <SheetButton onClick={() => setJourneyChoice(true)}>{t.calendar.shiftPlan}…</SheetButton>
      )}
      {planner && status === 'missed' && live && (
        <div className="mb-2 grid grid-cols-2 gap-2">
          <Act icon="clock" onClick={() => plan({ is: 'place', id: e.id, mode: 'move', date: data.today })}>{t.planner.anotherTime}</Act>
          <Act icon="skip" onClick={() => plan({ is: 'pick', date: e.date, time: e.startTime, replace: e, max: Math.max(1, reservedMinutes(live.seconds) - 1) })}>{t.planner.shorter}</Act>
        </div>
      )}
      {planner && status !== 'completed' && (
        <div className="mb-2 grid grid-cols-2 gap-2">
          {!e.locked && <Act icon="calendar" onClick={() => plan({ is: 'place', id: e.id, mode: 'move' })}>{t.planner.move}</Act>}
          {live && <Act icon="copy" onClick={() => plan({ is: 'place', id: e.id, mode: 'duplicate' })}>{t.planner.duplicate}</Act>}
          {!e.locked && <Act icon="repeat" onClick={() => plan({ is: 'pick', date: e.date, time: e.startTime, replace: e })}>{t.planner.replace}</Act>}
          <Act icon="lock" onClick={async () => { await setLocked(e.id, !e.locked); onClose(); toast((e.locked ? t.planner.nowUnlocked : t.planner.nowLocked)(name), { action: { label: t.ui.undo, run: () => setLocked(e.id, !!e.locked) } }); }}>{e.locked ? t.planner.unlock : t.planner.lock}</Act>
        </div>
      )}
      {planner && status === 'completed' && live && <SheetButton onClick={() => plan({ is: 'place', id: e.id, mode: 'duplicate', date: data.today, time: e.startTime })}>{t.planner.duplicate}</SheetButton>}
      {status !== 'completed' && !e.locked && <SheetButton onClick={() => { onClose(); openSchedule({ edit: e }); }}>{planner ? t.planner.editDetails : t.calendar.reschedule}</SheetButton>}
      {(status === 'planned' || status === 'missed') && <SheetButton onClick={skip}>{t.calendar.skip}</SheetButton>}
      {status === 'skipped' && <SheetButton onClick={async () => { await scheduleRepo.setStatus(e.id, 'planned'); toast(t.ui.done.entryPlanned(name)); onClose(); }}>{t.calendar.unskip}</SheetButton>}
      <SheetButton onClick={() => exportIcs([e], data, data.cal.feedPrivacy, 'levelapp-workout.ics')}>{t.calendar.exportOne}</SheetButton>
      <SheetButton danger onClick={() => (e.seriesId ? setAskScope(true) : setConfirmRemove(true))}>{t.calendar.remove}</SheetButton>

      {askScope && (
        <Sheet title={t.calendar.scopeTitle} onClose={() => setAskScope(false)}>
          {(['this', 'following', 'all'] as const).map((s) => <SheetButton key={s} danger onClick={() => (s === 'this' ? void remove(s) : setRemoveMany(s))}>{t.calendar.remove}: {t.calendar.scope[s]}</SheetButton>)}
        </Sheet>
      )}
      {removeMany && <ConfirmDialog title={t.ui.removeAllTitle[removeMany]} confirmLabel={t.calendar.remove} onCancel={() => setRemoveMany(undefined)} onConfirm={() => void remove(removeMany)} />}
      {confirmRemove && <ConfirmDialog title={`${t.calendar.remove}?`} confirmLabel={t.calendar.remove} onCancel={() => setConfirmRemove(false)} onConfirm={() => remove('this')} />}
    </Sheet>
  );
}
