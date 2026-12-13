import { e, type ExerciseSeed } from './build';

/** TRX / suspension list (seed v18): new exercises. "TRX" names the training style; straps from any brand work. Original text. */
const T = 'strength trxMoves';
const TM = 'Straps slack during the move;Sagging hips;Anchor not secure';
const TC = 'Check the anchor before you start;Straps stay tight the whole time';

export const TRX_MOVES: ExerciseSeed[] = [
  e('TRX Push-up', 'suspension push-up;trx push up', `chest triceps|${T} pushups`, 'chest triceps|frontDelts abs', 'trx', 'i', 'r10', 0,
    'Set the handles a few centimetres off the floor and grip them in a push-up position;Lower the chest between the hands, keeping the straps steady;Press back up', `Body in one line;Squeeze the handles in towards each other;${TC.split(';')[0]}`, TM),
  e('TRX Chest Fly', 'suspension chest fly;trx fly', `chest|${T}`, 'chest|frontDelts abs', 'trx', 'i', 'r10', 0,
    'Face away from the anchor, arms straight in front holding the handles, leaning forward;Open the arms wide as the body lowers;Squeeze the arms back together like hugging a tree', `Soft elbows, fixed angle;Body stays rigid;${TC.split(';')[1]}`, TM),
  e('TRX Y-fly', 'suspension y raise;trx y raise', `shoulders back|${T}`, 'rearDelts upperBack|traps sideDelts', 'trx', 'i', 'r12', 0,
    'Face the anchor, arms straight in front, leaning back;Raise the arms up and out into a Y, pulling the body up;Lower slowly', 'Thumbs up;Body in one line;Lead with straight arms', TM),
  e('TRX Squat', 'suspension squat;trx assisted squat', `quads glutes|${T} squats`, 'quads glutes|hamstrings', 'trx', 'b', 'r15', 0,
    'Face the anchor, holding the handles with arms extended;Sit back into a deep squat, using the straps for balance;Stand up tall', 'Chest up;Heels down;Use the straps lightly', 'Pulling up with the arms;Knees caving;Half reps'),
  e('TRX Lunge', 'suspended lunge;trx rear foot elevated lunge', `quads glutes|${T} lunges`, 'quads glutes|hamstrings hipFlexors', 'trx', 'i', 'r10', 1,
    'Face away from the anchor with one foot in the foot cradle behind you;Bend the front knee and slide the back foot back into a lunge;Drive up through the front foot, then switch legs', `Front knee over the ankle;Upright torso;${TC.split(';')[0]}`, TM),
  e('TRX Pistol Squat', 'suspension pistol;assisted pistol squat', `quads glutes|${T} squats`, 'quads glutes|hamstrings abs', 'trx', 'a', 'r6', 1,
    'Face the anchor holding the handles, one leg lifted in front;Sit down on the standing leg as low as you can control;Stand up using the straps only as much as needed, then switch legs', 'Heel down;Knee tracks over the toes;Control the way down', 'Dropping fast;Pulling with the arms;Heel lifting'),
  e('TRX Glute Bridge', 'suspension bridge;suspended hip bridge', `glutes hamstrings|${T}`, 'glutes|hamstrings abs', 'trx', 'i', 'r12', 0,
    'Lie on your back with heels in the foot cradles under the anchor;Press the heels down and lift the hips;Lower slowly', 'Squeeze the glutes at the top;Ribs down;Straps steady', 'Arching the lower back;Swinging the straps;Rushing'),
  e('TRX Plank', 'suspended plank;suspension plank', `core|${T} planks holds`, 'abs|obliques frontDelts glutes', 'trx', 'i', 't30', 0,
    'Put both feet in the foot cradles and get into a plank on the hands or forearms;Lift the hips into a straight line;Hold without swinging', 'Squeeze the glutes;Ribs down;Push the floor away', 'Sagging hips;Hips too high;Holding the breath'),
  e('TRX Mountain Climbers', 'suspended mountain climbers', `core fullBody|${T} cardio`, 'abs hipFlexors|quads frontDelts', 'trx', 'i', 't30', 0,
    'Feet in the foot cradles, high plank on the hands;Drive one knee to the chest, then switch quickly;Keep alternating', 'Hips level;Shoulders over the wrists;Straps steady', TM),
  e('TRX Body Saw', 'suspended body saw;suspension saw', `core|${T}`, 'abs|frontDelts lats', 'trx', 'a', 'r10', 0,
    'Feet in the foot cradles, forearm plank;Push the body back from the shoulders, then pull it forward;Keep the body in one straight line', 'Move from the shoulders;Small range at first;Ribs down', 'Sagging lower back;Hips piking;Going too far'),
  e('TRX Side Plank', 'suspended side plank', `core|${T} planks holds`, 'obliques|abs abductors', 'trx', 'i', 't30', 1,
    'Feet stacked in the foot cradles;Lift into a side plank on the forearm;Hold, then switch sides', 'Hips high;Body in one line;Elbow under the shoulder', 'Hips dropping;Rolling forward;Swinging'),
  e('TRX Burpee', 'suspension burpee;assisted burpee', `fullBody|${T} cardio`, 'quads chest|glutes abs', 'trx', 'i', 't30', 0,
    'Face the anchor holding the handles;Squat down, release and jump back into a push-up, then jump the feet in;Grab the handles, jump up using the straps for support', 'Soft landings;Straps for balance only;Steady rhythm', 'Sagging in the plank;Landing hard;Yanking on the straps'),
  e('TRX Power Pull', 'suspension power pull;trx single-arm rotational row', `back core|${T}`, 'lats upperBack|obliques biceps', 'trx', 'i', 'r10', 1,
    'Face the anchor holding one handle, lean back with the free arm reaching towards the anchor;Row up while rotating the chest open, reaching the free arm back and up;Lower with control, then switch sides', 'Rotate from the ribs;Body in one line;Follow the free hand with your eyes', TM),
  e('TRX Atomic Push-up', 'suspension atomic push-up;push-up to knee tuck', `chest core|${T} pushups`, 'chest abs|triceps hipFlexors frontDelts', 'trx', 'a', 'r8', 0,
    'Feet in the foot cradles, high plank on the hands;Do one push-up;Tuck both knees to the chest, extend back and repeat', 'Body rigid in the push-up;Knees in fast, out slow;Hips level', TM),
  e('TRX Squat Jump', 'suspension jump squat', `quads glutes|${T} plyometric jumps`, 'quads glutes|calves', 'trx', 'i', 't30', 0,
    'Face the anchor holding the handles;Squat down and jump up explosively, using the straps for balance;Land softly into the next squat', 'Soft landings;Knees over the toes;Straps for balance only', 'Landing stiff-legged;Pulling hard with the arms;Knees caving'),
  e('TRX T-spine Rotation', 'suspension t-spine rotation;trx thoracic rotation', `back core|mobility warmup trxMoves`, 'upperBack obliques|rearDelts', 'trx', 'i', 'r8', 1,
    'Face the anchor holding one handle with both hands, leaning back;Let go with one hand and rotate it open to the side and back towards the ceiling;Rotate back and grab the handle, then switch sides', 'Hips square;Turn from the upper back;Follow the hand with your eyes', TM),
];

export const TRX_IDS = ['ex_trx-row', 'ex_trx-biceps-curl', 'ex_trx-triceps-extension', 'ex_trx-hamstring-curl', 'ex_trx-pike', 'ex_trx-knee-tuck', 'ex_trx-chest-press'];
export const TRX_ALIASES: Record<string, string[]> = {};
