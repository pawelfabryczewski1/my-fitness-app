import { buildIcs, toIcsEvent, type EventContext, type IcsEvent } from '../../domain/calendar/ics';
import type { Circuit, Exercise, Journey, ScheduledWorkout } from '../../domain/types';
import { shareBlob } from '../../ui/shareFile';
import { t } from '../../i18n/en';

/** Absolute link that opens an entry in LevelApp (works from any calendar app on this phone). */
export const appBase = () => (typeof location !== 'undefined' ? `${location.origin}${import.meta.env.BASE_URL}` : 'https://levelapp.invalid/');
export function entryUrl(id: string): string {
  return `${appBase()}calendar?open=${encodeURIComponent(id)}`;
}

export interface Lookups {
  circuits: Map<string, Circuit>;
  journeys: Map<string, Journey>;
  exMap: Map<string, Exercise>;
}

export function contextFor(e: ScheduledWorkout, l: Lookups, privacy: 'full' | 'minimal'): EventContext {
  const c = l.circuits.get(e.workoutId);
  const names = c ? [...new Set(c.blocks.flatMap((b) => b.exercises.map((x) => l.exMap.get(x.exerciseId)?.name).filter((n): n is string => !!n)))] : [];
  return {
    workoutName: c?.name ?? 'Workout',
    journeyName: e.journeyId ? l.journeys.get(e.journeyId)?.name : undefined,
    exerciseNames: names,
    url: entryUrl(e.id),
    privacy,
    done: e.status === 'completed',
  };
}

export function icsEvents(entries: ScheduledWorkout[], l: Lookups, privacy: 'full' | 'minimal'): IcsEvent[] {
  return entries.filter((e) => !e.deletedAt && e.status !== 'skipped').map((e) => toIcsEvent(e, contextFor(e, l, privacy)));
}

/** One-off export: opens the share sheet on iPhone (Calendar is offered there) or downloads the file. */
export async function exportIcs(entries: ScheduledWorkout[], l: Lookups, privacy: 'full' | 'minimal', fileName: string) {
  const text = buildIcs(icsEvents(entries, l, privacy), { name: t.calendar.icsName });
  await shareBlob(new Blob([text], { type: 'text/calendar' }), fileName);
}
