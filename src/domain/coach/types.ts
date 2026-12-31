// AI coach: the person's coach profile and the plan format from the coach prompt (section 8).
// The plan format is the prompt's JSON schema word for word (snake_case), so a plan pasted back
// from Claude, ChatGPT or Gemini and a plan made by the rule planner look the same.

import type { BodyArea } from './safety';

export type CoachGoal = 'strength' | 'muscle' | 'fatLoss' | 'endurance' | 'sport' | 'mobility' | 'health';
export type CoachLevel = 'beginner' | 'intermediate' | 'advanced';
export type CommitmentKind = 'practice' | 'match' | 'shift' | 'other';
/** The six questions of the safety screen (prompt section 3.2). */
export type ScreenFlag = 'heart' | 'chestPain' | 'injury' | 'pregnancy' | 'medication' | 'doctor';
export type Readiness = 'great' | 'normal' | 'tired' | 'sore' | 'pain' | 'ill';

export interface Commitment {
  id: string;
  /** 0 = Monday … 6 = Sunday. */
  day: number;
  kind: CommitmentKind;
  label: string;
  /** HH:mm, optional */
  time?: string;
}

export interface CoachProfile {
  goal: CoachGoal;
  /** Their own words, e.g. "first pull-up by June". */
  goalNote?: string;
  /** Months of consistent training. Missing = not told (treated as beginner). */
  monthsTraining?: number;
  /** Set when they pick a level themselves; otherwise it follows monthsTraining. */
  levelOverride?: CoachLevel;
  ageRange?: string;
  sex?: string;
  heightCm?: number;
  weightKg?: number;
  /** Weekdays (0 = Monday) free for a session. */
  freeDays: number[];
  /** Sessions a week the coach plans. Missing = by level (3, 4 or 5). */
  sessionsPerWeek?: number;
  /** Minutes for a session on a free day. */
  sessionMinutes: number;
  commitments: Commitment[];
  /** e.g. "home, dumbbells 5–25 kg". Ticked equipment is added automatically. */
  location?: string;
  injuries?: string;
  /** Parts of the body to go easy on. Missing = never tapped: read from `injuries` (safety.ts). */
  careAreas?: BodyArea[];
  /** Nothing that leaves the floor. Missing = read from `injuries`. */
  noJumps?: boolean;
  likes?: string;
  dislikes?: string;
  /** Answered once; missing = not asked yet. */
  screen?: { answeredAt: number; flags: ScreenFlag[]; notes?: string };
  /** Send the exercise list with copy to chat / Gemini. Missing = true. */
  includeLibrary?: boolean;
  /** Only exercises whose equipment is ticked. Missing = true. */
  onlyMyEquipment?: boolean;
  /** Gemini data notice accepted (chats go to Google). */
  geminiAcceptedAt?: number;
  /** Phone's secret for the coach function; only its hash is on the server. */
  secret?: string;
  /** Optional access code set on the server. */
  accessCode?: string;
}

// ---------- plan JSON (prompt section 8) ----------
export type PlanBlockName = 'warm-up' | 'main' | 'accessory' | 'conditioning' | 'core' | 'cool-down';

export interface PlanExercise {
  name: string;
  library_id: string | null;
  sets: number | null;
  reps: string | null;
  duration_sec: number | null;
  distance: string | null;
  intensity: string | null;
  rest_sec: number | null;
  tempo: string | null;
  cues: string[];
  regression: string | null;
  progression: string | null;
}

export interface PlanBlock { name: PlanBlockName; exercises: PlanExercise[] }

export interface PlanSession {
  day: string | null;
  date: string | null;
  title: string;
  focus: string;
  duration_min: number;
  intensity: 'low' | 'medium' | 'high';
  blocks: PlanBlock[];
}

export interface CoachPlan {
  type: 'workout' | 'weekly_plan' | 'message';
  summary: string;
  assumptions: string[];
  safety_notes: string[];
  sessions: PlanSession[];
  questions_for_user: string[];
}

export const defaultProfile = (): CoachProfile => ({
  goal: 'health',
  freeDays: [0, 2, 4],
  sessionMinutes: 45,
  commitments: [],
});

/** Prompt section 4: under 6 months beginner, up to 3 years intermediate, then advanced. Unknown = beginner. */
export function coachLevel(p: Pick<CoachProfile, 'monthsTraining' | 'levelOverride'>): CoachLevel {
  if (p.levelOverride) return p.levelOverride;
  const m = p.monthsTraining;
  if (m === undefined || m < 6) return 'beginner';
  return m < 36 ? 'intermediate' : 'advanced';
}
