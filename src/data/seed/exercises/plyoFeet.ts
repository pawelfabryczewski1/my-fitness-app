import { e, type ExerciseSeed } from './build';

/** Plyometric, fast feet and agility ladder lists (seed v20): new exercises. Original text. */
const LAND = 'Land softly on the balls of the feet;Knees track over the toes;Reset if form breaks';
const PM = 'Landing stiff-legged;Knees caving on landing;Doing too many when tired';
const FF = 'Stay on the balls of the feet;Small, quick steps;Arms pump with the feet';
const FM = 'Flat-footed steps;Steps too big and slow;Standing too upright';
const LD = 'Stay on the balls of the feet;Eyes up, not on the ladder;Quality first, then speed';
const LM = 'Stepping on the rungs;Looking down the whole time;Going faster than you can stay clean';
const P = (name: string, alias: string, region: string, muscle: string, eq: string, diff: 'b' | 'i' | 'a', mode: string, uni: 0 | 1, steps: string) =>
  e(name, alias, `${region}|plyometric jumps`, muscle, eq, diff, mode, uni, steps, LAND, PM);
const F = (name: string, alias: string, diff: 'b' | 'i' | 'a', steps: string, muscle = 'calves quads|hipFlexors glutes') =>
  e(name, alias, 'fullBody calves|cardio fastFeet', muscle, 'bodyweight', diff, 't20', 0, steps, FF, FM);
const L = (name: string, alias: string, diff: 'b' | 'i' | 'a', uni: 0 | 1, steps: string, muscle = 'calves quads|hipFlexors glutes') =>
  e(name, alias, 'fullBody calves|cardio ladder', muscle, 'agilityLadder', diff, 't30', uni, steps, LD, LM);

