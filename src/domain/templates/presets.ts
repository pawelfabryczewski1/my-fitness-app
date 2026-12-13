import type { TemplateDef } from './templates';

/**
 * Pawel's ready-made circuits (D49): 30 s get ready, 40 s work, 20 s rest,
 * 2 rounds of 10 exercises, 2 minutes between rounds. MIX = 1 round abs + 1 round full body.
 */
const w = (id: string) => ({ id: `ex_${id}`, mode: 'time' as const, durationSec: 40 });
const round = (name: string, rounds: number, ids: string[]) => ({
  name, rounds, restBetweenExercisesSec: 20, restBetweenRoundsSec: 120, format: { type: 'circuit' as const }, items: ids.map(w),
});
const SUMMARY = '30 s ready, 40 s work / 20 s rest, 10 exercises × 2 rounds, 2 min between rounds';

const ABS_A = ['crunch', 'bicycle-crunch', 'plank', 'reverse-crunch', 'seated-knee-tuck', 'mountain-climber', 'flutter-kicks', 'plank-shoulder-tap', 'v-up', 'hollow-body-hold'];
const ABS_B = ['dead-bug', 'toe-touch-crunch', 'spiderman-plank', 'heel-tap-crunch', 'lying-leg-raise', 'cross-body-mountain-climber', 'scissor-kicks', 'plank-with-hip-dips', 'tuck-up', 'boat-hold'];
const ABS_C = ['sit-up', 'bicycle-crunch', 'plank', 'lying-leg-raise', 'forearm-plank-rock', 'seated-knee-tuck', 'starfish-crunch', 'hollow-body-rock', 'mountain-climber', 'heel-tap-crunch'];
const ABS_D = ['crunch-with-twist', 'reverse-crunch', 'high-plank', 'scissor-kicks', 'alternating-v-up', 'battle-plank-jack', 'windshield-wipers', 'toe-touch-crunch', 'boat-hold', 'cross-body-mountain-climber'];
const FULL_A = ['jumping-jack', 'bodyweight-squat', 'push-up', 'alternating-lunge', 'burpee', 'glute-bridge', 'mountain-climber', 'up-down-plank', 'skater-jumps', 'high-knees'];
const FULL_B = ['seal-jack', 'sumo-squat', 'inchworm', 'lateral-squat', 'frogger', 'superman-hold', 'bear-crawl', 'squat-to-calf-raise', 'battle-plank-jack', 'star-jump'];
const FULL_C = ['jumping-jack', 'bodyweight-squat', 'push-up', 'alternating-lunge', 'burpee', 'glute-bridge', 'high-knees', 'inchworm', 'squat-thrust', 'skater-jumps'];
const FULL_D = ['star-jump', 'prisoner-squat', 'wide-push-up', 'squat-thrust', 'frogger', 'superman-hold', 'bear-crawl', 'jump-squat', 'lateral-shuffle', 'butt-kicks'];

const CARDIO_A = ['squat-to-jumping-jack', 'lunge-to-jump', 'squat-to-punch', 'jumping-lunge-to-squat', 'squat-to-elbow-touch', 'side-lunge-to-hop', 'squat-to-knee-drive', 'lunge-to-jumping-jack', 'squat-to-twist', 'squat-to-tuck-jump'];
const CARDIO_B = ['jumping-jack-to-cross-punch', 'squat-to-cross-punch', 'lunge-to-back-kick', 'squat-to-lateral-shuffle', 'lunge-to-cross-body-punch', 'jump-squat-to-jumping-lunge', 'squat-to-back-kick', 'lunge-to-side-crunch', 'squat-to-heel-tap', 'jumping-side-kick'];

export const PRESET_TEMPLATES: TemplateDef[] = [
  { key: 'abs-01', name: 'ABS-01', summary: SUMMARY, tags: ['Abs'], getReadySec: 30, blocks: [round('Abs', 2, ABS_A)] },
  { key: 'abs-02', name: 'ABS-02', summary: SUMMARY, tags: ['Abs'], getReadySec: 30, blocks: [round('Abs', 2, ABS_B)] },
  { key: 'full-01', name: 'FULL-01', summary: SUMMARY, tags: ['Full body'], getReadySec: 30, blocks: [round('Full body', 2, FULL_A)] },
  { key: 'full-02', name: 'FULL-02', summary: SUMMARY, tags: ['Full body'], getReadySec: 30, blocks: [round('Full body', 2, FULL_B)] },
  { key: 'mix-01', name: 'MIX-01', summary: '30 s ready, 40/20, round 1 abs, 2 min rest, round 2 full body', tags: ['Abs', 'Full body'], getReadySec: 30, restBetweenBlocksSec: 120,
    blocks: [round('Round 1: Abs', 1, ABS_C), round('Round 2: Full body', 1, FULL_C)] },
  { key: 'mix-02', name: 'MIX-02', summary: '30 s ready, 40/20, round 1 abs, 2 min rest, round 2 full body', tags: ['Abs', 'Full body'], getReadySec: 30, restBetweenBlocksSec: 120,
    blocks: [round('Round 1: Abs', 1, ABS_D), round('Round 2: Full body', 1, FULL_D)] },
  { key: 'cardio-01', name: 'CARDIO-01', summary: SUMMARY, tags: ['Cardio'], getReadySec: 30, blocks: [round('Cardio', 2, CARDIO_A)] },
  { key: 'cardio-02', name: 'CARDIO-02', summary: SUMMARY, tags: ['Cardio'], getReadySec: 30, blocks: [round('Cardio', 2, CARDIO_B)] },
];
