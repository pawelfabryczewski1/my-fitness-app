import { e, type ExerciseSeed } from './build';

/** Moves the Daily & Game Day workouts need and the library did not have (seed v30, D149). Original text. */
export const DAILY_MOVES: ExerciseSeed[] = [
  e('Belly Breathing', 'diaphragmatic breathing;deep breathing;breathing exercise;relaxation breathing', 'core|mobility cooldown', 'abs|obliques', 'bodyweight', 'b', 't120', 0,
    'Lie on your back, knees bent, feet flat;Put one hand on your chest, one on your belly;Breathe in through your nose so the belly hand rises;Breathe out slowly and let the belly sink',
    'Belly rises, chest stays quiet;Long breath out;Relax your jaw',
    'Breathing high into the chest;Forcing very big breaths'),
  e('Legs Up the Wall', 'legs-up-the-wall pose;viparita karani;legs on the wall;wall leg rest', 'hamstrings calves|mobility cooldown stretches', 'hamstrings|calves', 'bodyweight', 'b', 't180', 0,
    'Sit sideways next to a wall;Turn onto your back and swing your legs up;Move your hips as close as feels comfortable;Rest your arms by your sides and relax',
    'Legs heavy against the wall;Lower back relaxed;Breathe slowly',
    'Hips too close, so the back lifts;Locking the knees hard'),
  e('Build-up Run', 'strides;acceleration run;build up sprint;progressive sprint;accelerations', 'fullBody quads|cardio warmup', 'quads hamstrings|glutes calves hipFlexors', 'bodyweight', 'i', 't20', 0,
    'Start with an easy jog, about 30 metres free;Speed up a little with every few steps;Reach about 90 percent of your top speed;Slow down gradually and walk back',
    'Smooth, not sudden;Tall chest, relaxed shoulders;Quick arms',
    'Sprinting from the first step;Stopping suddenly'),
  e('Low Ball Scoop', 'goalkeeper scoop;ground ball pick-up;low save scoop;gk ground ball', 'quads glutes|warmup cardio', 'quads glutes|adductors hamstrings', 'ball', 'b', 't30', 0,
    'Roll the ball ahead or against a wall;Step behind it and drop one knee inward;Scoop with both palms up, little fingers together;Hug the ball to your chest and stand',
    'Body behind the ball;Close the gap;Hug it tight',
    'Bending only the back;Leaving a gap between the legs'),
  e('High Ball Catch', 'goalkeeper high catch;cross catch;overhead catch;gk high ball', 'calves quads shoulders|warmup cardio', 'calves quads frontDelts|glutes sideDelts abs', 'ball', 'i', 't30', 0,
    'Throw the ball straight up, above your head;Bend your knees and swing your arms up;Jump off one leg, other knee up;Catch it high, land softly, hug the ball',
    'Catch at the highest point;Thumbs close together;Soft landing',
    'Waiting until the ball drops;Landing on stiff legs'),
  e('Kneeling Side Dive', 'kneeling dive;goalkeeper side fall;knee dive;gk collapse dive', 'core|warmup mobility', 'obliques lats|glutes frontDelts', 'ball', 'i', 't40', 1,
    'Kneel tall, ball about an arm length beside you;Reach both hands towards the ball;Roll down over thigh, hip and shoulder;Hold the ball, then push back up',
    'Hands lead;Land on your side;Ball in front of you',
    'Landing on the elbow;Rolling onto the stomach'),
];
