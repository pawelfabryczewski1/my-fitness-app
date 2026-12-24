import type { ID } from '../types';

/**
 * Exercise families for challenges and quests. Fixed lists of exercises, each checked against its own steps,
 * so nothing counts because of its name alone. A new library exercise joins only when it is added here.
 */
export const FAMILIES = ['pushups', 'squats', 'planks', 'lunges', 'pullups', 'situps', 'burpees'] as const;
export type FamilyKey = (typeof FAMILIES)[number];

interface Family {
  /** The movement itself and its variations. */
  core: ID[];
  /** Combinations with one full repetition of the movement in every rep. */
  combo: ID[];
  /** Looks or sounds similar, but does not count. Shown in the exercise list, so the choice is visible. */
  not: ID[];
}

const ids = (list: string): ID[] => list.split(/\s+/).filter(Boolean).map((x) => `ex_${x}`);

export const FAMILY: Record<FamilyKey, Family> = {
  pushups: {
    core: ids(`
    push-up knee-push-up incline-push-up decline-push-up diamond-push-up wide-push-up plyo-push-up pike-push-up close-grip-push-up archer-push-up
    one-arm-push-up clap-push-up explosive-push-up spiderman-push-up staggered-push-up pseudo-planche-push-up hindu-push-up dive-bomber-push-up t-push-up
    shoulder-tap-push-up cross-body-push-up hand-release-push-up slow-negative-push-up fingertip-push-up medicine-ball-push-up trx-push-up
    trx-atomic-push-up gym-ball-push-up explosive-knee-push-up decline-diamond-push-up elevated-pike-push-up wall-push-up knee-drive-push-up
    banded-push-up`),
    combo: ids(`
    inchworm-with-push-up jumping-squat-to-push-up push-up-burpee trx-burpee jumping-push-up-to-pike jumping-pike-push-up`),
    not: ids(`
    scapular-push-up kneeling-scapular-push-up pigeon-push-up bottom-push-up-hold pike-push-up-hold burpee high-plank`),
  },
  squats: {
    core: ids(`
    bodyweight-squat goblet-squat cossack-squat pistol-squat jump-squat sumo-squat narrow-squat wide-stance-squat box-squat prisoner-squat
    squat-to-calf-raise squat-with-front-kick squat-with-side-kick hindu-squat single-leg-squat-to-bench tempo-squat lateral-squat trx-squat
    trx-pistol-squat assisted-squat dumbbell-overhead-squat dumbbell-pistol-squat gym-ball-overhead-squat wide-stance-eccentric-squat
    wide-stance-eccentric-squat-with-pause squat-with-adductor-squeeze barbell-cossack-squat barbell-overhead-squat paused-back-squat sissy-squat
    tempo-goblet-squat squat-with-floor-touch double-tap-squat banded-squat-to-side-kick dumbbell-goblet-squat barbell-back-squat barbell-front-squat
    kettlebell-front-rack-squat hack-squat banded-squat banded-jump-squat trx-squat-jump banded-drop-squat`),
    combo: ids(`
    squat-to-elbow-touch squat-to-punch squat-to-jumping-jack squat-to-twist squat-to-knee-drive squat-to-cross-punch jump-squat-to-jumping-lunge
    squat-to-lateral-shuffle squat-to-back-kick squat-to-tuck-jump squat-to-heel-tap jumping-squat-to-push-up jumping-squat-to-punch jumping-squat-jack
    jumping-squat-to-burpee jumping-lunge-to-squat banded-squat-to-press kettlebell-squat-to-press squat-to-hip-twist-jump`),
    not: ids(`
    bulgarian-split-squat split-squat wall-sit deep-squat-hold squat-hold squat-thrust pulse-squat sumo-pulse-squat jumping-squat-pulse cossack-pulse
    deep-squat-reach sumo-squat-pry`),
  },
  planks: {
    core: ids(`
    plank side-plank plank-shoulder-tap battle-plank-jack high-plank reverse-plank plank-with-leg-raise plank-with-arm-raise walking-plank up-down-plank
    spiderman-plank plank-with-knee-to-elbow extended-plank rkc-plank weighted-plank star-side-plank plank-with-hip-dips
    plank-with-alternating-knee-drives plank-reach-out shoulder-plank single-leg-plank trx-plank trx-side-plank gym-ball-plank-hold knee-plank
    knee-side-plank kneeling-high-plank plank-step-out plank-ski-hops forearm-plank-rock copenhagen-plank superman-plank-hold banded-plank-row
    jumping-plank-pike jumping-star-plank jumping-plank-shoulder-tap jumping-side-plank-switch jumping-side-plank-reach`),
    combo: ids(``),
    not: ids(`
    plank-to-downward-dog side-plank-with-hip-dips side-plank-with-leg-raise side-plank-clamshell renegade-row bear-crawl-hold banded-bear-plank-hold`),
  },
  lunges: {
    core: ids(`
    bulgarian-split-squat split-squat forward-lunge reverse-lunge walking-lunge lateral-lunge split-squat-jump alternating-lunge curtsy-lunge
    cross-behind-lunge deficit-lunge reverse-lunge-with-knee-drive forward-lunge-with-twist reverse-lunge-with-twist clock-lunge diagonal-lunge
    goblet-lunge overhead-lunge pendulum-lunge lunge-to-side-kick lunge-to-front-kick lunge-to-jump jumping-lunge-to-squat side-lunge-to-hop
    lunge-to-overhead-reach lunge-to-back-kick lunge-to-jumping-jack lunge-to-reach-under jump-squat-to-jumping-lunge lunge-to-curtsy-lunge
    lunge-to-side-reach jumping-lunge-to-kick lunge-to-elbow-tap lunge-to-jump-twist lunge-to-arm-circle lunge-to-side-crunch lunge-to-cross-body-punch
    jumping-curtsy-lunge jumping-lunge-with-twist jumping-lunge-to-side-kick jumping-lunge-to-reach-up jumping-lunge-to-back-kick banded-reverse-lunge
    banded-lunge-with-twist banded-lateral-lunge banded-split-squat dumbbell-lunge kettlebell-lateral-lunge trx-lunge assisted-lunge
    glute-band-curtsy-lunge kettlebell-goblet-split-squat bulgarian-split-squat-with-overhead-reach bulgarian-split-squat-to-hip-extension
    jumping-lunge-to-cross-punch overhead-walking-lunge split-squat-front-foot-lift bulgarian-split-squat-jump drop-split-squat elevated-side-lunge`),
    combo: ids(``),
    not: ids(``),
  },
  pullups: {
    core: ids(`
    pull-up chin-up band-assisted-pull-up weighted-pull-up`),
    combo: ids(``),
    not: ids(``),
  },
  situps: {
    core: ids(`
    crunch sit-up bicycle-crunch reverse-crunch v-up oblique-crunch long-arm-crunch cross-body-crunch double-crunch toe-touch-crunch side-lying-crunch
    standing-crunch weighted-crunch stability-ball-crunch v-crunch pulse-crunch frog-crunch heel-tap-crunch elevated-leg-crunch crunch-with-twist
    hollow-crunch butterfly-sit-up cross-body-sit-up weighted-sit-up decline-sit-up incline-sit-up jackknife-sit-up straight-leg-sit-up sprinter-sit-up
    starfish-crunch slow-negative-sit-up standing-side-crunch alternating-v-up cable-crunch banded-standing-crunch banded-standing-oblique-crunch
    banded-kneeling-crunch banded-reverse-crunch glute-band-bicycle-crunch gym-ball-oblique-crunch`),
    combo: ids(``),
    not: ids(``),
  },
  burpees: {
    core: ids(`
    burpee jumping-burpee-twist jumping-lateral-burpee jumping-burpee-to-star-jump jumping-squat-to-burpee banded-burpee trx-burpee push-up-burpee
    tuck-jump-burpee`),
    combo: ids(``),
    not: ids(``),
  },
};

export const familyIds = (key: FamilyKey): ID[] => [...FAMILY[key].core, ...FAMILY[key].combo];
