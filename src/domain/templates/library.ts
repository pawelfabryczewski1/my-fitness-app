import type { ExerciseDefaults } from '../circuit/factory';
import { SIDE_SWITCH_SEC } from '../timeline/buildTimeline';
import type { Circuit, CircuitExercise, Difficulty } from '../types';

/** The workout library as it is stored: texts that come back often once, and an exercise as its id or [id, note]. */
export interface WorkoutLibrary {
  notes: string[];
  efforts: string[];
  setups: string[];
  folders: string[];
  workouts: LibraryWorkout[];
}
export interface LibraryWorkout {
  id: string;
  name: string;
  level: Difficulty;
  folder: number;
  tags: string[];
  text: string;
  effort: number;
  setup?: number[];
  finish: number;
  circuits: (string | [string, number])[][];
}

const WORK_SEC = 40;
/** Both sides fit in the 40 s of an exercise: 18 s, 4 s to change, 18 s. The change is in the middle, at 20 s. */
const SWITCH_SEC = SIDE_SWITCH_SEC - 1;
const SIDE_SEC = (WORK_SEC - SWITCH_SEC) / 2;
/** One fixed day for all: older than what people make themselves, so theirs stay on top of the list. */
const ADDED = Date.UTC(2026, 0, 1);

const lower = (s: string) => s[0].toLowerCase() + s.slice(1);

/**
 * One workout of the library. The same text in every browser, inner ids and dates included,
 * so in the account the copies of two browsers are one and nothing has to be sent twice (D164).
 */
export function circuitFromLibrary(lib: WorkoutLibrary, w: LibraryWorkout, lookup: (id: string) => ExerciseDefaults | undefined, folderId?: string): Circuit {
  let n = 0;
  const item = (x: string | [string, number]): CircuitExercise[] => {
    n += 1;
    const [key, note] = typeof x === 'string' ? [x, undefined] : x;
    const ex = lookup(`ex_${key}`);
    if (!ex) return [];
    return [{
      id: `${w.id}-${n}`, exerciseId: ex.id, mode: 'time', splitSides: ex.isUnilateral,
      ...(ex.isUnilateral ? { durationSec: SIDE_SEC, switchSec: SWITCH_SEC } : { durationSec: WORK_SEC }),
      ...(note !== undefined && { notes: lib.notes[note] }),
    }];
  };
  return {
    id: `tpl_${w.id}`, templateKey: w.id, name: w.name, difficulty: w.level, tags: [...w.tags], isFavorite: false,
    description: [`${w.text} ${lib.efforts[w.effort]}`, w.setup && `Set up: ${w.setup.map((i) => lower(lib.setups[i])).join('; ')}.`].filter(Boolean).join('\n'),
    ...(folderId && { folderId }),
    getReadySec: 30, restBetweenBlocksSec: 120, finishSec: w.finish,
    blocks: w.circuits.map((list, i) => ({
      id: `${w.id}-c${i + 1}`, name: `Circuit ${i + 1}`, kind: 'main', rounds: 1, restBetweenExercisesSec: 20, restBetweenRoundsSec: 0, format: { type: 'circuit' },
      exercises: list.flatMap(item),
    })),
    createdAt: ADDED, updatedAt: ADDED,
  };
}
