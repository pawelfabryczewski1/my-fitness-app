import type { JourneyTemplate } from './journey';
import { GK, GOAL_KICK_PROGRAMME } from '../templates/goalKick';

/** Pawel's "Road to…" journeys (D56, D73). Added once, paused until you start one. */
export const ROAD_JOURNEYS: JourneyTemplate[] = [
  { key: 'road-flexible-hips', name: 'The Road to Flexible Hips', goal: 'mobility', weeks: 6, color: 'done', icon: '🧘',
    objective: 'Loosen tight hips from sitting: four short mobility sessions a week, opening the hip flexors, glutes and groin.',
    target: { metric: 'Deep squat hold', value: 120, unit: 's' }, workouts: [{ templateKey: 'hips-01', perWeek: 2 }, { templateKey: 'hips-02', perWeek: 2 }, { templateKey: 'mob-hip-glute', perWeek: 1 }] },
  { key: 'road-advanced-hip-mobility', name: 'The Road to Advanced Hip Mobility', goal: 'mobility', weeks: 8, color: 'rest', icon: '🦵',
    objective: 'Own your end range: active control drills (CARs, 90/90, airplanes) plus strength in deep positions.',
    target: { metric: 'Shin box get-ups without hands', value: 10, unit: 'reps' },
    workouts: [{ templateKey: 'hipmob-01', perWeek: 2 }, { templateKey: 'hipmob-02', perWeek: 1 }, { templateKey: 'hips-02', perWeek: 1 }, { templateKey: 'mob-hip-external-rotation', perWeek: 1 }, { templateKey: 'mob-hip-glute-adv', perWeek: 1 }] },
  { key: 'road-explosive-power', name: 'The Road to Explosive Power', goal: 'strength', weeks: 6, color: 'accent', icon: '⚡',
    objective: 'Jump higher and hit harder: short, all-out efforts with full rest. Quality over fatigue.',
    target: { metric: 'Broad jump', value: 20, unit: 'cm more' }, workouts: [{ templateKey: 'power-01', perWeek: 2 }, { templateKey: 'power-02', perWeek: 1 }] },
  { key: 'road-lightning-feet', name: 'The Road to Lightning Feet', goal: 'skill', weeks: 4, color: 'ready', icon: '🏃',
    objective: 'Quicker, lighter feet: rhythm, ankle stiffness and footwork drills.',
    target: { metric: 'Jump rope non-stop', value: 180, unit: 's' }, workouts: [{ templateKey: 'feet-01', perWeek: 2 }, { templateKey: 'feet-02', perWeek: 1 }] },
  { key: 'road-elite-agility', name: 'The Road to Elite Agility', goal: 'skill', weeks: 6, color: 'accent', icon: '🎯',
    objective: 'Change direction faster: shuttles, shuffles, drop steps and reaction sprints. Needs a few metres of space.',
    workouts: [{ templateKey: 'agility-01', perWeek: 2 }, { templateKey: 'agility-02', perWeek: 1 }, { templateKey: 'feet-01', perWeek: 1 }] },
  { key: 'road-splits', name: 'Road to Splits', goal: 'mobility', weeks: 12, color: 'rest', icon: '🧘',
    objective: 'Work towards front and middle splits safely: hamstrings, hip flexors and adductors, a little deeper each week.',
    target: { metric: 'Front split hold (each side)', value: 30, unit: 's' }, workouts: [{ templateKey: 'splits-01', perWeek: 2 }, { templateKey: 'splits-02', perWeek: 2 }, { templateKey: 'mob-straddle-adv', perWeek: 1 }, { templateKey: 'mob-hamstring-adv', perWeek: 1 }] },
  { key: 'road-six-pack', name: 'Road to Six-Pack Abs', goal: 'fatLoss', weeks: 8, color: 'danger', icon: '🔥',
    objective: 'Build the abs and burn the fat that hides them: three core sessions and one cardio session a week.',
    target: { metric: 'Waist', value: -5, unit: 'cm' },
    workouts: [{ templateKey: 'abs-01', perWeek: 1 }, { templateKey: 'abs-02', perWeek: 1 }, { templateKey: 'sixpack-01', perWeek: 1 }, { templateKey: 'cardio-01', perWeek: 1 }, { templateKey: 'set-core-abs', perWeek: 1 }] },
  { key: 'road-50-push-ups', name: 'Road to 50 Push-Ups', goal: 'strength', weeks: 8, color: 'accent', icon: '💪',
    objective: '50 good push-ups in one set: strength sets with full rest twice a week, plus one endurance session.',
    target: { metric: 'Push-ups in one set', value: 50, unit: 'reps' }, workouts: [{ templateKey: 'push-01', perWeek: 2 }, { templateKey: 'push-02', perWeek: 1 }] },
  { key: 'road-3-min-plank', name: 'Road to 3-Minute Plank', goal: 'endurance', weeks: 8, color: 'done', icon: '🏔️',
    objective: 'Hold a perfect plank for 3 minutes: core strength circuits plus a weekly plank ladder.',
    target: { metric: 'Plank hold', value: 180, unit: 's' }, workouts: [{ templateKey: 'plank-01', perWeek: 2 }, { templateKey: 'plank-02', perWeek: 1 }] },
  { key: 'road-full-body-control', name: 'Road to Full-Body Control', goal: 'skill', weeks: 8, color: 'ready', icon: '🎯',
    objective: 'Balance, coordination and body awareness: single-leg work, slow tempo and bodyweight skills like crow and wall walks.',
    target: { metric: 'Crow pose hold', value: 30, unit: 's' },
    workouts: [{ templateKey: 'control-01', perWeek: 2 }, { templateKey: 'control-02', perWeek: 1 }, { templateKey: 'hipmob-01', perWeek: 1 }] },
  { key: 'road-open-adductors', name: 'Road to Open Adductors', goal: 'mobility', weeks: 8, color: 'rest', icon: '🦋',
    objective: 'Open the groin and inner thighs for a wider straddle: adductor sets twice a week, the advanced sets once, plus hamstrings.',
    target: { metric: 'Butterfly: knee-to-floor gap', value: -5, unit: 'cm' },
    workouts: [{ templateKey: 'mob-adductor', perWeek: 2 }, { templateKey: 'mob-adductor-adv', perWeek: 1 }, { templateKey: 'mob-hamstring', perWeek: 1 }] },
  { key: 'road-total-body-strength', name: 'Road to Total-Body Strength', goal: 'strength', weeks: 8, color: 'accent', icon: '🏋️',
    objective: 'Get strong with simple kit: one dumbbell, one kettlebell, one band and one glute band session a week.',
    target: { metric: 'Kettlebell swing weight', value: 4, unit: 'kg more' },
    workouts: [{ templateKey: 'set-dumbbell-full-body', perWeek: 1 }, { templateKey: 'set-kettlebell-power', perWeek: 1 }, { templateKey: 'set-band-full-body', perWeek: 1 }, { templateKey: 'set-glute-band', perWeek: 1 }] },
  { key: 'road-moving-freely', name: 'Road to Moving Freely', goal: 'mobility', weeks: 6, color: 'done', icon: '🌿',
    objective: 'Feel loose every day: the full-body mobility and yoga flow twice a week, plus one hamstring session.',
    target: { metric: 'Standing toe touch: fingertips past toes', value: 5, unit: 'cm' },
    workouts: [{ templateKey: 'set-full-body-mobility', perWeek: 2 }, { templateKey: 'mob-hamstring', perWeek: 1 }] },
  { key: 'road-stronger-goal-kick', name: 'Road to a Stronger Goal Kick', goal: 'strength', weeks: 8, color: 'accent', icon: '🧤',
    objective: 'Build the physical engine behind a powerful kick: leg strength, explosive power, rotational core, hip mobility and single-leg stability. Gym work only, no ball drills. Four levels over 8 weeks, with tests at the start, week 4 and week 8.',
    target: { metric: 'Standing broad jump', value: 15, unit: 'cm more' }, programmeKey: GOAL_KICK_PROGRAMME.key,
    workouts: Object.values(GK).map((templateKey) => ({ templateKey, perWeek: GOAL_KICK_PROGRAMME.levels[0].perWeek[templateKey] ?? 0 })) },
];

/**
 * Workouts added to ready-made journeys after they shipped (D73). Each update runs once on installs
 * that already have that journey, and only adds workouts that are not in it yet.
 */
export const JOURNEY_UPDATES: { key: string; journeyKey: string; workouts: { templateKey: string; perWeek: number }[] }[] = [
  { key: 'v23-flexible-hips', journeyKey: 'road-flexible-hips', workouts: [{ templateKey: 'mob-hip-glute', perWeek: 1 }] },
  { key: 'v23-advanced-hip-mobility', journeyKey: 'road-advanced-hip-mobility', workouts: [{ templateKey: 'mob-hip-external-rotation', perWeek: 1 }, { templateKey: 'mob-hip-glute-adv', perWeek: 1 }] },
  { key: 'v23-splits', journeyKey: 'road-splits', workouts: [{ templateKey: 'mob-straddle-adv', perWeek: 1 }, { templateKey: 'mob-hamstring-adv', perWeek: 1 }] },
  { key: 'v23-six-pack', journeyKey: 'road-six-pack', workouts: [{ templateKey: 'set-core-abs', perWeek: 1 }] },
];
