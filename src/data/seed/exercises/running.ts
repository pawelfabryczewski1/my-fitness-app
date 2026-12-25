import { e, type ExerciseSeed } from './build';

/** Walking and running at a fixed speed (km/h), and Free Run, where you enter the distance (seed v31, D158). Original text. */
export const RUNNING: ExerciseSeed[] = [
  { ...e('Easy Walk', 'walk;walking;5 km/h;12:00 min/km;recovery walk;treadmill walk', 'fullBody|cardio running warmup cooldown', 'calves glutes|quads hamstrings hipFlexors', 'bodyweight', 'b', 't600', 0,
    'Walk outdoors, or set the treadmill to 5 km/h;Land on the heel and roll over the whole foot;Push off gently with the back foot;Let your arms swing loosely from the shoulders',
    'Stand tall, eyes ahead;One foot always down;Loose shoulders',
    'Looking down at the phone;Overlong steps'), speedKmh: 5 },
  { ...e('Light Jog', 'easy jog;jogging;slow run;7.5 km/h;7,5 km/h;8:00 min/km;treadmill jog', 'fullBody|cardio running warmup', 'calves quads|glutes hamstrings', 'bodyweight', 'b', 't600', 0,
    'Walk for two minutes, then start to jog;Take short, light steps under your body;Keep the elbows bent and the hands relaxed;Slow down when you can no longer talk',
    'Short, light steps;Quiet feet;Relaxed hands',
    'Starting too fast;Bouncing up and down'), speedKmh: 7.5 },
  { ...e('Steady Run', 'endurance run;base run;10 km/h;6:00 min/km;moderate run;treadmill steady run', 'fullBody|cardio running', 'quads calves|glutes hamstrings hipFlexors', 'bodyweight', 'i', 't600', 0,
    'Jog easily for five minutes first;Settle into one even pace;Land under your hips, not far in front;Swing the arms forwards and back, not across',
    'Even pace;Run tall;Land under your hips',
    'Speeding up and slowing down;Landing far in front of the body'), speedKmh: 10 },
  { ...e('Tempo Run', 'threshold run;12.5 km/h;12,5 km/h;4:48 min/km;hard run;treadmill tempo run', 'fullBody|cardio running', 'quads hamstrings|glutes calves hipFlexors', 'bodyweight', 'i', 't300', 0,
    'Warm up with ten minutes of easy running;Build up to the pace over a minute;Lean slightly forward from the ankles;Hold the pace, then jog easily to recover',
    'Hard but controlled;Lean from the ankles;Drive the elbows back',
    'Turning it into a race;Bending forward at the waist'), speedKmh: 12.5 },
  { ...e('Fast Run', 'interval run;15 km/h;4:00 min/km;fast interval;treadmill fast run', 'fullBody|cardio running', 'quads hamstrings glutes|calves hipFlexors', 'bodyweight', 'a', 't180', 0,
    'Warm up for ten minutes and add short build-ups;Speed up smoothly over about 50 metres;Lift the knees and drive the arms;Walk or jog until your breathing settles',
    'Drive the knees forward;Strong arms;Relaxed face',
    'Going flat out from the first step;Tense shoulders and fists'), speedKmh: 15 },
  { ...e('Speed Run', 'near sprint;17.5 km/h;17,5 km/h;3:26 min/km;high speed run;treadmill speed run', 'fullBody|cardio running', 'hamstrings glutes calves|quads hipFlexors', 'bodyweight', 'a', 't60', 0,
    'Warm up for ten minutes and add three build-ups;Speed up smoothly until you reach the pace;Push the ground back with a long, strong leg;Slow down over 20 metres, then walk to recover',
    'Front knee high;Push the ground back;Arms hip to chin',
    'No warm-up before running fast;Stopping suddenly'), speedKmh: 17.5 },
  { ...e('Free Run', 'run;running;outdoor run;distance run;long run;run with stopwatch;average pace', 'fullBody|cardio running', 'quads calves|glutes hamstrings hipFlexors', 'bodyweight', 'b', 't1200', 0,
    'Tap Start Free Run and set off easily;Run at whatever pace feels right today;Pause the stopwatch at traffic lights or breaks;Tap Finish and enter the distance you ran',
    'Your own pace;Run tall;Light, quick steps',
    'Starting too fast;Forgetting to pause at breaks'), logsDistance: true },
];

/** Slow and steady work, so not HIIT although it is cardio. */
export const NOT_HIIT = ['easy-walk', 'light-jog', 'steady-run', 'tempo-run', 'free-run'].map((x) => `ex_${x}`);
