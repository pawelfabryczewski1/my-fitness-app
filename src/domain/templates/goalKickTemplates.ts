import { GK, goalKickWorkout } from './goalKick';

/** The five Goal Kick workouts, set up for Level 1 with Levels 2–4 in their notes (D104). */
export const GOAL_KICK_TEMPLATES = Object.values(GK).map((k) => goalKickWorkout(k));
