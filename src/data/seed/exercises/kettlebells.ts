import { e, type ExerciseSeed } from './build';

/** Kettlebell list (seed v15): new exercises. Original text. */
const KM = 'Rounding the back;Muscling the bell with the arms instead of the hips;Kettlebell too heavy for clean form';
const T = 'strength kettlebells';

export const KETTLEBELLS: ExerciseSeed[] = [
  e('Kettlebell Step-up', 'kb step-up', `quads glutes|${T}`, 'quads glutes|hamstrings', 'kettlebell box', 'i', 'r10', 1,
    'Hold a kettlebell at your side or in the rack position, one foot on a step;Step up through the top foot to stand tall;Step down slowly, then switch legs', 'Push through the top heel;Tall torso;Do not push off the back foot', KM),
  e('Kettlebell Push Press', 'kb push press', `shoulders fullBody|${T}`, 'frontDelts triceps|quads glutes', 'kettlebell', 'i', 'r8', 1,
    'Hold the kettlebell in the rack position;Dip the knees slightly and drive up, pressing it overhead;Lower to the rack, then switch sides after the set', 'Short, quick dip;Legs start the press;Lock out with the biceps by the ear', KM),
  e('Kettlebell Jerk', 'kb jerk', `shoulders fullBody|${T} plyometric`, 'frontDelts triceps|quads glutes calves', 'kettlebell', 'a', 'r6', 1,
    'Hold the kettlebell in the rack position;Dip and drive the bell up, then dip again to catch it on a locked arm;Stand up straight under it, lower to the rack, then switch sides after the set', 'Two dips: drive, then catch;Arm locked before you stand;Fast feet', KM),
  e('Kettlebell Halo', 'kb halo', `shoulders core|${T} mobility`, 'frontDelts sideDelts|abs upperBack', 'kettlebell', 'b', 'r10', 0,
    'Hold the kettlebell upside down by the horns at your chest;Circle it around your head, close to the neck;Change direction every rep', 'Ribs down, glutes tight;Keep the bell close;Slow and smooth', 'Arching the lower back;Big loose circles;Holding the breath'),
  e('Kettlebell Russian Twist', 'kb russian twist', `core|${T} abs`, 'obliques|abs hipFlexors', 'kettlebell', 'i', 't40', 0,
    'Sit leaning back slightly, holding the kettlebell at your chest;Rotate the torso to bring it beside one hip;Rotate to the other side', 'Rotate from the ribs;Chest up;Feet down if needed for balance', 'Rounding the back;Only moving the arms;Holding the breath'),
  e('Kettlebell Side Bend', 'kb side bend', `core|${T} abs`, 'obliques|abs', 'kettlebell', 'b', 'r15', 1,
    'Stand tall with a kettlebell in one hand;Bend sideways towards it;Return to upright, then switch hands', 'Bend straight sideways;Slow and controlled;Hips still', 'Leaning forward;Going too fast;Too heavy'),
  e('Kettlebell Renegade Row', 'kb renegade row', `core back|${T}`, 'lats abs|obliques rearDelts biceps', 'kettlebell', 'a', 'r10', 0,
    'Get into a high plank, hands on two kettlebell handles, feet wide;Row one bell to your ribs without twisting;Lower and switch hands', 'Hips square to the floor;Feet wide for balance;Squeeze the glutes', 'Twisting the hips;Sagging lower back;Rushing'),
  e('Kettlebell Bent-over Row', 'kb row;kettlebell row', `back biceps|${T}`, 'lats upperBack|biceps rearDelts', 'kettlebell', 'i', 'r12', 0,
    'Hold a kettlebell in each hand (or both hands on one) and hinge forward with a flat back;Row to your lower ribs;Lower under control', 'Flat back;Elbows close;Squeeze the shoulder blades', KM),
  e('Kettlebell Chest Press', 'kb bench press', `chest triceps|${T}`, 'chest|triceps frontDelts', 'kettlebell bench', 'i', 'r12', 0,
    'Lie on a bench with kettlebells at your chest, bells resting on the outside of the forearms;Press straight up;Lower under control', 'Wrists straight;Feet planted;Shoulder blades pulled back', 'Bent wrists;Bouncing at the bottom;Flaring elbows'),
  e('Kettlebell Floor Press', 'kb floor press', `chest triceps|${T}`, 'chest triceps|frontDelts', 'kettlebell', 'i', 'r12', 0,
    'Lie on the floor, knees bent, kettlebells at your chest;Press straight up;Lower until the upper arms touch the floor, pause, repeat', 'Pause with arms on the floor;Wrists straight;Elbows at 45 degrees', 'Bouncing the elbows;Bent wrists;Arching the back'),
  e('Kettlebell Triceps Extension', 'kb overhead triceps extension', `triceps|${T}`, 'triceps|', 'kettlebell', 'i', 'r12', 0,
    'Hold a kettlebell by the horns behind your head;Extend the arms overhead;Lower slowly behind the head', 'Elbows point forward;Ribs down;Only the forearms move', 'Elbows flaring;Arching the back;Going too heavy'),
  e('Kettlebell Biceps Curl', 'kb curl', `biceps|${T}`, 'biceps|forearms', 'kettlebell', 'b', 'r12', 0,
    'Hold a kettlebell by the horns or handles, arms long;Curl it up to your chest;Lower slowly', 'Elbows by your sides;No swinging;Full range', 'Swinging the body;Elbows drifting forward;Half reps'),
  e('Kettlebell High Pull', 'kb high pull', `shoulders back fullBody|${T}`, 'traps sideDelts|glutes hamstrings upperBack', 'kettlebell', 'i', 'r12', 0,
    'Stand with the kettlebell between the feet, hips back;Drive the hips forward and pull the bell to chest height, elbows high;Lower under control', 'Hips start the pull;Elbows high and wide;Bell stays close', KM),
  e('Kettlebell Figure Eight', 'kb figure 8', `core fullBody|${T}`, 'abs obliques|glutes hamstrings forearms', 'kettlebell', 'i', 't40', 0,
    'Stand in a half squat, back flat;Pass the kettlebell between the legs from one hand to the other;Bring it around the outside of the leg and pass it through again in a figure eight', 'Flat back;Smooth hand-offs;Stay low', 'Rounding the back;Dropping the bell;Standing up too tall'),
  e('Kettlebell Squat to Press', 'kb squat press', `fullBody quads shoulders|${T}`, 'quads frontDelts|glutes triceps', 'kettlebell', 'i', 'r10', 0,
    'Hold the kettlebell at the chest;Squat down;Stand up and press it overhead, then bring it back to the chest', 'Press as you finish standing;Ribs down;Chest up in the squat', KM),
  e('Kettlebell Lateral Lunge', 'kb side lunge', `quads glutes|${T} lunges`, 'quads adductors|glutes', 'kettlebell', 'i', 'r10', 1,
    'Hold the kettlebell at your chest;Step wide to one side and sit the hips back;Push back to the start, then switch sides', 'Sit the hips back;Toes forward;Trailing leg straight', KM),
  e('Kettlebell Single-leg Deadlift', 'kb single leg rdl;kettlebell single-leg rdl', `hamstrings glutes|${T}`, 'hamstrings glutes|lowerBack', 'kettlebell', 'a', 'r10', 1,
    'Hold a kettlebell in one hand, standing on the opposite leg;Hinge forward, lifting the free leg behind;Return to standing, then switch legs', 'Hips square;Flat back;Soft standing knee', 'Opening the hips;Rounding the back;Rushing'),
  e('Kettlebell Clean & Press', 'kb clean and press', `fullBody|${T}`, 'glutes frontDelts|hamstrings triceps traps', 'kettlebell', 'a', 'r8', 1,
    'Start with the kettlebell between the feet;Clean it to the rack with a hip drive;Press it overhead, lower to the rack, then back between the legs; switch sides after the set', 'Bell travels close;Soft catch in the rack;Lock out overhead', KM),
];

export const KETTLEBELL_IDS = ['ex_kettlebell-swing', 'ex_goblet-squat', 'ex_kettlebell-deadlift', 'ex_kettlebell-clean', 'ex_kettlebell-snatch', 'ex_turkish-get-up', 'ex_kettlebell-front-rack-squat', 'ex_goblet-lunge', 'ex_kettlebell-sumo-deadlift', 'ex_single-arm-kettlebell-press', 'ex_kettlebell-windmill', 'ex_farmer-carry'];
export const KETTLEBELL_ALIASES: Record<string, string[]> = {
  'ex_turkish-get-up': ['kettlebell turkish get-up'],
  'ex_single-arm-kettlebell-press': ['kettlebell overhead press'],
  'ex_farmer-carry': ['kettlebell farmer\'s walk', 'kettlebell farmers walk'],
};
