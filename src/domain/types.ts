import type { Adjustment, JourneyPath, JourneyRun, TrackChoice } from './journey/engine/types';
// Domain model for My Fitness App.
import type { BalanceSettings } from './balance/goals';
import type { CoachProfile } from './coach/types';
import type { Crop } from './discovery/photoCovers';
import type { MediaPreference, PictureStyle, VisualKind } from './media/exerciseMedia';
import type { TvDisplay } from './tv/protocol';
import type { PlanRecord } from '../data/plannerRepo';
import type { EffortEstimate } from './planner/effort';
import type { PlannerSettings, PlanSnapshot, StartPlan, TrainingType } from './planner/types';
// Pure TypeScript: no React, no Dexie. See DECISIONS.md D4, D8.

// ---------- shared ----------
export type ID = string; // ULID for user records, stable slugs for seed records

export interface SyncMeta {
  id: ID;
  createdAt: number; // epoch ms
  updatedAt: number;
  deletedAt?: number; // soft delete, ready for future cloud sync
}

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type ExerciseMode = 'time' | 'reps';
export type Side = 'both' | 'left' | 'right';

// ---------- taxonomy ----------
export type CategoryGroup = 'bodyRegion' | 'type' | 'muscle';

export interface Category extends SyncMeta {
  group: CategoryGroup;
  key: string; // 'chest', 'cardio', ...
  label: string;
  sortOrder: number;
  isCustom?: boolean;
}

export interface Equipment extends SyncMeta {
  key: string; // 'kettlebell'
  label: string;
  icon: string; // short emoji-free glyph id, see ui/EquipmentIcon
  available: boolean; // "in my gym"
  isCustom: boolean;
  sortOrder: number;
}

export const MUSCLES = [
  'chest',
  'upperBack',
  'lats',
  'traps',
  'frontDelts',
  'sideDelts',
  'rearDelts',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'lowerBack',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'abductors',
  'calves',
  'hipFlexors',
  'transverse',
  'tibialis',
] as const;
export type Muscle = (typeof MUSCLES)[number];
/** A built-in muscle or one you added in Settings. */
export type MuscleKey = Muscle | (string & {});

// ---------- media and animation ----------
export interface MotionArrow {
  from: [number, number];
  to: [number, number];
  curve?: number;
}

export type MediaSource =
  | { kind: 'rig'; animationId: string } // built-in stick-figure clip (M4)
  | { kind: 'lottie'; assetId: ID }
  | { kind: 'video'; assetId: ID }
  | { kind: 'gif'; assetId: ID }
  | { kind: 'image'; assetId: ID; arrows?: MotionArrow[] };

export interface AssetLicense {
  type: 'original' | 'own-upload' | 'CC0' | 'CC-BY' | 'CC-BY-SA' | 'other';
  author?: string;
  sourceUrl?: string;
  notes?: string;
}

export interface MediaAsset extends SyncMeta {
  mime: string;
  blob: Blob;
  width?: number;
  height?: number;
  durationMs?: number;
  /** Fingerprint of the picked file (realistic exercise media), so the same file isn't imported twice. */
  sourceHash?: string;
  license: AssetLicense;
}

// ---------- exercise ----------
export interface Exercise extends SyncMeta {
  name: string;
  aliases: string[];
  categoryKeys: string[]; // bodyRegion + type keys
  primaryMuscles: MuscleKey[];
  secondaryMuscles: MuscleKey[];
  /** You changed the muscles of a built-in exercise; library updates then leave them alone. */
  musclesEdited?: boolean;
  equipmentKeys: string[]; // everything required
  difficulty: Difficulty;
  defaultMode: ExerciseMode;
  defaultDurationSec?: number;
  defaultReps?: number;
  /** Walking and running at one speed, in km/h; the pace is worked out from it. */
  speedKmh?: number;
  /** You enter the distance afterwards, so its average speed and pace are known (Free Run). */
  logsDistance?: boolean;
  isUnilateral: boolean;
  instructions: string[]; // 3 to 5 steps
  formCues: string[];
  commonMistakes: string[];
  media: MediaSource[]; // priority order, first playable wins
  thumbnailAssetId?: ID;
  isCustom: boolean;
  isFavorite: boolean;
  lastUsedAt?: number;
  basedOnId?: ID;
  /** Explainer for your own exercises. Built-ins get theirs from the seed (src/data/seed/explainers) plus explainerEdits. */
  explainer?: ExerciseExplainer;
}

