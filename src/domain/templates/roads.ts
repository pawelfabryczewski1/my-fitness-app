import type { TemplateDef } from './templates';

/** Workouts for the ten "Road to…" journeys (D56). All start with 30 s get ready. */
type Item = string | [string, number] | [string, number, 'reps'];
const item = (it: Item, work: number) => {
  if (typeof it === 'string') return { id: `ex_${it}`, mode: 'time' as const, durationSec: work };
  if (it[2] === 'reps') return { id: `ex_${it[0]}`, mode: 'reps' as const, reps: it[1] };
  return { id: `ex_${it[0]}`, mode: 'time' as const, durationSec: it[1] };
};
function circuit(key: string, name: string, tags: string[], o: { work: number; rest: number; rounds: number; roundRest: number }, items: Item[], summary?: string): TemplateDef {
  return {
    key, name, tags, getReadySec: 30, folder: 'Journey workouts',
    summary: summary ?? `30 s ready, ${o.work} s work / ${o.rest} s rest, ${items.length} exercises × ${o.rounds} rounds, ${o.roundRest >= 60 ? `${o.roundRest / 60} min` : `${o.roundRest} s`} between rounds`,
    blocks: [{ name: name.split(': ')[1] ?? name, rounds: o.rounds, restBetweenExercisesSec: o.rest, restBetweenRoundsSec: o.roundRest, format: { type: 'circuit' }, items: items.map((i) => item(i, o.work)) }],
  };
}
const MOBILITY = { work: 45, rest: 15, rounds: 2, roundRest: 60 };
const POWER = { work: 20, rest: 40, rounds: 3, roundRest: 120 };
const SPEED = { work: 30, rest: 30, rounds: 3, roundRest: 90 };