export const PLYO_FEET: ExerciseSeed[] = [
  // A. Plyometrics
  P('Depth Jump', 'depth jumps;rebound jump', 'quads glutes', 'quads glutes|calves', 'box', 'a', 'r6', 0, 'Stand on a low box;Step (do not jump) off and land on both feet;Rebound straight up as high and fast as you can, then step back onto the box'),
  P('Drop Jump', 'drop jumps;drop landing', 'quads glutes', 'quads glutes|calves', 'box', 'i', 'r6', 0, 'Stand on a low box;Step off and land on both feet;Stick the landing in a quarter squat and hold for a second'),
  P('Alternating Single-leg Hops', 'alternating single-leg hops;alternate leg hops', 'calves quads', 'calves quads|glutes', 'bodyweight', 'i', 't30', 0, 'Hop forward on one leg;Land and hop off the other leg;Keep alternating with short, springy hops'),
  P('Hurdle Jumps', 'hurdle jump;mini hurdle jumps', 'quads glutes', 'quads glutes|calves hipFlexors', 'bodyweight', 'i', 'r8', 0, 'Set a low hurdle, cone or rolled towel in front of you;Jump over it with both feet, knees up;Land softly, turn and repeat (or use a row of hurdles)'),
  P('Consecutive Broad Jumps', 'continuous broad jumps;repeated broad jumps', 'quads glutes', 'quads glutes|hamstrings calves', 'bodyweight', 'a', 'r5', 0, 'Swing the arms and jump forward as far as you can;Land softly and immediately jump again;Do the set in a row, then walk back'),
  P('Single-leg Box Jump', 'single leg box jumps', 'quads glutes', 'quads glutes|calves', 'box', 'a', 'r5', 1, 'Stand on one leg in front of a low box;Jump onto the box, landing on the same leg;Step down, finish the set, then switch legs'),
  P('Lateral Box Jump', 'lateral box jumps;side box jump', 'quads glutes', 'quads glutes|abductors calves', 'box', 'a', 'r8', 0, 'Stand side-on to a low box;Jump sideways onto it, landing softly on both feet;Step down and alternate sides'),
  P('Box Jump Over', 'box jump overs;box jump-over', 'quads glutes', 'quads glutes|calves', 'box', 'a', 'r8', 0, 'Stand facing a low box;Jump onto it (or straight over it);Jump or step down the other side, turn and repeat'),
  P('Step-off to Vertical Jump', 'step off to vertical jump;depth jump to vertical', 'quads glutes', 'quads glutes|calves', 'box', 'a', 'r6', 0, 'Stand on a low box;Step off and land on both feet;Immediately jump straight up as high as you can, arms driving up'),
  P('Standing Triple Jump', 'standing triple jumps;hop step jump', 'quads glutes', 'quads glutes|calves hamstrings', 'bodyweight', 'a', 'r4', 0, 'From standing, hop forward on one leg;Step onto the other leg;Jump and land on both feet, then walk back'),
  P('Single-leg Broad Jump', 'single leg broad jumps', 'quads glutes', 'quads glutes|hamstrings calves', 'bodyweight', 'a', 'r5', 1, 'Stand on one leg;Swing the arms and jump forward, landing on the same leg;Stick the landing, then repeat; switch legs after the set'),
  P('Alternating Bounds', 'bounding;alternating bounds', 'quads glutes', 'glutes quads|calves hamstrings', 'bodyweight', 'a', 't20', 0, 'Run forward with long, springy strides;Push off hard from each foot and drive the opposite knee up;Spend as much time in the air as you can'),
  P('Lateral Pogo Jumps', 'side to side pogos', 'calves', 'calves|quads', 'bodyweight', 'i', 't20', 0, 'Stand tall with stiff ankles;Bounce quickly side to side off the balls of the feet;Keep ground contact very short'),
  P('Forward Pogo Jumps', 'forward pogos', 'calves', 'calves|quads', 'bodyweight', 'i', 't20', 0, 'Stand tall with stiff ankles;Bounce forward a little with each jump;Quick, springy contacts'),
  P('Backward Pogo Jumps', 'backward pogos', 'calves', 'calves|quads', 'bodyweight', 'i', 't20', 0, 'Stand tall with stiff ankles;Bounce backward a little with each jump;Look behind first, quick springy contacts'),
  P('Split-stance Pogo Jumps', 'split stance pogos;split pogos', 'calves', 'calves|quads glutes', 'bodyweight', 'i', 't20', 0, 'Stand in a short split stance;Bounce quickly on the balls of both feet;Switch the front foot halfway'),
  e('Jump Rope Sprint', 'jump rope sprints;speed skipping', 'fullBody calves|cardio plyometric', 'calves|quads frontDelts', 'jumpRope', 'i', 't20', 0, 'Turn the rope fast from the wrists;Run through it as fast as you can, alternating feet;Keep it smooth for the whole interval', FF, FM),
  e('Double-under Jump Rope', 'double unders;double-under', 'fullBody calves|cardio plyometric', 'calves|quads forearms', 'jumpRope', 'a', 't30', 0, 'Jump a little higher than normal;Spin the rope twice under the feet in each jump;Land softly and keep the rhythm', 'Fast wrists, not arms;Jump straight up;Stay tall', 'Piking or tucking the legs;Big arm circles;Landing heavy'),
  e('Explosive Knee Push-up', 'explosive knee push-ups;plyo knee push-up', 'chest triceps|plyometric pushups', 'chest triceps|frontDelts', 'bodyweight', 'i', 'r8', 0, 'Get into a push-up on your knees;Lower, then push up hard so the hands leave the floor;Land with soft elbows and go again', 'Body straight from knees to head;Soft landing;Push the floor away', 'Sagging hips;Landing with locked arms;Rushing'),
  e('Medicine Ball Scoop Toss', 'med ball scoop toss;scoop throw', 'fullBody|plyometric', 'glutes hamstrings|frontDelts abs', 'medball', 'i', 'r6', 0, 'Hold a medicine ball low between the legs in a quarter squat;Explode up and throw it forward and up with straight arms;Fetch the ball and repeat (outdoors or against a sturdy wall)', 'Power from the hips;Straight arms;Clear space', 'Throwing with the arms only;Rounding the back;Ball too heavy'),
  P('Reactive Hurdle Hops', 'reactive hurdle hops;continuous hurdle hops', 'calves quads', 'calves quads|glutes', 'bodyweight', 'a', 'r6', 0, 'Set a row of low hurdles or cones;Hop over them one after another;Keep ground contact as short as possible'),
  P('Depth Jump to Broad Jump', 'depth to broad jump', 'quads glutes', 'quads glutes|hamstrings calves', 'box', 'a', 'r5', 0, 'Stand on a low box;Step off and land on both feet;Immediately jump forward as far as you can and stick the landing'),
  P('Single-leg Lateral Bounds', 'single leg lateral bounds;lateral single-leg hop', 'glutes quads', 'glutes abductors|quads calves', 'bodyweight', 'a', 'r6', 1, 'Stand on one leg;Bound sideways and land on the same leg;Stick it, bound back; switch legs after the set'),
  P('Reactive Box Jumps', 'reactive box jumps;rebound box jumps', 'quads glutes', 'quads glutes|calves', 'box', 'a', 'r8', 0, 'Stand facing a low box;Jump onto it, step down and rebound straight back onto it;Keep the contact at the bottom short'),
  // B. Fast feet
  F('High-knee Fast Feet', 'high knee fast feet', 'i', 'Run on the spot with very quick, short steps;Lift the knees to hip height;Keep the pace high'),
  F('Low-knee Fast Feet', 'low knee fast feet', 'b', 'Stand in a quarter squat;Patter the feet as fast as possible, barely lifting them;Stay low the whole time'),
  F('Quick Forward Steps', 'quick forward steps', 'b', 'Stand in an athletic stance;Step quickly forward a few small steps;Walk back and repeat at speed'),
  F('Quick Backward Steps', 'quick backward steps;backpedal', 'b', 'Stand in an athletic stance;Backpedal with quick, small steps;Stay low and look forward'),
  F('Lateral Fast Feet', 'lateral fast feet;side fast feet', 'i', 'Stand in a quarter squat;Move sideways with quick, tiny steps;Change direction every few seconds'),
  F('Side-to-side Line Hops', 'side to side line hops;lateral line hops', 'i', 'Stand beside a line, feet together;Hop sideways over it and back as fast as you can;Keep the hops low'),
  F('Quick Scissor Steps', 'quick scissor steps;scissor feet', 'i', 'Stand in a short split stance;Switch the feet front and back as fast as possible;Stay light and low'),
  F('Boxer Shuffle', 'boxer shuffle;boxing bounce', 'b', 'Stand with feet staggered, hands up;Bounce lightly and shuffle forward, back and around;Keep the feet light and the guard up'),
  F('Quick Feet with Direction Changes', 'quick feet direction changes', 'i', 'Do fast feet on the spot;Every couple of seconds turn 90 degrees and keep going;Change direction both ways'),
  F('Lateral Shuffle Taps', 'lateral shuffle taps;shuffle and touch', 'i', 'Shuffle two or three steps to one side;Touch the floor with the outside hand;Shuffle back and touch on the other side'),
  F('Quick Crossover Steps', 'quick crossover steps', 'i', 'Stand side-on;Cross the trail foot quickly in front, then behind (like a fast carioca);Change direction every few steps'),
  F('Two-step Shuffle', 'two step shuffle', 'b', 'Shuffle two quick steps to one side;Stop in a low athletic stance;Shuffle two steps back'),
  F('Three-step Shuffle', 'three step shuffle', 'b', 'Shuffle three quick steps to one side;Plant the outside foot and stop low;Shuffle three steps back'),
  F('Quick Feet to Sprint', 'fast feet to sprint', 'i', 'Do fast feet on the spot for a few seconds;On your own signal, sprint forward 5–10 metres;Walk back and repeat'),
  F('Reactive Fast Feet', 'reactive fast feet', 'i', 'Do fast feet on the spot;On a cue (a clap, a call or the app beep) sprint, shuffle or turn;Return to fast feet and wait for the next cue'),
  F('Partner Mirror Footwork', 'mirror drill;partner mirror', 'i', 'Face a partner in an athletic stance (or follow a footwork video);The leader moves forward, back and sideways;Mirror every move as fast as you can, then swap roles'),
  F('Quick Feet Around Cones', 'cone fast feet;quick feet around cones', 'i', 'Place a few cones or markers in a small square;Move around them with quick, small steps;Change direction at each cone'),
  F('5-second Max-speed Footwork', '5-second maximum-speed footwork;5 second fast feet', 'i', 'Get ready in a low athletic stance;Patter the feet as fast as humanly possible for 5 seconds;Rest, then repeat'),
  // C. Agility ladder
  L('Ladder Single-step Run', 'single-step run;one step per box', 'b', 0, 'Run through the ladder;Put one foot in each box;Drive the knees and pump the arms'),
  L('Ladder Two Feet in Each Box', 'two feet in each box;two in', 'b', 0, 'Run forward through the ladder;Put both feet in every box, one after the other;Stay light and quick'),
  L('Ladder One Foot in Each Box', 'one foot in each box', 'b', 0, 'Run forward through the ladder;Step one foot into each box, alternating feet;Keep a steady rhythm'),
  L('Ladder In-In-Out-Out', 'in-in-out-out;in in out out', 'i', 0, 'Stand at the bottom of the ladder;Step both feet into the box one at a time, then both out to the sides;Move up one box and repeat'),
  L('Ladder Lateral Two-foot Run', 'lateral two-foot run', 'i', 0, 'Stand side-on to the ladder;Move sideways putting both feet in each box;Go to the end and come back leading with the other foot'),
  L('Ladder Lateral Single-step Run', 'lateral single-step run', 'b', 0, 'Stand side-on to the ladder;Move sideways with one step per box;Come back the other way'),
  L('Icky Shuffle', 'icky shuffle;ickey shuffle', 'i', 0, 'Stand beside the ladder;Step in with the near foot, then the other, then step out to the far side;Move up one box each time, zigzagging up the ladder'),
  L('Ali Shuffle', 'ali shuffle', 'i', 0, 'Stand side-on to the ladder in a split stance with one foot in a box;Quickly switch feet front and back;Move up one box each switch'),
  L('Ladder In-and-out Hops', 'in-and-out hops', 'i', 0, 'Stand at the bottom of the ladder with feet together;Jump in with both feet, then out wide;Move up one box each time'),
  L('Ladder Lateral In-and-out', 'lateral in-and-out', 'i', 0, 'Stand side-on to the ladder;Step into the box with both feet, then out forward with both;Move sideways one box each time'),
  L('Ladder Forward Two-in Two-out', 'forward two-in, two-out', 'i', 0, 'Face the ladder;Step both feet into the box, then both out the far side of the next rung;Repeat up the ladder'),
  L('Ladder Backward Two-in Two-out', 'backward two-in, two-out', 'a', 0, 'Face away from the ladder;Step both feet back into the box, then both out;Move backward up the ladder'),
  L('Ladder Hopscotch', 'hopscotch', 'i', 0, 'Start with feet apart outside the first box;Jump in landing on one foot, then out landing on both;Alternate the landing foot up the ladder'),
  L('Ladder Single-leg Hops', 'ladder single leg hops', 'a', 1, 'Stand on one leg at the bottom of the ladder;Hop into each box on that leg;Walk back and switch legs'),
  L('Ladder Double-leg Hops', 'double-leg hops;two-foot hops', 'b', 0, 'Stand at the bottom with feet together;Hop into each box with both feet;Quick, low hops'),
  L('Ladder Lateral Single-leg Hops', 'lateral single-leg hops', 'a', 1, 'Stand side-on on one leg;Hop sideways into each box on that leg;Come back on the other leg'),
  L('Carioca Ladder Run', 'carioca ladder;ladder carioca', 'i', 0, 'Stand side-on to the ladder;Move sideways crossing the trail foot in front, then behind, through the boxes;Turn the hips, not just the feet'),
  L('Ladder Crossover Step Run', 'crossover step run', 'i', 0, 'Stand side-on to the ladder;Cross the outside foot over into the next box, then bring the other foot in;Keep crossing up the ladder'),
  L('Lateral Shuffle Through Ladder', 'ladder lateral shuffle', 'b', 0, 'Stand side-on to the ladder in a low stance;Shuffle sideways stepping into each box without crossing the feet;Come back the other way'),
  L('Ladder Zigzag Hops', 'zigzag hops', 'i', 0, 'Stand at one side of the ladder with feet together;Hop diagonally into a box, then diagonally out the other side;Zigzag up the ladder'),
  L('Ladder In-In-Out Lateral Shuffle', 'in-in-out lateral shuffle', 'i', 0, 'Stand facing the side of the ladder;Step in, in, then out behind;Move sideways one box at a time'),
  L('Ladder Slalom Hops', 'slalom hops', 'i', 0, 'Stand beside the ladder with feet together;Hop side to side over the ladder edge while moving forward;Like skiing down the ladder'),
  L('Ladder Forward-backward Shuffle', 'forward-backward shuffle', 'i', 0, 'Face the ladder side-on;Step forward into a box and back out;Move sideways along the ladder'),
  L('Sprint Through Ladder', 'ladder sprint', 'b', 0, 'Start a step behind the ladder;Sprint through, one foot per box, as fast as you can;Walk back and repeat'),
  L('Ladder Run with 90-degree Turn', 'ladder run with 90-degree turn', 'i', 0, 'Run through the ladder one step per box;At the end, plant and turn 90 degrees;Sprint a few metres in the new direction'),
];

