import { useState } from 'react';
import { isFinished } from '../../domain/clock/playerClock';
import type { Circuit } from '../../domain/types';
import type { CalendarData } from '../calendar/calendarUI';
import { canResume, clearSaved, readSaved } from './savedWorkout';

export interface Unsaved { c: Circuit; /** Done, but its summary was not saved. */ finished: boolean; to: string }

/** The workout that was interrupted or not saved yet, and a way to throw it away. */
export function useUnsaved(data: CalendarData): { unsaved?: Unsaved; drop: () => void } {
  const [saved, setSaved] = useState(readSaved);
  const c = saved ? data.circuits.get(saved.circuitId) : undefined;
  const drop = () => { clearSaved(); setSaved(null); };
  if (!c || !canResume(saved, c, Date.now())) return { drop };
  return { unsaved: { c, finished: isFinished(saved.state), to: `/circuits/${c.id}/play${saved.query ? `?${saved.query}` : ''}` }, drop };
}
