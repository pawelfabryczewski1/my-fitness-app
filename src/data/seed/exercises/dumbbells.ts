import { e, type ExerciseSeed } from './build';

/** Dumbbell list (seed v14): new exercises. Original text. */
const DM = 'Rounding the back;Swinging the weight with momentum;Dumbbells too heavy for clean form';

export const DUMBBELLS: ExerciseSeed[] = [
  e('Dumbbell Deadlift', 'db deadlift', 'hamstrings glutes back|strength dumbbells', 'glutes hamstrings|lowerBack forearms traps', 'dumbbell', 'i', 'r10', 0,
    'Stand with dumbbells in front of the thighs;Hinge at the hips and bend the knees to lower them to the floor;Drive through the feet to stand tall', 'Flat back;Dumbbells close to the legs;Squeeze the glutes at the top', DM),
  e('Dumbbell Lunge', 'db lunge;dumbbell alternating lunge', 'quads glutes|strength lunges dumbbells', 'quads glutes|hamstrings adductors', 'dumbbell', 'i', 'r12', 0,
    'Stand with dumbbells at your sides;Step forward (or back) into a lunge until both knees are bent about 90 degrees;Push back to the start and alternate legs', 'Torso upright;Front knee over the ankle;Back knee just above the floor', DM),
  e('Dumbbell Row', 'bent-over dumbbell row;db bent-over row;two-arm dumbbell row', 'back biceps|strength dumbbells', 'lats upperBack|biceps rearDelts', 'dumbbell', 'i', 'r12', 0,
    'Hold a dumbbell in each hand and hinge forward with a flat back;Row both dumbbells to your lower ribs;Lower under control', 'Flat back;Elbows close to the body;Squeeze the shoulder blades', DM),
  e('Dumbbell Russian Twist', 'db russian twist;weighted russian twist', 'core|strength abs dumbbells', 'obliques|abs hipFlexors', 'dumbbell', 'i', 't40', 0,
    'Sit leaning back slightly, holding one dumbbell at your chest;Rotate the torso to tap the dumbbell beside one hip;Rotate to the other side', 'Rotate from the ribs, not just the arms;Chest up;Feet down if needed for balance', 'Rounding the back;Only moving the arms;Holding the breath'),
  e('Dumbbell Side Bend', 'db side bend;oblique side bend', 'core|strength abs dumbbells', 'obliques|abs', 'dumbbell', 'b', 'r15', 1,
    'Stand tall with a dumbbell in one hand at your side;Bend sideways towards the dumbbell;Return to upright using the other side, then switch hands', 'Bend straight sideways, not forward;Slow and controlled;Hips stay still', 'Leaning forward or back;Going too fast;Too heavy'),
  e('Dumbbell Woodchopper', 'db woodchop;dumbbell wood chop', 'core|strength abs dumbbells', 'obliques|abs frontDelts glutes', 'dumbbell', 'i', 'r10', 1,
    'Hold one dumbbell with both hands above one shoulder;Chop it down diagonally across the body to the opposite hip, pivoting the feet;Return under control, then switch sides', 'Rotate through the hips and torso;Arms stay long;Control the way back', 'Only using the arms;Rounding the back at the bottom;Letting the weight pull you'),
  e('Dumbbell Clean', 'db clean;dumbbell power clean', 'fullBody|strength plyometric dumbbells', 'glutes hamstrings traps|quads frontDelts forearms', 'dumbbell', 'a', 'r8', 0,
    'Start with dumbbells hanging at the knees, hips back;Jump the hips forward and shrug to pull the dumbbells up;Drop under and catch them on the shoulders, then lower', 'Power comes from the hips;Dumbbells stay close;Soft knees on the catch', DM),
  e('Dumbbell Snatch', 'db snatch;single-arm dumbbell snatch', 'fullBody|strength plyometric dumbbells', 'glutes hamstrings frontDelts|traps quads abs', 'dumbbell', 'a', 'r8', 1,
    'Hold one dumbbell between the feet, hips back;Drive the hips forward and pull the dumbbell up close to the body;Punch it overhead to a locked arm in one move, then lower and switch hands', 'Hips drive the weight;Keep it close;Lock out overhead', DM),
  e('Dumbbell Push Press', 'db push press', 'shoulders fullBody|strength dumbbells', 'frontDelts triceps|quads glutes sideDelts', 'dumbbell', 'a', 'r10', 0,
    'Hold dumbbells at the shoulders;Dip the knees slightly, then drive up and press the dumbbells overhead;Lower to the shoulders under control', 'Short, quick dip;Use the legs to start the press;Ribs down at the top', 'Dipping too deep;Leaning back;Pressing without leg drive'),
];

export const DUMBBELL_IDS = ['ex_dumbbell-goblet-squat', 'ex_step-up', 'ex_dumbbell-romanian-deadlift', 'ex_standing-calf-raise', 'ex_dumbbell-thruster', 'ex_dumbbell-shoulder-press', 'ex_lateral-raise', 'ex_front-raise', 'ex_rear-delt-fly', 'ex_upright-row', 'ex_dumbbell-bench-press', 'ex_dumbbell-fly', 'ex_renegade-row', 'ex_dumbbell-curl', 'ex_hammer-curl', 'ex_concentration-curl', 'ex_dumbbell-kickback', 'ex_overhead-dumbbell-triceps-extension', 'ex_dumbbell-skull-crusher', 'ex_weighted-sit-up', 'ex_farmer-carry'];
export const DUMBBELL_ALIASES: Record<string, string[]> = {
  'ex_step-up': ['dumbbell step-up'],
  'ex_standing-calf-raise': ['dumbbell calf raise'],
  'ex_lateral-raise': ['dumbbell lateral raise'],
  'ex_front-raise': ['dumbbell front raise'],
  'ex_rear-delt-fly': ['dumbbell rear delt fly'],
  'ex_upright-row': ['dumbbell upright row'],
  'ex_dumbbell-bench-press': ['dumbbell chest press'],
  'ex_dumbbell-fly': ['dumbbell chest fly'],
  'ex_renegade-row': ['dumbbell renegade row'],
  'ex_dumbbell-curl': ['dumbbell biceps curl'],
  'ex_hammer-curl': ['dumbbell hammer curl'],
  'ex_concentration-curl': ['dumbbell concentration curl'],
  'ex_dumbbell-kickback': ['dumbbell triceps kickback'],
  'ex_overhead-dumbbell-triceps-extension': ['dumbbell overhead extension'],
  'ex_weighted-sit-up': ['dumbbell sit-up'],
  'ex_farmer-carry': ['dumbbell farmer\'s walk', 'dumbbell farmers walk', 'farmer\'s walk'],
};