// ---------- explainers ("i" info panel) ----------
export interface ExplainerMistake {
  mistake: string;
  fix: string;
}

/** One of the three diagram steps. Missing frames are drawn from the animation. */
export interface DiagramFrame {
  source: { kind: 'rig'; pose: DiagramPose } | { kind: 'upload'; assetId: ID };
  caption: string;
  alt?: string;
  /** Arrow on the joint that moves the most (rig frames only). Default true. */
  arrows?: boolean;
}
export type DiagramPose = 'start' | 'peak' | 'end';

export interface ExplainerVideo {
  youtubeId: string;
  url: string;
  title: string;
  channel: string;
  startSec?: number;
  endSec?: number;
  isRecommended: boolean;
}

/** Recommended dose, e.g. sets "3–4", reps "6–8 per leg", rest "90–120 s". */
export interface ExplainerDosage { sets: string; reps: string; rest: string }

export interface ExerciseExplainer {
  summary?: string;
  /** What the exercise develops, e.g. "Single-leg strength for a stable plant leg". */
  objective?: string;
  /** Set-up before the first rep. */
  startPosition?: string;
  dosage?: ExplainerDosage;
  steps: string[];
  cues: string[];
  mistakes: ExplainerMistake[];
  breathing?: string;
  tempo?: string; // "3-1-1" = lower-pause-lift seconds
  safetyNote?: string;
  regressionId?: ID;
  progressionId?: ID;
  /** Exactly 3 when set (start, peak, end). */
  diagramFrames?: DiagramFrame[];
  /** At most 3: one recommended and up to 2 alternatives. */
  videos: ExplainerVideo[];
  updatedAt: number;
  /** 'seed' = built in, 'admin' = edited in admin mode, 'me' = your own exercise. A user id once accounts exist. */
  updatedBy: string;
}

/** Admin edit of a built-in exercise's explainer; replaces the seed version. id = exercise id. */
export interface ExplainerEdit {
  id: ID;
  explainer: ExerciseExplainer;
}

export type SuggestionStatus = 'submitted' | 'approved' | 'rejected';
export interface ExplainerSuggestion extends SyncMeta {
  exerciseId: ID;
  /** Shown in the review queue even if the exercise is missing on the admin's phone. */
  exerciseName: string;
  kind: 'video' | 'correction';
  video?: ExplainerVideo;
  text?: string;
  status: SuggestionStatus;
  reviewNote?: string;
  /** True for suggestions imported from someone else's file (admin side). */
  received?: boolean;
}

// ---------- circuit (used from M2) ----------
export interface CircuitExercise {
  id: ID;
  exerciseId: ID;
  mode: ExerciseMode;
  durationSec?: number;
  reps?: number;
  weightKg?: number;
  splitSides: boolean;
  /** Seconds to change sides; missing = SIDE_SWITCH_SEC. */
  switchSec?: number;
  notes?: string;
}

export type BlockKind = 'warmup' | 'main' | 'cooldown';

export type BlockFormat =
  | { type: 'circuit' }
  | { type: 'tabata' }
  | { type: 'emom'; minuteSec: number; minutes: number }
  | { type: 'amrap'; capSec: number }
  | { type: 'superset' }
  | { type: 'straightSets'; sets: number };

export interface Block {
  id: ID;
  name: string;
  kind: BlockKind;
  rounds: number;
  restBetweenExercisesSec: number;
  restBetweenRoundsSec: number;
  format?: BlockFormat;
  exercises: CircuitExercise[];
}

export interface Circuit extends SyncMeta {
  name: string;
  description?: string;
  tags: string[];
  /** Your choice; missing = estimated from its exercises (domain/circuit/profile.ts). */
  difficulty?: Difficulty;
  /** What kind of training it is in the planner. Missing = worked out from its tags (domain/planner/kinds.ts). */
  trainingType?: TrainingType;
  folderId?: ID;
  isFavorite: boolean;
  getReadySec: number;
  restBetweenBlocksSec: number;
  /** A short countdown after the last exercise, part of the workout's length. Missing = none. */
  finishSec?: number;
  /** If set: every timed exercise uses this work time, and new exercises are added as timed. */
  defaultWorkSec?: number;
  blocks: Block[];
  templateKey?: string;
  /** New and not saved yet: no Start button, shown as Draft. */
  isDraft?: boolean;
}