export const ROAD_TEMPLATES: TemplateDef[] = [
  circuit('hips-01', 'HIPS-01', ['Mobility'], MOBILITY, ['hip-circles', 'worlds-greatest-stretch', 'hip-flexor-stretch', 'butterfly-stretch', 'figure-4-glute-stretch', '90-90-hip-switch', 'frog-stretch', 'lizard-pose', 'deep-squat-hold', 'childs-pose']),
  circuit('hips-02', 'HIPS-02', ['Mobility'], MOBILITY, ['hip-gate-opener', 'leg-swings', 'cossack-squat', 'couch-stretch', 'pigeon-stretch', 'glute-bridge', 'clamshell', 'half-split-stretch', 'deep-squat-hold']),
  circuit('hipmob-01', 'HIPMOB-01', ['Mobility'], MOBILITY, ['hip-cars', '90-90-hip-switch', 'shin-box-get-up', 'cossack-squat', 'hip-airplane', 'lizard-pose', 'horse-stance-hold', 'deep-squat-hold']),
  circuit('hipmob-02', 'HIPMOB-02', ['Mobility', 'Strength'], { work: 40, rest: 20, rounds: 2, roundRest: 90 },
    [['copenhagen-plank', 20], 'single-leg-romanian-deadlift', 'pancake-stretch', 'fire-hydrant', 'middle-split-hold', 'couch-stretch', 'split-squat-hold', 'frog-stretch']),
  circuit('power-01', 'POWER-01', ['Power'], POWER, ['jump-squat', 'broad-jump', 'skater-jumps', 'tuck-jump', 'split-squat-jump', 'box-jump', 'kettlebell-swing', 'frog-jump']),
  circuit('power-02', 'POWER-02', ['Power'], POWER, ['plyo-push-up', 'medicine-ball-slam', 'clap-push-up', 'medicine-ball-chest-pass', 'burpee', 'kettlebell-snatch', 'wall-ball-shot', 'medicine-ball-rotational-throw']),
  circuit('feet-01', 'FEET-01', ['Agility', 'Cardio'], SPEED, ['fast-feet', 'in-and-out-feet', 'front-back-line-hops', 'lateral-jump', 'jump-rope', 'high-knees', 'carioca', 'pogo-jumps']),
  circuit('feet-02', 'FEET-02', ['Agility', 'Cardio'], SPEED, ['jump-rope', 'criss-cross-jump', 'scissor-jump', 'butt-kicks', 'lateral-shuffle', 'in-and-out-feet', 'fast-feet', 'single-leg-hop']),
  circuit('agility-01', 'AGILITY-01', ['Agility'], { ...SPEED, roundRest: 120 }, ['shuttle-run', 'lateral-shuffle', 'carioca', 'drop-step-shuffle', 'skater-jumps', '180-jump', 'split-step-sprint', 'box-drill']),
  circuit('agility-02', 'AGILITY-02', ['Agility'], { ...SPEED, roundRest: 120 }, ['split-step-sprint', 'box-drill', 'lateral-jump', 'squat-to-lateral-shuffle', 'sprint-intervals', 'fast-feet', 'single-leg-hop', 'skater-jumps']),
  circuit('splits-01', 'SPLITS-01', ['Mobility'], MOBILITY, ['leg-swings', 'hip-flexor-stretch', 'couch-stretch', 'half-split-stretch', 'lizard-pose', 'standing-hamstring-stretch', 'pigeon-stretch', 'front-split-hold']),
  circuit('splits-02', 'SPLITS-02', ['Mobility'], MOBILITY, ['hip-gate-opener', 'butterfly-stretch', 'frog-stretch', 'cossack-squat', 'horse-stance-hold', 'pancake-stretch', 'lateral-lunge', 'middle-split-hold']),
  circuit('sixpack-01', 'SIXPACK-01', ['Abs'], { work: 40, rest: 20, rounds: 2, roundRest: 120 },
    ['hanging-leg-raise', 'ab-rollout', 'v-up', 'hollow-body-rock', 'windshield-wipers', 'dragon-flag', 'russian-twist', 'cross-body-mountain-climber', 'plank-with-hip-dips', 'tuck-up']),
  circuit('push-01', 'PUSH-01', ['Push-ups', 'Strength'], { work: 30, rest: 60, rounds: 3, roundRest: 120 },
    [['incline-push-up', 12, 'reps'], ['push-up', 8, 'reps'], ['slow-negative-push-up', 5, 'reps'], ['wide-push-up', 8, 'reps'], ['diamond-push-up', 6, 'reps'], ['bottom-push-up-hold', 20]],
    '30 s ready, reps with 60 s rest (tap Done after each set), 6 exercises × 3 rounds, 2 min between rounds'),
  circuit('push-02', 'PUSH-02', ['Push-ups'], SPEED, ['push-up', 'high-plank', 'hand-release-push-up', 'plank-shoulder-tap', 'wide-push-up', 'bottom-push-up-hold', 'knee-push-up', 'scapular-push-up']),
  circuit('plank-01', 'PLANK-01', ['Core'], { work: 45, rest: 15, rounds: 3, roundRest: 60 }, ['plank', 'side-plank', ['rkc-plank', 20], 'reverse-plank', 'hollow-body-hold', 'dead-bug-hold', 'bear-crawl-hold', 'plank-with-arm-raise']),
  circuit('plank-02', 'PLANK-02', ['Core'], { work: 30, rest: 30, rounds: 1, roundRest: 0 }, [['plank', 30], ['plank', 45], ['plank', 60], ['plank', 75], ['plank', 90], ['plank', 60]],
    '30 s ready, plank ladder 30-45-60-75-90-60 s with 30 s rest'),
  circuit('control-01', 'CONTROL-01', ['Balance'], { work: 40, rest: 20, rounds: 2, roundRest: 90 },
    ['single-leg-balance-hold', 'bird-dog', 'single-leg-romanian-deadlift', 'single-leg-squat-to-bench', 'tempo-squat', 'bear-crawl', 'turkish-get-up', 'hollow-body-rock']),
  circuit('control-02', 'CONTROL-02', ['Balance', 'Skill'], { work: 30, rest: 30, rounds: 2, roundRest: 90 },
    ['crow-pose', ['wall-walk', 3, 'reps'], 'l-sit-hold', 'handstand-hold', 'star-side-plank', 'superman-to-hollow-rock', 'inchworm', ['slow-negative-push-up', 5, 'reps']]),
];
