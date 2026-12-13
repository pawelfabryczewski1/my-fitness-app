import { e, type ExerciseSeed } from './build';

/** Split preparation list (seed v16): new exercises. Original text. Static = cooldown, dynamic = warm-up. */
const ST = 'mobility cooldown splits';
const DY = 'mobility warmup splits';
const SM = 'Bouncing into the stretch;Forcing range until it hurts;Holding the breath';

export const SPLITS: ExerciseSeed[] = [
  e('Low Lunge Stretch', 'low lunge;anjaneyasana', `quads glutes|${ST}`, 'hipFlexors quads|glutes', 'bodyweight', 'b', 't45', 1,
    'Step into a deep lunge, front knee over the ankle;Lower the back knee or keep it lifted with the back leg long;Sink the hips forward and down, hold, then switch sides', 'Squeeze the back glute;Tall chest;Breathe out to sink deeper', SM),
  e('Seated Forward Fold', 'paschimottanasana;seated hamstring stretch', `hamstrings|${ST}`, 'hamstrings|lowerBack calves', 'bodyweight', 'b', 't45', 0,
    'Sit with legs straight together, toes up;Hinge forward from the hips with a long back;Reach for the shins or feet and hold', 'Lead with the chest, not the head;Knees can soften;Relax the neck', 'Rounding hard through the back;Bouncing;Locking the knees'),
  e('Wall Split Stretch', 'legs up the wall straddle;wall straddle', `hamstrings|${ST}`, 'adductors hamstrings|', 'bodyweight', 'b', 't60', 0,
    'Lie on your back with your hips close to a wall and legs up it;Let the legs slide apart into a wide V;Relax and let gravity open the hips', 'Hips stay on the floor;Relax the legs fully;Slowly let them slide wider', 'Pushing the legs down;Hips lifting off the floor;Staying too long if the legs go numb'),
  e('Elevated Front Split', 'block front split;front split on blocks', `hamstrings quads|${ST}`, 'hamstrings hipFlexors|quads glutes', 'bodyweight', 'a', 't45', 1,
    'Kneel and put the front heel on a yoga block or folded cushion, hands on blocks beside the hips;Slide the back knee away into a front split as far as is comfortable;Hold with the hips square, then switch sides', 'Hips square to the front;Support weight on the hands;Back knee padded', 'Twisting the hips open;Dropping without hand support;Forcing range'),
  e('Side Lunge Stretch', 'side to side lunge stretch;lateral lunge shift', `quads glutes|${DY}`, 'adductors|quads glutes', 'bodyweight', 'i', 't40', 0,
    'Stand in a very wide stance, toes forward;Shift into one bent knee, keeping the other leg straight;Slide across to the other side and keep moving', 'Sit the hips back;Straight-leg toes up;Smooth shifts', 'Knee caving in;Rounding the back;Rushing'),
  e('Reclined Hamstring Stretch', 'supine hamstring stretch;strap hamstring stretch', `hamstrings|${ST}`, 'hamstrings|calves', 'bodyweight', 'b', 't45', 1,
    'Lie on your back and lift one straight leg;Hold behind the thigh or loop a strap or band around the foot;Pull the leg gently towards you, hold, then switch', 'Other leg stays long on the floor;Knee can soften;Relax the shoulders', 'Lifting the hips;Pulling too hard;Bending the bottom leg'),
  e('Standing Wide-leg Fold', 'prasarita;wide-leg forward fold', `hamstrings|${ST}`, 'hamstrings adductors|lowerBack', 'bodyweight', 'b', 't45', 0,
    'Stand with feet wide, toes forward;Hinge forward from the hips and place your hands on the floor or blocks;Hang and hold, walking the hands back between the feet', 'Long spine;Weight towards the balls of the feet;Soft knees if needed', 'Rounding hard;Feet too narrow;Dizziness from standing up too fast'),
  e('Dynamic Hamstring Kicks', 'toy soldiers;straight leg kicks;frankenstein walk', `hamstrings|${DY}`, 'hamstrings|hipFlexors glutes', 'bodyweight', 'i', 't40', 0,
    'Stand tall, arm out in front;Kick one straight leg up towards the hand;Lower and kick the other leg, walking or in place', 'Leg straight, not locked;Tall torso;Controlled height', 'Leaning back;Swinging wildly;Bending the standing knee'),
  e('Active Split Pulses', 'split pulses;front split pulses', `hamstrings quads|${DY}`, 'hamstrings hipFlexors|quads', 'bodyweight', 'a', 't30', 1,
    'Get into a supported half or front split with hands on the floor or blocks;Gently pulse the hips down a little and back up;Keep pulsing, then switch sides', 'Tiny, controlled pulses;Hands take the weight;Hips square', SM),
  e('Side Split Wall Hold', 'wall-supported side split;middle split wall hold', `hamstrings|${ST}`, 'adductors|hamstrings', 'bodyweight', 'a', 't45', 0,
    'Face a wall and hold it for support;Slide the feet out to the sides into a middle split as far as is comfortable;Hold with the hips under you', 'Hands take the weight;Toes up or forward;Back off if knees complain', 'Dropping without support;Hips sliding back;Forcing range'),
  e('Kneeling Adductor Stretch', 'half frog;kneeling side lunge stretch', `glutes|${ST}`, 'adductors|hamstrings', 'bodyweight', 'i', 't45', 1,
    'Kneel on all fours and straighten one leg out to the side, foot flat;Shift the hips back towards the heel;Hold, then switch sides', 'Straight leg in line with the hip;Flat back;Shift back slowly', 'Rounding the back;Turning the foot up too far;Forcing range'),
  e('Seated Side Bend', 'seated side stretch;parivrtta janu sirsasana', `core|${ST}`, 'obliques|lats hamstrings', 'bodyweight', 'b', 't45', 1,
    'Sit in a wide straddle or with one leg bent;Reach one arm overhead and lean over the straight leg;Hold, then switch sides', 'Open the chest to the ceiling;Both sit bones down;Long side body', 'Collapsing forward;Lifting the hip;Holding the breath'),
  e('Active Hamstring Slides', 'heel slides;sliding hamstring stretch', `hamstrings|${DY}`, 'hamstrings|glutes hipFlexors', 'bodyweight', 'a', 't40', 1,
    'Kneel in a half split with the front heel on a towel or sliding disc;Slide the heel forward into a deeper stretch;Pull it back using the hamstring, then switch sides', 'Hands on blocks for support;Pull back actively;Hips square', SM),
  e('Wall-assisted Butterfly', 'wall butterfly;supported butterfly', `glutes|${ST}`, 'adductors|hipFlexors', 'bodyweight', 'b', 't60', 0,
    'Sit with your back against a wall, soles of the feet together;Let the knees fall open, gently pressing them down;Hold with the back tall against the wall', 'Back flat on the wall;Relax the hips;Heels as close as comfortable', 'Pushing hard on the knees;Slumping;Bouncing'),
  e('Standing Split Hold', 'standing split;urdhva prasarita eka padasana', `hamstrings glutes|${ST}`, 'hamstrings|glutes quads', 'bodyweight', 'a', 't30', 1,
    'Fold forward with hands on the floor or blocks;Lift one leg straight up behind you as high as comfortable;Hold, then switch legs', 'Standing leg straight but not locked;Hands take some weight;Lift from the hip', 'Twisting the hips open;Bending the lifted leg;Falling forward'),
];

export const SPLIT_IDS = ['ex_half-split-stretch', 'ex_front-split-hold', 'ex_butterfly-stretch', 'ex_frog-stretch', 'ex_pigeon-stretch', 'ex_standing-hamstring-stretch', 'ex_lizard-pose', 'ex_hip-flexor-stretch', 'ex_pancake-stretch', 'ex_hip-gate-opener', 'ex_figure-4-glute-stretch', 'ex_standing-quad-stretch', 'ex_lunge-to-overhead-reach', 'ex_hip-cars', 'ex_middle-split-hold'];
export const SPLIT_ALIASES: Record<string, string[]> = {
  'ex_front-split-hold': ['full split hold', 'full split'],
  'ex_frog-stretch': ['dynamic frog rock', 'frog rock'],
  'ex_hip-flexor-stretch': ['kneeling hip flexor stretch'],
  'ex_pancake-stretch': ['straddle stretch'],
  'ex_hip-gate-opener': ['standing hip circles'],
  'ex_figure-4-glute-stretch': ['supine figure four stretch'],
  'ex_lunge-to-overhead-reach': ['dynamic lunge reach'],
};