export interface Folder extends SyncMeta {
  name: string;
  sortOrder: number;
}

// ---------- timer engine (M3) ----------
export type PhaseKind = 'getReady' | 'work' | 'rest' | 'roundRest' | 'blockRest' | 'sideSwitch';
/** How a work phase ends: by its timer, by a Done tap, or as a time-boxed EMOM minute / AMRAP cap. */
export type WorkStyle = 'timed' | 'reps' | 'emom' | 'amrap';

export interface Phase {
  index: number;
  kind: PhaseKind;
  blockIndex: number;
  round: number; // 1-based (EMOM: minute number)
  roundsInBlock: number;
  exerciseIndex?: number; // 0-based within the block
  exercisesInBlock: number;
  circuitExerciseId?: ID;
  exerciseId?: ID;
  side?: Side;
  style?: WorkStyle; // work phases only
  durationMs: number | null; // null = reps, wait for Done
  targetReps?: number;
  weightKg?: number;
  nextWorkPhaseIndex?: number; // for the Next-up preview
}

export interface Timeline {
  phases: Phase[];
  totalTimedMs: number; // sum of all timed phases (reps excluded)
}

// ---------- history (M5) ----------
export interface SetLog {
  circuitExerciseId: ID;
  exerciseId: ID;
  blockIndex: number;
  round: number;
  side?: Side;
  status: 'completed' | 'skipped';
  actualDurationMs?: number;
  reps?: number;
  weightKg?: number;
  /** AMRAP: whole rounds of its exercises. Missing = never entered. */
  rounds?: number;
  /** Metres, entered by you. Average speed and pace come from this and the time, and are never stored. */
  distanceM?: number;
}

export interface WorkoutSession extends SyncMeta {
  circuitId: ID;
  /** Set when the workout was started from a journey; counts towards its progress. */
  journeyId?: ID;
  circuitSnapshot: Circuit;
  startedAt: number;
  endedAt: number;
  activeDurationMs: number;
  endedEarly: boolean;
  sets: SetLog[];
  /** Repetitions you typed for an exercise done on a timer, all its sets together. For challenges and quests only: records stay about time. */
  counts?: Record<ID, number>;
  /** 0–10. Missing = not said, which is not the same as 0. */
  rpe?: number;
  notes?: string;
  /** What the plan expected when it started, for planned against done. */
  plan?: StartPlan;
}