export const PLYO_FEET_IDS: Record<string, string[]> = {
  plyometric: ['ex_jump-squat', 'ex_tuck-jump', 'ex_broad-jump', 'ex_vertical-jump', 'ex_box-jump', 'ex_pogo-jumps', 'ex_single-leg-hop', 'ex_lateral-jump', 'ex_skater-jumps', 'ex_split-squat-jump', 'ex_scissor-jump', 'ex_frog-jump', 'ex_star-jump', 'ex_180-jump', 'ex_360-jump', 'ex_plyo-push-up', 'ex_clap-push-up', 'ex_medicine-ball-chest-pass', 'ex_medicine-ball-slam', 'ex_medicine-ball-rotational-throw', 'ex_burpee', 'ex_jumping-squat-jack'],
  fastFeet: ['ex_fast-feet', 'ex_jumping-toe-taps', 'ex_in-and-out-feet', 'ex_front-back-line-hops', 'ex_sprint-intervals', 'ex_butt-kicks'],
};

export const PLYO_FEET_ALIASES: Record<string, string[]> = {
  'ex_jump-squat': ['squat jumps'],
  'ex_tuck-jump': ['tuck jumps', 'reactive tuck jumps'],
  'ex_broad-jump': ['broad jumps'],
  'ex_vertical-jump': ['vertical jumps', 'repeated vertical jumps'],
  'ex_box-jump': ['box jumps'],
  'ex_skater-jumps': ['speed skater bounds'],
  'ex_split-squat-jump': ['split squat jumps'],
  'ex_scissor-jump': ['scissor jumps'],
  'ex_180-jump': ['180-degree jumps'],
  'ex_360-jump': ['360-degree jumps'],
  'ex_plyo-push-up': ['plyometric push-ups'],
  'ex_clap-push-up': ['clap push-ups'],
  'ex_medicine-ball-slam': ['medicine ball overhead slam'],
  'ex_burpee': ['explosive burpees'],
  'ex_jumping-squat-jack': ['jumping jack squats'],
  'ex_fast-feet': ['fast feet in place'],
  'ex_jumping-toe-taps': ['alternating toe taps'],
  'ex_in-and-out-feet': ['in-and-out footwork'],
  'ex_front-back-line-hops': ['forward-backward line hops'],
  'ex_sprint-intervals': ['sprint on the spot'],
  'ex_butt-kicks': ['quick heel flicks', 'butt-kick runs'],
};
