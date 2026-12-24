import type { JourneyGoal } from '../types';
import type { Measure, QuestDef } from './types';

const make = (key: string, name: string, description: string, kind: QuestDef['kind'], icon: string, goal: JourneyGoal, measure: Measure, levels: number[]): QuestDef => ({
  id: `qd_${key}`, kind, name, description, icon, color: 'category', goal, measure, levels,
  ...(kind === 'challenge' && { days: 30 }), createdAt: 0, updatedAt: 0,
});
const MOBILE: Measure = { kind: 'minutes', areas: ['mobility', 'flexibility'] };

/** The ready-made challenges and quests. They live in the app itself, so only your own are saved. */
export const READY_MADE: QuestDef[] = [
  make('pushups30', '1,000 push-ups', 'A thousand push-ups in 30 days, of any kind and from any workout.',
    'challenge', '💪', 'strength', { kind: 'reps', families: ['pushups'] }, [1000]),
  make('squats30', '1,500 squats', 'Fifteen hundred squats in 30 days, from bodyweight to barbell.',
    'challenge', '🦵', 'strength', { kind: 'reps', families: ['squats'] }, [1500]),
  make('plank30', '30 minutes of plank', 'Half an hour of plank time in 30 days, a little at a time.',
    'challenge', '🛡️', 'skill', { kind: 'time', families: ['planks'] }, [30 * 60]),
  make('mobility30', '150 mobility minutes', 'Two and a half hours of mobility and stretching in 30 days.',
    'challenge', '🧘', 'mobility', MOBILE, [150]),
  make('workouts30', '12 workouts', 'Twelve completed workouts in 30 days, whichever you like.',
    'challenge', '🔥', 'endurance', { kind: 'workouts' }, [12]),
  make('pushups', 'Push-up Master', 'From your first hundred push-ups to five thousand, at your own pace.',
    'quest', '💪', 'strength', { kind: 'reps', families: ['pushups'] }, [100, 500, 1000, 5000]),
  make('squats', 'Squat Master', 'From your first 250 squats to ten thousand, at your own pace.',
    'quest', '🦵', 'strength', { kind: 'reps', families: ['squats'] }, [250, 1000, 2500, 10000]),
  make('plank', 'Plank Master', 'From ten minutes of plank time to three hours, at your own pace.',
    'quest', '🛡️', 'skill', { kind: 'time', families: ['planks'] }, [10 * 60, 30 * 60, 3600, 3 * 3600]),
  make('mobility', 'Mobility Master', 'From one hour of mobility and stretching to twenty-five.',
    'quest', '🧘', 'mobility', MOBILE, [60, 300, 600, 1500]),
  make('weeks', 'Week after week', 'At least one completed workout every week. Weeks of planned rest days don’t break it.',
    'quest', '🔥', 'endurance', { kind: 'streak' }, [2, 4, 8, 12]),
];