// ---------- settings ----------
export interface Settings {
  id: 'settings';
  units: 'kg';
  language: 'en';
  /** The last accepted proposal of the planner, so it can still be undone. Only on this device. */
  planChange?: PlanRecord;
  sound: boolean;
  voice: boolean;
  vibration: boolean; // Android only, iPhone has no web vibration
  countdownBeeps: 0 | 3 | 5;
  /** Showing workouts on a TV: explanation already seen, and the way used last. */
  tv?: { introSeen?: boolean; way?: 'stream' | 'mirror' | 'screen' };
  /** What the TV screen shows during a workout. Missing = TV_DEFAULTS. */
  tvDisplay?: TvDisplay;
  /** Start the next exercise by itself when a rest is over. Missing = true. */
  autoNext?: boolean;
  /** Landscape workout layout when the phone is turned. Missing = true. */
  autoLandscape?: boolean;
  /** Seconds to get ready between two exercises that have no rest between them. Missing = 5, 0 = off. */
  transitionSec?: 0 | 5 | 10;
  voiceName?: string;
  /** 'mix' = mix with music (silent switch mutes); 'loud' = play even on silent. Missing = 'mix'. */
  cueAudioMode?: 'mix' | 'loud';
  /** What the player shows for each exercise. Missing = 'animated'. */
  workoutPicture?: 'animated' | 'still' | 'none';
  /** Which exercise visual to show: animation, demo video, illustration or auto (best available). Missing = 'auto'. */
  exerciseMedia?: MediaPreference;
  /** Drawn or realistic pictures and videos. Missing = never picked: DEFAULT_PICTURE_STYLE. */
  pictureStyle?: PictureStyle;
  /** Order "auto" tries. Missing = video, illustration, animation. */
  mediaPriority?: VisualKind[];
  animationSpeed: number;
  syncAnimationToTempo: boolean;
  onlyAvailableEquipment: boolean;
  /** Said which equipment there is. Missing = not yet: every item is still ticked, as in a new app. */
  equipmentAsked?: boolean;
  seedVersion: number;
  /** Ready-made circuits already added once (never re-added after you delete one). */
  presetsAdded?: string[];
  /** Ready-made journeys already added once. */
  journeysAdded?: string[];
  /** Journey updates (workouts added to ready-made journeys) already applied. */
  journeyUpdatesDone?: string[];
  /** The Workouts page: which version, and your changes to its picture cards. Missing = classic. */
  workoutsPage?: WorkoutsPageSettings;
  /** Look of the Today page. Missing = standard. */
  todayStyle?: TodayStyle;
  /** Training balance: goals, target mix and suggestions put aside. Missing = follows the coach profile. */
  balance?: BalanceSettings;
  /** Colour theme id (src/theme/themes.ts). Missing = goes with the Today page style. */
  themeId?: string;
  /** Opening the info panel during a work interval pauses the timer. Missing = true. */
  infoPausesTimer?: boolean;
  /** Admin mode: edit explainers of built-in exercises and review suggestions (until accounts exist). */
  adminMode?: boolean;
  /** Training calendar preferences. Missing = defaults (calendarDefaults). */
  calendar?: CalendarSettings;
  /** Phone calendar feed and push reminders; missing = off. */
  calendarSync?: CalendarSync;
  /** AI coach profile (goals, availability, safety screen). Missing = not set up yet. */
  coach?: CoachProfile;
}

/** How the Today page looks. 'standard' is the original page. */
export type TodayStyle = 'standard' | 'cover' | 'poster' | 'heartbeat' | 'deck';

export interface CardCover { assetId?: ID; exerciseId?: ID; crop?: Crop }

export interface WorkoutsPageSettings {
  style?: 'classic' | 'cards';
  /** Collection keys (domain/discovery/collections.ts). Ones not listed come after, in their original order. */
  order?: string[];
  hidden?: string[];
  /** Folders shown as cards. */
  added?: string[];
  /** Your picture for a card: a photo in `media`, the illustration of an exercise, or with `crop` that part of its realistic picture. */
  covers?: Record<string, CardCover>;
}

// ---------- journeys ----------
export type JourneyGoal = 'strength' | 'fatLoss' | 'endurance' | 'mobility' | 'skill' | 'custom';
export type JourneyStatus = 'active' | 'paused' | 'completed' | 'archived';
/** 'category' = the colour of the journey's category; the others were picked by hand. Drawn by features/journeys/tint.ts. */
export type JourneyColor = 'category' | 'accent' | 'rest' | 'ready' | 'done' | 'danger' | 'muted';
/** One session of a workout you decided not to do. */
export interface JourneySkip { workoutId: ID; at: number }
/** Your own milestone: reached after `workouts` completed workouts, or ticked by hand when that is missing. */
export interface JourneyMilestone { id: ID; name: string; workouts?: number; doneAt?: number }
export interface JourneyTarget { metric: string; value: number; unit?: string }

export interface Journey extends SyncMeta {
  name: string;
  objective: string;
  description?: string;
  /** Your choice; missing = estimated from its workouts. */
  difficulty?: Difficulty;
  goal: JourneyGoal;
  target?: JourneyTarget;
  startDate: string; // YYYY-MM-DD, local
  endDate?: string; // YYYY-MM-DD, inclusive; missing = open-ended
  color: JourneyColor;
  icon: string;
  status: JourneyStatus;
  /** Ordered. Many-to-many: a workout can be in several journeys. */
  workoutIds: ID[];
  /** Planned sessions per week for a workout; missing = 1. */
  perWeek?: Record<ID, number>;
  /** Workouts that don't count towards the plan. */
  optionalIds?: ID[];
  skips?: JourneySkip[];
  /** Each workout unlocks once the ones before it were done or skipped. Missing = train in any order. */
  inOrder?: boolean;
  milestones?: JourneyMilestone[];
  templateKey?: string;
  /** Set by "Plan this journey". */
  plan?: JourneyPlan;
  /**
   * A guided journey: this record holds only what is yours (dates, status, path). Name, challenges and
   * workouts come from the shared definition with this id, joined on reading (data/guidedRepo.ts).
   */
  defId?: ID;
  /** The path you accepted, for journeys that adapt to your tests. */
  path?: JourneyPath;
  /** The way you picked in challenges that have several, by challenge id. */
  tracks?: Record<ID, TrackChoice>;
  /** Difficulty, workouts and pace as you accepted, declined or set them, oldest first. */
  adjustments?: Adjustment[];
  /** Challenges that were unlocked for you; they stay open when the definition changes later. */
  opened?: ID[];
  /** When a guided journey was finished; earns its badge. */
  completedAt?: number;
  /** Joined on reading, never stored. */
  run?: JourneyRun;
}

// ---------- training calendar ----------
/** Stored status. "missed" is worked out on the fly (planned + day passed), see domain/calendar/schedule.ts. */
export type ScheduleStatus = 'planned' | 'completed' | 'skipped' | 'missed';

/**
 * One workout on one day. Recurring plans are stored as one row per occurrence that share a
 * seriesId and keep the RRULE they came from, so each day can be moved, completed or skipped on its own.
 */
export interface ScheduledWorkout extends SyncMeta {
  /** 'local' until accounts exist. */
  userId: string;
  workoutId: ID;
  journeyId?: ID;
  /** YYYY-MM-DD in timeZone. */
  date: string;
  /** HH:mm in timeZone; missing = anytime that day. */
  startTime?: string;
  /** UTC instant of date + startTime in timeZone (DST-safe); missing when allDay. */
  startUtc?: number;
  timeZone: string;
  durationMin: number;
  allDay: boolean;
  /** RRULE of the series this occurrence came from, e.g. FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=12. */
  recurrenceRule?: string;
  seriesId?: ID;
  /** Minutes before the start; -1 = the evening before (20:00). */
  reminderOffsets: number[];
  status: ScheduleStatus;
  completedSessionId?: ID;
  note?: string;
  /** Position in a planned journey (1-based), for "shift the remaining plan forward". */
  journeySlot?: number;
  /** The workout as it was when it was planned: name, exact length, kind, level. Missing on plans from before the planner. */
  snap?: PlanSnapshot;
  /** Stays where it is until you unlock it: no dragging, no plan may move it. */
  locked?: boolean;
  /** What a copied week or a saved week made this from, so copying twice doesn't plan it twice. */
  copyOf?: string;
  /** 0–10, how demanding you expect it to be. Wins over every estimate. */
  effort?: number;
  /** The estimate it was planned with. It stays until you ask for a new one. */
  est?: EffortEstimate;
}

/** How a journey was laid out on the calendar ("Plan this journey"). */
export interface JourneyPlan {
  startDate: string;
  daysPerWeek: number;
  /** 0 = Monday … 6 = Sunday. */
  weekdays: number[];
  startTime?: string;
  weeks: number;
}

export interface CalendarSettings {
  timeZone: string;
  defaultTime: string;
  /** Minutes before; -1 = evening before. */
  defaultReminders: number[];
  quietHours?: { start: string; end: string };
  /** What the phone calendar feed shows. */
  feedPrivacy: 'full' | 'minimal';
  /** Warn when the same body region is trained on back-to-back days. */
  muscleWarning: boolean;
  /** Rest days every week, 0 = Monday … 6 = Sunday. A workout planned on one makes it a training day. */
  restWeekdays?: number[];
  /** Single days (YYYY-MM-DD): true = marked as rest, false = not a rest day although its weekday is. */
  restDates?: Record<string, boolean>;
  /** Training hours, weekly targets, usual buffers and the shortlist of the planner. */
  planner?: PlannerSettings;
}

/** Phone calendar subscription + web push (Supabase). The secret only lives on this phone and in backups. */
export interface CalendarSync {
  secret: string;
  createdAt: number;
  lastUploadAt?: number;
  /** Upload waiting for a connection. */
  dirty?: boolean;
  push?: boolean;
}
