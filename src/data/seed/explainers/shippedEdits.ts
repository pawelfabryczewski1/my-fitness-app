import type { ExplainerEdit } from '../../../domain/types';

/**
 * Admin edits that are now part of the built-in library for everyone.
 * To publish edits: Settings → Admin → Export explainer edits, then paste the
 * file's "edits" array here (or run `npm run explainers:ship -- <file>`).
 * An admin edit on the phone still wins over these when it is newer.
 */
export const SHIPPED_EDITS: ExplainerEdit[] = [
  {
    "id": "ex_180-jump",
    "explainer": {
      "summary": "A jump that turns halfway round in the air, building power, balance and body control.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Squat a little and swing your arms.",
        "Jump and turn halfway round in the air.",
        "Land softly facing the other way, then jump back."
      ],
      "cues": [
        "Turn with the shoulders",
        "Land soft",
        "Stick the landing"
      ],
      "mistakes": [
        {
          "mistake": "Landing off balance",
          "fix": "Land in a quarter squat and hold for a second."
        },
        {
          "mistake": "Knees twist on landing",
          "fix": "Finish the turn in the air."
        },
        {
          "mistake": "Always turning one way",
          "fix": "Alternate the turning direction."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_vertical-jump",
      "progressionId": "ex_360-jump",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Small squat, arms back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, turning halfway",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft facing back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_90-90-hamstring-flush",
    "explainer": {
      "summary": "Straightening and bending the knee with the hip held at 90°, warming up the hamstring.",
      "steps": [
        "Lie on your back and hold one thigh, hip and knee at 90°.",
        "Straighten the knee toward the ceiling as far as it goes.",
        "Bend it again.",
        "Keep flushing, then switch legs."
      ],
      "cues": [
        "Thigh stays still",
        "Slow and smooth",
        "Flex the foot"
      ],
      "mistakes": [
        {
          "mistake": "Thigh moves toward you",
          "fix": "Hold the thigh still at 90°."
        },
        {
          "mistake": "Kicking the leg up",
          "fix": "Straighten slowly."
        },
        {
          "mistake": "Lifting the head",
          "fix": "Keep your head on the floor."
        }
      ],
      "breathing": "Exhale as you straighten the knee.",
      "progressionId": "ex_reclined-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, thigh held at 90°",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee straightens up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Knee bends again",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_90-90-hip-switch",
    "explainer": {
      "summary": "A seated switch of both bent knees from side to side that improves hip rotation.",
      "steps": [
        "Sit with both knees bent to 90°, one leg in front, one to the side.",
        "Place your hands behind you or sit tall without them.",
        "Lift both knees and rotate them to the other side.",
        "Keep switching slowly, chest tall."
      ],
      "cues": [
        "Chest tall",
        "Move slowly",
        "Knees stay at 90°"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Use your hands behind you for support."
        },
        {
          "mistake": "Swinging the legs over",
          "fix": "Lift and turn the knees with control."
        },
        {
          "mistake": "Feet move closer to the hips",
          "fix": "Keep both knees at 90°."
        }
      ],
      "breathing": "Exhale as you switch sides.",
      "progressionId": "ex_shin-box-get-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "90/90 seat, chest tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees lift and rotate",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land in 90/90, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_90-90-pnf-rotation",
    "explainer": {
      "summary": "A 90/90 lean using press-and-relax PNF to deepen hip rotation.",
      "steps": [
        "Sit in 90/90 and lean over your front shin.",
        "Press the front knee and ankle into the floor for 5 seconds.",
        "Relax and lean a little further.",
        "Repeat 2–3 times, then switch sides."
      ],
      "cues": [
        "Press, then relax",
        "Chest over shin",
        "Back flat"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back to go deeper",
          "fix": "Lean from your hips."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_90-90-hip-switch",
      "progressionId": "ex_partner-supine-90-90-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "90/90, lean over shin",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press knee and ankle down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax and lean further",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_ab-rollout",
    "explainer": {
      "summary": "A kneeling roll-out with an ab wheel that strengthens abs against a lengthening body.",
      "steps": [
        "Kneel and hold the ab wheel under your shoulders.",
        "Brace your core and tuck your tailbone slightly.",
        "Roll forward as far as your lower back stays flat.",
        "Pull back to the start using your abs."
      ],
      "cues": [
        "Brace your core",
        "Back stays flat",
        "Short range first"
      ],
      "mistakes": [
        {
          "mistake": "Lower back sags",
          "fix": "Roll out less far."
        },
        {
          "mistake": "Pulling back with the hips first",
          "fix": "Lead with your abs and keep one line."
        },
        {
          "mistake": "Arms bend",
          "fix": "Keep your arms straight."
        }
      ],
      "breathing": "Inhale as you roll out, exhale as you pull back.",
      "tempo": "3-0-2",
      "safetyNote": "Stop if your lower back aches; shorten the range.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, wheel under shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rolled out, back flat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull back to start",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_active-standing-straddle-reach",
    "explainer": {
      "summary": "A wide-stance hinge reaching between your feet without support, building active flexibility.",
      "steps": [
        "Stand in a wide straddle, toes forward.",
        "Hinge forward and reach your hands between your feet.",
        "Hold the lowest point you control, without touching down.",
        "Reach to each foot in turn."
      ],
      "cues": [
        "No support",
        "Hinge from hips",
        "Toes forward"
      ],
      "mistakes": [
        {
          "mistake": "Resting hands on the floor",
          "fix": "Hover them at your lowest controlled point."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hinge from your hips."
        },
        {
          "mistake": "Standing up fast",
          "fix": "Rise slowly."
        }
      ],
      "breathing": "Breathe steadily; exhale as you reach.",
      "regressionId": "ex_standing-wide-leg-fold",
      "progressionId": "ex_standing-partner-pnf-straddle",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, standing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge, reach between feet",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reach to each foot",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_active-straddle-leg-lift",
    "explainer": {
      "summary": "Lifting one leg at a time in a seated straddle, building active strength for a wider straddle.",
      "steps": [
        "Sit in your widest straddle, hands on the floor in front.",
        "Lift one leg a few centimetres.",
        "Lower it and lift the other.",
        "Keep your knees straight and toes up."
      ],
      "cues": [
        "Knees straight",
        "Toes up",
        "Sit tall"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back to lift",
          "fix": "Sit tall and lift lower."
        },
        {
          "mistake": "Knees bend",
          "fix": "Keep the legs straight, even if they barely lift."
        },
        {
          "mistake": "Toes roll forward",
          "fix": "Keep your toes pointing up."
        }
      ],
      "breathing": "Exhale as you lift.",
      "progressionId": "ex_seated-straddle-leg-lift-with-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, hands forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg lifts",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, lift other leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_active-straight-leg-raise-hold",
    "explainer": {
      "summary": "Lifting one straight leg as high as you can without hands, building active hamstring flexibility.",
      "steps": [
        "Lie on your back, legs straight.",
        "Lift one straight leg as high as you can without using your hands.",
        "Hold for 3–5 seconds.",
        "Lower slowly and repeat; switch legs halfway."
      ],
      "cues": [
        "Both legs straight",
        "Other leg stays down",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Bending the lifted knee",
          "fix": "Lift lower with a straight leg."
        },
        {
          "mistake": "Other leg lifts off the floor",
          "fix": "Press it down."
        },
        {
          "mistake": "Lower back arches",
          "fix": "Brace your core."
        }
      ],
      "breathing": "Exhale as you lift, breathe steadily in the hold.",
      "tempo": "1-3-2",
      "regressionId": "ex_standing-knee-raise-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg lifted high",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_alternating-lunge",
    "explainer": {
      "summary": "A forward lunge that switches legs each rep, building quads, glutes and balance.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Step forward and lower until both knees bend to about 90°.",
        "Push through your front foot back to standing.",
        "Switch legs on every rep."
      ],
      "cues": [
        "Chest up",
        "Front knee over toes",
        "Back knee nearly touches"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Short step, heel lifts",
          "fix": "Take a longer step so the front heel stays down."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall over your hips."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push back.",
      "tempo": "2-0-1",
      "regressionId": "ex_assisted-lunge",
      "progressionId": "ex_walking-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Both knees at 90°",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Push back, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_alternating-v-up",
    "explainer": {
      "summary": "A V-up done one leg at a time, working abs and obliques with less load.",
      "steps": [
        "Lie flat, arms overhead, legs straight.",
        "Lift one straight leg and both arms together.",
        "Reach both hands toward the raised foot.",
        "Lower slowly and switch legs."
      ],
      "cues": [
        "Hands to foot",
        "Lift leg stays straight",
        "Lower slowly"
      ],
      "mistakes": [
        {
          "mistake": "Swinging up with momentum",
          "fix": "Pause flat on the floor between reps."
        },
        {
          "mistake": "Bending the lifted knee",
          "fix": "Reach for the shin instead of the foot."
        },
        {
          "mistake": "Resting leg lifts too",
          "fix": "Press the resting leg into the floor."
        }
      ],
      "breathing": "Exhale as you reach, inhale as you lower.",
      "regressionId": "ex_toe-touch-crunch",
      "progressionId": "ex_v-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying flat, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands reach to one foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_ankle-circles",
    "explainer": {
      "summary": "Slow, big circles with your foot that warm up and mobilise the ankle.",
      "steps": [
        "Stand on one leg holding a wall, or sit.",
        "Lift one foot off the floor.",
        "Draw slow, big circles with your foot.",
        "Change direction halfway, then switch feet."
      ],
      "cues": [
        "Big circles",
        "Move slowly",
        "Shin stays still"
      ],
      "mistakes": [
        {
          "mistake": "Small, fast circles",
          "fix": "Make them big and slow."
        },
        {
          "mistake": "Moving the whole leg",
          "fix": "Move only from the ankle."
        },
        {
          "mistake": "Always the same direction",
          "fix": "Reverse halfway."
        }
      ],
      "breathing": "Breathe steadily.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Foot lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Draw a big circle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reverse direction",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_arm-windmill",
    "explainer": {
      "summary": "Big straight-arm circles that warm up your shoulders.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Swing straight arms in big circles forward.",
        "Keep your core braced.",
        "Switch to backward circles halfway."
      ],
      "cues": [
        "Arms straight",
        "Big circles",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Small, fast circles",
          "fix": "Make them big and controlled."
        },
        {
          "mistake": "Arching the back",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Shrugging",
          "fix": "Keep your shoulders relaxed."
        }
      ],
      "breathing": "Breathe steadily.",
      "regressionId": "ex_arm-circles",
      "progressionId": "ex_band-shoulder-dislocate",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, arms down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms circle forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch to backward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_arnold-press",
    "explainer": {
      "summary": "A seated dumbbell press that rotates your palms as you press, working the front and side of the shoulders.",
      "steps": [
        "Sit tall, dumbbells in front of your shoulders, palms facing you.",
        "Rotate your palms forward as you press overhead.",
        "Finish with arms straight above your shoulders.",
        "Reverse the rotation on the way down."
      ],
      "cues": [
        "Ribs down",
        "Smooth rotation",
        "Press straight up"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Sit against the bench back and brace."
        },
        {
          "mistake": "Rushing the rotation",
          "fix": "Turn the palms through the whole press."
        },
        {
          "mistake": "Weights too heavy",
          "fix": "Use a weight you can control on the way down."
        }
      ],
      "breathing": "Exhale as you press, inhale as you lower.",
      "tempo": "2-0-1",
      "regressionId": "ex_dumbbell-shoulder-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at shoulders, palms in",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rotate and press overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reverse on the way down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_assisted-leg-raise",
    "explainer": {
      "summary": "A lying leg raise holding something behind your head, a supported way to train lower abs.",
      "steps": [
        "Lie on your back and grip something sturdy behind your head.",
        "Bend your knees if you need to.",
        "Lift your legs until your hips just leave the floor.",
        "Lower slowly without arching your back."
      ],
      "cues": [
        "Grip firmly",
        "Lower back down",
        "Slow on the way down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back on the way down",
          "fix": "Lower only as far as your back stays down."
        },
        {
          "mistake": "Swinging the legs",
          "fix": "Pause at the bottom each rep."
        },
        {
          "mistake": "Neck strains",
          "fix": "Rest your head on the floor."
        }
      ],
      "breathing": "Exhale as the legs rise, inhale as they lower.",
      "tempo": "3-0-1",
      "regressionId": "ex_reverse-crunch",
      "progressionId": "ex_lying-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, hands gripping behind",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs up, hips lifting",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, back flat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_back-roll",
    "explainer": {
      "summary": "Rolling your upper back on a foam roller to loosen tight muscles between the shoulder blades.",
      "steps": [
        "Sit with the roller behind you and lie back on it.",
        "Put your hands behind your head and lift your hips.",
        "Roll slowly from your shoulder blades to your mid back.",
        "Stay off your lower back and neck."
      ],
      "cues": [
        "Upper back only",
        "Roll slowly",
        "Hips lifted"
      ],
      "mistakes": [
        {
          "mistake": "Rolling the lower back",
          "fix": "Stop at the bottom of your ribs."
        },
        {
          "mistake": "Rolling fast",
          "fix": "Move 2–3 cm per second."
        },
        {
          "mistake": "Pulling on the neck",
          "fix": "Support your head lightly."
        }
      ],
      "breathing": "Breathe slowly; let the muscle soften on each breath out.",
      "safetyNote": "Roll muscle, not bone; skip any spot that hurts sharply.",
      "progressionId": "ex_foam-roller-t-spine-opener",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Roller under upper back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Roll toward mid back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Roll back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_band-overhead-press",
    "explainer": {
      "summary": "Pressing a resistance band overhead from your shoulders, strengthening the shoulders and triceps.",
      "steps": [
        "Stand on the band, holding the ends at your shoulders.",
        "Brace your core.",
        "Press your hands overhead.",
        "Lower slowly to your shoulders."
      ],
      "cues": [
        "Ribs down",
        "Press straight up",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back",
          "fix": "Brace your core and squeeze your glutes."
        },
        {
          "mistake": "Band snaps down",
          "fix": "Lower over 2 seconds."
        },
        {
          "mistake": "Band too strong",
          "fix": "Use a lighter band."
        }
      ],
      "breathing": "Exhale as you press, inhale as you lower.",
      "tempo": "2-0-1",
      "progressionId": "ex_dumbbell-shoulder-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band at shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-bent-over-row",
    "explainer": {
      "summary": "A hinged row pulling a resistance band to your ribs, strengthening the upper back and lats.",
      "steps": [
        "Stand on the band and hinge forward with a flat back.",
        "Hold the ends with arms straight.",
        "Row your hands to your lower ribs.",
        "Lower slowly."
      ],
      "cues": [
        "Back flat",
        "Elbows back",
        "Squeeze shoulder blades"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge less and keep your back flat."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your elbows back, not up."
        },
        {
          "mistake": "Band snaps back",
          "fix": "Lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you row, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_banded-seated-row",
      "progressionId": "ex_dumbbell-row",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hinged, band in hands",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Row to lower ribs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-clamshell-kick",
    "explainer": {
      "summary": "A clamshell that extends into a leg kick against a mini band, working the outer hip and glute.",
      "steps": [
        "Lie on your side, mini band above your knees.",
        "Open into a clamshell.",
        "Straighten the top leg out, then bend it back in.",
        "Close and repeat, then switch sides."
      ],
      "cues": [
        "Hips stacked",
        "Kick from the hip",
        "Control the band"
      ],
      "mistakes": [
        {
          "mistake": "Rolling back",
          "fix": "Stack your hips."
        },
        {
          "mistake": "Rushing the kick",
          "fix": "Pause when the leg is straight."
        },
        {
          "mistake": "Letting the band snap back",
          "fix": "Return slowly."
        }
      ],
      "breathing": "Exhale as you open and kick.",
      "regressionId": "ex_clamshell",
      "progressionId": "ex_explosive-banded-side-lying-abduction",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Clamshell open",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Top leg kicks straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Bend in, close",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-donkey-kick",
    "explainer": {
      "summary": "A bent-knee kick up from all fours against a band, strengthening the glute.",
      "steps": [
        "On all fours, loop a band around one foot.",
        "Hold the band ends under your hands.",
        "Kick the bent leg up, sole to the ceiling.",
        "Lower slowly, then switch."
      ],
      "cues": [
        "Back flat",
        "Sole to ceiling",
        "Squeeze the glute"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back",
          "fix": "Kick lower and brace your core."
        },
        {
          "mistake": "Swinging the leg",
          "fix": "Kick and lower with control."
        },
        {
          "mistake": "Band slips off the foot",
          "fix": "Loop it around the arch."
        }
      ],
      "breathing": "Exhale as you kick.",
      "tempo": "2-1-1",
      "regressionId": "ex_donkey-kick",
      "progressionId": "ex_cable-glute-kickback",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, band on foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg kicks up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-fire-hydrant",
    "explainer": {
      "summary": "A fire hydrant with a mini band above the knees, adding resistance for the outer hip.",
      "steps": [
        "Get on all fours, mini band above your knees.",
        "Keep your back flat.",
        "Lift one knee out to the side.",
        "Lower slowly, then switch."
      ],
      "cues": [
        "Back flat",
        "Hips level",
        "Lift from the hip"
      ],
      "mistakes": [
        {
          "mistake": "Leaning away",
          "fix": "Keep your weight even."
        },
        {
          "mistake": "Band snaps back",
          "fix": "Lower over 2 seconds."
        },
        {
          "mistake": "Arching the back",
          "fix": "Brace your core."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_fire-hydrant",
      "progressionId": "ex_kneeling-banded-abduction-pulse",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee lifts to side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-glute-bridge",
    "explainer": {
      "summary": "A glute bridge pushing your knees out against a mini band, working glutes and outer hips.",
      "steps": [
        "Loop a mini band above your knees and lie on your back.",
        "Push your knees out against the band.",
        "Bridge your hips up.",
        "Hold for a second, then lower."
      ],
      "cues": [
        "Knees push out",
        "Squeeze at the top",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Knees cave in",
          "fix": "Keep pressing out against the band."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Stop at a straight line."
        },
        {
          "mistake": "Rushing",
          "fix": "Hold one second at the top."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_glute-bridge",
      "progressionId": "ex_wide-leg-glute-bridge-with-band",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bridge up, knees out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-lat-pulldown",
    "explainer": {
      "summary": "Pulling a high-anchored resistance band down to your chest, strengthening the lats.",
      "steps": [
        "Anchor a band high and kneel facing it.",
        "Hold the band with arms up.",
        "Pull your hands down to your upper chest, elbows down and back.",
        "Let your arms rise slowly."
      ],
      "cues": [
        "Elbows down and back",
        "Chest up",
        "Slow return"
      ],
      "mistakes": [
        {
          "mistake": "Leaning far back",
          "fix": "Stay nearly upright."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your shoulders down first."
        },
        {
          "mistake": "Band snaps up",
          "fix": "Return over 2 seconds."
        }
      ],
      "breathing": "Exhale as you pull down.",
      "tempo": "2-1-1",
      "progressionId": "ex_lat-pulldown",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, arms up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pull hands to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Arms rise slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-lateral-raise",
    "explainer": {
      "summary": "Raising a resistance band out to your sides, strengthening the side of the shoulders.",
      "steps": [
        "Stand on a band, holding an end in each hand.",
        "Keep a slight bend in your elbows.",
        "Raise your arms out to shoulder height.",
        "Lower slowly."
      ],
      "cues": [
        "Lead with elbows",
        "Shoulders down",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Shrugging",
          "fix": "Keep your shoulders down."
        },
        {
          "mistake": "Swinging up",
          "fix": "Lift with control."
        },
        {
          "mistake": "Raising too high",
          "fix": "Stop at shoulder height."
        }
      ],
      "breathing": "Exhale as you raise.",
      "tempo": "2-1-1",
      "progressionId": "ex_lateral-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band underfoot, arms down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms raise to shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-lateral-walk",
    "explainer": {
      "summary": "Side steps in a quarter squat with a mini band, strengthening the outer hips and glutes.",
      "steps": [
        "Loop a mini band above your knees or ankles.",
        "Sit into a quarter squat.",
        "Step sideways, keeping the band tight.",
        "Step the same way back."
      ],
      "cues": [
        "Stay low",
        "Band stays tight",
        "Toes forward"
      ],
      "mistakes": [
        {
          "mistake": "Standing up tall",
          "fix": "Keep your quarter squat."
        },
        {
          "mistake": "Feet click together",
          "fix": "Keep tension on the band."
        },
        {
          "mistake": "Toes turn out",
          "fix": "Point them forward."
        }
      ],
      "breathing": "Breathe steadily with your steps.",
      "progressionId": "ex_glute-band-monster-walk",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on, quarter squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step sideways",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Step back, band tight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-leg-drive",
    "explainer": {
      "summary": "Driving your knee forward and up against a band, building hip flexor strength and sprint power.",
      "steps": [
        "Anchor a band low behind you.",
        "Loop it around one foot.",
        "Drive the knee forward and up against the band.",
        "Return slowly, then switch."
      ],
      "cues": [
        "Stand tall",
        "Drive the knee",
        "Slow return"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back",
          "fix": "Stand tall or lean slightly forward."
        },
        {
          "mistake": "Band snaps the leg back",
          "fix": "Return over 2 seconds."
        },
        {
          "mistake": "Losing balance",
          "fix": "Hold a wall."
        }
      ],
      "breathing": "Exhale on each drive.",
      "tempo": "2-0-1",
      "regressionId": "ex_glute-band-hip-flexion",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on foot, behind",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee drives up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-leg-press",
    "explainer": {
      "summary": "Pressing one foot out against a resistance band while lying down, working quads and glutes.",
      "steps": [
        "Lie on your back holding a band looped around one foot.",
        "Pull the knee in toward your chest.",
        "Press the foot out until the leg is straight.",
        "Bend back in slowly, then switch."
      ],
      "cues": [
        "Press through heel",
        "Slow return",
        "Head down"
      ],
      "mistakes": [
        {
          "mistake": "Locking the knee hard",
          "fix": "Stop just short of locked."
        },
        {
          "mistake": "Band slips off the foot",
          "fix": "Loop it around the arch."
        },
        {
          "mistake": "Rushing back in",
          "fix": "Return over 2 seconds."
        }
      ],
      "breathing": "Exhale as you press out.",
      "tempo": "2-0-1",
      "progressionId": "ex_leg-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, knee in, band on foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Foot presses out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Bend back in slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-reverse-crunch",
    "explainer": {
      "summary": "A reverse crunch against a resistance band anchored behind you, adding load for the abs.",
      "steps": [
        "Anchor a band behind your head and loop it around your feet.",
        "Lie on your back, knees bent.",
        "Curl your knees toward your chest, lifting your hips.",
        "Lower slowly."
      ],
      "cues": [
        "Curl, do not swing",
        "Slow lowering",
        "Arms down"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the legs",
          "fix": "Pause at the bottom."
        },
        {
          "mistake": "Band pulls the legs back fast",
          "fix": "Lower over 3 seconds."
        },
        {
          "mistake": "Anchor slips",
          "fix": "Use a fixed, solid anchor."
        }
      ],
      "breathing": "Exhale as you curl up.",
      "tempo": "3-1-1",
      "regressionId": "ex_reverse-crunch",
      "progressionId": "ex_hanging-knee-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, band on feet",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees curl to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-reverse-lunge",
    "explainer": {
      "summary": "A reverse lunge with a resistance band under the front foot, building legs and glutes.",
      "steps": [
        "Stand on a band with your front foot, ends at your shoulders.",
        "Step the other foot back.",
        "Lower until your back knee nearly touches the floor.",
        "Drive up through the front foot; switch legs."
      ],
      "cues": [
        "Chest up",
        "Front knee over toes",
        "Drive through heel"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        },
        {
          "mistake": "Band slips off",
          "fix": "Keep the whole front foot on it."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_reverse-lunge",
      "progressionId": "ex_overhead-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band under front foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step back, lunge down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive up to stand",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-single-leg-glute-bridge",
    "explainer": {
      "summary": "A one-leg glute bridge with a mini band above the knees, working glutes and outer hips.",
      "steps": [
        "Put a mini band above your knees and lie on your back.",
        "Lift one foot off the floor.",
        "Bridge up on the other leg.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "Hips level",
        "Knees push out",
        "Drive through heel"
      ],
      "mistakes": [
        {
          "mistake": "Hips tilt",
          "fix": "Keep both hip bones level."
        },
        {
          "mistake": "Knee caves in",
          "fix": "Push it out against the band."
        },
        {
          "mistake": "Arching the back",
          "fix": "Stop at a straight line."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_banded-glute-bridge",
      "progressionId": "ex_banded-single-leg-hip-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One-leg bridge up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-single-leg-hip-thrust",
    "explainer": {
      "summary": "A one-leg hip thrust from a bench with a mini band, building glute strength.",
      "steps": [
        "Sit with your upper back on a bench, mini band above your knees.",
        "Lift one foot off the floor.",
        "Thrust your hips up on the other leg.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "Chin tucked",
        "Hips level",
        "Squeeze at the top"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back",
          "fix": "Keep your chin tucked and ribs down."
        },
        {
          "mistake": "Hips tilt",
          "fix": "Keep both hip bones level."
        },
        {
          "mistake": "Foot too far away",
          "fix": "Set it so your shin is vertical at the top."
        }
      ],
      "breathing": "Exhale as you thrust up.",
      "tempo": "2-1-1",
      "regressionId": "ex_banded-single-leg-glute-bridge",
      "progressionId": "ex_barbell-hip-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Back on bench, band on",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One-leg thrust up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-single-leg-rdl-to-lateral-pull",
    "explainer": {
      "summary": "A single-leg hinge that finishes by pressing the free leg out against a mini band.",
      "steps": [
        "Put a mini band around your ankles.",
        "Hinge into a single-leg deadlift.",
        "Stand up.",
        "Press the free leg out to the side against the band; switch legs."
      ],
      "cues": [
        "Back flat",
        "Hips square",
        "Stand tall to press"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Leaning to press out",
          "fix": "Stay tall."
        },
        {
          "mistake": "Hips rotate open",
          "fix": "Point the back toes at the floor."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you stand and press.",
      "regressionId": "ex_single-leg-romanian-deadlift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on ankles",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Single-leg hinge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, press leg out",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-ski-pull",
    "explainer": {
      "summary": "Pulling a high-anchored band down past your hips like ski poles, working lats, triceps and conditioning.",
      "steps": [
        "Anchor a band high and hold both ends, arms up.",
        "Pull both straight arms down past your hips.",
        "Hinge slightly as you pull.",
        "Return and repeat with rhythm."
      ],
      "cues": [
        "Arms straight",
        "Hinge slightly",
        "Strong rhythm"
      ],
      "mistakes": [
        {
          "mistake": "Bending the arms",
          "fix": "Keep them straight."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hinge with a flat back."
        },
        {
          "mistake": "Band snaps up",
          "fix": "Control the return."
        }
      ],
      "breathing": "Exhale on each pull.",
      "regressionId": "ex_straight-arm-pulldown",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Arms up, holding band",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pull down past hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return arms up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-squat-to-press",
    "explainer": {
      "summary": "A squat into an overhead press with a resistance band, working legs and shoulders together.",
      "steps": [
        "Stand on a band with the ends at your shoulders.",
        "Squat down.",
        "Stand and press your hands overhead.",
        "Lower to your shoulders and repeat."
      ],
      "cues": [
        "Full squat",
        "Ribs down",
        "One smooth move"
      ],
      "mistakes": [
        {
          "mistake": "Shallow squat",
          "fix": "Lower until your thighs are near parallel."
        },
        {
          "mistake": "Arching to press",
          "fix": "Brace your core."
        },
        {
          "mistake": "Band too strong",
          "fix": "Use a lighter band."
        }
      ],
      "breathing": "Inhale as you squat, exhale as you stand and press.",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_banded-thruster",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band at shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, press overhead",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-standing-abduction",
    "explainer": {
      "summary": "Lifting one straight leg out to the side against a mini band, strengthening the outer hip.",
      "steps": [
        "Loop a mini band around your ankles.",
        "Hold a wall and stand tall.",
        "Lift one straight leg out to the side.",
        "Lower slowly, then switch."
      ],
      "cues": [
        "Stand tall",
        "Toes forward",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Leaning to lift higher",
          "fix": "Lift lower and stay tall."
        },
        {
          "mistake": "Toes turn up",
          "fix": "Keep your toes pointing forward."
        },
        {
          "mistake": "Letting the band pull the leg in",
          "fix": "Lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "progressionId": "ex_explosive-banded-side-lying-abduction",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on ankles, holding wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg lifts out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-standing-adduction",
    "explainer": {
      "summary": "Pulling one leg in across your body against a band, strengthening the inner thigh.",
      "steps": [
        "Anchor a band low to one side.",
        "Loop it around the near ankle.",
        "Pull the leg in across your body.",
        "Return slowly, then switch."
      ],
      "cues": [
        "Stand tall",
        "Pull from inner thigh",
        "Slow return"
      ],
      "mistakes": [
        {
          "mistake": "Leaning to pull",
          "fix": "Stand tall; step closer to the anchor."
        },
        {
          "mistake": "Band snaps back",
          "fix": "Return over 2 seconds."
        },
        {
          "mistake": "Anchor slips",
          "fix": "Use a fixed, low anchor."
        }
      ],
      "breathing": "Exhale as you pull in.",
      "tempo": "2-0-1",
      "regressionId": "ex_side-lying-inner-thigh-lift",
      "progressionId": "ex_cable-hip-adduction-with-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on ankle, side-on",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg pulls across",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-standing-oblique-crunch",
    "explainer": {
      "summary": "A sideways crunch against a high-anchored band, strengthening the obliques.",
      "steps": [
        "Anchor a band high to one side.",
        "Hold it by your ear.",
        "Crunch sideways, pulling your elbow toward your hip.",
        "Return slowly, then switch sides."
      ],
      "cues": [
        "Bend straight sideways",
        "Hips still",
        "Slow return"
      ],
      "mistakes": [
        {
          "mistake": "Twisting forward",
          "fix": "Bend straight to the side."
        },
        {
          "mistake": "Pulling with the arm",
          "fix": "Crunch with your side."
        },
        {
          "mistake": "Band snaps back",
          "fix": "Return over 2 seconds."
        }
      ],
      "breathing": "Exhale as you crunch.",
      "tempo": "2-1-1",
      "regressionId": "ex_standing-side-crunch",
      "progressionId": "ex_banded-woodchopper",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-on, band at ear",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Crunch elbow to hip",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_banded-superman-press",
    "explainer": {
      "summary": "A superman lift while pressing a resistance band forward, strengthening the whole back.",
      "steps": [
        "Lie face down, holding a band across your upper back.",
        "Bring your hands to your shoulders.",
        "Lift your chest and legs slightly.",
        "Press your arms forward against the band, then pull back."
      ],
      "cues": [
        "Small lift",
        "Eyes on the floor",
        "Squeeze shoulder blades"
      ],
      "mistakes": [
        {
          "mistake": "Neck cranks up",
          "fix": "Keep your eyes on the floor."
        },
        {
          "mistake": "Lifting too high",
          "fix": "Lift only a few centimetres."
        },
        {
          "mistake": "Band too strong",
          "fix": "Use a light band."
        }
      ],
      "breathing": "Exhale as you press forward.",
      "tempo": "2-1-1",
      "safetyNote": "Stop if you feel a pinch in your lower back.",
      "regressionId": "ex_superman-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, band across back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lift, press arms forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull back to shoulders",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800038,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_barbell-cossack-squat",
    "explainer": {
      "summary": "A cossack squat with a barbell on your back, adding load for leg strength and inner-thigh mobility.",
      "steps": [
        "Hold a light barbell on your upper back, feet very wide.",
        "Sit down onto one leg, the other leg straight with toes up.",
        "Drive back to the middle.",
        "Repeat on the other side."
      ],
      "cues": [
        "Light bar first",
        "Heel stays down",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Bar too heavy",
          "fix": "Use a light bar until each side is smooth."
        },
        {
          "mistake": "Heel lifts",
          "fix": "Squat only as deep as your heel stays down."
        },
        {
          "mistake": "Bar tips to one side",
          "fix": "Keep the bar level over your hips."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "safetyNote": "Use a light bar; stop if you feel sharp pain in the knee or groin.",
      "regressionId": "ex_cossack-squat",
      "progressionId": "ex_kettlebell-cossack-flow",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bar on back, wide stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Deep squat on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back to middle, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_battle-plank-jack",
    "explainer": {
      "summary": "A high plank where you jump your feet wide and back in, working core and cardio.",
      "steps": [
        "Start in a high plank, feet together.",
        "Jump your feet wide apart.",
        "Jump them back together.",
        "Keep jumping while your hips stay level."
      ],
      "cues": [
        "Hips stay level",
        "Shoulders over hands",
        "Light feet"
      ],
      "mistakes": [
        {
          "mistake": "Hips bounce up and down",
          "fix": "Brace your core and keep one line."
        },
        {
          "mistake": "Hands drift forward",
          "fix": "Keep your hands under your shoulders."
        },
        {
          "mistake": "Feet land heavy",
          "fix": "Land lightly on the balls of your feet."
        }
      ],
      "breathing": "Short, rhythmic breaths; do not hold your breath.",
      "progressionId": "ex_jumping-star-plank",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, feet together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet jumped wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Feet jumped back together",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bear-crawl",
    "explainer": {
      "summary": "A crawl on hands and feet with knees hovering, working core, shoulders and conditioning.",
      "steps": [
        "Start on all fours, hands under shoulders, knees under hips.",
        "Lift your knees 2–3 cm off the floor.",
        "Crawl forward, moving opposite hand and foot together.",
        "Take small steps, then crawl back the same way."
      ],
      "cues": [
        "Knees low",
        "Back flat",
        "Opposite hand and foot"
      ],
      "mistakes": [
        {
          "mistake": "Hips shoot up high",
          "fix": "Keep your back flat like a table."
        },
        {
          "mistake": "Big, sloppy steps",
          "fix": "Take small steps of about 10–15 cm."
        },
        {
          "mistake": "Same-side hand and foot",
          "fix": "Move opposite hand and foot together."
        }
      ],
      "breathing": "Breathe steadily in rhythm with your steps.",
      "regressionId": "ex_bear-crawl-hold",
      "progressionId": "ex_banded-bear-crawl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, knees hovering",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Opposite hand and foot step",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Crawl back the same way",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bear-crawl-hold",
    "explainer": {
      "summary": "A hold on hands and toes with knees just off the floor that works your core, shoulders and quads.",
      "steps": [
        "Kneel on all fours, hands under shoulders, knees under hips.",
        "Tuck your toes under.",
        "Lift your knees 2–3 cm off the floor.",
        "Hold with a flat back and keep breathing."
      ],
      "cues": [
        "Knees just off floor",
        "Back flat",
        "Push the floor away"
      ],
      "mistakes": [
        {
          "mistake": "Hips shoot up high",
          "fix": "Keep your back flat like a table."
        },
        {
          "mistake": "Knees lifted too high",
          "fix": "Hover them only 2–3 cm off the floor."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Take short, steady breaths."
        }
      ],
      "breathing": "Take short, steady breaths through the whole hold.",
      "progressionId": "ex_bear-crawl-shoulder-tap",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, toes tucked",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees hover off the floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold with flat back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bicycle-crunch",
    "explainer": {
      "summary": "A lying crunch that brings each elbow toward the opposite knee, working obliques and abs.",
      "steps": [
        "Lie on your back, hands lightly at your temples.",
        "Lift your shoulders and bring your knees over your hips.",
        "Turn one elbow toward the opposite knee as the other leg extends.",
        "Switch sides in a smooth pedalling motion."
      ],
      "cues": [
        "Rotate from the ribs",
        "Shoulders stay up",
        "Elbows wide"
      ],
      "mistakes": [
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your fingertips light on your temples."
        },
        {
          "mistake": "Pedalling too fast",
          "fix": "Slow down and pause on each twist."
        },
        {
          "mistake": "Lower back arches",
          "fix": "Extend the leg higher until your back stays down."
        }
      ],
      "breathing": "Exhale on each twist.",
      "regressionId": "ex_crunch-with-twist",
      "progressionId": "ex_glute-band-bicycle-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Shoulders up, knees lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Elbow meets opposite knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch sides, other leg extends",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bird-dog",
    "explainer": {
      "summary": "A hands-and-knees exercise that extends opposite arm and leg, building core and lower back control.",
      "steps": [
        "Kneel on all fours, hands under shoulders, knees under hips.",
        "Reach one arm forward and the opposite leg back.",
        "Hold for a second with your back flat.",
        "Return slowly and switch sides."
      ],
      "cues": [
        "Back stays flat",
        "Hips stay level",
        "Reach long, not high"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Lift the leg only to hip height."
        },
        {
          "mistake": "Hips rotate open",
          "fix": "Keep both hip bones facing the floor."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause for one second at full reach."
        }
      ],
      "breathing": "Exhale as you reach, inhale as you return.",
      "tempo": "2-1-2",
      "progressionId": "ex_bird-dog-to-knee-reach",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, back flat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Opposite arm and leg reach",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_boat-hold",
    "explainer": {
      "summary": "A seated balance hold on your sit bones that builds abs and hip flexor strength.",
      "steps": [
        "Sit with knees bent and feet flat.",
        "Lean back slightly and lift your feet off the floor.",
        "Reach your arms forward at shoulder height.",
        "Hold your balance with a long back."
      ],
      "cues": [
        "Chest tall",
        "Balance on sit bones",
        "Shins level"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Lift your chest and lean back less."
        },
        {
          "mistake": "Feet keep touching down",
          "fix": "Hold the edge of the floor with your hands at first."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily through the hold."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "progressionId": "ex_v-sit-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet lifted, arms forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold on sit bones",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bodyweight-good-morning",
    "explainer": {
      "summary": "A standing hip hinge with hands behind your head that stretches and strengthens the hamstrings.",
      "steps": [
        "Stand tall, feet hip-width apart, hands behind your head.",
        "Soften your knees.",
        "Hinge forward with a flat back until you feel your hamstrings.",
        "Drive your hips forward to stand."
      ],
      "cues": [
        "Hips back",
        "Back flat",
        "Soft knees"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Squatting down",
          "fix": "Push your hips back, not down."
        },
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your hands light."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you stand.",
      "tempo": "2-1-1",
      "progressionId": "ex_banded-good-morning",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, hands behind head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge forward, back flat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hips drive forward to stand",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bodyweight-squat",
    "explainer": {
      "summary": "The basic squat that strengthens your quads and glutes using only your body weight.",
      "steps": [
        "Stand with feet shoulder-width apart, toes slightly out.",
        "Sit your hips back and down.",
        "Lower until your thighs are parallel to the floor.",
        "Stand up by pushing through your whole foot."
      ],
      "cues": [
        "Chest up",
        "Knees over toes",
        "Whole foot down"
      ],
      "mistakes": [
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out over your middle toes."
        },
        {
          "mistake": "Heels lift",
          "fix": "Sit back more and keep your weight mid-foot."
        },
        {
          "mistake": "Rounding the back at the bottom",
          "fix": "Squat only as deep as your back stays flat."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_assisted-squat",
      "progressionId": "ex_goblet-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, feet shoulder-width",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Thighs parallel to the floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up tall",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bottom-push-up-hold",
    "explainer": {
      "summary": "A still hold at the bottom of a push-up that builds strength where the push-up is hardest.",
      "steps": [
        "Start in a high plank, hands under your shoulders.",
        "Lower until your chest is a fist above the floor.",
        "Hold still with your elbows close to your ribs, body in one line.",
        "When time is up, press up or lower to the floor."
      ],
      "cues": [
        "Elbows at 45°",
        "Brace your core",
        "Squeeze your glutes",
        "Keep breathing"
      ],
      "mistakes": [
        {
          "mistake": "Chest resting on the floor",
          "fix": "Keep a fist of space under your chest."
        },
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes and brace your core."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Take short, steady breaths."
        }
      ],
      "breathing": "Take short, steady breaths through the whole hold.",
      "regressionId": "ex_wall-press-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, arms straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower to a fist above floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold still, then press up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_box-drill",
    "explainer": {
      "summary": "Sprinting, shuffling and backpedalling around a square, building agility and change of direction.",
      "steps": [
        "Mark a square about 3 by 3 m.",
        "Sprint forward to the first corner.",
        "Shuffle sideways, backpedal, then shuffle back to the start.",
        "Change direction every lap."
      ],
      "cues": [
        "Low at each corner",
        "Quick feet",
        "Eyes forward"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the corners",
          "fix": "Plant and change direction sharply."
        },
        {
          "mistake": "Standing tall to turn",
          "fix": "Drop your hips at each corner."
        },
        {
          "mistake": "Crossing feet in the shuffle",
          "fix": "Keep your feet apart."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "safetyNote": "Use a non-slip floor and clear space.",
      "regressionId": "ex_jog-in-place",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Sprint forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shuffle sideways",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Backpedal, shuffle to start",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_box-jump",
    "explainer": {
      "summary": "A jump from the floor onto a box that builds explosive leg power.",
      "steps": [
        "Stand about one step from the box.",
        "Swing your arms back and dip into a quarter squat.",
        "Jump up and land softly on the box in a squat.",
        "Stand tall, then step down, one foot at a time."
      ],
      "cues": [
        "Land soft in squat",
        "Whole foot on box",
        "Step down, not jump"
      ],
      "mistakes": [
        {
          "mistake": "Box too high, landing in a deep squat",
          "fix": "Use a box you land on in a quarter squat."
        },
        {
          "mistake": "Jumping back down",
          "fix": "Step down to protect your ankles and knees."
        },
        {
          "mistake": "Knees cave on landing",
          "fix": "Push your knees out."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Use a stable box; land softly and step down.",
      "regressionId": "ex_vertical-jump",
      "progressionId": "ex_single-leg-box-jump",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One step from box",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, land soft on box",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand tall, step down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bridge-with-leg-raise",
    "explainer": {
      "summary": "A held glute bridge where you lift one straight leg at a time, working glutes and core.",
      "steps": [
        "Lie on your back, knees bent, feet flat.",
        "Lift your hips into a glute bridge.",
        "Keep your hips up and lift one straight leg.",
        "Lower it and lift the other leg."
      ],
      "cues": [
        "Hips stay level",
        "Squeeze your glutes",
        "Slow leg lifts"
      ],
      "mistakes": [
        {
          "mistake": "Hips drop as the leg lifts",
          "fix": "Squeeze the standing glute harder."
        },
        {
          "mistake": "Hips tilt to one side",
          "fix": "Keep both hip bones level."
        },
        {
          "mistake": "Rushing the leg lifts",
          "fix": "Lift and lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as the leg lifts.",
      "regressionId": "ex_glute-bridge",
      "progressionId": "ex_single-leg-glute-bridge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Glute bridge, hips up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One straight leg lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, lift other leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_broad-jump",
    "explainer": {
      "summary": "A two-foot jump forward as far as you can, building power through hips and legs.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Swing your arms back and hinge your hips.",
        "Jump forward as far as you can, arms swinging forward.",
        "Land softly in a squat, then walk back."
      ],
      "cues": [
        "Swing arms hard",
        "Land soft in squat",
        "Stick the landing"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Land in a squat and hold for a second."
        },
        {
          "mistake": "Jumping up, not out",
          "fix": "Drive forward at about 45°."
        },
        {
          "mistake": "Knees cave on landing",
          "fix": "Push your knees out."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_vertical-jump",
      "progressionId": "ex_consecutive-broad-jumps",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Arms back, hips hinged",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump forward, arms swing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft in a squat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bulgarian-split-squat-to-hip-extension",
    "explainer": {
      "summary": "A rear-foot-elevated split squat that finishes with a hip push, working legs and stretching the hip flexors.",
      "steps": [
        "Stand in front of a bench, back foot on top.",
        "Lower into the split squat.",
        "Stand up and push your hips fully forward.",
        "Squeeze the back glute, then repeat; switch legs."
      ],
      "cues": [
        "Squeeze the back glute",
        "Ribs down",
        "Front knee over toes"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back at the top",
          "fix": "Tuck your tailbone and squeeze the glute."
        },
        {
          "mistake": "Front foot too close",
          "fix": "Step out until your front shin is near vertical at the bottom."
        },
        {
          "mistake": "Losing balance",
          "fix": "Hold a wall or support lightly."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you drive up.",
      "tempo": "2-0-1",
      "regressionId": "ex_bulgarian-split-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Back foot on bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower into split squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, hips push forward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_bulgarian-split-squat-with-overhead-reach",
    "explainer": {
      "summary": "A rear-foot-elevated split squat with arms reaching overhead, strengthening legs and opening the hip flexors.",
      "steps": [
        "Stand in front of a bench, back foot on top.",
        "Lower into the split squat as you reach both arms overhead.",
        "Hold the stretch for a second.",
        "Drive up, then repeat; switch legs."
      ],
      "cues": [
        "Reach tall",
        "Ribs down",
        "Front knee over toes"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back to reach",
          "fix": "Keep your ribs down as your arms go up."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause one second at the bottom."
        }
      ],
      "breathing": "Inhale as you lower and reach, exhale as you drive up.",
      "tempo": "2-1-1",
      "regressionId": "ex_bulgarian-split-squat",
      "progressionId": "ex_bulgarian-split-squat-to-hip-extension",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Back foot on bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower, arms reach overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive up to standing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_burpee",
    "explainer": {
      "summary": "A squat, jump back to plank, jump in and jump up: a full-body move that spikes your heart rate.",
      "steps": [
        "Squat down and place your hands on the floor.",
        "Jump your feet back into a high plank.",
        "Jump your feet back to your hands.",
        "Jump up and reach your arms overhead."
      ],
      "cues": [
        "Brace in the plank",
        "Land soft",
        "Smooth rhythm"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag in the plank",
          "fix": "Brace your core as your feet land."
        },
        {
          "mistake": "Heavy, flat landings",
          "fix": "Land softly on the balls of your feet."
        },
        {
          "mistake": "Rounding the back to reach the floor",
          "fix": "Bend your knees and squat down."
        }
      ],
      "breathing": "Exhale on the jump back and on the jump up.",
      "safetyNote": "Land softly on bent knees; stop if your knees, wrists or back hurt.",
      "regressionId": "ex_squat-thrust",
      "progressionId": "ex_jumping-burpee-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat, hands to floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet back into plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Jump up, arms overhead",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_butt-kicks",
    "explainer": {
      "summary": "Jogging on the spot while kicking your heels to your glutes, warming up hamstrings and heart rate.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Jog on the spot, kicking each heel toward your glutes.",
        "Land lightly on the balls of your feet.",
        "Keep a quick, steady rhythm."
      ],
      "cues": [
        "Heels to glutes",
        "Knees point down",
        "Light feet"
      ],
      "mistakes": [
        {
          "mistake": "Knees drift forward",
          "fix": "Keep your knees pointing at the floor."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Stand tall with your chest up."
        },
        {
          "mistake": "Slow, heavy steps",
          "fix": "Stay light and quick."
        }
      ],
      "breathing": "Short, rhythmic breaths in time with your steps.",
      "regressionId": "ex_jog-in-place",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Heel kicks to glutes",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch legs quickly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_butterfly-pry",
    "explainer": {
      "summary": "A butterfly stretch using your elbows to press the knees, rocking to explore the stretch.",
      "steps": [
        "Sit with soles together, holding your feet.",
        "Place your elbows on your inner knees.",
        "Gently press your knees down.",
        "Rock and shift side to side."
      ],
      "cues": [
        "Gentle press",
        "Sit tall",
        "Slow rocks"
      ],
      "mistakes": [
        {
          "mistake": "Pushing hard on the knees",
          "fix": "Press gently."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Sit on a cushion."
        },
        {
          "mistake": "Rocking fast",
          "fix": "Move slowly."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_butterfly-stretch",
      "progressionId": "ex_supine-butterfly-rockers",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Soles together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Elbows press knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock side to side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_butterfly-stretch",
    "explainer": {
      "summary": "A seated stretch with soles together and knees dropping out that opens the inner thighs.",
      "steps": [
        "Sit with the soles of your feet together.",
        "Hold your feet and sit tall.",
        "Let your knees drop toward the floor.",
        "Lean forward gently from your hips."
      ],
      "cues": [
        "Sit tall",
        "Knees relax down",
        "Lean from hips"
      ],
      "mistakes": [
        {
          "mistake": "Pushing the knees down hard",
          "fix": "Let them fall on their own."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Sit on a cushion and lean less."
        },
        {
          "mistake": "Heels too close",
          "fix": "Move the feet out if the knees ache."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_wall-assisted-butterfly",
      "progressionId": "ex_butterfly-pry",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, soles together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees drop out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lean forward gently",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cable-hip-adduction-with-rotation",
    "explainer": {
      "summary": "A cable pull of one leg across your body with a chest turn, strengthening inner thighs and obliques.",
      "steps": [
        "Attach a low cable to your inside ankle and stand side-on.",
        "Hold the machine for balance.",
        "Pull the leg across your body as you rotate your chest away.",
        "Return slowly, then switch sides."
      ],
      "cues": [
        "Stand tall",
        "Slow return",
        "Pull from inner thigh"
      ],
      "mistakes": [
        {
          "mistake": "Leaning to pull",
          "fix": "Stand tall and use a lighter weight."
        },
        {
          "mistake": "Weight snaps back",
          "fix": "Return over 2 seconds."
        },
        {
          "mistake": "Twisting the knee",
          "fix": "Turn from the hip and chest."
        }
      ],
      "breathing": "Exhale as you pull across.",
      "tempo": "2-0-1",
      "regressionId": "ex_banded-standing-adduction",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-on, cable on ankle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg pulls across, chest turns",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_carioca",
    "explainer": {
      "summary": "A sideways run crossing the trailing foot in front and behind, building footwork and hip mobility.",
      "steps": [
        "Stand side-on to your direction of travel.",
        "Cross your trailing foot in front of your lead foot.",
        "Step the lead foot out, then cross the trailing foot behind.",
        "Travel a few metres, then come back the other way."
      ],
      "cues": [
        "Hips rotate",
        "Shoulders face forward",
        "Light, quick feet"
      ],
      "mistakes": [
        {
          "mistake": "Shoulders twist with the hips",
          "fix": "Keep your chest facing forward."
        },
        {
          "mistake": "Looking at your feet",
          "fix": "Look ahead."
        },
        {
          "mistake": "Going too fast too soon",
          "fix": "Learn the pattern slowly first."
        }
      ],
      "breathing": "Breathe steadily in rhythm with your steps.",
      "progressionId": "ex_carioca-ladder-run",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-on stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Trailing foot crosses in front",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lead steps, trailing crosses behind",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cat-cow",
    "explainer": {
      "summary": "Rounding and arching your spine on all fours to warm up the whole back.",
      "steps": [
        "Start on all fours, hands under shoulders, knees under hips.",
        "Round your spine up and tuck your chin.",
        "Drop your belly and lift your chest.",
        "Move slowly between the two with your breath."
      ],
      "cues": [
        "Move the whole spine",
        "Slow, with breath",
        "Arms straight"
      ],
      "mistakes": [
        {
          "mistake": "Moving only the neck",
          "fix": "Move the whole spine."
        },
        {
          "mistake": "Rushing",
          "fix": "Take a full breath for each position."
        },
        {
          "mistake": "Shifting weight forward",
          "fix": "Keep hips over knees."
        }
      ],
      "breathing": "Exhale as you round, inhale as you arch.",
      "progressionId": "ex_thread-the-needle",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, back flat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Round up, chin tucked",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Belly drops, chest lifts",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_chair-pose",
    "explainer": {
      "summary": "A yoga hold sitting back as if into a chair that builds quad and glute endurance.",
      "steps": [
        "Stand with feet together or hip-width apart.",
        "Sit your hips back as if into a chair.",
        "Reach your arms up beside your ears.",
        "Hold with your weight in your heels."
      ],
      "cues": [
        "Weight in heels",
        "Arms by ears",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Knees push far past the toes",
          "fix": "Sit your hips further back."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Draw your ribs down."
        },
        {
          "mistake": "Shoulders up by the ears",
          "fix": "Relax them down."
        }
      ],
      "breathing": "Breathe slowly and steadily through the hold.",
      "progressionId": "ex_wall-sit",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips back, arms up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, weight in heels",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_chest-stretch",
    "explainer": {
      "summary": "A forearm-on-wall stretch that opens the chest and front of the shoulder.",
      "steps": [
        "Place your forearm on a wall at shoulder height.",
        "Step forward with the same-side foot.",
        "Turn your body away from the wall.",
        "Hold, then switch."
      ],
      "cues": [
        "Elbow at shoulder height",
        "Turn the body",
        "Shoulder down"
      ],
      "mistakes": [
        {
          "mistake": "Elbow too high",
          "fix": "Keep it at shoulder height."
        },
        {
          "mistake": "Shrugging",
          "fix": "Relax your shoulder down."
        },
        {
          "mistake": "Turning too far",
          "fix": "Ease in to a mild stretch."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-chest-opener",
      "progressionId": "ex_banded-chest-opener",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Forearm on wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Body turns away",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_chest-supported-dumbbell-row",
    "explainer": {
      "summary": "A row lying face down on an incline bench that strengthens the upper back without loading the lower back.",
      "steps": [
        "Lie face down on an incline bench, dumbbells hanging.",
        "Keep your chest on the pad.",
        "Row both dumbbells up, elbows back.",
        "Lower to straight arms."
      ],
      "cues": [
        "Chest stays on pad",
        "Squeeze shoulder blades",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Lifting the chest off the pad",
          "fix": "Use a lighter weight."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your elbows back, not up."
        },
        {
          "mistake": "Short range",
          "fix": "Lower to straight arms each rep."
        }
      ],
      "breathing": "Exhale as you row, inhale as you lower.",
      "tempo": "2-1-1",
      "progressionId": "ex_dumbbell-row",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down on incline bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Row dumbbells up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower to straight arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_childs-pose",
    "explainer": {
      "summary": "A kneeling rest with arms reaching forward that relaxes your back, hips and shoulders.",
      "steps": [
        "Kneel and sit back on your heels.",
        "Walk your hands forward.",
        "Rest your forehead on the floor.",
        "Breathe deeply and relax."
      ],
      "cues": [
        "Hips to heels",
        "Arms long",
        "Breathe into the back"
      ],
      "mistakes": [
        {
          "mistake": "Hips float high",
          "fix": "Widen your knees."
        },
        {
          "mistake": "Forehead cannot reach",
          "fix": "Rest it on a cushion or your fists."
        },
        {
          "mistake": "Shoulders tense",
          "fix": "Let your arms relax."
        }
      ],
      "breathing": "Deep, slow breaths into your back.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling on heels",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands walk forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Forehead down, breathe",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_clamshell",
    "explainer": {
      "summary": "Opening your top knee against a mini band while lying on your side, strengthening the outer hip.",
      "steps": [
        "Lie on your side, knees bent, a mini band above your knees.",
        "Stack your hips and rest your head on your arm.",
        "Open the top knee while your feet stay together.",
        "Close slowly."
      ],
      "cues": [
        "Hips stacked",
        "Feet together",
        "Slow close"
      ],
      "mistakes": [
        {
          "mistake": "Rolling back to open wider",
          "fix": "Open only as far as your hips stay stacked."
        },
        {
          "mistake": "Feet come apart",
          "fix": "Keep your heels touching."
        },
        {
          "mistake": "Letting the band snap shut",
          "fix": "Close over 2 seconds."
        }
      ],
      "breathing": "Exhale as you open.",
      "tempo": "2-1-1",
      "regressionId": "ex_supine-clamshell",
      "progressionId": "ex_banded-clamshell-kick",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-lying, band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Top knee opens",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Close slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_clap-push-up",
    "explainer": {
      "summary": "An explosive push-up where your hands leave the floor to clap, building upper-body power.",
      "steps": [
        "Start in a high plank, hands slightly wider than your shoulders.",
        "Lower your chest under control to a fist above the floor.",
        "Push hard so your hands leave the floor, and clap once.",
        "Land with soft elbows and go straight into the next rep."
      ],
      "cues": [
        "Explode up, land soft",
        "Body stays rigid",
        "Hands back under shoulders"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight, locked arms",
          "fix": "Bend your elbows as your hands touch down."
        },
        {
          "mistake": "Hips pike up to get height",
          "fix": "Brace so your whole body rises as one."
        },
        {
          "mistake": "Trying them too early",
          "fix": "Master the Plyo Push-up first."
        }
      ],
      "breathing": "Exhale sharply as you push off the floor.",
      "safetyNote": "Land on bent elbows, and stop if your wrists or shoulders hurt.",
      "regressionId": "ex_plyo-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lower under control",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Explode up and clap",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, elbows bent",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cobra-stretch",
    "explainer": {
      "summary": "Pressing your chest up from lying face down, stretching your abs and opening the spine.",
      "steps": [
        "Lie face down, hands under your shoulders.",
        "Press up to lift your chest.",
        "Keep your hips on the floor.",
        "Hold and breathe."
      ],
      "cues": [
        "Hips stay down",
        "Shoulders down",
        "Elbows soft"
      ],
      "mistakes": [
        {
          "mistake": "Pinching the lower back",
          "fix": "Press up less high."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your shoulders down."
        },
        {
          "mistake": "Locking the elbows",
          "fix": "Keep them slightly bent."
        }
      ],
      "breathing": "Slow breaths; relax on each breath out.",
      "safetyNote": "Stop if you feel a pinch in your lower back.",
      "progressionId": "ex_down-dog-to-cobra",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, hands under shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press chest up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, hips down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_concentration-curl",
    "explainer": {
      "summary": "A seated one-arm curl with your elbow braced on your thigh, isolating the biceps.",
      "steps": [
        "Sit with your elbow against the inside of your thigh.",
        "Let the dumbbell hang with arm straight.",
        "Curl the dumbbell to your shoulder.",
        "Lower fully."
      ],
      "cues": [
        "Elbow stays put",
        "Squeeze at top",
        "Lower fully"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the body",
          "fix": "Keep your upper body still."
        },
        {
          "mistake": "Elbow lifts off the thigh",
          "fix": "Keep it pressed in."
        },
        {
          "mistake": "Half reps",
          "fix": "Lower all the way each time."
        }
      ],
      "breathing": "Exhale as you curl, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_dumbbell-curl",
      "progressionId": "ex_preacher-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, elbow on thigh",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Curl to shoulder",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower fully",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_copenhagen-plank",
    "explainer": {
      "summary": "A side plank with your top leg on a bench, strongly working the inner thigh and obliques.",
      "steps": [
        "Lie on your side, top leg on a bench at the knee or ankle.",
        "Place your elbow under your shoulder.",
        "Lift your hips so your body is straight.",
        "Hold, then switch sides."
      ],
      "cues": [
        "Elbow under shoulder",
        "Hips high",
        "Squeeze the top leg down"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag",
          "fix": "Lift them into one line."
        },
        {
          "mistake": "Starting from the ankle",
          "fix": "Start with the knee on the bench."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Take short, steady breaths."
        }
      ],
      "breathing": "Short, steady breaths through the hold.",
      "safetyNote": "Start short and with the knee on the bench; stop if the groin hurts.",
      "regressionId": "ex_side-plank-with-hip-dips",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-lying, top leg on bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lifted into one line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cossack-pulse",
    "explainer": {
      "summary": "Small pulses at the bottom of a cossack squat that build inner-thigh strength and mobility.",
      "steps": [
        "Sit into a cossack squat on one leg, the other leg straight, toes up.",
        "Pulse a few centimetres up and down.",
        "Keep your heel down and chest up.",
        "Switch sides halfway."
      ],
      "cues": [
        "Small pulses",
        "Heel down",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Standing up too far",
          "fix": "Keep each pulse small."
        },
        {
          "mistake": "Heel lifts",
          "fix": "Stay only as deep as your heel stays down."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Lift your chest."
        }
      ],
      "breathing": "Breathe steadily in rhythm with the pulses.",
      "regressionId": "ex_side-lunge-pulse",
      "progressionId": "ex_low-cossack-pass",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Low cossack squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pulse a few centimetres",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch sides halfway",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cossack-squat",
    "explainer": {
      "summary": "A wide-stance squat onto one leg while the other stays straight, building leg strength and inner-thigh mobility.",
      "steps": [
        "Stand with your feet about twice shoulder-width apart.",
        "Shift onto one leg and squat deep, hips back.",
        "Keep the other leg straight with toes pointing up.",
        "Push back through the middle and squat to the other side."
      ],
      "cues": [
        "Heel stays down",
        "Chest up",
        "Straight leg long"
      ],
      "mistakes": [
        {
          "mistake": "Heel of the bent leg lifts",
          "fix": "Squat only as deep as your heel stays down."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hold a counterweight in front or lift your chest."
        },
        {
          "mistake": "Knee caves in",
          "fix": "Push the bent knee out over your toes."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "regressionId": "ex_lateral-lunge",
      "progressionId": "ex_barbell-cossack-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Deep squat on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Through middle, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_couch-stretch",
    "explainer": {
      "summary": "A kneeling lunge with the back shin up a wall or bench, stretching the front of the hip and thigh.",
      "steps": [
        "Kneel with your back knee near a wall or bench, shin up against it.",
        "Step the other foot forward into a lunge.",
        "Squeeze your back glute.",
        "Lift your chest until you feel the stretch at the front of the back thigh."
      ],
      "cues": [
        "Squeeze the back glute",
        "Ribs down",
        "Chest up slowly"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Squeeze the glute and tuck your tailbone."
        },
        {
          "mistake": "Too much, too soon",
          "fix": "Start with the knee further from the wall."
        },
        {
          "mistake": "Knee pressure on a hard floor",
          "fix": "Kneel on a cushion."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_low-lunge-stretch",
      "progressionId": "ex_couch-stretch-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Back shin up the wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Front foot forward, lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Chest up, glute squeezed",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_couch-stretch-pnf",
    "explainer": {
      "summary": "A couch stretch using press-and-relax PNF to go deeper into the front of the hip and thigh.",
      "steps": [
        "Set up a couch stretch, back shin against a bench or wall.",
        "Press the back foot into the support for 5 seconds.",
        "Relax, squeeze your glute and sink deeper.",
        "Repeat 2–3 times, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Squeeze the glute",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Tuck your tailbone."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_couch-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Couch stretch set up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press back foot into support",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, sink deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cow-face-arms",
    "explainer": {
      "summary": "Reaching one arm over and one under behind your back, stretching shoulders and triceps.",
      "steps": [
        "Reach one arm up and bend it behind your head.",
        "Reach the other arm behind your back from below.",
        "Try to clasp your fingers, or hold a towel.",
        "Hold, then switch."
      ],
      "cues": [
        "Stand tall",
        "Use a towel",
        "Elbow points up"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Forcing the hands together",
          "fix": "Use a towel between them."
        },
        {
          "mistake": "Head pushes forward",
          "fix": "Keep your head back against the arm."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_overhead-triceps-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One arm up, one down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands reach behind back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Clasp or hold towel",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_criss-cross-jump",
    "explainer": {
      "summary": "A light jump that alternates crossing your feet in front, building coordination and cardio.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Jump and land with one foot crossed in front.",
        "Jump out wide.",
        "Jump and cross with the other foot in front."
      ],
      "cues": [
        "Light on the balls",
        "Quick rhythm",
        "Arms relaxed"
      ],
      "mistakes": [
        {
          "mistake": "Landing flat-footed",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Same foot always in front",
          "fix": "Alternate the front foot."
        },
        {
          "mistake": "Big, heavy jumps",
          "fix": "Keep them small and quick."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "regressionId": "ex_jumping-jack",
      "progressionId": "ex_jump-rope",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet apart",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, feet cross",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Jump out, switch cross",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cross-body-mountain-climber",
    "explainer": {
      "summary": "A mountain climber that drives each knee toward the opposite elbow, working obliques and abs.",
      "steps": [
        "Start in a high plank, body in one line.",
        "Drive one knee across your body toward the opposite elbow.",
        "Return the foot and switch legs.",
        "Keep switching quickly, like running."
      ],
      "cues": [
        "Knee to opposite elbow",
        "Hips low",
        "Shoulders over hands"
      ],
      "mistakes": [
        {
          "mistake": "Hips bounce high",
          "fix": "Keep your hips level with your shoulders."
        },
        {
          "mistake": "Short knee drive",
          "fix": "Bring the knee past the middle of your body."
        },
        {
          "mistake": "Shoulders drift back",
          "fix": "Keep your hands under your shoulders."
        }
      ],
      "breathing": "Short, rhythmic breaths; exhale on each knee drive.",
      "regressionId": "ex_mountain-climber",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee drives to opposite elbow",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch legs quickly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_cross-legged-fold-pulse",
    "explainer": {
      "summary": "A cross-legged forward fold with gentle pulses that opens the glutes and lower back.",
      "steps": [
        "Sit cross-legged.",
        "Walk your hands forward.",
        "Fold over your shins and pulse gently.",
        "Switch which leg is in front halfway."
      ],
      "cues": [
        "Gentle pulses",
        "Sit bones down",
        "Relax the neck"
      ],
      "mistakes": [
        {
          "mistake": "Big, bouncy pulses",
          "fix": "Keep them small and gentle."
        },
        {
          "mistake": "Hips lift off the floor",
          "fix": "Fold less far."
        },
        {
          "mistake": "Same leg in front",
          "fix": "Switch halfway."
        }
      ],
      "breathing": "Exhale on each pulse.",
      "progressionId": "ex_pigeon-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated cross-legged",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands walk forward, fold",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pulse gently, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_crow-pose",
    "explainer": {
      "summary": "An arm balance with knees resting on your upper arms that builds wrist, arm and core strength.",
      "steps": [
        "Squat down and plant your hands shoulder-width apart.",
        "Rest your knees on the backs of your upper arms.",
        "Lean forward, eyes ahead, until your feet float.",
        "Hold, then step down."
      ],
      "cues": [
        "Spread your fingers",
        "Lean forward",
        "Look ahead"
      ],
      "mistakes": [
        {
          "mistake": "Looking down at your hands",
          "fix": "Look ahead of your hands."
        },
        {
          "mistake": "Fear of falling forward",
          "fix": "Put a cushion in front of you."
        },
        {
          "mistake": "Elbows flare out",
          "fix": "Keep them over your wrists."
        }
      ],
      "breathing": "Short, steady breaths through the hold.",
      "safetyNote": "Warm up your wrists first; stop if they hurt.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat, hands planted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees on upper arms",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lean, feet float",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_crunch",
    "explainer": {
      "summary": "A basic curl-up that lifts your shoulders off the floor to work the abs.",
      "steps": [
        "Lie on your back, knees bent, feet flat on the floor.",
        "Place your hands at your temples or cross them on your chest.",
        "Curl your shoulders off the floor toward your hips.",
        "Lower slowly to the floor."
      ],
      "cues": [
        "Ribs toward hips",
        "Chin off chest",
        "Lower back stays down"
      ],
      "mistakes": [
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your hands light or cross them on your chest."
        },
        {
          "mistake": "Sitting all the way up",
          "fix": "Lift only your shoulder blades."
        },
        {
          "mistake": "Dropping back fast",
          "fix": "Take 2 seconds to lower."
        }
      ],
      "breathing": "Exhale as you curl up, inhale as you lower.",
      "tempo": "2-1-1",
      "progressionId": "ex_weighted-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On your back, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shoulders curled off floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_crunch-with-twist",
    "explainer": {
      "summary": "A crunch that rotates one shoulder toward the opposite knee, working obliques and abs.",
      "steps": [
        "Lie on your back, knees bent, hands lightly at your temples.",
        "Curl your shoulders off the floor.",
        "Twist to turn one shoulder toward the opposite knee.",
        "Lower, then twist to the other side on the next rep."
      ],
      "cues": [
        "Shoulder to knee",
        "Elbows wide",
        "Lift then twist"
      ],
      "mistakes": [
        {
          "mistake": "Only moving the elbow",
          "fix": "Turn your shoulder and ribs, not just the arm."
        },
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your fingertips light."
        },
        {
          "mistake": "Feet lift off the floor",
          "fix": "Keep your feet flat and heavy."
        }
      ],
      "breathing": "Exhale as you twist up.",
      "tempo": "2-1-1",
      "regressionId": "ex_crunch",
      "progressionId": "ex_bicycle-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On your back, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shoulder turns to knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dead-bug",
    "explainer": {
      "summary": "A lying core exercise where opposite arm and leg lower slowly while your back stays flat.",
      "steps": [
        "Lie on your back, arms pointing at the ceiling.",
        "Lift your knees over your hips, bent to 90°.",
        "Lower one arm and the opposite leg toward the floor.",
        "Stop just above the floor, then return and switch sides."
      ],
      "cues": [
        "Lower back stays down",
        "Move slowly",
        "Exhale as you reach"
      ],
      "mistakes": [
        {
          "mistake": "Lower back lifts off the floor",
          "fix": "Shorten the reach until your back stays flat."
        },
        {
          "mistake": "Rushing the reps",
          "fix": "Take 2–3 seconds to lower each time."
        },
        {
          "mistake": "Same arm and leg move",
          "fix": "Move the opposite arm and leg together."
        }
      ],
      "breathing": "Exhale as you reach out, inhale as you return.",
      "tempo": "3-1-2",
      "regressionId": "ex_dead-bug-hold",
      "progressionId": "ex_banded-dead-bug",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Arms up, knees over hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Opposite arm and leg lowered",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return and switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dead-bug-hold",
    "explainer": {
      "summary": "A still dead bug position that builds core strength while your lower back stays flat.",
      "steps": [
        "Lie on your back, arms up, knees over your hips.",
        "Press your lower back into the floor.",
        "Reach one arm back and the opposite leg out, just above the floor.",
        "Hold, then switch sides when told."
      ],
      "cues": [
        "Lower back stays down",
        "Ribs down",
        "Keep breathing"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Raise the leg higher until your back stays flat."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out slowly and keep breathing."
        },
        {
          "mistake": "Leg touches the floor",
          "fix": "Hover the heel a few centimetres above it."
        }
      ],
      "breathing": "Breathe slowly and keep your ribs down on each breath out.",
      "progressionId": "ex_dead-bug",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Arms up, knees over hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Opposite arm and leg extended",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_deep-squat-hold",
    "explainer": {
      "summary": "A rest at the bottom of a squat that opens your hips, ankles and inner thighs.",
      "steps": [
        "Stand with feet a little wider than your hips, toes turned out.",
        "Squat all the way down, heels on the floor.",
        "Press your elbows into your inner knees.",
        "Hold, breathing slowly."
      ],
      "cues": [
        "Heels down",
        "Chest up",
        "Knees out"
      ],
      "mistakes": [
        {
          "mistake": "Heels lift",
          "fix": "Widen your stance or put a folded towel under the heels."
        },
        {
          "mistake": "Rounding the back hard",
          "fix": "Hold something in front to sit taller."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push them out with your elbows."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "regressionId": "ex_assisted-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet wide, toes out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat down, heels down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Elbows push knees out",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_deficit-dumbbell-hip-thrust",
    "explainer": {
      "summary": "A hip thrust from a raised foot position with a dumbbell, giving your glutes a longer range.",
      "steps": [
        "Sit with your upper back on a bench, feet on plates or a step.",
        "Place a dumbbell on your hips and hold it.",
        "Lower your hips below the level of your feet.",
        "Drive up and squeeze your glutes at the top."
      ],
      "cues": [
        "Chin tucked",
        "Ribs down",
        "Squeeze at the top"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back at the top",
          "fix": "Keep your chin tucked and ribs down."
        },
        {
          "mistake": "Feet too far away",
          "fix": "Set them so your shins are vertical at the top."
        },
        {
          "mistake": "Dumbbell rolls",
          "fix": "Hold it firmly with both hands."
        }
      ],
      "breathing": "Exhale as you drive up, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_weighted-glute-bridge",
      "progressionId": "ex_barbell-hip-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Back on bench, feet raised",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lowered below feet",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive up, squeeze glutes",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_deficit-single-leg-romanian-deadlift",
    "explainer": {
      "summary": "A single-leg hip hinge on a low step that lets the weight travel further, building hamstrings and glutes.",
      "steps": [
        "Stand on one leg on a low step, holding a dumbbell.",
        "Hinge forward as your free leg reaches back.",
        "Let the weight travel below the step.",
        "Squeeze your glute to stand, then switch legs."
      ],
      "cues": [
        "Hips stay square",
        "Back flat",
        "Soft standing knee"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back to go lower",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Hips rotate open",
          "fix": "Point the back toes at the floor."
        },
        {
          "mistake": "Step too high",
          "fix": "Use a 5–10 cm step."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you stand.",
      "tempo": "3-1-1",
      "regressionId": "ex_single-leg-romanian-deadlift",
      "progressionId": "ex_kettlebell-single-leg-deadlift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On step, one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge, weight below step",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_diamond-push-up",
    "explainer": {
      "summary": "A push-up with your hands close together under your chest that focuses on the triceps.",
      "steps": [
        "Place your hands under your chest, thumbs and index fingers forming a diamond.",
        "Step your feet back into a high plank, body in one line.",
        "Lower until your chest nearly touches your hands.",
        "Press back up, keeping your elbows close to your ribs."
      ],
      "cues": [
        "Elbows brush your ribs",
        "Brace your core",
        "Shoulders away from ears"
      ],
      "mistakes": [
        {
          "mistake": "Elbows flare wide",
          "fix": "Point your elbows back toward your feet."
        },
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes and brace your core."
        },
        {
          "mistake": "Wrists ache",
          "fix": "Move your hands slightly apart, or use the Close-Grip Push-up."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "safetyNote": "Stop if you feel sharp pain in your wrists or elbows.",
      "regressionId": "ex_close-grip-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands form a diamond",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Chest lowered to hands",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press up, elbows tucked",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_down-dog-to-cobra",
    "explainer": {
      "summary": "A flow from downward dog to cobra and back, stretching the whole front and back of the body.",
      "steps": [
        "Start in downward dog.",
        "Shift forward to a high plank.",
        "Lower your hips into cobra, chest up.",
        "Push back up to downward dog."
      ],
      "cues": [
        "Move with breath",
        "Shoulders down",
        "Smooth flow"
      ],
      "mistakes": [
        {
          "mistake": "Dropping into cobra",
          "fix": "Lower your hips with control."
        },
        {
          "mistake": "Shrugging in cobra",
          "fix": "Pull your shoulders down."
        },
        {
          "mistake": "Rushing",
          "fix": "Take one breath per position."
        }
      ],
      "breathing": "Inhale into cobra, exhale into downward dog.",
      "regressionId": "ex_downward-dog",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Downward dog",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower into cobra",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Push back to dog",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_downward-dog",
    "explainer": {
      "summary": "An upside-down V on hands and feet that stretches calves, hamstrings and shoulders.",
      "steps": [
        "Start in a high plank.",
        "Lift your hips high into an upside-down V.",
        "Press your heels toward the floor.",
        "Hold and pedal your feet."
      ],
      "cues": [
        "Hips high",
        "Long spine",
        "Push the floor away"
      ],
      "mistakes": [
        {
          "mistake": "Rounded back",
          "fix": "Bend your knees to lengthen your spine."
        },
        {
          "mistake": "Shoulders hunched",
          "fix": "Push the floor away."
        },
        {
          "mistake": "Forcing heels down",
          "fix": "Let them sink in their own time."
        }
      ],
      "breathing": "Slow breaths; sink a little on each breath out.",
      "progressionId": "ex_down-dog-to-cobra",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lift into V",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, pedal feet",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dragon-flag",
    "explainer": {
      "summary": "An advanced bench move that lowers a straight body from the shoulders, building very strong abs.",
      "steps": [
        "Lie on a bench and grip it behind your head.",
        "Lift your body onto your upper back, straight from shoulders to feet.",
        "Lower slowly, keeping your hips straight.",
        "Stop before you lose the line, then lift again."
      ],
      "cues": [
        "Straight as a board",
        "Lower slowly",
        "Grip the bench hard"
      ],
      "mistakes": [
        {
          "mistake": "Bending at the hips",
          "fix": "Use bent knees until you can hold a straight line."
        },
        {
          "mistake": "Dropping fast",
          "fix": "Take 3–5 seconds to lower."
        },
        {
          "mistake": "Resting on the neck",
          "fix": "Keep your weight on your upper back."
        }
      ],
      "breathing": "Exhale as you lift, breathe steadily as you lower.",
      "tempo": "4-0-1",
      "safetyNote": "An advanced move: stop if you feel neck or lower back pain.",
      "regressionId": "ex_lying-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying on bench, gripping",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Body straight on upper back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, hips straight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dragon-lunge-to-hip-flexor-reach",
    "explainer": {
      "summary": "A long, low lunge with an overhead reach that stretches the hip flexors and quads.",
      "steps": [
        "Step into a very long, low lunge.",
        "Sink your hips toward the floor.",
        "Reach the same-side arm as the back leg up and back.",
        "Return and repeat, then switch sides."
      ],
      "cues": [
        "Sink the hips",
        "Squeeze the back glute",
        "Reach long"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Squeeze the back glute and keep your ribs down."
        },
        {
          "mistake": "Front heel lifts",
          "fix": "Step the front foot further forward."
        },
        {
          "mistake": "Bouncing in the stretch",
          "fix": "Move slowly in and out."
        }
      ],
      "breathing": "Exhale as you sink and reach.",
      "regressionId": "ex_half-kneeling-hip-flexor-reach",
      "progressionId": "ex_kneeling-sissy-squat-to-hip-extension",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Long, low lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips sink, arm reaches back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_drop-step-shuffle",
    "explainer": {
      "summary": "A step back at an angle into a quick shuffle, training defensive footwork and hip turns.",
      "steps": [
        "Stand in a low athletic stance.",
        "Open one hip and step that foot back at an angle.",
        "Shuffle two quick steps that way.",
        "Return to the centre and repeat to the other side."
      ],
      "cues": [
        "Open the hip",
        "Stay low",
        "Feet never cross"
      ],
      "mistakes": [
        {
          "mistake": "Standing up on the drop step",
          "fix": "Keep your hips low."
        },
        {
          "mistake": "Crossing the feet",
          "fix": "Shuffle with a gap between your feet."
        },
        {
          "mistake": "Turning the whole body",
          "fix": "Open the hip; keep your chest toward the front."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "regressionId": "ex_lateral-shuffle",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Athletic stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Drop step back at angle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Shuffle two steps",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-bench-press",
    "explainer": {
      "summary": "A flat-bench press with dumbbells that builds chest, shoulders and triceps.",
      "steps": [
        "Lie on the bench, dumbbells over your chest.",
        "Plant your feet on the floor.",
        "Lower the dumbbells to chest level, elbows at 45°.",
        "Press up until your arms are straight."
      ],
      "cues": [
        "Elbows at 45°",
        "Shoulder blades back",
        "Feet planted"
      ],
      "mistakes": [
        {
          "mistake": "Elbows flare to 90°",
          "fix": "Tuck them to about 45°."
        },
        {
          "mistake": "Bouncing at the bottom",
          "fix": "Pause briefly at chest level."
        },
        {
          "mistake": "Lifting the hips",
          "fix": "Keep your glutes on the bench."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you press.",
      "tempo": "2-1-1",
      "regressionId": "ex_dumbbell-floor-press",
      "progressionId": "ex_barbell-bench-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells over chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower to chest level",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press up straight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-clean",
    "explainer": {
      "summary": "An explosive pull of dumbbells from your knees to your shoulders, building full-body power.",
      "steps": [
        "Hold dumbbells at your knees, hips back.",
        "Jump your hips forward and shrug.",
        "Pull the dumbbells up close to your body.",
        "Drop under and catch them on your shoulders, then lower."
      ],
      "cues": [
        "Hips do the work",
        "Dumbbells stay close",
        "Soft catch"
      ],
      "mistakes": [
        {
          "mistake": "Curling with the arms",
          "fix": "Drive with your hips and shrug."
        },
        {
          "mistake": "Dumbbells swing out",
          "fix": "Keep them close to your body."
        },
        {
          "mistake": "Catching on straight legs",
          "fix": "Bend your knees as you catch."
        }
      ],
      "breathing": "Exhale sharply as you drive up.",
      "regressionId": "ex_dumbbell-deadlift",
      "progressionId": "ex_dumbbell-clean-jerk",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips drive, shrug",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch on shoulders",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-clean-jerk",
    "explainer": {
      "summary": "A clean to the shoulders followed by a dip-and-drive jerk overhead, a full-body power lift.",
      "steps": [
        "Clean the dumbbells from your knees to your shoulders.",
        "Dip your knees and drive the dumbbells up.",
        "Dip again to catch them on locked arms.",
        "Stand tall, then lower."
      ],
      "cues": [
        "Dip, drive, dip",
        "Lock arms overhead",
        "Stand tall to finish"
      ],
      "mistakes": [
        {
          "mistake": "Pressing with the arms",
          "fix": "Let the leg drive move the weights."
        },
        {
          "mistake": "Soft elbows overhead",
          "fix": "Lock your arms on the catch."
        },
        {
          "mistake": "Lowering fast",
          "fix": "Lower to the shoulders, then the knees, with control."
        }
      ],
      "breathing": "Exhale sharply on the drive.",
      "safetyNote": "Use light weights and clear space overhead.",
      "regressionId": "ex_dumbbell-push-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Dip and drive up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch on locked arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-cuban-press",
    "explainer": {
      "summary": "An upright row, rotation and press with light dumbbells that strengthens the shoulder rotators.",
      "steps": [
        "Hold light dumbbells and pull them up, elbows to shoulder height.",
        "Rotate your forearms up until vertical.",
        "Press overhead.",
        "Reverse each step on the way down."
      ],
      "cues": [
        "Very light weights",
        "Elbows at shoulder height",
        "Slow rotation"
      ],
      "mistakes": [
        {
          "mistake": "Weights too heavy",
          "fix": "Use 1–4 kg."
        },
        {
          "mistake": "Elbows drop during rotation",
          "fix": "Keep them at shoulder height."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause at each step."
        }
      ],
      "breathing": "Exhale as you press, inhale as you lower.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Upright row, elbows high",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Forearms rotate up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press overhead",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-curl",
    "explainer": {
      "summary": "A standing curl with dumbbells that builds the biceps.",
      "steps": [
        "Stand with dumbbells at your sides, palms forward.",
        "Keep your elbows by your ribs.",
        "Curl the dumbbells to your shoulders.",
        "Lower slowly."
      ],
      "cues": [
        "Elbows by ribs",
        "No swinging",
        "Lower slowly"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the body",
          "fix": "Use a lighter weight."
        },
        {
          "mistake": "Elbows drift forward",
          "fix": "Keep them by your sides."
        },
        {
          "mistake": "Dropping the weights",
          "fix": "Lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you curl, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_band-curl",
      "progressionId": "ex_dumbbell-zottman-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at sides",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Curl to shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-floor-press",
    "explainer": {
      "summary": "A dumbbell press lying on the floor that builds chest and triceps with a shoulder-friendly range.",
      "steps": [
        "Lie on the floor, knees bent, dumbbells at your chest.",
        "Press straight up.",
        "Lower until your upper arms touch the floor.",
        "Pause, then press again."
      ],
      "cues": [
        "Elbows at 45°",
        "Pause on the floor",
        "Press straight up"
      ],
      "mistakes": [
        {
          "mistake": "Bouncing elbows off the floor",
          "fix": "Pause with the arms resting."
        },
        {
          "mistake": "Elbows flare to 90°",
          "fix": "Tuck them to about 45°."
        },
        {
          "mistake": "Wrists bend back",
          "fix": "Keep wrists straight over elbows."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you press.",
      "tempo": "2-1-1",
      "progressionId": "ex_dumbbell-bench-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On floor, dumbbells at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press straight up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, arms touch floor",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-fly",
    "explainer": {
      "summary": "Opening your arms wide with dumbbells on a bench to stretch and strengthen the chest.",
      "steps": [
        "Lie on the bench, dumbbells above your chest, palms facing.",
        "Keep a soft bend in your elbows.",
        "Open your arms wide until you feel your chest stretch.",
        "Bring them back up as if hugging."
      ],
      "cues": [
        "Soft elbows",
        "Hug a big tree",
        "Control the stretch"
      ],
      "mistakes": [
        {
          "mistake": "Lowering too deep",
          "fix": "Stop at chest level."
        },
        {
          "mistake": "Bending the elbows a lot",
          "fix": "Keep the same soft bend."
        },
        {
          "mistake": "Weights too heavy",
          "fix": "Use a weight you can control."
        }
      ],
      "breathing": "Inhale as you open, exhale as you hug up.",
      "tempo": "3-0-1",
      "regressionId": "ex_banded-chest-fly",
      "progressionId": "ex_cable-crossover",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells above chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms open wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hug back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800039,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-goblet-squat",
    "explainer": {
      "summary": "A squat holding one dumbbell at your chest that builds legs and keeps your torso upright.",
      "steps": [
        "Hold one dumbbell upright at your chest, both hands under the top end.",
        "Stand with feet shoulder-width apart, toes slightly out.",
        "Squat down to parallel or below.",
        "Stand up by pushing through your whole foot."
      ],
      "cues": [
        "Dumbbell close to chest",
        "Elbows inside knees",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Dumbbell drifts away",
          "fix": "Keep it touching your chest."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out."
        },
        {
          "mistake": "Heels lift",
          "fix": "Keep your weight mid-foot."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_dumbbell-thruster",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbell at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat to parallel or below",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up tall",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-jefferson-curl",
    "explainer": {
      "summary": "A slow roll down through the spine holding a very light weight, building back and hamstring flexibility.",
      "steps": [
        "Stand on a step, holding a very light dumbbell.",
        "Tuck your chin and roll down one vertebra at a time.",
        "Let the weight hang below your feet.",
        "Roll back up the same way, head last."
      ],
      "cues": [
        "Very light weight",
        "Slow, one vertebra",
        "Knees straight, not locked"
      ],
      "mistakes": [
        {
          "mistake": "Weight too heavy",
          "fix": "Start with 2–5 kg or no weight."
        },
        {
          "mistake": "Rolling fast",
          "fix": "Take 5 seconds down and 5 up."
        },
        {
          "mistake": "Bending the knees to go deeper",
          "fix": "Keep your legs straight."
        }
      ],
      "breathing": "Breathe out as you roll down, in as you roll up.",
      "tempo": "5-1-5",
      "safetyNote": "Very light and slow; skip it if you have back pain.",
      "regressionId": "ex_standing-forward-fold-pulse",
      "progressionId": "ex_wide-leg-jefferson-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing on step, weight held",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rolled down, weight below feet",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Roll up, head last",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-kickback",
    "explainer": {
      "summary": "Extending a dumbbell back from a bent-over position, isolating the triceps.",
      "steps": [
        "Support yourself on a bench, upper arm parallel to the floor.",
        "Hold the dumbbell with elbow bent to 90°.",
        "Extend the dumbbell back until your arm is straight.",
        "Lower back to 90°."
      ],
      "cues": [
        "Upper arm still",
        "Squeeze at the back",
        "Back flat"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the weight",
          "fix": "Use a lighter dumbbell."
        },
        {
          "mistake": "Upper arm drops",
          "fix": "Keep it parallel to the floor."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep a flat back."
        }
      ],
      "breathing": "Exhale as you extend.",
      "tempo": "2-1-1",
      "regressionId": "ex_band-triceps-pushdown",
      "progressionId": "ex_overhead-dumbbell-triceps-extension",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bent over, elbow at 90°",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arm extends back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower to 90°",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-overhead-squat",
    "explainer": {
      "summary": "A squat with dumbbells locked overhead that challenges legs, shoulders and core control.",
      "steps": [
        "Press two light dumbbells overhead with straight arms.",
        "Stand with feet shoulder-width apart.",
        "Squat down, keeping the dumbbells over your shoulders.",
        "Stand up with your arms still straight."
      ],
      "cues": [
        "Arms straight",
        "Weights over shoulders",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Arms drift forward",
          "fix": "Squat less deep until you can keep them stacked."
        },
        {
          "mistake": "Elbows bend",
          "fix": "Lock your arms straight."
        },
        {
          "mistake": "Dumbbells too heavy",
          "fix": "Start very light."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "3-0-1",
      "safetyNote": "Use light weights; stop if you feel a pinch in the shoulder.",
      "regressionId": "ex_bodyweight-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells overhead, arms straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat, weights stay stacked",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up tall",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-pistol-squat",
    "explainer": {
      "summary": "A one-leg squat with a light dumbbell held as a counterweight, building single-leg strength.",
      "steps": [
        "Stand on one leg, holding a light dumbbell at your chest.",
        "Reach the other leg forward off the floor.",
        "Squat down on the standing leg as deep as you control.",
        "Stand up, then switch legs."
      ],
      "cues": [
        "Weight forward for balance",
        "Heel stays down",
        "Knee over toes"
      ],
      "mistakes": [
        {
          "mistake": "Heel lifts",
          "fix": "Squat only as deep as your heel stays down."
        },
        {
          "mistake": "Knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Falling back at the bottom",
          "fix": "Push the dumbbell further forward."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "3-0-1",
      "safetyNote": "Use a box or bench behind you until you can control the bottom.",
      "regressionId": "ex_single-leg-squat-to-bench",
      "progressionId": "ex_pistol-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One leg, dumbbell forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Deep squat, leg reaches forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up on one leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-pullover",
    "explainer": {
      "summary": "Lowering one dumbbell behind your head and pulling it back, working lats and chest.",
      "steps": [
        "Lie on a bench, holding one dumbbell over your chest with both hands.",
        "Keep a slight bend in your elbows.",
        "Lower it behind your head.",
        "Pull it back over your chest."
      ],
      "cues": [
        "Ribs down",
        "Slight elbow bend",
        "Control the stretch"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Lowering too far",
          "fix": "Stop when your arms are level with your head."
        },
        {
          "mistake": "Bending the elbows a lot",
          "fix": "Keep the same slight bend."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you pull.",
      "tempo": "3-0-1",
      "regressionId": "ex_straight-arm-pulldown",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbell over chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower behind head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull back over chest",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-push-press",
    "explainer": {
      "summary": "A dumbbell press driven by a small knee dip, building shoulder strength and power.",
      "steps": [
        "Hold dumbbells at your shoulders.",
        "Dip your knees slightly.",
        "Drive up and press the dumbbells overhead.",
        "Lower to your shoulders with control."
      ],
      "cues": [
        "Short dip",
        "Drive through legs",
        "Lock out overhead"
      ],
      "mistakes": [
        {
          "mistake": "Deep squat dip",
          "fix": "Dip only a few centimetres."
        },
        {
          "mistake": "Pressing before the drive",
          "fix": "Let the legs start the movement."
        },
        {
          "mistake": "Arching the back",
          "fix": "Brace your core."
        }
      ],
      "breathing": "Exhale on the drive.",
      "regressionId": "ex_dumbbell-shoulder-press",
      "progressionId": "ex_dumbbell-clean-jerk",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Short dip",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive, press overhead",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-row",
    "explainer": {
      "summary": "A bent-over row with two dumbbells that strengthens the lats and upper back.",
      "steps": [
        "Hold a dumbbell in each hand and hinge forward with a flat back.",
        "Let your arms hang straight.",
        "Row both dumbbells to your lower ribs.",
        "Lower under control."
      ],
      "cues": [
        "Back flat",
        "Elbows back",
        "Squeeze shoulder blades"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge less and keep a flat back."
        },
        {
          "mistake": "Jerking the weights",
          "fix": "Row smoothly."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your elbows back, not up."
        }
      ],
      "breathing": "Exhale as you row, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_chest-supported-dumbbell-row",
      "progressionId": "ex_pendlay-row",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hinged, dumbbells hanging",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Row to lower ribs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower under control",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-scaption-raise",
    "explainer": {
      "summary": "Raising light dumbbells forward and out at an angle, strengthening the shoulders in a joint-friendly line.",
      "steps": [
        "Stand with light dumbbells, thumbs up.",
        "Raise your arms forward and out at 30°.",
        "Stop at shoulder height.",
        "Lower slowly."
      ],
      "cues": [
        "Thumbs up",
        "Arms at 30°",
        "Shoulders down"
      ],
      "mistakes": [
        {
          "mistake": "Shrugging",
          "fix": "Keep your shoulders down."
        },
        {
          "mistake": "Raising too high",
          "fix": "Stop at shoulder height."
        },
        {
          "mistake": "Weights too heavy",
          "fix": "Use 1–5 kg."
        }
      ],
      "breathing": "Exhale as you raise.",
      "tempo": "2-1-1",
      "regressionId": "ex_front-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells down, thumbs up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Raise forward and out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-shrug",
    "explainer": {
      "summary": "Lifting your shoulders straight up while holding dumbbells, strengthening the upper traps.",
      "steps": [
        "Stand with dumbbells at your sides.",
        "Lift your shoulders straight up toward your ears.",
        "Pause at the top.",
        "Lower slowly."
      ],
      "cues": [
        "Straight up",
        "Pause at the top",
        "Arms relaxed"
      ],
      "mistakes": [
        {
          "mistake": "Rolling the shoulders",
          "fix": "Lift straight up and down."
        },
        {
          "mistake": "Bending the elbows",
          "fix": "Keep your arms straight and relaxed."
        },
        {
          "mistake": "Short pause",
          "fix": "Hold one second at the top."
        }
      ],
      "breathing": "Exhale as you shrug.",
      "tempo": "2-1-1",
      "progressionId": "ex_farmer-carry",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at sides",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shoulders lift to ears",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-skull-crusher",
    "explainer": {
      "summary": "Lowering dumbbells beside your head and extending back up, isolating the triceps.",
      "steps": [
        "Lie on the bench, dumbbells above your chest, palms facing.",
        "Keep your upper arms still.",
        "Bend your elbows to lower the dumbbells beside your head.",
        "Extend back up."
      ],
      "cues": [
        "Upper arms still",
        "Elbows point up",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Elbows flare out",
          "fix": "Keep them pointing at the ceiling."
        },
        {
          "mistake": "Upper arms swing",
          "fix": "Only move at the elbow."
        },
        {
          "mistake": "Weights too heavy",
          "fix": "Use a weight you control."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you extend.",
      "tempo": "2-0-1",
      "regressionId": "ex_band-triceps-pushdown",
      "progressionId": "ex_overhead-dumbbell-triceps-extension",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells above chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower beside head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Extend back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dumbbell-zottman-curl",
    "explainer": {
      "summary": "Curling up palms up and lowering palms down, working biceps and forearms.",
      "steps": [
        "Curl the dumbbells up with palms facing up.",
        "At the top, turn your palms down.",
        "Lower slowly with palms down.",
        "Turn them back up at the bottom."
      ],
      "cues": [
        "Elbows by ribs",
        "Slow lowering",
        "Turn at the top"
      ],
      "mistakes": [
        {
          "mistake": "Swinging",
          "fix": "Use a lighter weight."
        },
        {
          "mistake": "Rushing the lowering",
          "fix": "Take 3 seconds down."
        },
        {
          "mistake": "Turning halfway",
          "fix": "Turn only at the top and bottom."
        }
      ],
      "breathing": "Exhale as you curl, inhale as you lower.",
      "tempo": "3-1-1",
      "regressionId": "ex_hammer-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Palms up, curl up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Palms turn down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, palms down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_dynamic-pigeon-flow",
    "explainer": {
      "summary": "A flow from downward dog into pigeon and back that opens the glutes and hip flexors.",
      "steps": [
        "Start in downward dog.",
        "Bring one knee forward behind the same wrist into pigeon.",
        "Fold over the front leg.",
        "Press back to downward dog; repeat, then switch legs."
      ],
      "cues": [
        "Hips square",
        "Move with breath",
        "Ease into it"
      ],
      "mistakes": [
        {
          "mistake": "Forcing the front knee down",
          "fix": "Raise your hips with a cushion."
        },
        {
          "mistake": "Hips tilt to one side",
          "fix": "Keep both hips level."
        },
        {
          "mistake": "Rushing the flow",
          "fix": "Take 2–3 breaths in each position."
        }
      ],
      "breathing": "Exhale as you fold into pigeon.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_pigeon-stretch",
      "progressionId": "ex_elevated-pigeon-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Downward dog",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee forward into pigeon",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Fold, then back to dog",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_elevated-adductor-lift",
    "explainer": {
      "summary": "Lifting your bottom leg up to a bench from a side-lying position, strengthening the inner thigh.",
      "steps": [
        "Lie on your side, top leg resting on a bench.",
        "Keep the bottom leg underneath.",
        "Lift the bottom leg up to touch the bench.",
        "Lower slowly, then switch sides."
      ],
      "cues": [
        "Lift with inner thigh",
        "Hips stacked",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Rolling back",
          "fix": "Stack your hips."
        },
        {
          "mistake": "Swinging the leg",
          "fix": "Lift and lower over 2 seconds."
        },
        {
          "mistake": "Bench too high",
          "fix": "Use a lower bench."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_side-kneeling-adductor-lift",
      "progressionId": "ex_copenhagen-plank",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-lying, top leg on bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bottom leg lifts to bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_elevated-pigeon-pnf-stretch",
    "explainer": {
      "summary": "A pigeon stretch with the front shin on a bench, using press-and-relax PNF to open the glute.",
      "steps": [
        "Put your front shin across a bench in a pigeon position.",
        "Press the shin down into the bench for 5 seconds.",
        "Relax and fold a little deeper.",
        "Repeat 2–3 times, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Hips square",
        "Fold from the hips"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold with a long spine."
        },
        {
          "mistake": "Knee pain",
          "fix": "Move the front foot closer to your hips."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_pigeon-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Front shin on bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press shin into bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, fold deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_elevated-pnf-hamstring-stretch",
    "explainer": {
      "summary": "A hinge over one heel raised on a box, using press-and-relax PNF to lengthen the hamstring.",
      "steps": [
        "Put one heel on a box, leg straight.",
        "Hinge forward over it with a flat back.",
        "Press the heel down into the box for 5 seconds.",
        "Relax and hinge deeper; repeat, then switch."
      ],
      "cues": [
        "Hips square",
        "Press, then relax",
        "Back flat"
      ],
      "mistakes": [
        {
          "mistake": "Box too high",
          "fix": "Use a box below hip height."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hinge from your hips."
        },
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-hamstring-stretch",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Heel on box, leg straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press heel into box",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, hinge deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_elevated-weighted-toe-reach",
    "explainer": {
      "summary": "A slow roll down from a step with a light weight, stretching your hamstrings and back.",
      "steps": [
        "Stand on a step or box, holding a light dumbbell.",
        "Roll down slowly, chin first.",
        "Reach the weight below your feet.",
        "Roll back up one segment at a time."
      ],
      "cues": [
        "Light weight",
        "Slow roll",
        "Legs straight, not locked"
      ],
      "mistakes": [
        {
          "mistake": "Weight too heavy",
          "fix": "Use 2–5 kg or no weight."
        },
        {
          "mistake": "Bouncing at the bottom",
          "fix": "Hold still for a breath."
        },
        {
          "mistake": "Rolling up fast",
          "fix": "Take 5 seconds to stand."
        }
      ],
      "breathing": "Breathe out as you roll down.",
      "tempo": "5-1-5",
      "safetyNote": "Very light and slow; skip it if you have back pain.",
      "regressionId": "ex_standing-forward-fold-pulse",
      "progressionId": "ex_dumbbell-jefferson-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On step, weight held",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rolled down, weight below feet",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Roll up slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_explosive-banded-side-lying-abduction",
    "explainer": {
      "summary": "A fast side-lying leg kick against a mini band that builds outer-hip power.",
      "steps": [
        "Lie on your side, mini band around your ankles.",
        "Stack your hips.",
        "Kick the top leg up fast.",
        "Lower slowly, then switch sides."
      ],
      "cues": [
        "Fast up, slow down",
        "Hips stacked",
        "Toes forward"
      ],
      "mistakes": [
        {
          "mistake": "Rolling back",
          "fix": "Stack your hips."
        },
        {
          "mistake": "Dropping the leg",
          "fix": "Lower over 2 seconds."
        },
        {
          "mistake": "Toes turn up",
          "fix": "Keep them pointing forward."
        }
      ],
      "breathing": "Exhale sharply as you kick.",
      "tempo": "2-0-1",
      "regressionId": "ex_banded-standing-abduction",
      "progressionId": "ex_jumping-side-kick",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-lying, band on ankles",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Top leg kicks up fast",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_extended-side-angle-pose",
    "explainer": {
      "summary": "A wide-stance yoga pose with a long side reach that stretches inner thighs and side body.",
      "steps": [
        "Stand wide, front toes forward, back foot angled in.",
        "Bend your front knee over the ankle.",
        "Rest your forearm on your thigh or hand on the floor.",
        "Reach the top arm over your ear; hold, then switch."
      ],
      "cues": [
        "Knee over ankle",
        "Long line, foot to fingers",
        "Chest open"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Push it toward your little toe."
        },
        {
          "mistake": "Leaning heavily on the arm",
          "fix": "Rest the forearm lightly."
        },
        {
          "mistake": "Chest collapses down",
          "fix": "Turn your chest toward the ceiling."
        }
      ],
      "breathing": "Slow, steady breaths.",
      "regressionId": "ex_reclined-bound-angle-pose",
      "progressionId": "ex_triangle-pose",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, front knee bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Forearm on thigh",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Top arm reaches over",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_fast-feet",
    "explainer": {
      "summary": "Tiny, very fast steps on the spot that build foot speed and raise your heart rate.",
      "steps": [
        "Stand in a quarter squat, feet hip-width apart.",
        "Run on the spot with tiny, very fast steps.",
        "Stay on the balls of your feet.",
        "Pump your arms and keep your chest up."
      ],
      "cues": [
        "Tiny steps",
        "Light on the balls",
        "Arms pumping"
      ],
      "mistakes": [
        {
          "mistake": "Big, slow steps",
          "fix": "Lift your feet only a few centimetres."
        },
        {
          "mistake": "Heels touch down",
          "fix": "Stay on the balls of your feet."
        },
        {
          "mistake": "Standing upright",
          "fix": "Keep a slight bend in your knees."
        }
      ],
      "breathing": "Short, quick breaths; keep breathing.",
      "regressionId": "ex_jog-in-place",
      "progressionId": "ex_reactive-fast-feet",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Quarter squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Tiny fast steps",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Keep going, arms pumping",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_figure-4-glute-stretch",
    "explainer": {
      "summary": "A lying stretch with one ankle over the opposite knee that opens the glute.",
      "steps": [
        "Lie on your back, knees bent.",
        "Cross one ankle over the other knee.",
        "Pull the bottom thigh toward you.",
        "Hold, then switch."
      ],
      "cues": [
        "Flex the top foot",
        "Head down",
        "Relax the shoulders"
      ],
      "mistakes": [
        {
          "mistake": "Lifting the head",
          "fix": "Keep your head on the floor; use a strap if needed."
        },
        {
          "mistake": "Top foot floppy",
          "fix": "Flex the foot to protect the knee."
        },
        {
          "mistake": "Pulling hard",
          "fix": "Ease in to a mild stretch."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_seated-figure-4-stretch",
      "progressionId": "ex_standing-figure-4-dynamic-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, ankle over knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pull thigh toward you",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_figure-4-windshield-wipers",
    "explainer": {
      "summary": "A seated drop of the knees to one side into a figure-4, warming up hip rotation.",
      "steps": [
        "Sit with knees bent, feet wide, hands behind you.",
        "Drop both knees to one side.",
        "Cross the top ankle over the bottom knee into a figure-4.",
        "Lift back up and repeat, then switch."
      ],
      "cues": [
        "Chest tall",
        "Move slowly",
        "Knees fall gently"
      ],
      "mistakes": [
        {
          "mistake": "Slamming the knees down",
          "fix": "Lower them with control."
        },
        {
          "mistake": "Feet too close together",
          "fix": "Set your feet wider than your hips."
        },
        {
          "mistake": "Slumping back",
          "fix": "Press your hands down and lift your chest."
        }
      ],
      "breathing": "Exhale as the knees drop.",
      "progressionId": "ex_90-90-hip-switch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, feet wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees drop, figure-4",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lift up, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_fire-hydrant",
    "explainer": {
      "summary": "Lifting one bent knee out to the side from all fours, strengthening the outer hip and glute.",
      "steps": [
        "Start on hands and knees.",
        "Keep your back flat.",
        "Lift one knee out to the side, knee bent.",
        "Lower slowly, then switch."
      ],
      "cues": [
        "Back flat",
        "Hips level",
        "Lift from the hip"
      ],
      "mistakes": [
        {
          "mistake": "Leaning away",
          "fix": "Keep your weight even."
        },
        {
          "mistake": "Rushing",
          "fix": "Lift and lower over 2 seconds."
        },
        {
          "mistake": "Arching the back",
          "fix": "Brace your core."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "progressionId": "ex_banded-fire-hydrant",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee lifts to side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_floor-angels",
    "explainer": {
      "summary": "Sliding your arms up and down on the floor that improves shoulder mobility and posture.",
      "steps": [
        "Lie on your back, knees bent.",
        "Place your arms in a goalpost shape on the floor.",
        "Slide your arms up overhead, keeping them on the floor.",
        "Slide them back down."
      ],
      "cues": [
        "Arms stay down",
        "Lower back down",
        "Slow slides"
      ],
      "mistakes": [
        {
          "mistake": "Arms lift off the floor",
          "fix": "Slide less far."
        },
        {
          "mistake": "Lower back arches",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 3 seconds each way."
        }
      ],
      "breathing": "Exhale as the arms slide up.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, arms in goalpost",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms slide overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Slide back down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_flutter-kicks",
    "explainer": {
      "summary": "A lying move with small, fast up-and-down leg kicks that works abs and hip flexors.",
      "steps": [
        "Lie on your back, hands under your hips.",
        "Lift both legs a few centimetres off the floor.",
        "Kick your legs up and down in small, quick movements.",
        "Keep going until time is up."
      ],
      "cues": [
        "Lower back down",
        "Small kicks",
        "Toes pointed"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Raise your legs a little higher."
        },
        {
          "mistake": "Big, slow kicks",
          "fix": "Keep the kicks small and quick."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily through the set."
        }
      ],
      "breathing": "Breathe steadily; do not hold your breath.",
      "progressionId": "ex_scissor-kicks",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg up, one down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch quickly, keep kicking",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_foam-roller-t-spine-opener",
    "explainer": {
      "summary": "Leaning your upper back over a foam roller to open the mid back.",
      "steps": [
        "Lie back over a roller placed across your mid back.",
        "Hands behind your head, hips on the floor.",
        "Let your upper back extend over the roller, then curl back up.",
        "Move the roller up a few centimetres and repeat."
      ],
      "cues": [
        "Mid back only",
        "Hips down",
        "Elbows close"
      ],
      "mistakes": [
        {
          "mistake": "Roller on the lower back",
          "fix": "Keep it above your bottom ribs."
        },
        {
          "mistake": "Pulling on the neck",
          "fix": "Support your head lightly."
        },
        {
          "mistake": "Arching from the lower back",
          "fix": "Keep your ribs down."
        }
      ],
      "breathing": "Exhale as you extend over the roller.",
      "safetyNote": "Keep the roller off your lower back and neck.",
      "regressionId": "ex_back-roll",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Roller across mid back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Extend back over roller",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Curl up, move roller",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_forearm-plank-rock",
    "explainer": {
      "summary": "A forearm plank that rocks forward and back, adding a moving challenge for your abs.",
      "steps": [
        "Start in a plank on your forearms, body in one line.",
        "Push from your toes to shift your body forward over your elbows.",
        "Rock back past the start position.",
        "Keep rocking slowly without losing the line."
      ],
      "cues": [
        "Move from the toes",
        "Hips stay in line",
        "Brace your core"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag as you rock",
          "fix": "Squeeze your glutes the whole time."
        },
        {
          "mistake": "Rocking too far",
          "fix": "Move only a few centimetres each way."
        },
        {
          "mistake": "Fast, jerky rocking",
          "fix": "Use a slow, even rhythm."
        }
      ],
      "breathing": "Breathe steadily; exhale as you rock forward.",
      "regressionId": "ex_plank",
      "progressionId": "ex_extended-plank",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Plank on forearms",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rock forward over elbows",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock back past start",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_frog-jump",
    "explainer": {
      "summary": "A jump forward from a deep wide squat that builds leg power and hip mobility.",
      "steps": [
        "Sit into a deep, wide squat, fingers touching the floor.",
        "Jump forward and up.",
        "Land softly back in the deep squat.",
        "Touch the floor and jump again."
      ],
      "cues": [
        "Low wide squat",
        "Chest up",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees and sink into the squat."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Lift your chest as you touch the floor."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out over your toes."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jump-squat",
      "progressionId": "ex_consecutive-broad-jumps",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Deep wide squat, fingers down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump forward and up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land back in squat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_frog-pump",
    "explainer": {
      "summary": "A short, fast glute bridge with soles together and knees open, targeting your glutes.",
      "steps": [
        "Lie on your back, soles together, knees open.",
        "Pull your heels close to your hips.",
        "Drive your hips up and squeeze your glutes.",
        "Lower and repeat quickly."
      ],
      "cues": [
        "Squeeze at the top",
        "Knees stay open",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Stop when your hips are level with your thighs."
        },
        {
          "mistake": "Feet drift apart",
          "fix": "Press the soles together."
        },
        {
          "mistake": "Half lifts",
          "fix": "Squeeze fully at the top of each rep."
        }
      ],
      "breathing": "Exhale on each lift.",
      "regressionId": "ex_glute-bridge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Soles together, knees open",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips driven up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower and repeat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_frog-stretch",
    "explainer": {
      "summary": "An all-fours stretch with knees wide apart that opens the inner thighs and hips.",
      "steps": [
        "Kneel on all fours.",
        "Slide your knees wide apart, ankles in line with your knees.",
        "Lower onto your forearms.",
        "Rock your hips gently back and forward."
      ],
      "cues": [
        "Ankles in line with knees",
        "Back flat",
        "Rock gently"
      ],
      "mistakes": [
        {
          "mistake": "Knees too wide too soon",
          "fix": "Start narrower and widen slowly."
        },
        {
          "mistake": "Feet drift together",
          "fix": "Keep shins parallel, ankles behind knees."
        },
        {
          "mistake": "Knee pain on a hard floor",
          "fix": "Kneel on a mat or cushions."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_partner-pnf-frog-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, knees wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower to forearms",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock hips back gently",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_frogger",
    "explainer": {
      "summary": "A jump from plank into a deep squat and back, working legs, core and cardio.",
      "steps": [
        "Start in a high plank.",
        "Jump your feet forward outside your hands into a deep squat.",
        "Lift your chest so you look forward.",
        "Jump back to the plank and repeat."
      ],
      "cues": [
        "Feet outside hands",
        "Chest up in the squat",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Feet land behind the hands",
          "fix": "Jump far enough to land beside your hands."
        },
        {
          "mistake": "Rounded back in the squat",
          "fix": "Lift your chest and look forward."
        },
        {
          "mistake": "Hips sag in the plank",
          "fix": "Brace as your feet land back."
        }
      ],
      "breathing": "Exhale on each jump.",
      "safetyNote": "Land softly; stop if your knees or wrists hurt.",
      "regressionId": "ex_squat-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet land outside hands",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Jump back to plank",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_front-back-line-hops",
    "explainer": {
      "summary": "Quick two-foot hops forward and back over a line, building foot speed and calf springiness.",
      "steps": [
        "Stand behind a line, feet together.",
        "Hop forward over the line.",
        "Hop back over it.",
        "Keep going as fast as you can."
      ],
      "cues": [
        "On the balls",
        "Short contacts",
        "Feet together"
      ],
      "mistakes": [
        {
          "mistake": "Landing heavy",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Hopping too high",
          "fix": "Keep hops low and quick."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Stand tall with soft knees."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_pogo-jumps",
      "progressionId": "ex_side-to-side-line-hops",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together behind line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hop forward over",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hop back over",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_front-raise",
    "explainer": {
      "summary": "Raising dumbbells straight in front to shoulder height, strengthening the front of the shoulders.",
      "steps": [
        "Hold dumbbells in front of your thighs.",
        "Keep your arms straight with soft elbows.",
        "Raise them to shoulder height.",
        "Lower slowly."
      ],
      "cues": [
        "No swinging",
        "Stop at shoulders",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the body",
          "fix": "Use a lighter weight."
        },
        {
          "mistake": "Raising too high",
          "fix": "Stop at shoulder height."
        },
        {
          "mistake": "Arching the back",
          "fix": "Brace your core."
        }
      ],
      "breathing": "Exhale as you raise.",
      "tempo": "2-1-1",
      "regressionId": "ex_banded-front-raise",
      "progressionId": "ex_plate-front-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at thighs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Raise to shoulder height",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800040,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_front-split-hold",
    "explainer": {
      "summary": "A supported front split hold that stretches the front leg hamstring and back leg hip flexor.",
      "steps": [
        "Start in a lunge, hands on blocks or a chair.",
        "Slide the front heel forward and the back knee back.",
        "Lower only as far as you can keep your hips square.",
        "Hold, then switch."
      ],
      "cues": [
        "Hips square",
        "Hands support you",
        "Back knee straight-ish"
      ],
      "mistakes": [
        {
          "mistake": "Hips twist open",
          "fix": "Lower less and square your hips."
        },
        {
          "mistake": "Dropping into the split",
          "fix": "Slide down slowly with support."
        },
        {
          "mistake": "Front knee locked hard",
          "fix": "Keep a micro-bend."
        }
      ],
      "breathing": "Slow breaths; sink a little on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_half-split-stretch",
      "progressionId": "ex_elevated-front-split",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lunge, hands on blocks",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs slide apart",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, hips square",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-band-bicycle-crunch",
    "explainer": {
      "summary": "A bicycle crunch pedalling against a mini band, adding load for abs and obliques.",
      "steps": [
        "Loop a mini band around your feet and lie on your back.",
        "Put your hands lightly by your head.",
        "Pedal your legs against the band.",
        "Rotate each elbow toward the opposite knee."
      ],
      "cues": [
        "Rotate from the ribs",
        "Full leg extension",
        "Shoulders up"
      ],
      "mistakes": [
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your hands light."
        },
        {
          "mistake": "Short pedals",
          "fix": "Extend each leg fully against the band."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause on each twist."
        }
      ],
      "breathing": "Exhale on each twist.",
      "regressionId": "ex_bicycle-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on feet, shoulders up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Elbow meets opposite knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-band-curtsy-lunge",
    "explainer": {
      "summary": "A curtsy lunge with a mini band above the knees, working glutes and quads.",
      "steps": [
        "Put a mini band above your knees.",
        "Step one leg diagonally behind the other.",
        "Lower into a curtsy lunge.",
        "Return and alternate."
      ],
      "cues": [
        "Front knee over toes",
        "Chest up",
        "Hips square"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Push it out against the band."
        },
        {
          "mistake": "Stepping too far across",
          "fix": "Step diagonally, not fully behind."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_curtsy-lunge",
      "progressionId": "ex_jumping-curtsy-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Curtsy lunge down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-band-hip-flexion",
    "explainer": {
      "summary": "Lifting one knee to hip height against a mini band, strengthening the hip flexors.",
      "steps": [
        "Loop a mini band around your feet.",
        "Stand tall, holding a wall if needed.",
        "Lift one knee to hip height against the band.",
        "Lower slowly, then switch."
      ],
      "cues": [
        "Stand tall",
        "Knee to hip height",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back to lift",
          "fix": "Stand tall and lift lower."
        },
        {
          "mistake": "Dropping the leg",
          "fix": "Lower over 2 seconds."
        },
        {
          "mistake": "Standing knee locked",
          "fix": "Keep a soft knee."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_standing-knee-raise",
      "progressionId": "ex_banded-leg-drive",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on feet, standing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee lifts to hip",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-band-knees-to-chest",
    "explainer": {
      "summary": "Pulling both knees to your chest against a mini band while lying down, working abs and hip flexors.",
      "steps": [
        "Loop a mini band around your feet and lie on your back.",
        "Lift your legs long off the floor.",
        "Pull both knees to your chest against the band.",
        "Extend slowly."
      ],
      "cues": [
        "Lower back down",
        "Slow extension",
        "Knees to chest"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Extend your legs higher."
        },
        {
          "mistake": "Band snaps the legs out",
          "fix": "Extend over 2 seconds."
        },
        {
          "mistake": "Head strains forward",
          "fix": "Rest your head down."
        }
      ],
      "breathing": "Exhale as the knees come in.",
      "tempo": "2-0-1",
      "regressionId": "ex_reverse-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on feet, legs long",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees pulled to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Extend slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800036,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-band-monster-walk",
    "explainer": {
      "summary": "Wide diagonal steps in a half squat with a mini band, strengthening the glutes and outer hips.",
      "steps": [
        "Put a mini band above your knees or ankles.",
        "Sit into a half squat.",
        "Walk forward with wide diagonal steps, keeping tension.",
        "Walk backward the same way."
      ],
      "cues": [
        "Stay low",
        "Wide steps",
        "Band stays tight"
      ],
      "mistakes": [
        {
          "mistake": "Standing up tall",
          "fix": "Keep your half squat."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push them out against the band."
        },
        {
          "mistake": "Short steps",
          "fix": "Step wide and diagonal."
        }
      ],
      "breathing": "Breathe steadily with your steps.",
      "regressionId": "ex_banded-lateral-walk",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on, half squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Diagonal step forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Walk backward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800035,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-band-scissor-kicks",
    "explainer": {
      "summary": "Scissor kicks against a mini band around the feet, adding load for abs and hip flexors.",
      "steps": [
        "Loop a mini band around your feet and lie on your back.",
        "Lift your legs a little off the floor.",
        "Cross and uncross your legs against the band.",
        "Keep alternating."
      ],
      "cues": [
        "Lower back down",
        "Legs straight",
        "Control the band"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Raise your legs a little higher."
        },
        {
          "mistake": "Bent knees",
          "fix": "Keep your legs long."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily."
        }
      ],
      "breathing": "Breathe steadily; do not hold your breath.",
      "regressionId": "ex_scissor-kicks",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Band on feet, legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs cross",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Uncross, keep going",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_glute-bridge",
    "explainer": {
      "summary": "A lying hip lift that strengthens your glutes and the backs of your thighs.",
      "steps": [
        "Lie on your back, knees bent, feet flat and hip-width apart.",
        "Squeeze your glutes and lift your hips.",
        "Stop when your body is straight from shoulders to knees.",
        "Lower slowly to the floor."
      ],
      "cues": [
        "Squeeze your glutes",
        "Push through your heels",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back at the top",
          "fix": "Stop at a straight line and keep your ribs down."
        },
        {
          "mistake": "Pushing through the toes",
          "fix": "Drive through your heels."
        },
        {
          "mistake": "Knees fall in or out",
          "fix": "Keep your knees in line with your feet."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_glute-bridge-hold",
      "progressionId": "ex_single-leg-glute-bridge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On your back, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lifted, glutes squeezed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly to floor",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_goblet-lunge",
    "explainer": {
      "summary": "A reverse lunge holding a weight at your chest, building leg strength with an upright torso.",
      "steps": [
        "Hold a kettlebell or dumbbell at your chest.",
        "Step back into a lunge.",
        "Lower until your back knee nearly touches the floor.",
        "Drive through your front foot back to standing."
      ],
      "cues": [
        "Weight close to chest",
        "Chest up",
        "Front knee over toes"
      ],
      "mistakes": [
        {
          "mistake": "Weight drifts forward",
          "fix": "Keep it touching your chest."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Short lunge",
          "fix": "Lower until your back knee nearly touches."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_forward-lunge",
      "progressionId": "ex_overhead-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Weight at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step back, knee nearly down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive back to standing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_goblet-squat",
    "explainer": {
      "summary": "A squat holding a kettlebell at your chest that builds legs and keeps your torso upright.",
      "steps": [
        "Hold a kettlebell by the handle sides at your chest.",
        "Stand with feet shoulder-width apart, toes slightly out.",
        "Squat down between your heels.",
        "Drive up to standing."
      ],
      "cues": [
        "Bell close to chest",
        "Elbows inside knees",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Bell drifts away from the body",
          "fix": "Keep it touching your chest."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out."
        },
        {
          "mistake": "Heels lift",
          "fix": "Keep your weight mid-foot."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_kettlebell-front-rack-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kettlebell at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat between heels",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive up to standing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_good-morning",
    "explainer": {
      "summary": "A barbell hip hinge that builds strong hamstrings, glutes and lower back.",
      "steps": [
        "Place a light bar on your upper back, feet hip-width apart.",
        "Soften your knees.",
        "Push your hips back until your torso is near level with the floor.",
        "Drive your hips forward to stand."
      ],
      "cues": [
        "Hips back",
        "Back flat",
        "Bar stays still"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Bending the knees too much",
          "fix": "Keep a soft, fixed bend."
        },
        {
          "mistake": "Bar too heavy",
          "fix": "Start with an empty bar."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you stand.",
      "tempo": "3-0-1",
      "safetyNote": "Start light; stop if you feel sharp pain in your lower back.",
      "regressionId": "ex_bodyweight-good-morning",
      "progressionId": "ex_barbell-romanian-deadlift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bar on back, standing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips back, torso level",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive hips forward to stand",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_half-kneeling-hamstring-glide-pnf",
    "explainer": {
      "summary": "A kneeling hamstring glide using press-and-relax PNF to lengthen the hamstring.",
      "steps": [
        "Kneel on one knee, front leg straight.",
        "Glide your hips back to a firm stretch.",
        "Press the front heel down into the floor for 5 seconds.",
        "Relax and glide a little further; repeat, then switch."
      ],
      "cues": [
        "Back flat",
        "Press, then relax",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge from your hips."
        },
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_runners-hamstring-glide",
      "progressionId": "ex_elevated-pnf-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, front leg straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press heel into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, glide further",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_half-kneeling-hip-flexor-reach",
    "explainer": {
      "summary": "A kneeling hip flexor stretch with an overhead side reach that opens the hip and side body.",
      "steps": [
        "Kneel on one knee and squeeze your back glute.",
        "Shift your hips forward.",
        "Reach the arm on the kneeling side up and over.",
        "Return and repeat, then switch sides."
      ],
      "cues": [
        "Squeeze the glute",
        "Reach up and over",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back to reach",
          "fix": "Keep your ribs down as you reach."
        },
        {
          "mistake": "Losing the glute squeeze",
          "fix": "Squeeze before every reach."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Exhale as you reach.",
      "regressionId": "ex_hip-flexor-stretch",
      "progressionId": "ex_kneeling-hip-flexor-reach-with-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Half-kneeling, glute squeezed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips shift forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Arm reaches up and over",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_half-moon-pose",
    "explainer": {
      "summary": "A one-leg yoga balance with the body open sideways, building hip strength and balance.",
      "steps": [
        "From triangle, bend your front knee.",
        "Place your hand on the floor or a block ahead.",
        "Straighten the standing leg and lift the back leg to hip height.",
        "Open your chest and top arm; hold, then switch."
      ],
      "cues": [
        "Hips stacked",
        "Back leg strong",
        "Use a block"
      ],
      "mistakes": [
        {
          "mistake": "Hips roll forward",
          "fix": "Stack the top hip over the bottom."
        },
        {
          "mistake": "Standing knee locked hard",
          "fix": "Keep a micro-bend."
        },
        {
          "mistake": "Reaching too far for the floor",
          "fix": "Use a block or a chair."
        }
      ],
      "breathing": "Slow, steady breaths.",
      "regressionId": "ex_tree-pose",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hand on block ahead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Back leg lifts",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Chest and arm open",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_half-split-stretch",
    "explainer": {
      "summary": "A kneeling stretch over one straight leg that lengthens the hamstring.",
      "steps": [
        "Kneel on one knee and straighten the other leg in front, heel down.",
        "Place your hands beside the front leg.",
        "Hinge forward over the straight leg with a flat back.",
        "Hold and breathe, then switch."
      ],
      "cues": [
        "Back flat",
        "Hips over back knee",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back to reach",
          "fix": "Hinge from your hips; use blocks under your hands."
        },
        {
          "mistake": "Hips drift forward",
          "fix": "Keep your hips stacked over the back knee."
        },
        {
          "mistake": "Locking the front knee hard",
          "fix": "Keep a micro-bend."
        }
      ],
      "breathing": "Slow breaths; fold a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_runners-hamstring-glide",
      "progressionId": "ex_front-split-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, front leg straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge over front leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, back flat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hand-release-push-up",
    "explainer": {
      "summary": "A push-up with a full stop on the floor, so every rep uses the full range.",
      "steps": [
        "Start in a high plank, hands under your shoulders.",
        "Lower your whole body until your chest and thighs touch the floor.",
        "Lift your hands off the floor for one second, then place them back.",
        "Press up as one solid plank until your arms are straight."
      ],
      "cues": [
        "Chest and hips rise together",
        "Full stop at the bottom",
        "Squeeze your glutes"
      ],
      "mistakes": [
        {
          "mistake": "Hips rise before the chest",
          "fix": "Brace your core and lift as one unit."
        },
        {
          "mistake": "Hands barely leave the floor",
          "fix": "Lift them clearly, 2–3 cm."
        },
        {
          "mistake": "Neck reaching forward",
          "fix": "Keep your eyes on the floor."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "regressionId": "ex_knee-push-up",
      "progressionId": "ex_explosive-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, arms straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Body flat, hands lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press up as one unit",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_handstand-hold",
    "explainer": {
      "summary": "Holding a handstand against a wall that builds shoulder strength and body control.",
      "steps": [
        "Face a wall and place your hands about 10–15 cm from it.",
        "Kick up into a handstand.",
        "Stack your shoulders over your hands.",
        "Hold with straight arms and a tight body."
      ],
      "cues": [
        "Push tall",
        "Squeeze legs together",
        "Ribs in"
      ],
      "mistakes": [
        {
          "mistake": "Banana-shaped back",
          "fix": "Squeeze your glutes and pull your ribs in."
        },
        {
          "mistake": "Bent arms",
          "fix": "Lock your elbows straight."
        },
        {
          "mistake": "Unsafe exit",
          "fix": "Practise stepping or rolling out first."
        }
      ],
      "breathing": "Short, steady breaths through the hold.",
      "safetyNote": "Learn a safe exit first; stop if your wrists or shoulders hurt.",
      "regressionId": "ex_wall-walk",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands near wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Kick up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, stacked and tight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hanging-adductor-squeeze-with-rotation",
    "explainer": {
      "summary": "A hanging knee raise to each side with a squeeze between the knees, working obliques and inner thighs.",
      "steps": [
        "Hang from a bar, a ball or towel between your knees.",
        "Raise your knees and rotate them to one side.",
        "Lower with control.",
        "Raise them to the other side."
      ],
      "cues": [
        "Squeeze the ball",
        "No swinging",
        "Shoulders down"
      ],
      "mistakes": [
        {
          "mistake": "Swinging",
          "fix": "Pause in a still hang."
        },
        {
          "mistake": "Dropping the ball",
          "fix": "Squeeze the whole time."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your shoulders down."
        }
      ],
      "breathing": "Exhale as the knees rise.",
      "regressionId": "ex_hanging-knee-raise",
      "progressionId": "ex_hanging-leg-raise-with-adductor-squeeze",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hanging, ball between knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees raise to one side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hanging-leg-raise",
    "explainer": {
      "summary": "A hanging lift of straight legs that builds strong abs, hip flexors and grip.",
      "steps": [
        "Hang from the bar, hands shoulder-width apart.",
        "Pull your shoulders down away from your ears.",
        "Lift your straight legs to hip height or higher.",
        "Lower slowly without swinging."
      ],
      "cues": [
        "No swinging",
        "Shoulders down",
        "Legs straight"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the body",
          "fix": "Pause in a still hang between reps."
        },
        {
          "mistake": "Bending the knees",
          "fix": "Use the Hanging Knee Raise until straight legs feel easy."
        },
        {
          "mistake": "Dropping the legs",
          "fix": "Take 2–3 seconds to lower."
        }
      ],
      "breathing": "Exhale as the legs rise, inhale as they lower.",
      "tempo": "3-0-1",
      "regressionId": "ex_hanging-knee-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dead hang from bar",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Straight legs to hip height",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, no swing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hanging-leg-raise-with-adductor-squeeze",
    "explainer": {
      "summary": "A hanging leg raise squeezing a ball between your knees, working abs and inner thighs.",
      "steps": [
        "Hang from a bar, a ball or towel between your knees.",
        "Pull your shoulders down.",
        "Raise your legs, squeezing your knees together.",
        "Lower slowly."
      ],
      "cues": [
        "Squeeze the ball",
        "No swinging",
        "Shoulders down"
      ],
      "mistakes": [
        {
          "mistake": "Swinging",
          "fix": "Pause in a still hang."
        },
        {
          "mistake": "Dropping the ball",
          "fix": "Squeeze the whole time."
        },
        {
          "mistake": "Dropping the legs",
          "fix": "Lower over 2–3 seconds."
        }
      ],
      "breathing": "Exhale as the legs rise.",
      "tempo": "3-0-1",
      "regressionId": "ex_hanging-knee-raise",
      "progressionId": "ex_hanging-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hanging, ball between knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs raise, squeeze",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hanging-pike-hold",
    "explainer": {
      "summary": "A hang with straight legs held up in front, building abs, hip flexors and grip strength.",
      "steps": [
        "Hang from the bar, hands shoulder-width apart.",
        "Pull your shoulders down away from your ears.",
        "Lift your straight legs to hip height or higher.",
        "Hold, then lower slowly."
      ],
      "cues": [
        "Legs straight",
        "Shoulders down",
        "Hold still"
      ],
      "mistakes": [
        {
          "mistake": "Swinging into the hold",
          "fix": "Start from a still hang."
        },
        {
          "mistake": "Knees bend",
          "fix": "Hold the legs lower but straight."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your shoulders down."
        }
      ],
      "breathing": "Short, steady breaths through the hold.",
      "progressionId": "ex_l-sit-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dead hang from bar",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Straight legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hanging-single-leg-adductor-raise",
    "explainer": {
      "summary": "A hanging lift of one straight leg out to the side, working inner thighs and abs.",
      "steps": [
        "Hang from a bar.",
        "Pull your shoulders down.",
        "Raise one straight leg out to the side and up.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "No swinging",
        "Leg straight",
        "Shoulders down"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the body",
          "fix": "Pause in a still hang."
        },
        {
          "mistake": "Bending the knee",
          "fix": "Keep it straight, even if it lifts lower."
        },
        {
          "mistake": "Dropping the leg",
          "fix": "Lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as the leg rises.",
      "tempo": "2-0-1",
      "regressionId": "ex_hanging-knee-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dead hang",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg raises out to side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_happy-baby-pose",
    "explainer": {
      "summary": "A lying hold of the feet with knees toward the armpits that opens the hips and inner thighs.",
      "steps": [
        "Lie on your back.",
        "Bring your knees toward your armpits.",
        "Hold the outside of your feet, soles to the ceiling.",
        "Pull gently and rock side to side."
      ],
      "cues": [
        "Soles to ceiling",
        "Tailbone down",
        "Gentle rock"
      ],
      "mistakes": [
        {
          "mistake": "Tailbone lifts",
          "fix": "Pull less and let the hips sink."
        },
        {
          "mistake": "Cannot reach the feet",
          "fix": "Hold your shins or use a strap."
        },
        {
          "mistake": "Head lifts",
          "fix": "Rest your head on the floor."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, knees up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hold feet, soles up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock gently side to side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_heel-tap-crunch",
    "explainer": {
      "summary": "A small side-to-side crunch where you reach for each heel, working your obliques.",
      "steps": [
        "Lie on your back, knees bent, feet flat and hip-width apart.",
        "Lift your shoulders off the floor, arms by your sides.",
        "Reach one hand down to tap the same-side heel.",
        "Reach to the other side, keeping your shoulders up."
      ],
      "cues": [
        "Shoulders stay up",
        "Side bend, not twist",
        "Chin off chest"
      ],
      "mistakes": [
        {
          "mistake": "Dropping the head between taps",
          "fix": "Keep your shoulders lifted the whole set."
        },
        {
          "mistake": "Feet too far away",
          "fix": "Bring your heels closer so you can reach them."
        },
        {
          "mistake": "Tucking the chin hard",
          "fix": "Keep a fist of space under your chin."
        }
      ],
      "breathing": "Exhale on each tap.",
      "regressionId": "ex_crunch",
      "progressionId": "ex_oblique-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Shoulders lifted, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hand taps same-side heel",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reach to the other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_high-knees",
    "explainer": {
      "summary": "Running on the spot with knees driven to hip height, raising your heart rate fast.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Run on the spot, driving each knee up to hip height.",
        "Land lightly on the balls of your feet.",
        "Pump your arms in time with your legs."
      ],
      "cues": [
        "Knees to hip height",
        "Stay tall",
        "Quick, light feet"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back",
          "fix": "Keep your chest tall and lean slightly forward."
        },
        {
          "mistake": "Knees stay low",
          "fix": "Drive each knee up to hip height."
        },
        {
          "mistake": "Heavy landings",
          "fix": "Land on the balls of your feet."
        }
      ],
      "breathing": "Short, rhythmic breaths in time with your steps.",
      "regressionId": "ex_marching-in-place",
      "progressionId": "ex_jumping-lateral-high-knees",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One knee to hip height",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch fast, pump arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_high-plank",
    "explainer": {
      "summary": "A plank on straight arms that builds core, shoulder and chest endurance.",
      "steps": [
        "Place your hands under your shoulders, fingers pointing forward.",
        "Step your feet back, legs straight, toes tucked under.",
        "Hold your body in one line from head to heels.",
        "Keep breathing until time is up."
      ],
      "cues": [
        "Push the floor away",
        "Brace your core",
        "Squeeze your glutes",
        "Soft elbows"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes and brace your core."
        },
        {
          "mistake": "Shoulders sink between the shoulder blades",
          "fix": "Push the floor away to spread your upper back."
        },
        {
          "mistake": "Locked, hyperextended elbows",
          "fix": "Keep a slight bend in your elbows."
        }
      ],
      "breathing": "Take short, steady breaths through the whole hold.",
      "progressionId": "ex_plank-shoulder-tap",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands under shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Body in one line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, keep breathing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hip-airplane",
    "explainer": {
      "summary": "A single-leg balance where you rotate your pelvis open and closed, building hip control.",
      "steps": [
        "Stand on one leg and hinge forward, the other leg straight back.",
        "Rotate your pelvis open toward the ceiling.",
        "Rotate it back closed toward the floor.",
        "Keep your standing knee soft and steady; switch legs."
      ],
      "cues": [
        "Standing knee soft",
        "Turn from the hip",
        "Slow and steady"
      ],
      "mistakes": [
        {
          "mistake": "Losing balance",
          "fix": "Lightly touch a wall or chair."
        },
        {
          "mistake": "Turning only the shoulders",
          "fix": "Rotate the pelvis over the standing leg."
        },
        {
          "mistake": "Knee wobbles",
          "fix": "Keep it over your middle toes."
        }
      ],
      "breathing": "Breathe slowly and steadily.",
      "regressionId": "ex_single-leg-balance-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Single-leg hinge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pelvis rotates open",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pelvis rotates closed",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hip-cars",
    "explainer": {
      "summary": "Slow, controlled circles of the knee at the edge of your range, improving active hip mobility.",
      "steps": [
        "Stand tall holding a wall, one knee lifted.",
        "Draw the biggest circle you can with the knee: up, out, back.",
        "Bring it around and down.",
        "Keep the rest of your body still; reverse, then switch."
      ],
      "cues": [
        "Body stays still",
        "Biggest circle possible",
        "Slow, 5–10 seconds"
      ],
      "mistakes": [
        {
          "mistake": "Leaning or twisting",
          "fix": "Brace your core and hold the wall."
        },
        {
          "mistake": "Rushing the circle",
          "fix": "Take 5–10 seconds per circle."
        },
        {
          "mistake": "Small range",
          "fix": "Go to the edge of your range."
        }
      ],
      "breathing": "Breathe slowly through each circle.",
      "regressionId": "ex_hip-circles",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, knee lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee circles out and back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Knee returns down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hip-circles",
    "explainer": {
      "summary": "Big standing circles with your hips that loosen the hips and lower back.",
      "steps": [
        "Stand with feet hip-width apart, hands on hips.",
        "Draw big circles with your hips.",
        "Keep your shoulders above your feet.",
        "Reverse direction halfway."
      ],
      "cues": [
        "Big circles",
        "Shoulders still",
        "Soft knees"
      ],
      "mistakes": [
        {
          "mistake": "Small, fast circles",
          "fix": "Make them big and slow."
        },
        {
          "mistake": "Moving the shoulders",
          "fix": "Keep your upper body still."
        },
        {
          "mistake": "Always the same direction",
          "fix": "Reverse halfway through."
        }
      ],
      "breathing": "Breathe slowly and move with your breath.",
      "progressionId": "ex_hip-cars",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands on hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips circle forward and around",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reverse direction",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hip-flexor-stretch",
    "explainer": {
      "summary": "A kneeling lunge stretch that lengthens the front of the hip.",
      "steps": [
        "Kneel on one knee, the other foot forward.",
        "Tuck your pelvis under and squeeze your back glute.",
        "Shift your hips forward until you feel the front of the back hip stretch.",
        "Hold, then switch sides."
      ],
      "cues": [
        "Tuck the pelvis",
        "Squeeze the glute",
        "Chest tall"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Tuck your tailbone and keep your ribs down."
        },
        {
          "mistake": "Leaning far forward",
          "fix": "Keep your chest tall over your hips."
        },
        {
          "mistake": "Knee hurts on the floor",
          "fix": "Kneel on a cushion."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_couch-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, one foot forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pelvis tucked, glute squeezed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hips shift forward, hold",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hip-gate-opener",
    "explainer": {
      "summary": "A standing knee lift that circles out to the side, warming up and opening the hips.",
      "steps": [
        "Stand tall, hold a wall if needed.",
        "Lift one knee to the front to hip height.",
        "Circle it out to the side and lower it.",
        "Alternate legs, then reverse the direction."
      ],
      "cues": [
        "Stand tall",
        "Big, slow circle",
        "Hips stay level"
      ],
      "mistakes": [
        {
          "mistake": "Leaning to one side",
          "fix": "Hold a wall and stand tall."
        },
        {
          "mistake": "Small, quick circles",
          "fix": "Make each circle big and slow."
        },
        {
          "mistake": "Always the same direction",
          "fix": "Reverse halfway through."
        }
      ],
      "breathing": "Breathe steadily with the movement.",
      "regressionId": "ex_hip-circles",
      "progressionId": "ex_hip-cars",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee lifts to the front",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Knee circles out, lowers",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hollow-body-hold",
    "explainer": {
      "summary": "A lying hold with shoulders and legs lifted that builds deep core strength.",
      "steps": [
        "Lie on your back, arms overhead, legs straight.",
        "Press your lower back into the floor.",
        "Lift your shoulders and legs a few centimetres off the floor.",
        "Hold, keeping your lower back down."
      ],
      "cues": [
        "Lower back down",
        "Reach long",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Lower back lifts off the floor",
          "fix": "Raise your legs higher or bend your knees."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe slowly and keep your ribs down."
        },
        {
          "mistake": "Neck strains",
          "fix": "Look at your toes, chin slightly tucked."
        }
      ],
      "breathing": "Breathe slowly; keep your ribs down on each breath out.",
      "regressionId": "ex_dead-bug-hold",
      "progressionId": "ex_hollow-body-rock",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On your back, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shoulders and legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, lower back down",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_hollow-body-rock",
    "explainer": {
      "summary": "A hollow hold that rocks gently forward and back, building core strength and body control.",
      "steps": [
        "Lie on your back and press your lower back into the floor.",
        "Lift your shoulders and legs, arms reaching overhead.",
        "Rock gently from shoulders to hips like a banana.",
        "Keep the same shape the whole time."
      ],
      "cues": [
        "Lower back down",
        "Keep the banana shape",
        "Small rocks"
      ],
      "mistakes": [
        {
          "mistake": "Shape breaks while rocking",
          "fix": "Make the rocks smaller."
        },
        {
          "mistake": "Lower back arches",
          "fix": "Lift your legs higher or bend the knees."
        },
        {
          "mistake": "Rocking with the head",
          "fix": "Keep your neck still, chin slightly tucked."
        }
      ],
      "breathing": "Breathe steadily; exhale as you rock forward.",
      "regressionId": "ex_hollow-body-hold",
      "progressionId": "ex_superman-to-hollow-rock",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hollow hold, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rock forward onto hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock back onto shoulders",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_horse-stance-hold",
    "explainer": {
      "summary": "A wide, low squat hold that builds strength and endurance in your quads and inner thighs.",
      "steps": [
        "Stand with feet about twice shoulder-width apart, toes forward.",
        "Sink your hips until your thighs are nearly parallel.",
        "Push your knees out over your toes.",
        "Hold with your chest up."
      ],
      "cues": [
        "Knees out",
        "Chest up",
        "Weight in heels"
      ],
      "mistakes": [
        {
          "mistake": "Knees cave in",
          "fix": "Push them out over your toes."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall over your hips."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, toes forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sink until thighs nearly parallel",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, knees out",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_in-and-out-feet",
    "explainer": {
      "summary": "Fast steps out wide and back in on the spot that build foot speed and coordination.",
      "steps": [
        "Stand with your feet together, knees soft.",
        "Step out wide right, then left.",
        "Step back in right, then left.",
        "Keep a fast, steady rhythm."
      ],
      "cues": [
        "Light on the balls",
        "Out-out, in-in",
        "Arms relaxed"
      ],
      "mistakes": [
        {
          "mistake": "Flat-footed steps",
          "fix": "Stay on the balls of your feet."
        },
        {
          "mistake": "Losing the pattern",
          "fix": "Slow down, then build speed."
        },
        {
          "mistake": "Standing tall and stiff",
          "fix": "Keep a slight bend in your knees."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "progressionId": "ex_ladder-in-and-out-hops",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step out wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Step back in",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_inchworm",
    "explainer": {
      "summary": "A walk from standing to plank and back that warms up hamstrings, shoulders and core.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Hinge forward and place your hands on the floor, knees soft.",
        "Walk your hands out to a high plank.",
        "Walk your hands back to your feet and stand up."
      ],
      "cues": [
        "Legs as straight as comfy",
        "Small hand steps",
        "Brace in the plank"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag in the plank",
          "fix": "Brace your core before walking back."
        },
        {
          "mistake": "Locking the knees hard",
          "fix": "Bend them as much as you need to reach the floor."
        },
        {
          "mistake": "Rushing",
          "fix": "Take small, steady hand steps."
        }
      ],
      "breathing": "Breathe steadily; exhale as you walk into the plank.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, hinge to floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands walked out to plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Walk back and stand",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_incline-dumbbell-press",
    "explainer": {
      "summary": "A dumbbell press on an incline bench that targets the upper chest and front shoulders.",
      "steps": [
        "Set the bench to about 30°.",
        "Start with dumbbells at shoulder height.",
        "Press up and slightly together.",
        "Lower with control."
      ],
      "cues": [
        "Elbows at 45°",
        "Shoulder blades back",
        "Feet planted"
      ],
      "mistakes": [
        {
          "mistake": "Bench too steep",
          "fix": "Lower the angle to about 30°."
        },
        {
          "mistake": "Elbows flare to 90°",
          "fix": "Tuck them to about 45°."
        },
        {
          "mistake": "Bouncing at the bottom",
          "fix": "Pause briefly at shoulder level."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you press.",
      "tempo": "2-1-1",
      "regressionId": "ex_dumbbell-bench-press",
      "progressionId": "ex_incline-barbell-bench-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Incline bench, dumbbells at shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press up and together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower with control",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_incline-push-up",
    "explainer": {
      "summary": "A push-up with your hands on a bench, an easier angle for building up to full push-ups.",
      "steps": [
        "Place your hands on the bench edge, slightly wider than your shoulders.",
        "Walk your feet back until your body forms one straight line.",
        "Lower your chest to the bench edge.",
        "Press back until your arms are straight."
      ],
      "cues": [
        "Brace your core",
        "Elbows at 45°",
        "Eyes just ahead of hands"
      ],
      "mistakes": [
        {
          "mistake": "Hips pike up",
          "fix": "Squeeze your glutes and keep one line."
        },
        {
          "mistake": "Elbows flare out",
          "fix": "Tuck them to about 45° from your body."
        },
        {
          "mistake": "Bench slides away",
          "fix": "Push it against a wall or use a fixed surface."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push away.",
      "tempo": "2-1-1",
      "progressionId": "ex_push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands on bench, body straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Chest lowered to bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press back to straight arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jump-rope",
    "explainer": {
      "summary": "Skipping with a rope that builds rhythm, calf endurance and cardio fitness.",
      "steps": [
        "Hold the handles, rope behind your heels.",
        "Turn the rope with your wrists, elbows close to your sides.",
        "Hop just high enough for the rope to pass under.",
        "Land softly on the balls of your feet."
      ],
      "cues": [
        "Small hops",
        "Turn with wrists",
        "Elbows close"
      ],
      "mistakes": [
        {
          "mistake": "Jumping too high",
          "fix": "Hop only 2–3 cm off the floor."
        },
        {
          "mistake": "Big arm circles",
          "fix": "Turn the rope with your wrists."
        },
        {
          "mistake": "Rope too long",
          "fix": "Adjust it so the handles reach your armpits."
        }
      ],
      "breathing": "Breathe steadily; find a relaxed rhythm.",
      "progressionId": "ex_jump-rope-sprint",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Rope behind heels",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Small hop, rope passes under",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, keep rhythm",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jump-squat",
    "explainer": {
      "summary": "A squat that explodes into a vertical jump, building leg power.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Squat down until your thighs are near parallel.",
        "Jump up as high as you can, arms swinging.",
        "Land softly and sink into the next squat."
      ],
      "cues": [
        "Explode up",
        "Land soft",
        "Knees over toes"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees and sink your hips."
        },
        {
          "mistake": "Knees cave on landing",
          "fix": "Push your knees out."
        },
        {
          "mistake": "Shallow squat",
          "fix": "Load the jump with a full squat."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_squat-to-tuck-jump",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat to parallel",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump up explosively",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft into squat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jump-squat-to-jumping-lunge",
    "explainer": {
      "summary": "A jump squat followed by a jumping lunge switch, a hard leg power and cardio combo.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Squat and jump straight up, landing softly.",
        "Jump into a lunge, then switch legs in the air once.",
        "Jump your feet together and repeat."
      ],
      "cues": [
        "Land soft",
        "Chest up",
        "Knees over toes"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees on every landing."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Rushing, sloppy lunges",
          "fix": "Slow down until each landing is steady."
        }
      ],
      "breathing": "Exhale on each jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jump-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Jump squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Land in a lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch legs, feet together",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jumping-jack",
    "explainer": {
      "summary": "A classic jump that opens arms and legs together, raising your heart rate as a warm-up.",
      "steps": [
        "Stand with feet together, arms by your sides.",
        "Jump your feet out wide as your arms swing overhead.",
        "Jump back to feet together, arms down.",
        "Keep a steady rhythm."
      ],
      "cues": [
        "Light on your feet",
        "Soft knees",
        "Full arm swing"
      ],
      "mistakes": [
        {
          "mistake": "Landing flat-footed",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Half arm swings",
          "fix": "Bring your hands all the way overhead."
        },
        {
          "mistake": "Locked knees",
          "fix": "Keep a slight bend on each landing."
        }
      ],
      "breathing": "Breathe in rhythm; exhale every few jumps.",
      "progressionId": "ex_jumping-jack-punches",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together, arms down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet wide, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back to start",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jumping-jack-to-cross-punch",
    "explainer": {
      "summary": "A jumping jack followed by two cross-body punches, working shoulders, obliques and cardio.",
      "steps": [
        "Stand with feet together, hands up by your chin.",
        "Do one jumping jack.",
        "Land with feet wide and punch across your body with each arm.",
        "Jump your feet in and repeat."
      ],
      "cues": [
        "Pivot into each punch",
        "Hands back to chin",
        "Light feet"
      ],
      "mistakes": [
        {
          "mistake": "Punching with only the arm",
          "fix": "Rotate your chest with each punch."
        },
        {
          "mistake": "Locking the elbows",
          "fix": "Punch to a soft elbow."
        },
        {
          "mistake": "Heavy landings",
          "fix": "Land on the balls of your feet."
        }
      ],
      "breathing": "Exhale sharply on each punch.",
      "regressionId": "ex_jumping-jack",
      "progressionId": "ex_jumping-jack-punches",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together, hands up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jumping jack",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Feet wide, cross punches",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jumping-lunge-to-squat",
    "explainer": {
      "summary": "Two jumping lunge switches then a jump into a squat, a hard leg and cardio combo.",
      "steps": [
        "Start in a lunge, both knees bent.",
        "Jump and switch legs, then jump and switch again.",
        "Jump your feet together and land in a squat.",
        "Stand, step into a lunge and repeat."
      ],
      "cues": [
        "Land soft",
        "Chest up",
        "Knees over toes"
      ],
      "mistakes": [
        {
          "mistake": "Landing with straight legs",
          "fix": "Bend your knees on every landing."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Exhale on each jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jumping-curtsy-lunge",
      "progressionId": "ex_jump-squat-to-jumping-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lunge, both knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump and switch legs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Jump feet together, squat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_jumping-side-kick",
    "explainer": {
      "summary": "A light hop on the spot with a kick out to the side, working outer hips and cardio.",
      "steps": [
        "Stand tall and hop lightly on the spot.",
        "Jump and kick one leg out to the side.",
        "Land softly on both feet.",
        "Alternate legs with every jump."
      ],
      "cues": [
        "Kick from the hip",
        "Chest up",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Leaning far away from the kick",
          "fix": "Stay tall and kick lower."
        },
        {
          "mistake": "Landing flat-footed",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Kicking forward, not sideways",
          "fix": "Point your toes forward and kick out to the side."
        }
      ],
      "breathing": "Exhale on each kick.",
      "regressionId": "ex_jumping-side-shuffle",
      "progressionId": "ex_jumping-lunge-to-side-kick",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hopping lightly",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Kick one leg out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land, kick other leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-bent-over-row",
    "explainer": {
      "summary": "A bent-over row with kettlebells that strengthens the lats and upper back.",
      "steps": [
        "Hold a kettlebell in each hand, or both hands on one.",
        "Hinge forward with a flat back.",
        "Row to your lower ribs.",
        "Lower under control."
      ],
      "cues": [
        "Back flat",
        "Elbows back",
        "Squeeze shoulder blades"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge less and keep a flat back."
        },
        {
          "mistake": "Jerking the bells",
          "fix": "Row smoothly."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your elbows back, not up."
        }
      ],
      "breathing": "Exhale as you row, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_chest-supported-dumbbell-row",
      "progressionId": "ex_kettlebell-gorilla-row",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hinged, bells hanging",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Row to lower ribs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower under control",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-clean",
    "explainer": {
      "summary": "Swinging a kettlebell up into the rack position at your shoulder, building hip power.",
      "steps": [
        "Hike the kettlebell back between your legs.",
        "Drive your hips and pull the bell close to your body.",
        "Let your hand slide around the handle.",
        "Catch the bell in the rack at your shoulder."
      ],
      "cues": [
        "Bell stays close",
        "Elbow tucked",
        "Soft catch"
      ],
      "mistakes": [
        {
          "mistake": "Bell flips and bangs the wrist",
          "fix": "Keep it close and rotate your hand around it."
        },
        {
          "mistake": "Arm swings wide",
          "fix": "Keep your elbow close to your ribs."
        },
        {
          "mistake": "Pulling with the arm",
          "fix": "Drive with your hips."
        }
      ],
      "breathing": "Exhale sharply on the drive.",
      "regressionId": "ex_kettlebell-swing",
      "progressionId": "ex_kettlebell-clean-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell hiked back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips drive, bell close",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch in the rack",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-clean-jerk",
    "explainer": {
      "summary": "A kettlebell clean to the shoulder followed by a jerk overhead, a full-body power lift.",
      "steps": [
        "Clean the kettlebell to the rack position.",
        "Dip your knees and drive the bell up.",
        "Dip again to catch it on a locked arm.",
        "Stand tall, lower to the rack and back between the legs."
      ],
      "cues": [
        "Dip, drive, dip",
        "Lock out overhead",
        "Stand tall to finish"
      ],
      "mistakes": [
        {
          "mistake": "Pressing with the arm",
          "fix": "Let the leg drive move the bell."
        },
        {
          "mistake": "Soft elbow overhead",
          "fix": "Lock your arm on the catch."
        },
        {
          "mistake": "Bell bangs the forearm",
          "fix": "Keep it close on the clean."
        }
      ],
      "breathing": "Exhale sharply on each drive.",
      "safetyNote": "Use a light bell and clear space overhead.",
      "regressionId": "ex_kettlebell-clean",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell in rack",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Dip and drive",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch on locked arm",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-cossack-flow",
    "explainer": {
      "summary": "Flowing from side to side in low cossack squats holding a kettlebell, building leg strength and mobility.",
      "steps": [
        "Hold a kettlebell at your chest in a wide stance.",
        "Sit into a cossack squat on one side.",
        "Pass low through the middle to the other side.",
        "Keep flowing side to side."
      ],
      "cues": [
        "Stay low",
        "Heels down",
        "Bell close to chest"
      ],
      "mistakes": [
        {
          "mistake": "Standing up between sides",
          "fix": "Keep your hips low."
        },
        {
          "mistake": "Heels lift",
          "fix": "Move only as low as your heels stay down."
        },
        {
          "mistake": "Bell drifts away",
          "fix": "Keep it touching your chest."
        }
      ],
      "breathing": "Breathe steadily; exhale as you arrive on each side.",
      "regressionId": "ex_low-cossack-pass",
      "progressionId": "ex_barbell-cossack-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, bell at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Cossack squat one side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pass low to other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-goblet-split-squat",
    "explainer": {
      "summary": "A split squat holding a kettlebell at your chest, building quads and glutes one leg at a time.",
      "steps": [
        "Hold a kettlebell at your chest in a split stance.",
        "Lower straight down until your back knee nearly touches.",
        "Drive back up through your front foot.",
        "Switch legs after the set."
      ],
      "cues": [
        "Straight down",
        "Chest up",
        "Front knee over toes"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Stance too short",
          "fix": "Step further apart."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you drive up.",
      "tempo": "2-0-1",
      "regressionId": "ex_split-squat",
      "progressionId": "ex_bulgarian-split-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Split stance, bell at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower, back knee nearly down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-high-pull",
    "explainer": {
      "summary": "Driving your hips to pull a kettlebell to chest height, working upper back, shoulders and hips.",
      "steps": [
        "Stand with the kettlebell between your feet, hips back.",
        "Drive your hips forward.",
        "Pull the bell to chest height, elbows high.",
        "Lower under control."
      ],
      "cues": [
        "Hips start it",
        "Elbows high",
        "Bell close"
      ],
      "mistakes": [
        {
          "mistake": "Pulling with arms only",
          "fix": "Drive with your hips first."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep a flat back as you hinge."
        },
        {
          "mistake": "Bell swings out",
          "fix": "Keep it close to your body."
        }
      ],
      "breathing": "Exhale sharply on the pull.",
      "regressionId": "ex_kettlebell-swing",
      "progressionId": "ex_kettlebell-snatch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell between feet, hips back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips drive, pull high",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower under control",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-jerk",
    "explainer": {
      "summary": "Driving a kettlebell from your shoulder overhead with two knee dips, building power and shoulder strength.",
      "steps": [
        "Hold the kettlebell in the rack position.",
        "Dip and drive the bell up.",
        "Dip again to catch it on a locked arm.",
        "Stand straight under it, then lower to the rack."
      ],
      "cues": [
        "Dip, drive, dip",
        "Lock out overhead",
        "Stand tall"
      ],
      "mistakes": [
        {
          "mistake": "Pressing with the arm",
          "fix": "Let the leg drive move the bell."
        },
        {
          "mistake": "Soft elbow overhead",
          "fix": "Lock your arm straight."
        },
        {
          "mistake": "Leaning back",
          "fix": "Stack the bell over your shoulder."
        }
      ],
      "breathing": "Exhale sharply on the drive.",
      "regressionId": "ex_kettlebell-push-press",
      "progressionId": "ex_kettlebell-clean-jerk",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell in rack",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Dip and drive up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch on locked arm",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-lateral-lunge",
    "explainer": {
      "summary": "A side lunge holding a kettlebell at your chest, working quads, glutes and inner thighs.",
      "steps": [
        "Hold the kettlebell at your chest.",
        "Step wide to one side.",
        "Sit your hips back into that leg.",
        "Push back to the start, then switch sides."
      ],
      "cues": [
        "Hips back",
        "Bell close",
        "Straight leg long"
      ],
      "mistakes": [
        {
          "mistake": "Knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Lift your chest."
        },
        {
          "mistake": "Heel lifts",
          "fix": "Sit back further into your hip."
        }
      ],
      "breathing": "Inhale as you step out, exhale as you push back.",
      "tempo": "2-0-1",
      "regressionId": "ex_lateral-lunge",
      "progressionId": "ex_kettlebell-cossack-flow",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step wide, hips back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Push back to start",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-overhead-walk",
    "explainer": {
      "summary": "Walking with a kettlebell locked overhead, building shoulder stability and core strength.",
      "steps": [
        "Press a kettlebell overhead and lock your arm.",
        "Stack it over your shoulder.",
        "Walk slowly, keeping it stacked.",
        "Switch hands halfway."
      ],
      "cues": [
        "Arm locked",
        "Ribs down",
        "Walk slowly"
      ],
      "mistakes": [
        {
          "mistake": "Bell drifts forward",
          "fix": "Stack it over your shoulder."
        },
        {
          "mistake": "Leaning away",
          "fix": "Stand tall and brace."
        },
        {
          "mistake": "Bell too heavy",
          "fix": "Use a weight you can hold steady."
        }
      ],
      "breathing": "Breathe steadily as you walk.",
      "safetyNote": "Use a weight you control; set it down before your arm tires.",
      "regressionId": "ex_suitcase-carry",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell pressed overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Walk slowly, stacked",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch hands halfway",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-snatch",
    "explainer": {
      "summary": "A one-arm swing that finishes with the kettlebell locked overhead, building full-body power.",
      "steps": [
        "Hike the kettlebell back between your legs.",
        "Drive your hips and pull the bell high, close to the body.",
        "Punch your hand through to lock out overhead.",
        "Lower and repeat; switch sides."
      ],
      "cues": [
        "Bell stays close",
        "Punch through",
        "Lock out overhead"
      ],
      "mistakes": [
        {
          "mistake": "Bell crashes on the forearm",
          "fix": "Punch your hand through as the bell rises."
        },
        {
          "mistake": "Arm pulls the bell",
          "fix": "Drive with your hips."
        },
        {
          "mistake": "Soft elbow overhead",
          "fix": "Lock your arm straight."
        }
      ],
      "breathing": "Exhale sharply on the drive.",
      "safetyNote": "Master the swing first; keep clear space around you.",
      "regressionId": "ex_kettlebell-high-pull",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell hiked back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pull high, close",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Punch through, lock out",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kettlebell-swing",
    "explainer": {
      "summary": "Hinging and snapping your hips to swing a kettlebell to chest height, building glutes, hamstrings and power.",
      "steps": [
        "Hinge and hike the kettlebell back between your legs.",
        "Snap your hips forward to float the bell to chest height.",
        "Squeeze your glutes and brace at the top.",
        "Let the bell fall and hinge again."
      ],
      "cues": [
        "Hips, not arms",
        "Snap and squeeze",
        "Back flat"
      ],
      "mistakes": [
        {
          "mistake": "Squatting the bell up",
          "fix": "Hinge at the hips with soft knees."
        },
        {
          "mistake": "Lifting with the arms",
          "fix": "Snap your hips; arms only guide."
        },
        {
          "mistake": "Leaning back at the top",
          "fix": "Stand tall with glutes squeezed."
        }
      ],
      "breathing": "Exhale sharply as the hips snap forward.",
      "safetyNote": "Learn the hinge first; stop if your lower back hurts.",
      "regressionId": "ex_kettlebell-deadlift",
      "progressionId": "ex_kettlebell-snatch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell hiked back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips snap, bell floats",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Bell falls, hinge again",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_knee-push-up",
    "explainer": {
      "summary": "A push-up from your knees that trains the full push-up pattern with less weight.",
      "steps": [
        "Kneel and place your hands under your shoulders, slightly wider.",
        "Walk your hands forward until you are straight from knees to head.",
        "Lower your chest to a fist above the floor.",
        "Press back up until your arms are straight."
      ],
      "cues": [
        "Hips in line",
        "Brace your core",
        "Elbows at 45°"
      ],
      "mistakes": [
        {
          "mistake": "Bending at the hips",
          "fix": "Walk your hands forward and squeeze your glutes."
        },
        {
          "mistake": "Half reps",
          "fix": "Lower until your chest is a fist above the floor."
        },
        {
          "mistake": "Knees hurt on a hard floor",
          "fix": "Kneel on a folded mat."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "regressionId": "ex_incline-push-up",
      "progressionId": "ex_push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Knees down, body straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Chest a fist above floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press back to straight arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-adductor-pnf-stretch",
    "explainer": {
      "summary": "A kneeling side-leg stretch using press-and-relax PNF to open the inner thigh.",
      "steps": [
        "Kneel with one leg straight out to the side.",
        "Sink into the stretch.",
        "Press the foot down and in for 5 seconds.",
        "Relax and slide a little further; repeat, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Back flat",
        "Foot flat"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep a flat back."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_kneeling-adductor-stretch",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, leg out to side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press foot down and in",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, slide further",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-adductor-rock-back-with-rotation",
    "explainer": {
      "summary": "An all-fours rock back with one leg out to the side, plus a twist, for inner thighs and upper back.",
      "steps": [
        "Kneel on all fours, one leg straight out to the side.",
        "Rock your hips back toward your heel.",
        "Come forward and rotate, reaching one arm to the ceiling.",
        "Repeat, then switch sides."
      ],
      "cues": [
        "Back flat",
        "Eyes follow hand",
        "Smooth rhythm"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back on the rock",
          "fix": "Rock back only as far as your back stays flat."
        },
        {
          "mistake": "Rushing the twist",
          "fix": "Pause for a breath at the top."
        },
        {
          "mistake": "Straight-leg foot rolls",
          "fix": "Keep the foot flat."
        }
      ],
      "breathing": "Exhale as you rock back and as you rotate.",
      "regressionId": "ex_kneeling-adductor-stretch",
      "progressionId": "ex_kneeling-adductor-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, leg out side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rock hips back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Forward, arm rotates up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-adductor-slide",
    "explainer": {
      "summary": "A kneeling slide of one foot out to the side and back, building inner-thigh strength and range.",
      "steps": [
        "Kneel on one knee, the other leg out to the side, foot on a slider.",
        "Slide the foot further out as your hips lower.",
        "Pull it back in with your inner thigh.",
        "Switch sides after the set."
      ],
      "cues": [
        "Pull with inner thigh",
        "Slow slide out",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Sliding too far",
          "fix": "Slide only as far as you can pull back."
        },
        {
          "mistake": "Using the hands to return",
          "fix": "Let the inner thigh pull you in."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep your chest up."
        }
      ],
      "breathing": "Inhale as you slide out, exhale as you pull in.",
      "tempo": "3-0-1",
      "regressionId": "ex_lying-adductor-slide",
      "progressionId": "ex_wide-stance-lunge-to-adductor-slide",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, foot on slider",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slide out, hips lower",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull back in",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-adductor-stretch",
    "explainer": {
      "summary": "A kneeling stretch with one leg out to the side, shifting back to open the inner thigh.",
      "steps": [
        "Kneel on all fours.",
        "Straighten one leg out to the side, foot flat.",
        "Shift your hips back toward your heel.",
        "Hold, then switch sides."
      ],
      "cues": [
        "Back flat",
        "Foot flat",
        "Hips back slowly"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Shift back only as far as your back stays flat."
        },
        {
          "mistake": "Foot rolls onto its edge",
          "fix": "Keep the foot flat."
        },
        {
          "mistake": "Bouncing",
          "fix": "Hold still and breathe."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_side-lunge-stretch",
      "progressionId": "ex_kneeling-adductor-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, leg out side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips shift back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-banded-abduction-pulse",
    "explainer": {
      "summary": "Quick pulses of one knee out against a mini band from all fours, burning out the outer hip.",
      "steps": [
        "Kneel on all fours, mini band above your knees.",
        "Lift one knee slightly out to the side.",
        "Pulse it out quickly against the band.",
        "Switch sides halfway."
      ],
      "cues": [
        "Back flat",
        "Small, fast pulses",
        "Hips level"
      ],
      "mistakes": [
        {
          "mistake": "Leaning away",
          "fix": "Keep your weight even."
        },
        {
          "mistake": "Big, slow swings",
          "fix": "Keep the pulses small and quick."
        },
        {
          "mistake": "Arching the back",
          "fix": "Brace your core."
        }
      ],
      "breathing": "Breathe steadily with the pulses.",
      "regressionId": "ex_banded-fire-hydrant",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee lifts slightly out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pulse quickly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-hip-flexor-reach-with-rotation",
    "explainer": {
      "summary": "A kneeling hip flexor stretch with a reach and chest turn, opening hips and upper back.",
      "steps": [
        "Kneel on one knee and squeeze your back glute.",
        "Reach the arm on the kneeling side up.",
        "Rotate your chest over the front leg.",
        "Return and repeat, then switch sides."
      ],
      "cues": [
        "Squeeze the glute",
        "Rotate from the chest",
        "Tall spine"
      ],
      "mistakes": [
        {
          "mistake": "Twisting from the hips",
          "fix": "Keep your hips facing forward."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause for a breath in the turn."
        }
      ],
      "breathing": "Exhale as you rotate.",
      "regressionId": "ex_half-kneeling-hip-flexor-reach",
      "progressionId": "ex_worlds-greatest-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Half-kneeling, glute squeezed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arm reaches up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Chest rotates over front leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-hip-rotation-pnf",
    "explainer": {
      "summary": "An all-fours hip rotation using press-and-relax PNF to improve hip turn-in.",
      "steps": [
        "Kneel on all fours and turn one foot outward to rotate the hip.",
        "Push the foot against the floor for 5 seconds.",
        "Relax and rotate a little further.",
        "Repeat 2–3 times, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Hips stay level",
        "Back flat"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Hips shift sideways",
          "fix": "Keep your weight even."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_prone-internal-rotation-mobilization",
      "progressionId": "ex_90-90-pnf-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, foot turned out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press foot into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, rotate further",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-l-sit-hip-flexor-lift",
    "explainer": {
      "summary": "A seated lift of one straight leg that builds hip flexor strength for pike and L-sit.",
      "steps": [
        "Sit tall, legs straight, hands on the floor beside your knees.",
        "Lift one straight leg off the floor without leaning back.",
        "Hold for one second.",
        "Lower slowly and switch legs."
      ],
      "cues": [
        "Sit tall",
        "Knee locked straight",
        "Lift without leaning"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back to lift",
          "fix": "Sit tall and lift lower."
        },
        {
          "mistake": "Bending the knee",
          "fix": "Keep the leg straight, even if it lifts only a little."
        },
        {
          "mistake": "Dropping the leg",
          "fix": "Lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "progressionId": "ex_pike-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated tall, hands by knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One straight leg lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-pnf-hip-flexor-stretch",
    "explainer": {
      "summary": "A kneeling hip flexor stretch using press-and-relax PNF to go deeper.",
      "steps": [
        "Kneel in a lunge, back knee down.",
        "Press the back knee down and forward into the floor for 5 seconds.",
        "Relax, squeeze your glute and shift forward.",
        "Repeat 2–3 times, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Squeeze the glute",
        "Tuck the pelvis"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Tuck your tailbone."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_hip-flexor-stretch",
      "progressionId": "ex_couch-stretch-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press back knee into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, shift forward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-sissy-squat-to-hip-extension",
    "explainer": {
      "summary": "A kneeling lean back in one line, then a hip push forward, working quads and stretching hip flexors.",
      "steps": [
        "Kneel tall, knees hip-width apart.",
        "Lean back in one line from knees to head.",
        "Return to kneeling upright.",
        "Push your hips forward and squeeze your glutes."
      ],
      "cues": [
        "One line, knees to head",
        "Squeeze your glutes",
        "Lean back slowly"
      ],
      "mistakes": [
        {
          "mistake": "Bending at the hips",
          "fix": "Keep your hips straight as you lean."
        },
        {
          "mistake": "Leaning too far",
          "fix": "Lean only as far as you can return."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Tuck your tailbone slightly."
        }
      ],
      "breathing": "Inhale as you lean back, exhale as you push forward.",
      "tempo": "3-0-1",
      "safetyNote": "Kneel on a soft mat; stop if your knees hurt.",
      "regressionId": "ex_half-kneeling-hip-flexor-reach",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lean back in one line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hips push forward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_kneeling-t-spine-rotation",
    "explainer": {
      "summary": "Rotating your elbow down and up from all fours to improve upper back rotation.",
      "steps": [
        "Start on all fours, one hand behind your head.",
        "Rotate the elbow down toward the other arm.",
        "Open it up toward the ceiling.",
        "Repeat, then switch sides."
      ],
      "cues": [
        "Eyes follow elbow",
        "Hips stay still",
        "Slow rotation"
      ],
      "mistakes": [
        {
          "mistake": "Hips shift with the twist",
          "fix": "Sit back slightly toward your heels."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause at the top for a breath."
        },
        {
          "mistake": "Pulling on the neck",
          "fix": "Rest your hand lightly."
        }
      ],
      "breathing": "Exhale as you rotate open.",
      "regressionId": "ex_thread-the-needle",
      "progressionId": "ex_trx-t-spine-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours, hand behind head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Elbow rotates down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Elbow opens to ceiling",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_l-sit-hold",
    "explainer": {
      "summary": "A hold with hips and straight legs lifted off the floor, building strong abs, hip flexors and triceps.",
      "steps": [
        "Sit with legs straight, hands flat beside your hips.",
        "Press down to straighten your arms.",
        "Lift your hips and legs off the floor.",
        "Hold with your legs straight in front."
      ],
      "cues": [
        "Push the floor away",
        "Legs straight",
        "Shoulders down"
      ],
      "mistakes": [
        {
          "mistake": "Shoulders shrug to the ears",
          "fix": "Push down to lengthen your neck."
        },
        {
          "mistake": "Knees bend",
          "fix": "Use a tuck hold until straight legs work."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Take short, steady breaths."
        }
      ],
      "breathing": "Short, steady breaths through the hold.",
      "safetyNote": "Stop if your wrists hurt; use fists or parallettes.",
      "regressionId": "ex_pike-hold",
      "progressionId": "ex_v-sit-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, hands by hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips and legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, legs straight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lateral-jump",
    "explainer": {
      "summary": "A two-foot jump from side to side over a line, building leg power and quick feet.",
      "steps": [
        "Stand with feet together beside a line.",
        "Jump sideways over the line.",
        "Land softly on both feet.",
        "Jump straight back and keep going."
      ],
      "cues": [
        "Feet together",
        "Land soft",
        "Quick rebound"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees to absorb each landing."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Keep your knees over your toes."
        },
        {
          "mistake": "Jumping too high",
          "fix": "Keep jumps low and quick."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_side-to-side-line-hops",
      "progressionId": "ex_skater-jumps",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together by line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump sideways over",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, jump back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lateral-leg-swing",
    "explainer": {
      "summary": "A standing side-to-side leg swing across your body that warms up inner and outer hips.",
      "steps": [
        "Face a wall and hold it with both hands.",
        "Stand on one leg.",
        "Swing the other leg side to side across your body.",
        "Grow the range, then switch legs."
      ],
      "cues": [
        "Stand tall",
        "Relaxed swing",
        "Hips face the wall"
      ],
      "mistakes": [
        {
          "mistake": "Twisting the hips",
          "fix": "Keep them facing the wall."
        },
        {
          "mistake": "Swinging hard from the start",
          "fix": "Start small and build up."
        },
        {
          "mistake": "Standing knee locked",
          "fix": "Keep a soft knee."
        }
      ],
      "breathing": "Breathe steadily with the rhythm.",
      "progressionId": "ex_hip-cars",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Facing wall, on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg swings out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Leg swings across",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lateral-lunge",
    "explainer": {
      "summary": "A step out to the side into a one-leg squat, working quads, glutes and inner thighs.",
      "steps": [
        "Stand with your feet together.",
        "Step wide to one side.",
        "Sit your hips back into that leg, other leg straight.",
        "Push back to the start."
      ],
      "cues": [
        "Hips back",
        "Both feet forward",
        "Straight leg long"
      ],
      "mistakes": [
        {
          "mistake": "Knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Heel lifts",
          "fix": "Sit back further into your hip."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Lift your chest."
        }
      ],
      "breathing": "Inhale as you step out, exhale as you push back.",
      "tempo": "2-0-1",
      "regressionId": "ex_side-lunge-stretch",
      "progressionId": "ex_kettlebell-lateral-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step wide, hips back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Push back to start",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lateral-raise",
    "explainer": {
      "summary": "Raising dumbbells out to your sides, building the side of the shoulders.",
      "steps": [
        "Stand with dumbbells at your sides.",
        "Keep a soft bend in your elbows.",
        "Raise your arms out to shoulder height.",
        "Lower slowly."
      ],
      "cues": [
        "Lead with elbows",
        "Shoulders down",
        "No swinging"
      ],
      "mistakes": [
        {
          "mistake": "Shrugging",
          "fix": "Keep your shoulders down."
        },
        {
          "mistake": "Swinging up",
          "fix": "Use a lighter weight."
        },
        {
          "mistake": "Raising too high",
          "fix": "Stop at shoulder height."
        }
      ],
      "breathing": "Exhale as you raise.",
      "tempo": "2-1-1",
      "regressionId": "ex_banded-lateral-raise",
      "progressionId": "ex_cable-lateral-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at sides",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms raise to shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lateral-shuffle",
    "explainer": {
      "summary": "A low side shuffle without crossing your feet, building leg strength and side-to-side speed.",
      "steps": [
        "Get into a low athletic stance, knees bent, chest up.",
        "Shuffle sideways a few steps without crossing your feet.",
        "Touch the floor with your outside hand.",
        "Shuffle back the other way."
      ],
      "cues": [
        "Stay low",
        "Feet never cross",
        "Push off the outside foot"
      ],
      "mistakes": [
        {
          "mistake": "Standing up as you move",
          "fix": "Keep your hips at the same low height."
        },
        {
          "mistake": "Crossing or clicking the feet",
          "fix": "Keep a gap between your feet."
        },
        {
          "mistake": "Leaning far forward",
          "fix": "Keep your chest up."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "progressionId": "ex_drop-step-shuffle",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Low athletic stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shuffle sideways, feet apart",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Touch floor, shuffle back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lateral-squat",
    "explainer": {
      "summary": "A squat with a step to the side each rep, working your legs and outer hips.",
      "steps": [
        "Stand with your feet together.",
        "Step to the side into a wide stance and squat down.",
        "Stand and bring your feet together.",
        "Step the other way on the next rep."
      ],
      "cues": [
        "Step wide",
        "Chest up",
        "Knees over toes"
      ],
      "mistakes": [
        {
          "mistake": "Short steps",
          "fix": "Step wider than your shoulders."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out."
        },
        {
          "mistake": "Standing up halfway",
          "fix": "Complete the squat each rep."
        }
      ],
      "breathing": "Inhale as you step and lower, exhale as you stand.",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_squat-to-lateral-shuffle",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step wide and squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, feet together",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_leg-swings",
    "explainer": {
      "summary": "A standing forward-and-back leg swing that warms up your hips and hamstrings.",
      "steps": [
        "Hold a support and stand on one leg.",
        "Swing the free leg forward and back.",
        "Start small and grow the range.",
        "Switch legs after the set."
      ],
      "cues": [
        "Stand tall",
        "Relaxed swing",
        "Grow the range"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back with each swing",
          "fix": "Keep your chest tall."
        },
        {
          "mistake": "Swinging hard from the start",
          "fix": "Start small and build up."
        },
        {
          "mistake": "Standing knee locked",
          "fix": "Keep a soft knee."
        }
      ],
      "breathing": "Breathe steadily with the rhythm.",
      "progressionId": "ex_lateral-leg-swing",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, holding support",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg swings forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Leg swings back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lizard-pose",
    "explainer": {
      "summary": "A deep lunge with both hands inside the front foot that opens hip flexors and inner thighs.",
      "steps": [
        "Step into a lunge.",
        "Place both hands inside your front foot.",
        "Lower your back knee or keep it lifted.",
        "Sink your hips forward and down, lowering to your elbows if you can."
      ],
      "cues": [
        "Sink the hips",
        "Front knee over ankle",
        "Long back leg"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Let it open slightly out."
        },
        {
          "mistake": "Forcing the elbows down",
          "fix": "Stay on your hands or a block."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe slowly into the stretch."
        }
      ],
      "breathing": "Slow breaths; sink a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_low-lunge-stretch",
      "progressionId": "ex_lizard-extension-to-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lunge, hands inside foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips sink forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower to elbows if able",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_low-cossack-pass",
    "explainer": {
      "summary": "A low shift from one cossack squat to the other without standing, building hip and inner-thigh mobility.",
      "steps": [
        "Sit into a cossack squat on one side.",
        "Stay low and shift your hips through the middle.",
        "Arrive in a cossack squat on the other side.",
        "Keep passing side to side without standing up."
      ],
      "cues": [
        "Stay low",
        "Heels down",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Popping up in the middle",
          "fix": "Keep your hips at the same low height."
        },
        {
          "mistake": "Heels lift",
          "fix": "Move only as low as your heels stay down."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 2–3 seconds for each pass."
        }
      ],
      "breathing": "Breathe steadily; exhale as you arrive on each side.",
      "regressionId": "ex_cossack-squat",
      "progressionId": "ex_kettlebell-cossack-flow",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Low cossack, one side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shift low through middle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Low cossack, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800013,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lunge-to-back-kick",
    "explainer": {
      "summary": "A forward lunge followed by a straight-leg kick back, working glutes and quads.",
      "steps": [
        "Stand tall and step forward into a lunge.",
        "Push back to standing.",
        "Kick the same leg straight back, squeezing your glute.",
        "Step into a lunge with the other leg."
      ],
      "cues": [
        "Squeeze the glute",
        "Chest stays up",
        "Kick straight back"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back on the kick",
          "fix": "Kick lower and keep your ribs down."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Shallow lunges",
          "fix": "Lower until your back knee nearly touches."
        }
      ],
      "breathing": "Exhale on the push back and kick.",
      "regressionId": "ex_alternating-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Forward lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, kick leg back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lunge, other leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lunge-to-cross-body-punch",
    "explainer": {
      "summary": "A forward lunge with a punch across the body at the bottom, working legs and obliques.",
      "steps": [
        "Stand tall with hands up by your chin.",
        "Step forward into a lunge.",
        "At the bottom, punch across your body with the opposite arm.",
        "Push back to standing and switch legs."
      ],
      "cues": [
        "Punch with rotation",
        "Front knee over toes",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Twisting the knee with the punch",
          "fix": "Rotate from your chest, not your knee."
        },
        {
          "mistake": "Shallow lunges",
          "fix": "Lower until your back knee nearly touches."
        },
        {
          "mistake": "Hands drop",
          "fix": "Return your hands to your chin."
        }
      ],
      "breathing": "Exhale on each punch.",
      "regressionId": "ex_squat-to-cross-punch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands up, standing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lunge, cross-body punch",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back to standing, switch",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lunge-to-jump",
    "explainer": {
      "summary": "A reverse lunge that drives into a jump with a knee lift, building leg power.",
      "steps": [
        "Stand tall and step back into a reverse lunge.",
        "Drive hard through your front foot and jump straight up.",
        "Swing the back knee forward as you jump.",
        "Land softly and step back with the other leg."
      ],
      "cues": [
        "Drive through front heel",
        "Knee up high",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees as you land."
        },
        {
          "mistake": "Short, shallow lunge",
          "fix": "Lower until your back knee nearly touches."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_reverse-lunge-with-knee-drive",
      "progressionId": "ex_lunge-to-jump-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Reverse lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, back knee drives up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lunge-to-jumping-jack",
    "explainer": {
      "summary": "A reverse lunge followed by a jumping jack, mixing leg strength and cardio.",
      "steps": [
        "Stand tall and step back into a reverse lunge.",
        "Push back up to standing.",
        "Do one jumping jack.",
        "Lunge with the other leg and repeat."
      ],
      "cues": [
        "Back knee nearly touches",
        "Chest up",
        "Light jack"
      ],
      "mistakes": [
        {
          "mistake": "Short lunges",
          "fix": "Lower until your back knee nearly touches the floor."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Heavy jack landing",
          "fix": "Land on the balls of your feet."
        }
      ],
      "breathing": "Exhale as you push up and on the jack.",
      "regressionId": "ex_alternating-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Reverse lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Back to standing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Jumping jack, arms overhead",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lunge-to-side-crunch",
    "explainer": {
      "summary": "A reverse lunge into a standing side crunch, working legs and obliques.",
      "steps": [
        "Stand tall, hands behind your head.",
        "Step back into a reverse lunge.",
        "Stand and lift that knee out to the side.",
        "Crunch the same elbow down to the knee, then switch legs."
      ],
      "cues": [
        "Elbow to same knee",
        "Side bend, not forward",
        "Stand tall"
      ],
      "mistakes": [
        {
          "mistake": "Bending forward instead of sideways",
          "fix": "Crunch straight down the side."
        },
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your hands light behind your head."
        },
        {
          "mistake": "Shallow lunges",
          "fix": "Lower until your back knee nearly touches."
        }
      ],
      "breathing": "Exhale on each crunch.",
      "regressionId": "ex_lunge-to-side-reach",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Reverse lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee out, side crunch",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lunge, other leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lying-adductor-slide",
    "explainer": {
      "summary": "Lying on your back and sliding both legs apart and together, warming up the inner thighs.",
      "steps": [
        "Lie on your back, legs straight, heels on the floor.",
        "Wear socks so your heels slide.",
        "Slide both legs apart as wide as comfortable.",
        "Slide them back together and repeat."
      ],
      "cues": [
        "Heels on the floor",
        "Smooth slides",
        "Lower back down"
      ],
      "mistakes": [
        {
          "mistake": "Forcing the width",
          "fix": "Slide only as wide as comfortable."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 2 seconds each way."
        },
        {
          "mistake": "Back arches",
          "fix": "Keep your lower back on the floor."
        }
      ],
      "breathing": "Breathe steadily with the slides.",
      "progressionId": "ex_kneeling-adductor-slide",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs slide apart",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Slide back together",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lying-leg-raise",
    "explainer": {
      "summary": "A lying lift of straight legs that works your lower abs and hip flexors.",
      "steps": [
        "Lie on your back, legs straight, hands under your hips or by your sides.",
        "Press your lower back into the floor.",
        "Lift your legs until they point at the ceiling.",
        "Lower slowly, stopping just above the floor."
      ],
      "cues": [
        "Lower back down",
        "Legs straight",
        "Slow on the way down"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches as the legs drop",
          "fix": "Lower only as far as your back stays down."
        },
        {
          "mistake": "Swinging the legs up",
          "fix": "Pause at the bottom each rep."
        },
        {
          "mistake": "Feet rest on the floor",
          "fix": "Hover the heels just above it."
        }
      ],
      "breathing": "Exhale as the legs rise, inhale as they lower.",
      "tempo": "3-0-1",
      "safetyNote": "Stop if your lower back aches; bend your knees to make it easier.",
      "regressionId": "ex_assisted-leg-raise",
      "progressionId": "ex_hanging-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs lifted to vertical",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower to just above floor",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_lying-piriformis-pnf",
    "explainer": {
      "summary": "A lying figure-4 stretch using press-and-relax PNF to open the deep glute.",
      "steps": [
        "Lie on your back, one ankle over the other knee.",
        "Pull the legs in, or use a strap or a partner.",
        "Push the knee away against your hand for 5 seconds.",
        "Relax and pull a little closer; repeat, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Head down",
        "Flex the top foot"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Lifting the head",
          "fix": "Use a strap to reach."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_figure-4-glute-stretch",
      "progressionId": "ex_elevated-pigeon-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, figure-4",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Push knee against hand",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, pull closer",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_medicine-ball-chest-pass",
    "explainer": {
      "summary": "An explosive two-handed throw from your chest into a wall, building upper-body power.",
      "steps": [
        "Stand facing a wall, feet hip-width, about 1–2 m away.",
        "Hold the ball at your chest, elbows out.",
        "Push the ball hard into the wall.",
        "Catch it at your chest and repeat quickly."
      ],
      "cues": [
        "Push from the chest",
        "Thumbs point down at release",
        "Catch soft"
      ],
      "mistakes": [
        {
          "mistake": "Throwing with bent, low arms",
          "fix": "Extend your arms fully at chest height."
        },
        {
          "mistake": "Standing too close",
          "fix": "Step back so you can catch cleanly."
        },
        {
          "mistake": "Ball too heavy",
          "fix": "Use a 3–6 kg ball and throw fast."
        }
      ],
      "breathing": "Exhale sharply on each throw.",
      "progressionId": "ex_medicine-ball-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Ball at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Push ball into wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch at chest",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_medicine-ball-glute-bridge-drive",
    "explainer": {
      "summary": "An explosive glute bridge holding a medicine ball on your hips, building hip power.",
      "steps": [
        "Lie on your back, knees bent, ball held on your hips.",
        "Push through your heels.",
        "Drive your hips up explosively and squeeze your glutes.",
        "Lower under control."
      ],
      "cues": [
        "Explode up",
        "Squeeze at the top",
        "Control down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back at the top",
          "fix": "Stop at a straight line."
        },
        {
          "mistake": "Ball rolls off",
          "fix": "Hold it firmly with both hands."
        },
        {
          "mistake": "Slow, soft drive",
          "fix": "Push up as fast as you can."
        }
      ],
      "breathing": "Exhale sharply as you drive up.",
      "tempo": "2-0-1",
      "regressionId": "ex_glute-bridge",
      "progressionId": "ex_barbell-hip-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, ball on hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips driven up fast",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower under control",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_medicine-ball-rotational-throw",
    "explainer": {
      "summary": "A side-on throw that rotates hips and shoulders into a wall, building rotational power.",
      "steps": [
        "Stand side-on to a wall, ball at your far hip.",
        "Rotate away from the wall, loading your back leg.",
        "Turn your hips and throw the ball hard into the wall.",
        "Catch it and repeat; switch sides halfway."
      ],
      "cues": [
        "Hips lead",
        "Pivot back foot",
        "Arms stay long"
      ],
      "mistakes": [
        {
          "mistake": "Throwing with the arms only",
          "fix": "Turn your hips first, then the shoulders."
        },
        {
          "mistake": "Back foot stays flat",
          "fix": "Pivot on the ball of the back foot."
        },
        {
          "mistake": "Ball too heavy",
          "fix": "Use a 3–6 kg ball."
        }
      ],
      "breathing": "Exhale sharply on each throw.",
      "progressionId": "ex_medicine-ball-scoop-toss",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-on, ball at hip",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rotate and throw",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch, reset",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_medicine-ball-slam",
    "explainer": {
      "summary": "Lifting a ball overhead and slamming it into the floor, building full-body power.",
      "steps": [
        "Stand with feet shoulder-width apart, ball at your chest.",
        "Lift the ball overhead, rising onto your toes.",
        "Slam it into the floor as hard as you can.",
        "Squat to pick it up and repeat."
      ],
      "cues": [
        "Reach tall",
        "Slam with the abs",
        "Squat to pick up"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back to pick up",
          "fix": "Squat down with your chest up."
        },
        {
          "mistake": "Bouncy ball hits your face",
          "fix": "Use a slam ball with no bounce."
        },
        {
          "mistake": "Only using the arms",
          "fix": "Crunch your whole body down into the slam."
        }
      ],
      "breathing": "Exhale hard on each slam.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Ball lifted overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slam into the floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat to pick up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_middle-split-hold",
    "explainer": {
      "summary": "A supported side split hold that stretches the inner thighs.",
      "steps": [
        "Stand with feet very wide, toes forward.",
        "Place your hands on the floor or blocks.",
        "Walk your feet out slowly.",
        "Hold where you feel a strong but safe stretch."
      ],
      "cues": [
        "Hands support you",
        "Toes forward",
        "Go slowly"
      ],
      "mistakes": [
        {
          "mistake": "Sliding too far",
          "fix": "Walk out in small steps with hands down."
        },
        {
          "mistake": "Toes turn out",
          "fix": "Point them forward or up."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe slowly."
        }
      ],
      "breathing": "Slow breaths; sink a little on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-wide-leg-fold",
      "progressionId": "ex_side-split-wall-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Very wide stance, hands down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet walk out slowly",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold the stretch",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_mountain-climber",
    "explainer": {
      "summary": "A high plank where you drive your knees to your chest in turn, working core and cardio.",
      "steps": [
        "Start in a high plank, body in one line.",
        "Drive one knee toward your chest.",
        "Switch legs, bringing the other knee in as the first goes back.",
        "Keep switching quickly, like running."
      ],
      "cues": [
        "Hips low",
        "Shoulders over hands",
        "Quick feet"
      ],
      "mistakes": [
        {
          "mistake": "Hips bounce high",
          "fix": "Keep your hips level with your shoulders."
        },
        {
          "mistake": "Feet barely move",
          "fix": "Bring each knee under your chest."
        },
        {
          "mistake": "Shoulders drift back",
          "fix": "Keep your hands under your shoulders."
        }
      ],
      "breathing": "Short, rhythmic breaths; do not hold your breath.",
      "progressionId": "ex_cross-body-mountain-climber",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One knee to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch legs quickly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800007,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_nordic-curl",
    "explainer": {
      "summary": "A kneeling lower forward against your hamstrings, one of the hardest hamstring strength moves.",
      "steps": [
        "Kneel with your ankles anchored under something solid.",
        "Keep a straight line from knees to head.",
        "Lower your body forward as slowly as you can.",
        "Catch yourself with your hands and push back up."
      ],
      "cues": [
        "Hips straight",
        "Lower slowly",
        "Squeeze your glutes"
      ],
      "mistakes": [
        {
          "mistake": "Bending at the hips",
          "fix": "Squeeze your glutes to keep one line."
        },
        {
          "mistake": "Dropping fast",
          "fix": "Fight to slow every centimetre."
        },
        {
          "mistake": "Anchor slips",
          "fix": "Use a heavy, stable anchor or a partner."
        }
      ],
      "breathing": "Breathe out slowly as you lower.",
      "tempo": "4-0-1",
      "safetyNote": "Kneel on a soft mat; start with few reps.",
      "regressionId": "ex_nordic-razor-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, ankles anchored",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower forward slowly",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Catch and push back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_nordic-razor-curl",
    "explainer": {
      "summary": "A Nordic curl variation with hips bent and a mid-range hold, building hamstring strength more gently.",
      "steps": [
        "Kneel with heels anchored, hips bent slightly.",
        "Lean forward and lower slowly.",
        "Hold still halfway down.",
        "Pull back up, using your hands if needed."
      ],
      "cues": [
        "Hips slightly bent",
        "Hold halfway",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Dropping past the hold",
          "fix": "Stop at halfway and hold."
        },
        {
          "mistake": "Anchor slips",
          "fix": "Use a heavy, stable anchor."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily in the hold."
        }
      ],
      "breathing": "Breathe steadily; do not hold your breath.",
      "tempo": "3-2-1",
      "safetyNote": "Kneel on a soft mat; start with few reps.",
      "regressionId": "ex_prone-isometric-hamstring-hold",
      "progressionId": "ex_nordic-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, heels anchored",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lean forward, hold halfway",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_overhead-triceps-stretch",
    "explainer": {
      "summary": "Bending your arm behind your head and pushing the elbow, stretching the triceps.",
      "steps": [
        "Raise one arm and bend the elbow behind your head.",
        "Hold the elbow with your other hand.",
        "Gently push the elbow back.",
        "Hold, then switch."
      ],
      "cues": [
        "Stand tall",
        "Gentle push",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Head pushes forward",
          "fix": "Keep your head up."
        },
        {
          "mistake": "Pushing hard",
          "fix": "Ease in to a mild stretch."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_cow-face-arms",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Arm bent behind head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hand pushes elbow",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_pancake-stretch",
    "explainer": {
      "summary": "A seated wide-leg fold that stretches the inner thighs and hamstrings.",
      "steps": [
        "Sit with legs wide apart, toes pointing up.",
        "Tilt your pelvis forward to sit tall.",
        "Walk your hands out in front.",
        "Fold forward with a long spine and hold."
      ],
      "cues": [
        "Toes up",
        "Pelvis tips forward",
        "Long spine"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Sit on a cushion and fold less."
        },
        {
          "mistake": "Knees roll in",
          "fix": "Keep your kneecaps pointing up."
        },
        {
          "mistake": "Bouncing",
          "fix": "Hold still and breathe."
        }
      ],
      "breathing": "Slow breaths; fold a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_seated-forward-fold",
      "progressionId": "ex_seated-straddle-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, sitting tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands walk forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Fold, long spine",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_partner-hip-flexor-overpressure",
    "explainer": {
      "summary": "A face-down hip flexor stretch where a partner gently lifts your thigh, using press-and-relax PNF.",
      "steps": [
        "Lie face down, one knee bent.",
        "A partner gently lifts the thigh and presses your hip down.",
        "Press back against them for 5 seconds.",
        "Relax and let them guide a little more; switch."
      ],
      "cues": [
        "Hips stay down",
        "Press, then relax",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner lifts too fast",
          "fix": "Ask for slow, light pressure."
        },
        {
          "mistake": "Hip lifts off the floor",
          "fix": "Partner presses the hip down first."
        },
        {
          "mistake": "No partner",
          "fix": "Use a strap around the foot instead."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_prone-pnf-quad-stretch",
      "progressionId": "ex_couch-stretch-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, knee bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Partner lifts, you press back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, guided further",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_partner-pnf-butterfly-stretch",
    "explainer": {
      "summary": "A butterfly stretch with a partner gently pressing your knees, using press-and-relax PNF.",
      "steps": [
        "Sit in a butterfly, soles together.",
        "A partner gently presses your knees down.",
        "Press your knees up against them for 5 seconds.",
        "Relax and let them sink; repeat."
      ],
      "cues": [
        "Sit tall",
        "Press, then relax",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner presses hard",
          "fix": "Ask for light pressure only."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Sit on a cushion."
        },
        {
          "mistake": "No partner",
          "fix": "Use your hands or a wall instead."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_butterfly-stretch",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Butterfly, partner hands on knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press knees up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, knees sink",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_partner-pnf-frog-stretch",
    "explainer": {
      "summary": "A frog stretch with a partner gently pressing your hips, using press-and-relax PNF.",
      "steps": [
        "Get into a frog stretch on your forearms.",
        "A partner gently presses your hips back and down.",
        "Press your knees into the floor for 5 seconds.",
        "Relax and sink; repeat."
      ],
      "cues": [
        "Ankles in line with knees",
        "Press, then relax",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner pushes hard",
          "fix": "Ask for light pressure only."
        },
        {
          "mistake": "Knees too wide",
          "fix": "Start narrower."
        },
        {
          "mistake": "No partner",
          "fix": "Use a light weight on the lower back instead."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_frog-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Frog stretch",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Partner presses, you press knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, sink deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_partner-pnf-straddle-stretch",
    "explainer": {
      "summary": "A seated straddle with a partner gently pushing your back, using press-and-relax PNF.",
      "steps": [
        "Sit in a wide straddle.",
        "A partner gently pushes your back forward.",
        "Press your legs into the floor for 5 seconds.",
        "Relax, breathe out and let them guide you deeper."
      ],
      "cues": [
        "Long spine",
        "Press, then relax",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner pushes hard",
          "fix": "Ask for light pressure only."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold from your hips."
        },
        {
          "mistake": "No partner",
          "fix": "Use a strap or wall instead."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_seated-straddle-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Straddle, partner behind",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press legs into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, guided deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_partner-supine-90-90-pnf",
    "explainer": {
      "summary": "Lying with one hip at 90/90 while a partner holds the knee open, using press-and-relax PNF.",
      "steps": [
        "Lie on your back, one hip and knee at 90°, letting it fall open.",
        "A partner gently holds the knee open.",
        "Press the knee in for 5 seconds.",
        "Relax and let it open more; switch."
      ],
      "cues": [
        "Hips stay down",
        "Press, then relax",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner pushes hard",
          "fix": "Ask for light pressure only."
        },
        {
          "mistake": "Opposite hip lifts",
          "fix": "Keep both hips on the floor."
        },
        {
          "mistake": "No partner",
          "fix": "Use a strap or band instead."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_90-90-pnf-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, knee at 90/90",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press knee in",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, knee opens more",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_partner-vertical-split",
    "explainer": {
      "summary": "Standing against a wall while a partner lifts your straight leg, using press-and-relax PNF.",
      "steps": [
        "Stand on one leg against a wall.",
        "A partner lifts your other straight leg up in front.",
        "Press it down for 5 seconds.",
        "Relax and let them lift a little higher; switch."
      ],
      "cues": [
        "Both legs straight",
        "Back on the wall",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner lifts too fast",
          "fix": "Ask for slow, small lifts."
        },
        {
          "mistake": "Standing knee bends",
          "fix": "Keep it straight."
        },
        {
          "mistake": "No partner",
          "fix": "Use a strap around the foot instead."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_reclined-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Back on wall, one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Partner lifts leg, you press",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, leg goes higher",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_pigeon-stretch",
    "explainer": {
      "summary": "A floor stretch with one shin across in front that opens the glute and outer hip.",
      "steps": [
        "From a high plank, bring one knee behind the same wrist.",
        "Lay your back leg long behind you.",
        "Square your hips.",
        "Lower your chest and hold."
      ],
      "cues": [
        "Hips square",
        "Back leg long",
        "Relax into it"
      ],
      "mistakes": [
        {
          "mistake": "Hip of the front leg floats high",
          "fix": "Put a cushion under it."
        },
        {
          "mistake": "Knee pain",
          "fix": "Bring the front foot closer to your hips."
        },
        {
          "mistake": "Forcing the chest down",
          "fix": "Stay upright on your hands."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Stop if you feel pain in the front knee.",
      "regressionId": "ex_seated-figure-4-stretch",
      "progressionId": "ex_elevated-pigeon-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Knee behind wrist",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Back leg long, hips square",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Chest lowers, hold",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_pike-hold",
    "explainer": {
      "summary": "A seated hold that lifts straight legs off the floor using your hands, building core compression strength.",
      "steps": [
        "Sit with legs straight together, hands flat beside your knees.",
        "Sit tall and lean forward slightly.",
        "Press your hands down and lift both heels off the floor.",
        "Hold with your legs straight."
      ],
      "cues": [
        "Knees locked straight",
        "Sit tall",
        "Press the floor"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back to lift",
          "fix": "Lean forward and pull with your hip flexors."
        },
        {
          "mistake": "Bending the knees",
          "fix": "Lift lower, but keep your legs straight."
        },
        {
          "mistake": "Shoulders shrug",
          "fix": "Push down to lengthen your neck."
        }
      ],
      "breathing": "Short, steady breaths through the hold.",
      "regressionId": "ex_boat-hold",
      "progressionId": "ex_l-sit-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, hands by knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Heels lifted off floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, legs straight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_plank",
    "explainer": {
      "summary": "A forearm hold in one straight line that builds core strength and endurance.",
      "steps": [
        "Place your forearms on the floor, elbows under your shoulders.",
        "Step your feet back, legs straight, toes tucked under.",
        "Lift your hips until your body forms one line.",
        "Hold still and keep breathing."
      ],
      "cues": [
        "Brace your core",
        "Squeeze your glutes",
        "Push the floor away",
        "Neck long, eyes down"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag toward the floor",
          "fix": "Squeeze your glutes and tuck your tailbone slightly."
        },
        {
          "mistake": "Hips pike up high",
          "fix": "Lower them until you are in one line."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Take short, steady breaths through the hold."
        }
      ],
      "breathing": "Take short, steady breaths through the whole hold.",
      "safetyNote": "Stop if your lower back aches; rest or use the easier version.",
      "progressionId": "ex_extended-plank",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Forearms down, elbows under shoulders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lift hips into one line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold still, keep breathing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_plank-shoulder-tap",
    "explainer": {
      "summary": "A high plank where you tap each shoulder in turn, training your core to resist rotation.",
      "steps": [
        "Start in a high plank, feet wider than your hips.",
        "Lift one hand and tap the opposite shoulder.",
        "Place the hand back under your shoulder.",
        "Alternate sides, keeping your hips still."
      ],
      "cues": [
        "Hips stay level",
        "Feet wide for balance",
        "Brace your core"
      ],
      "mistakes": [
        {
          "mistake": "Hips rock side to side",
          "fix": "Widen your feet and slow down."
        },
        {
          "mistake": "Hips pike up",
          "fix": "Lower them until you are in one line."
        },
        {
          "mistake": "Rushing the taps",
          "fix": "Pause for a second on each tap."
        }
      ],
      "breathing": "Breathe out on each tap and keep a steady rhythm.",
      "regressionId": "ex_high-plank",
      "progressionId": "ex_bear-crawl-shoulder-tap",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, feet wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hand taps opposite shoulder",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hand back, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_plank-with-arm-raise",
    "explainer": {
      "summary": "A high plank where you lift one arm forward at a time, challenging core and shoulder stability.",
      "steps": [
        "Start in a high plank, feet wider than your hips.",
        "Lift one arm straight forward to shoulder height.",
        "Hold for a second, then place the hand back.",
        "Alternate arms, keeping your hips still."
      ],
      "cues": [
        "Hips stay level",
        "Feet wide",
        "Reach long"
      ],
      "mistakes": [
        {
          "mistake": "Hips twist as the arm lifts",
          "fix": "Widen your feet and brace your core."
        },
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes."
        },
        {
          "mistake": "Arm lifts too fast",
          "fix": "Pause for one second at full reach."
        }
      ],
      "breathing": "Exhale as the arm lifts, inhale as it returns.",
      "regressionId": "ex_plank-shoulder-tap",
      "progressionId": "ex_plank-reach-out",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, feet wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One arm reaches forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hand back, switch arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_plank-with-hip-dips",
    "explainer": {
      "summary": "A forearm plank with side-to-side hip rotations that works your obliques and abs.",
      "steps": [
        "Start in a plank on your forearms, feet together.",
        "Rotate your hips to lower one hip toward the floor.",
        "Return through the middle.",
        "Lower the other hip, and keep alternating."
      ],
      "cues": [
        "Rotate, do not sag",
        "Shoulders stay still",
        "Move slowly"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag in the middle",
          "fix": "Brace your core and return to one line each time."
        },
        {
          "mistake": "Swinging fast",
          "fix": "Use a slow, controlled tempo."
        },
        {
          "mistake": "Shoulders twist too",
          "fix": "Keep your elbows pressed into the floor."
        }
      ],
      "breathing": "Exhale as each hip dips, inhale through the middle.",
      "regressionId": "ex_plank",
      "progressionId": "ex_forearm-plank-rock",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Plank on forearms",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One hip dips to floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Through middle, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_plyo-push-up",
    "explainer": {
      "summary": "An explosive push-up where your hands leave the floor, building upper-body power and speed.",
      "steps": [
        "Start in a high plank, hands under your shoulders.",
        "Lower your chest under control to a fist above the floor.",
        "Push hard so your hands leave the floor.",
        "Land with soft elbows and go straight into the next rep."
      ],
      "cues": [
        "Explode up, land soft",
        "Body stays rigid",
        "Push the floor away"
      ],
      "mistakes": [
        {
          "mistake": "Landing on locked arms",
          "fix": "Bend your elbows as your hands touch down."
        },
        {
          "mistake": "Hips sag in the air",
          "fix": "Squeeze your glutes and brace your core."
        },
        {
          "mistake": "Slow, tired reps",
          "fix": "Rest as soon as you lose height."
        }
      ],
      "breathing": "Exhale sharply as you push off the floor.",
      "safetyNote": "Land on bent elbows, and stop if your wrists or shoulders hurt.",
      "regressionId": "ex_explosive-knee-push-up",
      "progressionId": "ex_clap-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lower under control",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Explode, hands leave the floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, elbows bent",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_pogo-jumps",
    "explainer": {
      "summary": "Quick, springy bounces off the balls of your feet that build ankle stiffness and calf power.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Keep your legs nearly straight.",
        "Bounce quickly off the balls of your feet.",
        "Keep each contact short and springy."
      ],
      "cues": [
        "Stiff ankles",
        "Short contacts",
        "Stand tall"
      ],
      "mistakes": [
        {
          "mistake": "Bending the knees a lot",
          "fix": "Let the ankles do the bouncing."
        },
        {
          "mistake": "Heels touch down",
          "fix": "Stay on the balls of your feet."
        },
        {
          "mistake": "Slow, heavy bounces",
          "fix": "Think quick, like the floor is hot."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jump-rope",
      "progressionId": "ex_lateral-pogo-jumps",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bounce off the balls",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Short, springy contacts",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prisoner-squat",
    "explainer": {
      "summary": "A squat with hands behind your head that works legs and trains an upright upper back.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Lace your fingers behind your head, elbows wide.",
        "Squat until your thighs are parallel, keeping your elbows back.",
        "Stand up tall."
      ],
      "cues": [
        "Elbows back",
        "Chest up",
        "Knees over toes"
      ],
      "mistakes": [
        {
          "mistake": "Elbows fold forward",
          "fix": "Pull your elbows back and wide."
        },
        {
          "mistake": "Pulling on the head",
          "fix": "Rest your hands lightly."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_jump-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands behind head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Thighs parallel, elbows back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up tall",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-active-hip-flexor-swings",
    "explainer": {
      "summary": "Lying face down and swinging bent shins side to side, actively mobilising hip rotation.",
      "steps": [
        "Lie face down, knees bent to 90°.",
        "Keep your hips on the floor.",
        "Swing your shins slowly side to side.",
        "Keep going in a smooth rhythm."
      ],
      "cues": [
        "Hips stay down",
        "Slow swings",
        "Knees together"
      ],
      "mistakes": [
        {
          "mistake": "Hips lift off the floor",
          "fix": "Swing less far."
        },
        {
          "mistake": "Knees drift apart",
          "fix": "Keep them about hip-width."
        },
        {
          "mistake": "Rushing",
          "fix": "Slow, smooth swings."
        }
      ],
      "breathing": "Breathe steadily.",
      "regressionId": "ex_prone-internal-rotation-mobilization",
      "progressionId": "ex_90-90-hip-switch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shins swing one way",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Shins swing other way",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-clamshell-with-ankle-lift",
    "explainer": {
      "summary": "Lifting a bent leg from a face-down frog position, strengthening the glute.",
      "steps": [
        "Lie face down with one knee bent out to the side.",
        "Rest your forehead on your hands.",
        "Lift that knee and ankle off the floor, squeezing the glute.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "Hips stay down",
        "Squeeze the glute",
        "Small lift"
      ],
      "mistakes": [
        {
          "mistake": "Rolling the hips",
          "fix": "Keep both hip bones on the floor."
        },
        {
          "mistake": "Lifting only the foot",
          "fix": "Lift knee and ankle together."
        },
        {
          "mistake": "Rushing",
          "fix": "Lift and lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_supine-clamshell",
      "progressionId": "ex_clamshell",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, knee out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee and ankle lift",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-diagonal-arm-leg-raise",
    "explainer": {
      "summary": "A face-down lift of opposite arm and leg that strengthens your lower back and glutes.",
      "steps": [
        "Lie face down, arms reaching forward, legs straight.",
        "Lift one arm and the opposite leg a few centimetres.",
        "Hold for a second.",
        "Lower slowly and switch sides."
      ],
      "cues": [
        "Reach long",
        "Squeeze your glutes",
        "Eyes on the floor"
      ],
      "mistakes": [
        {
          "mistake": "Lifting too high",
          "fix": "Lift only a few centimetres, reaching long instead."
        },
        {
          "mistake": "Neck cranks up",
          "fix": "Keep your forehead facing the floor."
        },
        {
          "mistake": "Rolling the hips",
          "fix": "Keep both hip bones pressed down."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-2",
      "regressionId": "ex_bird-dog",
      "progressionId": "ex_superman-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, arms forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Opposite arm and leg lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-frog-press",
    "explainer": {
      "summary": "A face-down frog position pressing the hips toward the floor, opening the inner thighs.",
      "steps": [
        "Lie face down and open your knees wide, bent to 90°.",
        "Gently press your hips toward the floor.",
        "Hold.",
        "Lift slightly, then press again."
      ],
      "cues": [
        "Knees at 90°",
        "Press gently",
        "Relax the hips"
      ],
      "mistakes": [
        {
          "mistake": "Forcing the hips down",
          "fix": "Press gently and let them sink."
        },
        {
          "mistake": "Knees too wide",
          "fix": "Bring them in a little."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe slowly."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_frog-stretch",
      "progressionId": "ex_partner-pnf-frog-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, knees wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips press to floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lift, press again",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-hip-circles",
    "explainer": {
      "summary": "Lying face down and drawing circles with a bent knee, mobilising the hip and waking up the glutes.",
      "steps": [
        "Lie face down, forehead on your hands.",
        "Bend one knee and lift it out to the side.",
        "Draw a big circle with that knee.",
        "Reverse, then switch legs."
      ],
      "cues": [
        "Hips stay down",
        "Big circle",
        "Move slowly"
      ],
      "mistakes": [
        {
          "mistake": "Rolling onto your side",
          "fix": "Keep both hip bones on the floor."
        },
        {
          "mistake": "Small circles",
          "fix": "Make them as big as you control."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 4–5 seconds per circle."
        }
      ],
      "breathing": "Breathe steadily.",
      "regressionId": "ex_hip-circles",
      "progressionId": "ex_hip-cars",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, knee bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee draws big circle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reverse, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-internal-rotation-mobilization",
    "explainer": {
      "summary": "Lying face down and letting bent shins fall outward, gently opening hip turn-in.",
      "steps": [
        "Lie face down, knees bent to 90° and hip-width apart.",
        "Let both feet fall out to the sides.",
        "Let gravity open the hips.",
        "Bring them back up and repeat, or hold at the end."
      ],
      "cues": [
        "Relax the hips",
        "Knees stay apart",
        "Let gravity work"
      ],
      "mistakes": [
        {
          "mistake": "Forcing the feet down",
          "fix": "Let them fall on their own."
        },
        {
          "mistake": "Knees slide together",
          "fix": "Keep them hip-width apart."
        },
        {
          "mistake": "Hips lift",
          "fix": "Keep your hips on the floor."
        }
      ],
      "breathing": "Slow breaths; relax a little more on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_prone-internal-rotation-with-adductor-squeeze",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet fall out sideways",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Bring back, repeat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-internal-rotation-with-adductor-squeeze",
    "explainer": {
      "summary": "A face-down hip rotation followed by a cushion squeeze, mobilising the hips and waking up inner thighs.",
      "steps": [
        "Lie face down, knees bent to 90° and apart, a cushion between your knees.",
        "Let your feet fall out to the sides.",
        "Bring them back to the middle.",
        "Squeeze the cushion for 2 seconds, then repeat."
      ],
      "cues": [
        "Let feet fall",
        "Squeeze the cushion",
        "Hips stay down"
      ],
      "mistakes": [
        {
          "mistake": "Forcing the feet down",
          "fix": "Let them fall on their own."
        },
        {
          "mistake": "Weak squeeze",
          "fix": "Squeeze as hard as you can for 2 seconds."
        },
        {
          "mistake": "Hips lift",
          "fix": "Keep your hips on the floor."
        }
      ],
      "breathing": "Exhale on each squeeze.",
      "regressionId": "ex_prone-internal-rotation-mobilization",
      "progressionId": "ex_seated-adductor-iso-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, cushion between knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet fall out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back up, squeeze cushion",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-isometric-hamstring-hold",
    "explainer": {
      "summary": "A face-down hold with knees bent against resistance that builds hamstring strength.",
      "steps": [
        "Lie face down with a band or ankle weight around your ankles.",
        "Bend your knees to about 45°.",
        "Pull your heels toward your glutes against the resistance.",
        "Hold still."
      ],
      "cues": [
        "Hips pressed down",
        "Pull heels in",
        "Keep breathing"
      ],
      "mistakes": [
        {
          "mistake": "Hips lift off the floor",
          "fix": "Squeeze your glutes into the floor."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily."
        },
        {
          "mistake": "Knees bent too far",
          "fix": "Hold at about 45°."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "progressionId": "ex_slider-hamstring-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, band on ankles",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees bent to 45°",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, pulling heels in",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-pnf-quad-stretch",
    "explainer": {
      "summary": "A face-down quad stretch using press-and-relax PNF to lengthen the front of the thigh.",
      "steps": [
        "Lie face down and hold one foot, or use a strap.",
        "Push the foot into your hand for 5 seconds.",
        "Relax and pull the heel closer to your glute.",
        "Repeat 2–3 times, then switch."
      ],
      "cues": [
        "Hips stay down",
        "Press, then relax",
        "Knees together"
      ],
      "mistakes": [
        {
          "mistake": "Hips lift",
          "fix": "Press your hips into the floor."
        },
        {
          "mistake": "Knee drifts out",
          "fix": "Keep your knees together."
        },
        {
          "mistake": "Pulling hard",
          "fix": "Ease in to a mild stretch."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_prone-quad-stretch",
      "progressionId": "ex_couch-stretch-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, foot held",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press foot into hand",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, heel closer",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-reverse-fly",
    "explainer": {
      "summary": "Lifting your arms out to the sides while lying face down, strengthening the upper back and rear shoulders.",
      "steps": [
        "Lie face down, arms out to the sides.",
        "Hold light weights if you use them.",
        "Lift your arms off the floor, squeezing your shoulder blades.",
        "Lower slowly."
      ],
      "cues": [
        "Squeeze shoulder blades",
        "Eyes on the floor",
        "Thumbs up"
      ],
      "mistakes": [
        {
          "mistake": "Neck cranks up",
          "fix": "Keep your forehead facing the floor."
        },
        {
          "mistake": "Shrugging",
          "fix": "Pull your shoulders down."
        },
        {
          "mistake": "Swinging the arms",
          "fix": "Lift and lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "progressionId": "ex_banded-reverse-fly",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, arms out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms lift, blades squeeze",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_prone-single-leg-hip-extension",
    "explainer": {
      "summary": "A face-down lift of one straight leg that strengthens your glute.",
      "steps": [
        "Lie face down, forehead on your hands.",
        "Put an ankle weight on one leg if you use one.",
        "Squeeze the glute and lift the straight leg a few centimetres.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "Squeeze the glute",
        "Hips stay down",
        "Small lift"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Lift lower and press your hips into the floor."
        },
        {
          "mistake": "Bending the knee",
          "fix": "Keep the leg straight."
        },
        {
          "mistake": "Swinging the leg",
          "fix": "Lift and lower over 2 seconds."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, legs straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg lifted, glute squeezed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_push-up",
    "explainer": {
      "summary": "A bodyweight press from a high plank that builds chest, triceps and shoulder strength.",
      "steps": [
        "Place your hands under your shoulders, slightly wider, fingers pointing forward.",
        "Step your feet back into a high plank, body in one line.",
        "Lower your chest until it is a fist above the floor.",
        "Press the floor away until your arms are straight."
      ],
      "cues": [
        "Brace your core",
        "Squeeze your glutes",
        "Elbows at 45°",
        "Neck long, eyes down"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag toward the floor",
          "fix": "Squeeze your glutes and brace your core."
        },
        {
          "mistake": "Elbows flare out to 90°",
          "fix": "Tuck them to about 45° from your body."
        },
        {
          "mistake": "Half reps",
          "fix": "Lower until your chest is a fist above the floor."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "regressionId": "ex_incline-push-up",
      "progressionId": "ex_decline-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, arms straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Chest a fist above floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press back to straight arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_rear-delt-fly",
    "explainer": {
      "summary": "Raising dumbbells out to the sides while bent over, strengthening the rear shoulders.",
      "steps": [
        "Hinge forward with a flat back, dumbbells hanging.",
        "Keep a soft bend in your elbows.",
        "Raise your arms out to the sides.",
        "Lower slowly."
      ],
      "cues": [
        "Back flat",
        "Lead with elbows",
        "Squeeze shoulder blades"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge less."
        },
        {
          "mistake": "Swinging the weights",
          "fix": "Use lighter dumbbells."
        },
        {
          "mistake": "Shrugging",
          "fix": "Keep your shoulders down."
        }
      ],
      "breathing": "Exhale as you raise.",
      "tempo": "2-1-1",
      "regressionId": "ex_prone-reverse-fly",
      "progressionId": "ex_face-pull",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hinged, dumbbells hanging",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms raise to the sides",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_reclined-hamstring-stretch",
    "explainer": {
      "summary": "A lying stretch pulling one straight leg toward you, an easy way to lengthen the hamstring.",
      "steps": [
        "Lie on your back, one leg straight up.",
        "Hold behind the thigh or loop a strap around the foot.",
        "Pull the leg gently toward you.",
        "Hold, then switch."
      ],
      "cues": [
        "Other leg long",
        "Head down",
        "Gentle pull"
      ],
      "mistakes": [
        {
          "mistake": "Lifting the head and shoulders",
          "fix": "Use a strap so you can relax."
        },
        {
          "mistake": "Bending the knee a lot",
          "fix": "Keep the leg as straight as comfortable."
        },
        {
          "mistake": "Hips lift",
          "fix": "Keep both hips on the floor."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_wall-hamstring-stretch",
      "progressionId": "ex_staggered-stance-pnf-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, one leg up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Strap or hands pull gently",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_reclined-wide-angle-adductor-pulse",
    "explainer": {
      "summary": "Lying with legs up and wide, pulsing them in and out to work the inner thighs.",
      "steps": [
        "Lie on your back, straight legs up and open wide.",
        "Press your lower back into the floor.",
        "Pulse your legs a little closer together.",
        "Return to wide and keep pulsing."
      ],
      "cues": [
        "Lower back down",
        "Small pulses",
        "Legs straight"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Bend the knees slightly."
        },
        {
          "mistake": "Big swings",
          "fix": "Keep the pulses small."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily."
        }
      ],
      "breathing": "Breathe steadily in rhythm.",
      "regressionId": "ex_lying-adductor-slide",
      "progressionId": "ex_reclined-wide-angle-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs up and wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pulse legs closer",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back to wide",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_reclined-wide-angle-leg-raise",
    "explainer": {
      "summary": "Lying with straight legs up, opening wide and closing with control to strengthen the inner thighs.",
      "steps": [
        "Lie on your back, straight legs pointing up.",
        "Open your legs wide.",
        "Close them while lowering them a little.",
        "Keep opening and closing with control."
      ],
      "cues": [
        "Lower back down",
        "Legs straight",
        "Slow and controlled"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Keep your legs higher."
        },
        {
          "mistake": "Legs drop open fast",
          "fix": "Open them over 2 seconds."
        },
        {
          "mistake": "Bending the knees",
          "fix": "Keep a micro-bend only."
        }
      ],
      "breathing": "Inhale as the legs open, exhale as they close.",
      "tempo": "2-0-2",
      "regressionId": "ex_reclined-wide-angle-adductor-pulse",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs open wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Close and lower a little",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_reverse-crunch",
    "explainer": {
      "summary": "A crunch that curls your hips toward your chest, working the lower part of your abs.",
      "steps": [
        "Lie on your back, arms by your sides, knees bent to 90°.",
        "Lift your feet so your knees are over your hips.",
        "Curl your hips off the floor toward your chest.",
        "Lower your hips slowly to the start."
      ],
      "cues": [
        "Curl, do not swing",
        "Press arms down",
        "Slow on the way down"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the legs for momentum",
          "fix": "Pause at the bottom before each curl."
        },
        {
          "mistake": "Dropping the hips fast",
          "fix": "Take 2–3 seconds to lower."
        },
        {
          "mistake": "Legs straighten",
          "fix": "Keep your knees bent at 90°."
        }
      ],
      "breathing": "Exhale as you curl up, inhale as you lower.",
      "tempo": "3-1-1",
      "progressionId": "ex_banded-reverse-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Knees over hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips curl toward chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower hips slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_reverse-lunge",
    "explainer": {
      "summary": "A step back into a lunge holding dumbbells, building quads and glutes with less knee stress.",
      "steps": [
        "Stand tall, holding dumbbells at your sides.",
        "Step one foot back.",
        "Lower until your back knee nearly touches the floor.",
        "Drive through your front foot to return."
      ],
      "cues": [
        "Chest up",
        "Weight in front heel",
        "Back knee nearly touches"
      ],
      "mistakes": [
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Leaning far forward",
          "fix": "Keep your chest tall over your hips."
        },
        {
          "mistake": "Pushing off the back foot",
          "fix": "Drive up through your front heel."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "progressionId": "ex_banded-reverse-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at sides",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Step back, knee nearly down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive back to standing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_reverse-plank",
    "explainer": {
      "summary": "A face-up plank on straight arms that strengthens your glutes, lower back and shoulders.",
      "steps": [
        "Sit with legs straight and hands behind your hips, fingers forward.",
        "Press through your hands and heels to lift your hips.",
        "Hold your body in one line from shoulders to heels.",
        "Lower slowly when time is up."
      ],
      "cues": [
        "Hips up high",
        "Squeeze your glutes",
        "Chest open"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes and push your hips up."
        },
        {
          "mistake": "Head drops back",
          "fix": "Keep your chin slightly tucked."
        },
        {
          "mistake": "Wrists ache",
          "fix": "Turn your fingers slightly out or use fists."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "safetyNote": "Stop if you feel sharp pain in the wrists or shoulders.",
      "regressionId": "ex_reverse-tabletop",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, hands behind hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lifted into one line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_rkc-plank",
    "explainer": {
      "summary": "A short, all-out plank where you tense every muscle, building maximum core tension.",
      "steps": [
        "Set up a forearm plank, elbows under your eyes, hands in fists.",
        "Squeeze your glutes, quads and fists as hard as you can.",
        "Pull your elbows toward your toes without moving them.",
        "Hold the full tension for 10–20 seconds."
      ],
      "cues": [
        "Squeeze everything",
        "Elbows pull to toes",
        "Short, hard breaths"
      ],
      "mistakes": [
        {
          "mistake": "Relaxed, long hold",
          "fix": "Keep it short and squeeze harder."
        },
        {
          "mistake": "Hips pike up",
          "fix": "Tuck your tailbone and stay in one line."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Take short, sharp breaths out through the mouth."
        }
      ],
      "breathing": "Take short, sharp breaths out through pursed lips.",
      "regressionId": "ex_plank",
      "progressionId": "ex_weighted-plank",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Forearms forward, fists closed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squeeze glutes, quads, fists",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold maximum tension",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_runners-hamstring-glide",
    "explainer": {
      "summary": "A kneeling glide back and forth between a hamstring stretch and a low lunge.",
      "steps": [
        "Kneel on one knee, front leg straight, heel down, toes up.",
        "Glide your hips back to straighten the front leg.",
        "Glide forward into a low lunge.",
        "Repeat, then switch."
      ],
      "cues": [
        "Smooth glide",
        "Back flat",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Keep a long spine as you glide back."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 2–3 seconds each way."
        },
        {
          "mistake": "Knee pain on the floor",
          "fix": "Kneel on a cushion."
        }
      ],
      "breathing": "Exhale as you glide back.",
      "progressionId": "ex_half-kneeling-hamstring-glide-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, front leg straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips glide back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Glide forward to lunge",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_russian-twist",
    "explainer": {
      "summary": "A seated twist with a medicine ball that works your obliques and builds rotational control.",
      "steps": [
        "Sit with knees bent and lean back about 45°, back straight.",
        "Hold the ball at your chest.",
        "Rotate your shoulders to bring the ball beside one hip.",
        "Rotate to the other side and keep alternating."
      ],
      "cues": [
        "Rotate from the ribs",
        "Chest tall",
        "Feet down to start"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Sit tall and lean back less."
        },
        {
          "mistake": "Only moving the arms",
          "fix": "Turn your shoulders with the ball."
        },
        {
          "mistake": "Swinging fast",
          "fix": "Move at a pace you can control."
        }
      ],
      "breathing": "Exhale as you turn to each side.",
      "progressionId": "ex_kettlebell-russian-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, leaning back, ball held",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Ball beside one hip",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rotate to the other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_scapular-push-up",
    "explainer": {
      "summary": "A small movement of the shoulder blades in a high plank that strengthens the upper back and shoulders.",
      "steps": [
        "Start in a high plank, arms straight.",
        "Let your chest sink between your shoulder blades.",
        "Push the floor away to spread your shoulder blades.",
        "Repeat slowly."
      ],
      "cues": [
        "Arms stay straight",
        "Move only the blades",
        "Brace your core"
      ],
      "mistakes": [
        {
          "mistake": "Bending the elbows",
          "fix": "Keep your arms straight."
        },
        {
          "mistake": "Hips sag",
          "fix": "Brace your core."
        },
        {
          "mistake": "Tiny movement",
          "fix": "Sink and push fully."
        }
      ],
      "breathing": "Inhale as you sink, exhale as you push away.",
      "tempo": "2-1-1",
      "progressionId": "ex_scapular-pull-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, arms straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Chest sinks between blades",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Push floor away",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_scissor-jump",
    "explainer": {
      "summary": "A light jump switching your feet front and back, building rhythm and leg endurance.",
      "steps": [
        "Stand with one foot slightly in front.",
        "Jump and swap your feet front and back.",
        "Swing the opposite arm forward each time.",
        "Keep a quick, light rhythm."
      ],
      "cues": [
        "Light on the balls",
        "Opposite arm forward",
        "Small switches"
      ],
      "mistakes": [
        {
          "mistake": "Same arm and leg forward",
          "fix": "Swing the opposite arm."
        },
        {
          "mistake": "Landing flat",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Big, slow jumps",
          "fix": "Keep them small and quick."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "progressionId": "ex_split-squat-jump",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One foot in front",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, swap feet",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Opposite arm forward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_scissor-kicks",
    "explainer": {
      "summary": "A lying move where straight legs cross over and under each other, working abs and hip flexors.",
      "steps": [
        "Lie on your back, hands under your hips.",
        "Lift both legs a few centimetres off the floor.",
        "Cross one leg over the other, then switch.",
        "Keep crossing in a steady rhythm."
      ],
      "cues": [
        "Lower back down",
        "Legs straight",
        "Small, quick crosses"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Raise your legs a little higher."
        },
        {
          "mistake": "Bending the knees",
          "fix": "Keep your legs long and toes pointed."
        },
        {
          "mistake": "Head strains forward",
          "fix": "Rest your head or keep the chin slightly tucked."
        }
      ],
      "breathing": "Breathe steadily; do not hold your breath.",
      "regressionId": "ex_flutter-kicks",
      "progressionId": "ex_glute-band-scissor-kicks",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs cross over",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch legs, keep crossing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_scorpion-stretch",
    "explainer": {
      "summary": "A face-down reach of one foot across your body that opens the hip flexors and spine.",
      "steps": [
        "Lie face down, arms out wide.",
        "Lift one foot and reach it across behind you toward the opposite hand.",
        "Keep your chest as low as you can.",
        "Return and alternate sides."
      ],
      "cues": [
        "Chest stays low",
        "Move slowly",
        "Reach with the heel"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the leg",
          "fix": "Move slowly into the stretch."
        },
        {
          "mistake": "Chest lifts off the floor",
          "fix": "Reach the foot less far."
        },
        {
          "mistake": "Forcing the range",
          "fix": "Stop at a mild stretch."
        }
      ],
      "breathing": "Exhale as you reach across.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, arms wide",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Foot reaches across behind",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seal-jack",
    "explainer": {
      "summary": "A jumping jack with arms swinging out to the sides and clapping in front, working chest and cardio.",
      "steps": [
        "Stand tall, arms straight in front, palms together.",
        "Jump your feet out as your arms open wide to the sides.",
        "Jump your feet back in and clap your hands in front.",
        "Keep a steady rhythm."
      ],
      "cues": [
        "Arms at shoulder height",
        "Light on your feet",
        "Open the chest"
      ],
      "mistakes": [
        {
          "mistake": "Arms drop low",
          "fix": "Keep your arms at shoulder height."
        },
        {
          "mistake": "Landing flat-footed",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Rushing, small range",
          "fix": "Open the arms fully each rep."
        }
      ],
      "breathing": "Breathe in rhythm; exhale as you clap.",
      "progressionId": "ex_jumping-jack-punches",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Arms forward, feet together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet wide, arms open",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Feet in, hands clap",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-adductor-iso-hold",
    "explainer": {
      "summary": "A straddle where you press your heels in without moving, building inner-thigh strength at your end range.",
      "steps": [
        "Sit in your widest straddle, hands behind you.",
        "Press your heels down and in as if closing your legs.",
        "Do not move; hold the press for 10 seconds.",
        "Relax, slide a little wider and repeat."
      ],
      "cues": [
        "Press without moving",
        "Toes up",
        "Sit tall"
      ],
      "mistakes": [
        {
          "mistake": "Legs actually move in",
          "fix": "Press into the floor, not across it."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily while pressing."
        },
        {
          "mistake": "Forcing the slide wider",
          "fix": "Slide only a little after each press."
        }
      ],
      "breathing": "Breathe steadily while pressing.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_butterfly-stretch",
      "progressionId": "ex_seated-straddle-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, hands behind",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press heels in, no movement",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, slide wider",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-figure-4-stretch",
    "explainer": {
      "summary": "A seated stretch with one ankle over the opposite knee, opening the glute and outer hip.",
      "steps": [
        "Sit on the floor or a chair.",
        "Cross one ankle over the other knee.",
        "Sit tall and lean forward from your hips.",
        "Hold, then switch legs."
      ],
      "cues": [
        "Sit tall",
        "Lean from the hips",
        "Flex the top foot"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Lean forward with a long spine."
        },
        {
          "mistake": "Top foot floppy",
          "fix": "Flex the foot to protect the knee."
        },
        {
          "mistake": "Forcing the knee down",
          "fix": "Let it relax on its own."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_pigeon-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, ankle over knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sit tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lean forward from hips",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-forward-fold",
    "explainer": {
      "summary": "A seated fold over straight legs that stretches the hamstrings and lower back.",
      "steps": [
        "Sit with legs straight together, toes up.",
        "Sit tall.",
        "Hinge forward from your hips with a long back.",
        "Reach for your shins or feet and hold."
      ],
      "cues": [
        "Lead with the chest",
        "Toes up",
        "Long spine"
      ],
      "mistakes": [
        {
          "mistake": "Rounding to reach the toes",
          "fix": "Reach for your shins and keep a long spine."
        },
        {
          "mistake": "Knees lock hard",
          "fix": "Keep a micro-bend."
        },
        {
          "mistake": "Bouncing",
          "fix": "Hold still and breathe."
        }
      ],
      "breathing": "Slow breaths; fold a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_seated-straddle-fold-with-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, legs straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge forward from hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold shins or feet",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-knee-tuck",
    "explainer": {
      "summary": "A seated move that pulls your knees to your chest and extends them out, working the abs.",
      "steps": [
        "Sit on the floor and lean back on your hands.",
        "Lift your feet just off the floor.",
        "Pull your knees toward your chest as your chest moves forward.",
        "Extend your legs and lean back, feet still off the floor."
      ],
      "cues": [
        "Feet stay up",
        "Chest meets knees",
        "Smooth rhythm"
      ],
      "mistakes": [
        {
          "mistake": "Feet touch down between reps",
          "fix": "Keep your heels just above the floor."
        },
        {
          "mistake": "Rounding the back hard",
          "fix": "Sit tall and lean back from the hips."
        },
        {
          "mistake": "Short range",
          "fix": "Fully extend your legs each rep."
        }
      ],
      "breathing": "Exhale as the knees come in, inhale as the legs extend.",
      "progressionId": "ex_trx-knee-tuck",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Leaning back, feet lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees pulled to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Legs extended, lean back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-pike-fold-pulse",
    "explainer": {
      "summary": "A seated fold over straight legs with gentle pulses, warming up the hamstrings.",
      "steps": [
        "Sit with legs straight together, toes up.",
        "Fold forward from your hips.",
        "Pulse gently a little deeper.",
        "Breathe out on each pulse."
      ],
      "cues": [
        "Gentle pulses",
        "Long spine",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Big, bouncy pulses",
          "fix": "Keep them small and gentle."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold from your hips."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out on each pulse."
        }
      ],
      "breathing": "Exhale on each pulse.",
      "regressionId": "ex_seated-forward-fold",
      "progressionId": "ex_seated-straddle-fold-with-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, legs straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Fold forward from hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pulse gently deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-pnf-hamstring-stretch",
    "explainer": {
      "summary": "A seated forward fold using press-and-relax PNF to deepen the hamstring stretch.",
      "steps": [
        "Sit with legs straight together and fold forward.",
        "Press your heels down into the floor for 5 seconds.",
        "Relax, breathe out and fold deeper.",
        "Repeat 2–3 times."
      ],
      "cues": [
        "Press, then relax",
        "Long spine",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold from your hips."
        },
        {
          "mistake": "Partner pushes hard",
          "fix": "Ask for light pressure only."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_seated-forward-fold",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated fold",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press heels into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, fold deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-side-bend",
    "explainer": {
      "summary": "A seated reach over one leg that stretches your side body and obliques.",
      "steps": [
        "Sit in a wide straddle or with one leg bent.",
        "Reach one arm overhead.",
        "Lean over the straight leg.",
        "Hold, then switch sides."
      ],
      "cues": [
        "Both sit bones down",
        "Reach long",
        "Chest faces forward"
      ],
      "mistakes": [
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest facing forward."
        },
        {
          "mistake": "Hip lifts",
          "fix": "Keep both sit bones down."
        },
        {
          "mistake": "Collapsing",
          "fix": "Reach long before bending."
        }
      ],
      "breathing": "Exhale as you lean over.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-side-bend",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated, arm overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lean over straight leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-straddle-fold-with-twist",
    "explainer": {
      "summary": "A seated straddle fold with a twist toward each foot, stretching inner thighs, hamstrings and sides.",
      "steps": [
        "Sit in a wide straddle.",
        "Fold forward.",
        "Rotate and reach one hand to the opposite foot.",
        "Return and reach to the other side."
      ],
      "cues": [
        "Long spine",
        "Toes up",
        "Rotate from ribs"
      ],
      "mistakes": [
        {
          "mistake": "Rounding to reach",
          "fix": "Reach for the shin instead."
        },
        {
          "mistake": "Knees roll in",
          "fix": "Keep kneecaps pointing up."
        },
        {
          "mistake": "Rushing",
          "fix": "Pause for a breath on each side."
        }
      ],
      "breathing": "Exhale as you reach.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_pancake-stretch",
      "progressionId": "ex_seated-straddle-pnf-with-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, fold",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Reach hand to opposite foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-straddle-good-morning",
    "explainer": {
      "summary": "A seated hinge forward in a wide straddle with a light weight, working hamstrings and inner thighs.",
      "steps": [
        "Sit in a wide straddle, holding a light weight at your chest.",
        "Sit tall with knees pointing up.",
        "Hinge forward with a flat back.",
        "Return upright."
      ],
      "cues": [
        "Back flat",
        "Knees point up",
        "Hinge from hips"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Knees roll in",
          "fix": "Keep your kneecaps pointing up."
        },
        {
          "mistake": "Weight too heavy",
          "fix": "Use 2–5 kg."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you return.",
      "tempo": "3-0-1",
      "regressionId": "ex_bodyweight-good-morning",
      "progressionId": "ex_straddle-pancake-good-morning",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, weight at chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge forward, back flat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return upright",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800016,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-straddle-leg-lift-with-twist",
    "explainer": {
      "summary": "Rotating toward one leg in a straddle and lifting it, building active strength for a wider straddle.",
      "steps": [
        "Sit in a straddle, hands on the floor.",
        "Rotate your chest toward one leg.",
        "Lift that leg a few centimetres.",
        "Lower, rotate and lift the other."
      ],
      "cues": [
        "Sit tall",
        "Knee straight",
        "Small lift"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back to lift",
          "fix": "Sit tall and lift lower."
        },
        {
          "mistake": "Knee bends",
          "fix": "Keep the leg straight."
        },
        {
          "mistake": "Rushing",
          "fix": "Hold each lift for a second."
        }
      ],
      "breathing": "Exhale as you lift.",
      "regressionId": "ex_active-straddle-leg-lift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Seated straddle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rotate, lift one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-straddle-pnf",
    "explainer": {
      "summary": "A seated straddle fold using press-and-relax PNF to deepen the stretch in inner thighs and hamstrings.",
      "steps": [
        "Sit in a wide straddle and fold to a firm stretch.",
        "Press your heels and legs into the floor for 5 seconds.",
        "Relax, breathe out and sink deeper.",
        "Repeat 2–3 times."
      ],
      "cues": [
        "Press, then relax",
        "Toes up",
        "Long spine"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold from your hips."
        },
        {
          "mistake": "Knees roll in",
          "fix": "Keep kneecaps pointing up."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_pancake-stretch",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Straddle fold",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press legs into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, sink deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800027,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_seated-straddle-pnf-with-rotation",
    "explainer": {
      "summary": "A straddle fold over one leg using press-and-relax PNF, deepening the hamstring and inner-thigh stretch.",
      "steps": [
        "Sit in a wide straddle and rotate to fold over one leg.",
        "Press that heel into the floor for 5 seconds.",
        "Relax and fold deeper.",
        "Rotate to the other leg and repeat."
      ],
      "cues": [
        "Press, then relax",
        "Chest over knee",
        "Toes up"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold from your hips."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you relax deeper."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_seated-straddle-fold-with-twist",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Straddle, fold over one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press heel into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax deeper, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_shin-box-get-up",
    "explainer": {
      "summary": "Rising from a 90/90 seat to tall kneeling and back, building hip strength and mobility.",
      "steps": [
        "Sit in 90/90, both knees bent.",
        "Drive your hips up onto the front knee.",
        "Kneel tall, squeezing your glutes.",
        "Sit back down and switch to the other side."
      ],
      "cues": [
        "Drive through front knee",
        "Squeeze glutes at top",
        "Chest tall"
      ],
      "mistakes": [
        {
          "mistake": "Using the hands to push up",
          "fix": "Lean forward and drive with your hips."
        },
        {
          "mistake": "Rounding forward to rise",
          "fix": "Keep your chest tall."
        },
        {
          "mistake": "Falling back down",
          "fix": "Lower slowly to the floor."
        }
      ],
      "breathing": "Exhale as you rise.",
      "regressionId": "ex_90-90-hip-switch",
      "progressionId": "ex_turkish-get-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "90/90 seat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rise to tall kneeling",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Sit back, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_shuttle-run",
    "explainer": {
      "summary": "Sprinting between two markers and touching the floor at each turn, building speed and change of direction.",
      "steps": [
        "Place two markers about 5 m apart.",
        "Sprint to one marker.",
        "Touch the floor, turn and sprint back.",
        "Keep going for the whole time."
      ],
      "cues": [
        "Low at the turn",
        "Touch and push off",
        "Short steps to stop"
      ],
      "mistakes": [
        {
          "mistake": "Wide, slow turns",
          "fix": "Plant your outside foot and turn sharply."
        },
        {
          "mistake": "Bending only the back to touch",
          "fix": "Drop your hips to reach the floor."
        },
        {
          "mistake": "Starting too fast",
          "fix": "Pace yourself for the whole set."
        }
      ],
      "breathing": "Short, rhythmic breaths; recover between sets.",
      "safetyNote": "Use a non-slip floor and clear space.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Start at first marker",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sprint and touch the floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Turn and sprint back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-kneeling-adductor-lift",
    "explainer": {
      "summary": "A side plank on one knee with the other leg out straight, strengthening the inner thigh and obliques.",
      "steps": [
        "Kneel on one knee, other leg straight out to the side.",
        "Place your hand on the floor under your shoulder.",
        "Lift your hips into a side plank on the knee, squeezing the straight leg down.",
        "Lower, then switch sides."
      ],
      "cues": [
        "Squeeze the straight leg down",
        "Hips high",
        "Hand under shoulder"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag",
          "fix": "Lift them into one line."
        },
        {
          "mistake": "Bent straight leg",
          "fix": "Keep it long and the foot flat."
        },
        {
          "mistake": "Knee hurts",
          "fix": "Kneel on a cushion."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_side-lying-inner-thigh-lift",
      "progressionId": "ex_elevated-adductor-lift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Kneeling, leg out side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lift, leg squeezes down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-lunge-pulse",
    "explainer": {
      "summary": "Small pulses at the bottom of a side lunge that build strength in the legs and inner thighs.",
      "steps": [
        "Step into a wide side lunge, hips back.",
        "Keep the other leg straight.",
        "Pulse a few centimetres up and down at the bottom.",
        "Switch sides halfway."
      ],
      "cues": [
        "Small pulses",
        "Hips back",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Standing up too far",
          "fix": "Keep each pulse small."
        },
        {
          "mistake": "Knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Straight leg bends",
          "fix": "Keep it long and the foot flat."
        }
      ],
      "breathing": "Breathe steadily in rhythm with the pulses.",
      "regressionId": "ex_side-lunge-stretch",
      "progressionId": "ex_cossack-pulse",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide side lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pulse a few centimetres",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Switch sides halfway",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-lunge-stretch",
    "explainer": {
      "summary": "A slow shift from one bent knee to the other in a wide stance that stretches your inner thighs.",
      "steps": [
        "Stand in a very wide stance, toes forward.",
        "Shift into one bent knee, keeping the other leg straight.",
        "Slide across to the other side.",
        "Keep moving slowly side to side."
      ],
      "cues": [
        "Hips back",
        "Feet flat",
        "Move slowly"
      ],
      "mistakes": [
        {
          "mistake": "Bouncing into the stretch",
          "fix": "Move slowly and smoothly."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep your chest up."
        },
        {
          "mistake": "Straight-leg foot rolls",
          "fix": "Keep the whole foot on the floor."
        }
      ],
      "breathing": "Exhale as you shift into each side.",
      "progressionId": "ex_side-lunge-pulse",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Very wide stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shift into one knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Slide to the other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-lunge-to-hop",
    "explainer": {
      "summary": "A side lunge that pushes off into a hop back to the middle, working legs and inner thighs.",
      "steps": [
        "Stand with feet together.",
        "Step wide into a side lunge, hips back, other leg straight.",
        "Push off the bent leg and hop up, landing on both feet in the middle.",
        "Side lunge to the other side and repeat."
      ],
      "cues": [
        "Hips back in the lunge",
        "Push off hard",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Knee caves in during the lunge",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees as you land."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep your chest up."
        }
      ],
      "breathing": "Exhale as you push off and hop.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_lateral-lunge",
      "progressionId": "ex_jumping-lunge-to-side-kick",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side lunge, hips back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Push off, hop up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land in middle, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-lying-inner-thigh-circles",
    "explainer": {
      "summary": "Small circles with your bottom leg while lying on your side, working the inner thigh.",
      "steps": [
        "Lie on your side, top foot planted in front.",
        "Lift the bottom leg a little.",
        "Draw small circles with it.",
        "Reverse halfway, then switch sides."
      ],
      "cues": [
        "Small circles",
        "Leg straight",
        "Hips stacked"
      ],
      "mistakes": [
        {
          "mistake": "Big, sloppy circles",
          "fix": "Keep them small and controlled."
        },
        {
          "mistake": "Rolling back",
          "fix": "Stack your hips."
        },
        {
          "mistake": "Leg drops between circles",
          "fix": "Keep it lifted the whole set."
        }
      ],
      "breathing": "Breathe steadily.",
      "regressionId": "ex_side-lying-inner-thigh-lift",
      "progressionId": "ex_elevated-adductor-lift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-lying, top foot front",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bottom leg lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Small circles, reverse",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-lying-inner-thigh-lift",
    "explainer": {
      "summary": "Lifting your bottom leg while lying on your side, a simple inner-thigh strengthener.",
      "steps": [
        "Lie on your side, top foot planted in front of the bottom knee.",
        "Keep the bottom leg straight.",
        "Lift it a few centimetres.",
        "Lower slowly, then switch sides."
      ],
      "cues": [
        "Lift with inner thigh",
        "Hips stacked",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Rolling back",
          "fix": "Stack your hips."
        },
        {
          "mistake": "Swinging the leg",
          "fix": "Lift and lower over 2 seconds."
        },
        {
          "mistake": "Bending the knee",
          "fix": "Keep the bottom leg straight."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "progressionId": "ex_side-lying-inner-thigh-circles",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side-lying, top foot front",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bottom leg lifts",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-plank",
    "explainer": {
      "summary": "A side hold on one forearm that strengthens your obliques and hip muscles.",
      "steps": [
        "Lie on your side, elbow under your shoulder, legs stacked.",
        "Lift your hips until your body forms one line.",
        "Hold, keeping your top hip forward.",
        "Lower and switch sides."
      ],
      "cues": [
        "Elbow under shoulder",
        "Hips high",
        "Body in one line"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag",
          "fix": "Push your hips up toward the ceiling."
        },
        {
          "mistake": "Hips roll back",
          "fix": "Stack your hips and keep the top one forward."
        },
        {
          "mistake": "Shoulder sinks",
          "fix": "Push the floor away with your forearm."
        }
      ],
      "breathing": "Take short, steady breaths through the hold.",
      "progressionId": "ex_side-plank-with-hip-dips",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On your side, elbow down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lifted into one line",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-plank-clamshell",
    "explainer": {
      "summary": "A clamshell in a side plank on your knees, working the outer hip and obliques together.",
      "steps": [
        "Get into a side plank on your forearm, knees bent.",
        "Lift your hips off the floor.",
        "Open your top knee like a clamshell.",
        "Close and repeat, then switch sides."
      ],
      "cues": [
        "Hips stay up",
        "Elbow under shoulder",
        "Slow open"
      ],
      "mistakes": [
        {
          "mistake": "Hips drop",
          "fix": "Lift them before every rep."
        },
        {
          "mistake": "Rolling back",
          "fix": "Stack your hips."
        },
        {
          "mistake": "Rushing",
          "fix": "Open and close over 2 seconds."
        }
      ],
      "breathing": "Exhale as the knee opens.",
      "tempo": "2-1-1",
      "regressionId": "ex_clamshell",
      "progressionId": "ex_side-plank-with-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side plank on knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Top knee opens",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Close, hips up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_side-plank-with-hip-dips",
    "explainer": {
      "summary": "A side plank where you lower and lift your hip, working your obliques through a full range.",
      "steps": [
        "Lie on your side, elbow under your shoulder, legs stacked.",
        "Lift your hips into a straight side plank.",
        "Lower your hip toward the floor without touching it.",
        "Lift it back up just above straight, then repeat.",
        "Switch sides after the set."
      ],
      "cues": [
        "Elbow under shoulder",
        "Hips move straight up",
        "Top hip forward"
      ],
      "mistakes": [
        {
          "mistake": "Hips roll back",
          "fix": "Stack your hips and keep the top one forward."
        },
        {
          "mistake": "Dropping fast",
          "fix": "Lower in 2 seconds, lift in 1."
        },
        {
          "mistake": "Shoulder sinks into the neck",
          "fix": "Push the floor away with your forearm."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-0-1",
      "regressionId": "ex_side-plank",
      "progressionId": "ex_star-side-plank",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side plank on forearm",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hip lowered toward floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hip lifted above straight",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-arm-kettlebell-press",
    "explainer": {
      "summary": "Pressing a kettlebell overhead from the rack position, building shoulder strength.",
      "steps": [
        "Hold the bell in the rack position at your shoulder.",
        "Brace your core and squeeze your glutes.",
        "Press straight overhead.",
        "Lower back to the rack."
      ],
      "cues": [
        "Ribs down",
        "Press straight up",
        "Wrist straight"
      ],
      "mistakes": [
        {
          "mistake": "Leaning away",
          "fix": "Squeeze your glutes and brace."
        },
        {
          "mistake": "Bent wrist",
          "fix": "Keep your wrist straight under the bell."
        },
        {
          "mistake": "Pressing forward",
          "fix": "Press so the bell ends over your shoulder."
        }
      ],
      "breathing": "Exhale as you press.",
      "tempo": "2-0-1",
      "regressionId": "ex_dumbbell-shoulder-press",
      "progressionId": "ex_kettlebell-push-press",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bell in rack",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower to rack",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-balance-hold",
    "explainer": {
      "summary": "Standing still on one leg that builds ankle stability and balance.",
      "steps": [
        "Stand tall on one leg, knee soft.",
        "Lift the other foot off the floor.",
        "Hold steady, eyes on a fixed point.",
        "Switch legs."
      ],
      "cues": [
        "Soft knee",
        "Eyes on one point",
        "Hips level"
      ],
      "mistakes": [
        {
          "mistake": "Hip drops to one side",
          "fix": "Keep your hips level."
        },
        {
          "mistake": "Standing knee locked",
          "fix": "Keep a soft bend."
        },
        {
          "mistake": "Looking around",
          "fix": "Fix your eyes on one point."
        }
      ],
      "breathing": "Breathe slowly and steadily.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One foot lifts",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold steady",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-glute-bridge",
    "explainer": {
      "summary": "A glute bridge on one leg that builds glute strength and evens out left-right differences.",
      "steps": [
        "Lie on your back, one foot flat, the other leg raised.",
        "Push through the planted heel.",
        "Lift your hips until straight from shoulder to knee.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "Hips stay level",
        "Drive through heel",
        "Squeeze your glutes"
      ],
      "mistakes": [
        {
          "mistake": "Hips tilt to one side",
          "fix": "Keep both hip bones level."
        },
        {
          "mistake": "Pushing through the toes",
          "fix": "Drive through your heel."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Stop at a straight line."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_glute-bridge",
      "progressionId": "ex_banded-single-leg-glute-bridge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One foot down, leg raised",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips lifted on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-glute-bridge-hold",
    "explainer": {
      "summary": "A held glute bridge on one leg that builds glute strength and hip stability.",
      "steps": [
        "Lie on your back and lift into a glute bridge.",
        "Lift one foot and straighten that leg.",
        "Keep your hips level.",
        "Hold, then switch legs."
      ],
      "cues": [
        "Hips level",
        "Squeeze the glute",
        "Drive through heel"
      ],
      "mistakes": [
        {
          "mistake": "Hips drop on one side",
          "fix": "Squeeze the standing glute harder."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Keep your ribs down."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe steadily."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "regressionId": "ex_glute-bridge-hold",
      "progressionId": "ex_bridge-march-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Glute bridge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg straightened",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, hips level",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-glute-bridge-with-adductor-squeeze",
    "explainer": {
      "summary": "A one-leg glute bridge squeezing a ball between your knees, working glutes and inner thighs.",
      "steps": [
        "Lie on your back, a ball or cushion between your knees.",
        "Lift one foot off the floor.",
        "Bridge up on the other leg, squeezing the ball.",
        "Lower slowly, then switch legs."
      ],
      "cues": [
        "Squeeze the ball",
        "Hips level",
        "Drive through heel"
      ],
      "mistakes": [
        {
          "mistake": "Ball drops",
          "fix": "Squeeze the whole time."
        },
        {
          "mistake": "Hips tilt",
          "fix": "Keep both hip bones level."
        },
        {
          "mistake": "Arching the back",
          "fix": "Stop at a straight line."
        }
      ],
      "breathing": "Exhale as you lift.",
      "tempo": "2-1-1",
      "regressionId": "ex_glute-bridge",
      "progressionId": "ex_single-leg-glute-bridge-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, ball between knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One-leg bridge, squeeze",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-hop",
    "explainer": {
      "summary": "Continuous hops on one foot that build ankle stiffness, balance and leg power.",
      "steps": [
        "Stand on one leg, knee soft.",
        "Hop forward or on the spot.",
        "Land on the same foot, on the ball first.",
        "Keep hopping, then switch legs."
      ],
      "cues": [
        "Soft knee",
        "Land on the ball",
        "Hips level"
      ],
      "mistakes": [
        {
          "mistake": "Knee caves in on landing",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Landing flat and heavy",
          "fix": "Land on the ball of your foot first."
        },
        {
          "mistake": "Hips drop to one side",
          "fix": "Keep your hips level."
        }
      ],
      "breathing": "Short, rhythmic breaths.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_pogo-jumps",
      "progressionId": "ex_reactive-hurdle-hops",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hop up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft on same foot",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-rdl-to-lateral-step",
    "explainer": {
      "summary": "A single-leg hinge that drives up into a quick side step, building hamstrings, glutes and agility.",
      "steps": [
        "Stand on one leg and hinge forward into a single-leg deadlift.",
        "Drive up to standing.",
        "Step out quickly sideways into an athletic stance.",
        "Return and repeat, then switch legs."
      ],
      "cues": [
        "Back flat in hinge",
        "Explode up",
        "Land in a quarter squat"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Slow, upright step",
          "fix": "Push off quickly and land low."
        },
        {
          "mistake": "Hips rotate open",
          "fix": "Keep your hips square in the hinge."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you drive up.",
      "regressionId": "ex_single-leg-romanian-deadlift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Single-leg hinge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Drive up to standing",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Quick side step, athletic stance",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-romanian-deadlift",
    "explainer": {
      "summary": "A one-leg hip hinge holding a dumbbell that builds hamstrings, glutes and balance.",
      "steps": [
        "Stand on one leg, holding a dumbbell in the opposite hand.",
        "Hinge forward at the hips as your free leg reaches back.",
        "Lower until your body is nearly level with the floor.",
        "Squeeze your glute to return to standing."
      ],
      "cues": [
        "Hips stay square",
        "Back flat",
        "Soft standing knee"
      ],
      "mistakes": [
        {
          "mistake": "Hips rotate open",
          "fix": "Point the toes of the back foot at the floor."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Locked standing knee",
          "fix": "Keep a slight bend."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you stand.",
      "tempo": "2-1-1",
      "progressionId": "ex_deficit-single-leg-romanian-deadlift",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One leg, dumbbell in hand",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge, back leg reaches",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squeeze glute, stand tall",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800015,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_single-leg-squat-to-bench",
    "explainer": {
      "summary": "A one-leg sit down to a bench and stand back up, building single-leg strength and control.",
      "steps": [
        "Stand on one leg in front of a bench, other foot off the floor.",
        "Sit down slowly onto the bench.",
        "Lean forward slightly.",
        "Stand back up on the same leg."
      ],
      "cues": [
        "Sit down slowly",
        "Knee over toes",
        "Drive through the heel"
      ],
      "mistakes": [
        {
          "mistake": "Dropping onto the bench",
          "fix": "Take 3 seconds to sit down."
        },
        {
          "mistake": "Knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Swinging up",
          "fix": "Lean forward and stand up smoothly."
        }
      ],
      "breathing": "Inhale as you sit, exhale as you stand.",
      "tempo": "3-0-1",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_pistol-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "One leg, bench behind",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sit slowly onto bench",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand on one leg",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_sit-up",
    "explainer": {
      "summary": "A full sit-up from lying to seated that works your abs and hip flexors.",
      "steps": [
        "Lie on your back, knees bent, feet flat and anchored.",
        "Cross your arms on your chest.",
        "Curl up through your spine until you are sitting tall.",
        "Lower back down one segment at a time."
      ],
      "cues": [
        "Curl, do not jerk",
        "Feet stay down",
        "Slow on the way down"
      ],
      "mistakes": [
        {
          "mistake": "Jerking up with the arms",
          "fix": "Cross your arms on your chest."
        },
        {
          "mistake": "Dropping back fast",
          "fix": "Take 2–3 seconds to lower."
        },
        {
          "mistake": "Feet lift",
          "fix": "Anchor them under something stable."
        }
      ],
      "breathing": "Exhale as you sit up, inhale as you lower.",
      "tempo": "3-0-1",
      "regressionId": "ex_crunch",
      "progressionId": "ex_weighted-sit-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On your back, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Curl up to sitting",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly, vertebra by vertebra",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_skater-jumps",
    "explainer": {
      "summary": "A side-to-side leap from one foot to the other that builds leg power, balance and agility.",
      "steps": [
        "Stand on your right foot, knee soft.",
        "Leap sideways and land softly on your left foot.",
        "Sweep your right leg behind you and touch down lightly.",
        "Leap back to the right and keep going."
      ],
      "cues": [
        "Land soft and low",
        "Chest over knee",
        "Swing the arms"
      ],
      "mistakes": [
        {
          "mistake": "Landing on a straight leg",
          "fix": "Bend your knee and sink your hips."
        },
        {
          "mistake": "Knee caves in on landing",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Short, upright jumps",
          "fix": "Push off hard and leap wide."
        }
      ],
      "breathing": "Exhale on each leap.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_lateral-jump",
      "progressionId": "ex_jumping-skater-to-tuck",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Balanced on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leap sideways, land soft",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Leap back, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_slider-hamstring-curl",
    "explainer": {
      "summary": "A bridge with heels on sliders that slide out and back, building strong hamstrings.",
      "steps": [
        "Lie on your back, heels on sliders, knees bent.",
        "Lift your hips into a bridge.",
        "Slide your heels out slowly until legs are nearly straight.",
        "Pull them back in, keeping your hips up."
      ],
      "cues": [
        "Hips stay up",
        "Slow slide out",
        "Pull with heels"
      ],
      "mistakes": [
        {
          "mistake": "Hips drop as the legs straighten",
          "fix": "Slide out less far."
        },
        {
          "mistake": "Sliding out fast",
          "fix": "Take 3 seconds to slide out."
        },
        {
          "mistake": "Arching the back",
          "fix": "Keep your ribs down."
        }
      ],
      "breathing": "Inhale as you slide out, exhale as you pull in.",
      "tempo": "3-0-1",
      "regressionId": "ex_glute-bridge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Bridge, heels on sliders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Heels slide out slowly",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull heels back in",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_slider-reverse-lunge-to-hamstring-extension",
    "explainer": {
      "summary": "A slide back into a lunge then a hinge over the front leg, working glutes and hamstrings.",
      "steps": [
        "Stand with one foot on a slider.",
        "Slide it back into a reverse lunge.",
        "Straighten the front leg and hinge over it.",
        "Return to standing; switch legs after the set."
      ],
      "cues": [
        "Front knee over toes",
        "Back flat in hinge",
        "Slow slide"
      ],
      "mistakes": [
        {
          "mistake": "Slider foot carries weight",
          "fix": "Keep most of your weight on the front leg."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Rushing",
          "fix": "Slide over 2 seconds."
        }
      ],
      "breathing": "Inhale as you slide back, exhale as you return.",
      "tempo": "2-1-1",
      "regressionId": "ex_reverse-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, foot on slider",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slide back into lunge",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Straighten front leg, hinge",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_sliding-pike-to-straddle-compression",
    "explainer": {
      "summary": "Sliding legs from a pike to a straddle and back, building hip flexor strength and flexibility.",
      "steps": [
        "Sit in a pike, heels on sliders, hands by your hips.",
        "Slide your legs open into a straddle as you fold forward.",
        "Pull them back together.",
        "Lift through your hip flexors as they close."
      ],
      "cues": [
        "Legs straight",
        "Fold as you open",
        "Pull with hips"
      ],
      "mistakes": [
        {
          "mistake": "Bending the knees",
          "fix": "Keep your legs straight."
        },
        {
          "mistake": "Pushing with the hands",
          "fix": "Let your legs do the pulling."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Fold from your hips."
        }
      ],
      "breathing": "Exhale as you open and fold.",
      "regressionId": "ex_seated-straddle-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Pike, heels on sliders",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs slide to straddle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull legs back together",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800028,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_slow-negative-push-up",
    "explainer": {
      "summary": "A push-up done only on the way down, slowly, to build the strength for full push-ups.",
      "steps": [
        "Start in a high plank, hands under your shoulders.",
        "Lower your body as one unit while counting slowly to 5.",
        "Touch your chest lightly to the floor and relax.",
        "Return to the top any way you can, even from your knees."
      ],
      "cues": [
        "Count every second",
        "Body stays straight",
        "Elbows at 45°",
        "Control to the floor"
      ],
      "mistakes": [
        {
          "mistake": "Dropping the last few centimetres",
          "fix": "Slow down even more as you near the floor."
        },
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes and brace your core."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out slowly as you lower."
        }
      ],
      "breathing": "Breathe out slowly as you lower, breathe in at the bottom.",
      "tempo": "5-1-1",
      "regressionId": "ex_incline-push-up",
      "progressionId": "ex_push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, arms straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower slowly, count to five",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Chest rests on the floor",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_spiderman-plank",
    "explainer": {
      "summary": "A high plank where you bring each knee toward the same-side elbow, working obliques and hip flexors.",
      "steps": [
        "Start in a high plank, body in one line.",
        "Lift one foot and bring the knee out toward the same elbow.",
        "Return the foot to the start.",
        "Repeat on the other side and keep alternating."
      ],
      "cues": [
        "Knee to elbow",
        "Hips stay low",
        "Brace your core"
      ],
      "mistakes": [
        {
          "mistake": "Hips pike up",
          "fix": "Keep your hips in line with your shoulders."
        },
        {
          "mistake": "Short knee drive",
          "fix": "Bring the knee as close to the elbow as you can."
        },
        {
          "mistake": "Foot drags on the floor",
          "fix": "Lift the foot fully as the knee travels."
        }
      ],
      "breathing": "Exhale as the knee comes forward.",
      "regressionId": "ex_plank-shoulder-tap",
      "progressionId": "ex_spiderman-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee to same-side elbow",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_split-squat-hold",
    "explainer": {
      "summary": "A held split squat with the back knee hovering, building leg strength and endurance.",
      "steps": [
        "Take a long split stance, back heel lifted.",
        "Lower until your back knee hovers above the floor.",
        "Keep your chest up and weight in the front heel.",
        "Hold, then switch legs."
      ],
      "cues": [
        "Back knee hovers",
        "Front knee over toes",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Back knee rests on the floor",
          "fix": "Hover it 2–3 cm above."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Stack your shoulders over your hips."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Long split stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lower, back knee hovers",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_split-squat-jump",
    "explainer": {
      "summary": "A jumping lunge that switches legs in the air, building leg power.",
      "steps": [
        "Start in a lunge, both knees bent.",
        "Jump up and switch your legs in the air.",
        "Land softly in a lunge on the other side.",
        "Keep switching."
      ],
      "cues": [
        "Land soft",
        "Chest up",
        "Front knee over toes"
      ],
      "mistakes": [
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend both knees as you land."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Stance too narrow",
          "fix": "Keep feet hip-width apart, not in one line."
        }
      ],
      "breathing": "Exhale on each jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_alternating-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lunge, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, switch legs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800018,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_split-step-sprint",
    "explainer": {
      "summary": "A small hop into a ready stance followed by a short sprint, training reaction and acceleration.",
      "steps": [
        "Bounce lightly on the balls of your feet.",
        "Do a small hop and land in a wide, ready stance.",
        "Sprint 3–5 m in any direction straight away.",
        "Walk back and repeat, changing direction."
      ],
      "cues": [
        "Land wide and low",
        "Explode out",
        "Short, fast steps"
      ],
      "mistakes": [
        {
          "mistake": "Landing upright",
          "fix": "Land with knees bent, ready to go."
        },
        {
          "mistake": "Slow first step",
          "fix": "Push hard off the outside foot."
        },
        {
          "mistake": "Same direction every time",
          "fix": "Change direction each rep."
        }
      ],
      "breathing": "Exhale on each sprint start.",
      "safetyNote": "Use a non-slip floor and clear space.",
      "regressionId": "ex_quick-feet-to-sprint",
      "progressionId": "ex_split-squat-jump",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Light bounce",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hop into ready stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Sprint out fast",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_sprint-intervals",
    "explainer": {
      "summary": "All-out sprints with full rest between them, building speed and cardio fitness.",
      "steps": [
        "Warm up well before the first sprint.",
        "Sprint flat-out for the work time, outdoors or on the spot.",
        "Pump your arms and drive your knees.",
        "Walk or rest fully until the next sprint."
      ],
      "cues": [
        "Drive the knees",
        "Pump the arms",
        "Rest fully"
      ],
      "mistakes": [
        {
          "mistake": "Skipping the warm-up",
          "fix": "Jog and do drills for 5–10 minutes first."
        },
        {
          "mistake": "Cutting rest short",
          "fix": "Rest until you can sprint at full speed again."
        },
        {
          "mistake": "Overstriding",
          "fix": "Take quick steps under your hips."
        }
      ],
      "breathing": "Breathe hard through the sprint; recover slowly in the rest.",
      "regressionId": "ex_quick-feet-to-sprint",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Ready stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Flat-out sprint",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Walk and recover",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800020,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-thrust",
    "explainer": {
      "summary": "A squat to plank and back without the jump at the top, working legs, core and cardio.",
      "steps": [
        "Squat down and place your hands on the floor.",
        "Jump or step your feet back to a high plank.",
        "Jump your feet back to your hands.",
        "Stand up and repeat."
      ],
      "cues": [
        "Brace in the plank",
        "Land soft",
        "Chest up to stand"
      ],
      "mistakes": [
        {
          "mistake": "Hips sag in the plank",
          "fix": "Brace your core as your feet land."
        },
        {
          "mistake": "Rounding the back to reach the floor",
          "fix": "Bend your knees and squat down."
        },
        {
          "mistake": "Landing heavy",
          "fix": "Land softly on the balls of your feet."
        }
      ],
      "breathing": "Exhale as you jump back and as you stand.",
      "progressionId": "ex_burpee",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat, hands to floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet back into plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Feet in, stand up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-back-kick",
    "explainer": {
      "summary": "A squat followed by a straight-leg kick back, working glutes and quads.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Squat down, chest up.",
        "Stand and kick one leg straight back, squeezing your glute.",
        "Squat again and switch legs."
      ],
      "cues": [
        "Squeeze the glute",
        "Ribs down",
        "Full squat"
      ],
      "mistakes": [
        {
          "mistake": "Arching the back on the kick",
          "fix": "Kick lower and brace your core."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        },
        {
          "mistake": "Kicking the same leg",
          "fix": "Alternate legs each rep."
        }
      ],
      "breathing": "Exhale on each kick.",
      "regressionId": "ex_bodyweight-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, kick leg back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-calf-raise",
    "explainer": {
      "summary": "A full squat that finishes on your toes, working quads, glutes and calves.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Squat down until your thighs are near parallel.",
        "Stand and rise onto the balls of your feet.",
        "Lower your heels and go into the next squat."
      ],
      "cues": [
        "Full squat",
        "Rise high on toes",
        "Smooth rhythm"
      ],
      "mistakes": [
        {
          "mistake": "Wobbling at the top",
          "fix": "Brace your core and rise slowly."
        },
        {
          "mistake": "Heels lift during the squat",
          "fix": "Keep your heels down until you stand."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Exhale as you stand and rise.",
      "regressionId": "ex_bodyweight-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand tall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rise onto toes",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-cross-punch",
    "explainer": {
      "summary": "A squat followed by a punch across the body, working legs, shoulders and obliques.",
      "steps": [
        "Stand with feet shoulder-width apart, hands up by your chin.",
        "Squat down, chest up.",
        "Stand and punch across your body, pivoting the back foot.",
        "Squat again and punch with the other arm."
      ],
      "cues": [
        "Pivot the back foot",
        "Rotate into the punch",
        "Hands to chin"
      ],
      "mistakes": [
        {
          "mistake": "Punching with only the arm",
          "fix": "Rotate your chest and hips into it."
        },
        {
          "mistake": "Locking the elbow",
          "fix": "Punch to a soft elbow."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Exhale sharply on each punch.",
      "regressionId": "ex_squat-to-punch",
      "progressionId": "ex_lunge-to-cross-body-punch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands up, squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, cross punch",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat, punch other arm",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-elbow-touch",
    "explainer": {
      "summary": "A squat followed by a standing knee-to-elbow crunch, working legs and obliques.",
      "steps": [
        "Stand with feet shoulder-width apart, hands behind your head.",
        "Squat down, chest up.",
        "Stand and lift one knee to touch the opposite elbow.",
        "Squat again and switch sides."
      ],
      "cues": [
        "Elbow to opposite knee",
        "Chest up in squat",
        "Stand tall to crunch"
      ],
      "mistakes": [
        {
          "mistake": "Pulling on the neck",
          "fix": "Keep your hands light behind your head."
        },
        {
          "mistake": "Bending forward to reach",
          "fix": "Lift the knee higher instead."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Exhale as elbow and knee meet.",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_squat-to-knee-drive",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands behind head, squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, knee meets elbow",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-heel-tap",
    "explainer": {
      "summary": "A squat that jumps up to tap your heels together in the air, building leg power.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Squat down, chest up.",
        "Jump up and tap your heels together in the air.",
        "Land with feet hip-width apart and soft knees."
      ],
      "cues": [
        "Explode up",
        "Heels click together",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Landing with feet together",
          "fix": "Open your feet to hip-width before landing."
        },
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees to absorb the landing."
        },
        {
          "mistake": "No squat before the jump",
          "fix": "Load the jump with a full squat."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jump-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump, heels tap together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, feet apart",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800010,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-jumping-jack",
    "explainer": {
      "summary": "One full squat followed by two jumping jacks, mixing leg strength and cardio.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Squat down until your thighs are near parallel.",
        "Stand and do two jumping jacks.",
        "Go straight into the next squat."
      ],
      "cues": [
        "Full-depth squat",
        "Light jacks",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        },
        {
          "mistake": "Heavy jack landings",
          "fix": "Land on the balls of your feet."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out over your toes."
        }
      ],
      "breathing": "Exhale as you stand and on the jacks.",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_jumping-squat-jack",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, jumping jack",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back into the squat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-knee-drive",
    "explainer": {
      "summary": "A squat that drives up into a powerful knee strike, working legs, abs and hip flexors.",
      "steps": [
        "Stand with feet shoulder-width apart, arms overhead.",
        "Squat down, chest up.",
        "Stand and drive one knee up as you pull both hands down to it.",
        "Squat again and switch knees."
      ],
      "cues": [
        "Drive the knee hard",
        "Hands pull down",
        "Stand tall"
      ],
      "mistakes": [
        {
          "mistake": "Leaning back on the knee drive",
          "fix": "Crunch your chest toward the knee."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        },
        {
          "mistake": "Same knee every rep",
          "fix": "Alternate knees each squat."
        }
      ],
      "breathing": "Exhale sharply on each knee drive.",
      "regressionId": "ex_squat-to-elbow-touch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knee drives up, hands down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat, switch knees",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-lateral-shuffle",
    "explainer": {
      "summary": "A squat followed by a quick low side shuffle, working legs and side-to-side speed.",
      "steps": [
        "Stand with feet shoulder-width apart and squat down.",
        "Stay low and shuffle three quick steps to one side.",
        "Squat again.",
        "Shuffle back the other way."
      ],
      "cues": [
        "Stay low",
        "Feet do not cross",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Standing up during the shuffle",
          "fix": "Keep your hips low the whole time."
        },
        {
          "mistake": "Crossing the feet",
          "fix": "Step, then bring the feet together without crossing."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out over your toes."
        }
      ],
      "breathing": "Short, rhythmic breaths; exhale as you squat.",
      "regressionId": "ex_lateral-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Low shuffle to the side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat, shuffle back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-punch",
    "explainer": {
      "summary": "A squat followed by two quick straight punches, working legs, shoulders and cardio.",
      "steps": [
        "Stand with feet shoulder-width apart, hands up by your chin.",
        "Squat down, chest up.",
        "Stand and throw two quick straight punches.",
        "Squat again and keep the rhythm."
      ],
      "cues": [
        "Hands guard chin",
        "Punch straight out",
        "Full squat"
      ],
      "mistakes": [
        {
          "mistake": "Locking the elbows hard",
          "fix": "Punch to a soft elbow and snap back."
        },
        {
          "mistake": "Hands drop between punches",
          "fix": "Return your hands to your chin."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Exhale sharply on each punch.",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_jumping-squat-to-punch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands up, squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, punch forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat again",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-tuck-jump",
    "explainer": {
      "summary": "A deep squat that explodes into a tuck jump, building leg power and conditioning.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Squat down until your thighs are near parallel.",
        "Explode up and pull your knees toward your chest.",
        "Land softly back into the squat."
      ],
      "cues": [
        "Explode up",
        "Knees to chest",
        "Land soft into squat"
      ],
      "mistakes": [
        {
          "mistake": "Landing with straight legs",
          "fix": "Bend your knees and sink into the squat."
        },
        {
          "mistake": "Tucking low",
          "fix": "Pull your knees up, not your chest down."
        },
        {
          "mistake": "Knees cave on landing",
          "fix": "Push your knees out over your toes."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jump-squat",
      "progressionId": "ex_jumping-skater-to-tuck",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Deep squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Tuck jump, knees up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft into squat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-to-twist",
    "explainer": {
      "summary": "A squat followed by a standing rotation, working legs and obliques.",
      "steps": [
        "Stand with feet shoulder-width apart, hands together at your chest.",
        "Squat down, chest up.",
        "Stand and rotate your chest to one side, pivoting the back foot.",
        "Squat again and rotate the other way."
      ],
      "cues": [
        "Pivot the back foot",
        "Rotate the chest",
        "Full squat"
      ],
      "mistakes": [
        {
          "mistake": "Twisting only the arms",
          "fix": "Turn your chest and hips together."
        },
        {
          "mistake": "Back foot stays flat",
          "fix": "Pivot on the ball of the back foot."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Exhale as you rotate.",
      "regressionId": "ex_bodyweight-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands at chest, squat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Stand, rotate to one side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Squat, rotate other way",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800009,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_squat-with-adductor-squeeze",
    "explainer": {
      "summary": "A squat while squeezing a ball between your knees, working quads and inner thighs.",
      "steps": [
        "Hold a ball or cushion between your knees.",
        "Stand with feet hip-width apart.",
        "Squat down, squeezing it.",
        "Stand up, still squeezing."
      ],
      "cues": [
        "Squeeze the whole time",
        "Chest up",
        "Weight mid-foot"
      ],
      "mistakes": [
        {
          "mistake": "Ball drops",
          "fix": "Squeeze harder."
        },
        {
          "mistake": "Heels lift",
          "fix": "Sit back more."
        },
        {
          "mistake": "Shallow squat",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_bodyweight-squat",
      "progressionId": "ex_wide-stance-eccentric-squat-with-pause",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Ball between knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat down, squeeze",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, keep squeezing",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_staggered-stance-pnf-hamstring-stretch",
    "explainer": {
      "summary": "A standing hinge over a straight front leg using press-and-relax PNF to lengthen the hamstring.",
      "steps": [
        "Stand with one foot a step ahead, front leg straight.",
        "Hinge forward over the front leg.",
        "Press the front heel down into the floor for 5 seconds.",
        "Relax and hinge deeper; repeat, then switch."
      ],
      "cues": [
        "Hips square",
        "Press, then relax",
        "Back flat"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge from your hips."
        },
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Hips twist",
          "fix": "Square them to the front."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-hamstring-stretch",
      "progressionId": "ex_elevated-pnf-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Staggered stance, front leg straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press front heel down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, hinge deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-adductor-slide-with-lateral-raise",
    "explainer": {
      "summary": "A side slide on a slider while raising dumbbells, working inner thighs and shoulders together.",
      "steps": [
        "Stand with one foot on a slider, light dumbbells at your sides.",
        "Slide that leg out into a side lunge.",
        "Raise your arms to shoulder height as you slide.",
        "Pull the leg in as the arms lower; switch sides."
      ],
      "cues": [
        "Pull with inner thigh",
        "Arms to shoulder height",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Dumbbells too heavy",
          "fix": "Use 1–3 kg."
        },
        {
          "mistake": "Sliding too far",
          "fix": "Slide only as far as you can pull back."
        },
        {
          "mistake": "Shrugging",
          "fix": "Keep your shoulders down."
        }
      ],
      "breathing": "Inhale as you slide out, exhale as you pull in.",
      "tempo": "2-0-1",
      "regressionId": "ex_wide-stance-lunge-to-adductor-slide",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Foot on slider, dumbbells down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slide out, arms raise",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull in, arms lower",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800030,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-calf-raise",
    "explainer": {
      "summary": "A rise onto your toes from a step that strengthens your calves through a full range.",
      "steps": [
        "Stand with the balls of your feet on a step, holding dumbbells.",
        "Let your heels lower below the step.",
        "Rise as high as you can onto your toes.",
        "Lower slowly back below the step."
      ],
      "cues": [
        "Full range",
        "Pause at the top",
        "Knees straight, not locked"
      ],
      "mistakes": [
        {
          "mistake": "Bouncing at the bottom",
          "fix": "Pause for one second at the bottom."
        },
        {
          "mistake": "Short range",
          "fix": "Go from fully low to fully high."
        },
        {
          "mistake": "Rolling to the outer foot",
          "fix": "Push through your big toe."
        }
      ],
      "breathing": "Exhale as you rise, inhale as you lower.",
      "tempo": "2-1-1",
      "progressionId": "ex_single-leg-calf-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Heels lowered below step",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rise high onto toes",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly below step",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-figure-4-dynamic-stretch",
    "explainer": {
      "summary": "A standing figure-4 that moves in and out of the stretch, warming up glutes and hips.",
      "steps": [
        "Stand on one leg, the other ankle crossed over the knee.",
        "Sit back and reach forward.",
        "Stand back up.",
        "Keep moving in and out, then switch legs."
      ],
      "cues": [
        "Sit back",
        "Reach long",
        "Smooth rhythm"
      ],
      "mistakes": [
        {
          "mistake": "Bouncing at the bottom",
          "fix": "Move smoothly in and out."
        },
        {
          "mistake": "Losing balance",
          "fix": "Hold a wall with one hand."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Reach with a long spine."
        }
      ],
      "breathing": "Exhale as you sit back and reach.",
      "regressionId": "ex_standing-figure-four",
      "progressionId": "ex_standing-figure-4-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing figure-4",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sit back and reach",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-figure-4-pnf-stretch",
    "explainer": {
      "summary": "A standing figure-4 using press-and-relax PNF to deepen the glute stretch.",
      "steps": [
        "Stand on one leg, ankle over the knee, holding a wall.",
        "Sit back into the stretch.",
        "Press the crossed knee down against your hand for 5 seconds.",
        "Relax and sit a little deeper; repeat, then switch."
      ],
      "cues": [
        "Press, then relax",
        "Sit back",
        "Chest tall"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Losing balance",
          "fix": "Hold the wall firmly."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Hinge with a tall chest."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-figure-four",
      "progressionId": "ex_elevated-pigeon-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing figure-4, hand on knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press knee into hand",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, sit deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-figure-four",
    "explainer": {
      "summary": "A standing figure-4 sit-back that stretches the glute and trains balance.",
      "steps": [
        "Stand on one leg, holding a wall if needed.",
        "Cross the other ankle over the standing knee.",
        "Sit your hips back as if into a chair.",
        "Hold, then switch sides."
      ],
      "cues": [
        "Sit back",
        "Chest tall",
        "Flex the top foot"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge from your hips with a tall chest."
        },
        {
          "mistake": "Losing balance",
          "fix": "Hold a wall."
        },
        {
          "mistake": "Standing knee caves in",
          "fix": "Keep it over your toes."
        }
      ],
      "breathing": "Slow breaths; sit a little deeper on each breath out.",
      "regressionId": "ex_figure-4-glute-stretch",
      "progressionId": "ex_standing-figure-4-dynamic-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, ankle over knee",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sit hips back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800024,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-forward-fold-pulse",
    "explainer": {
      "summary": "A standing forward fold with gentle pulses toward the floor, warming up hamstrings and back.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Fold forward with soft knees.",
        "Pulse gently toward the floor.",
        "Roll up slowly when time is up."
      ],
      "cues": [
        "Soft knees first",
        "Gentle pulses",
        "Relax the neck"
      ],
      "mistakes": [
        {
          "mistake": "Big, bouncy pulses",
          "fix": "Keep them small and gentle."
        },
        {
          "mistake": "Locking the knees",
          "fix": "Start with soft knees."
        },
        {
          "mistake": "Standing up fast",
          "fix": "Roll up slowly, head last."
        }
      ],
      "breathing": "Exhale on each pulse.",
      "regressionId": "ex_standing-hamstring-stretch",
      "progressionId": "ex_active-standing-straddle-reach",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, feet hip-width",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Fold forward, soft knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pulse gently, roll up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-hamstring-stretch",
    "explainer": {
      "summary": "A standing forward hinge with soft knees that gently stretches the hamstrings.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Soften your knees.",
        "Hinge forward from your hips.",
        "Let your arms hang and breathe."
      ],
      "cues": [
        "Hinge from hips",
        "Soft knees",
        "Relax the neck"
      ],
      "mistakes": [
        {
          "mistake": "Bouncing to reach lower",
          "fix": "Hold still and breathe."
        },
        {
          "mistake": "Locking the knees hard",
          "fix": "Keep a soft bend."
        },
        {
          "mistake": "Standing up fast",
          "fix": "Roll up slowly, head last."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_standing-toe-touch-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, feet hip-width",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge forward, arms hang",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then roll up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-hip-external-rotation-pnf",
    "explainer": {
      "summary": "A standing shin lift using press-and-relax PNF to open the outer hip and glute.",
      "steps": [
        "Stand and lift one knee, turning the shin across in front of you.",
        "Hold the ankle, or rest the shin on a bench.",
        "Push the shin down into your hand for 5 seconds.",
        "Relax and lift the shin higher; repeat, then switch."
      ],
      "cues": [
        "Stand tall",
        "Press, then relax",
        "Lift shin higher"
      ],
      "mistakes": [
        {
          "mistake": "Losing balance",
          "fix": "Rest the shin on a bench instead."
        },
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-figure-four",
      "progressionId": "ex_elevated-pigeon-pnf-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, shin held across",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press shin into hand",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, lift shin higher",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800022,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-partner-pnf-straddle",
    "explainer": {
      "summary": "A wide standing straddle where you press your feet in, then slide wider, using press-and-relax PNF.",
      "steps": [
        "Stand in a wide straddle, hands on a partner or chair.",
        "Press your feet in toward each other for 5 seconds.",
        "Relax and slide a little wider.",
        "Repeat 2–3 times."
      ],
      "cues": [
        "Hands support you",
        "Press, then relax",
        "Toes forward"
      ],
      "mistakes": [
        {
          "mistake": "Sliding too far",
          "fix": "Slide only a few centimetres each time."
        },
        {
          "mistake": "Floor too slippery",
          "fix": "Wear socks only on a controlled surface."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe out as you slide wider."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "regressionId": "ex_middle-split-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, hands supported",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press feet inward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, slide wider",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-pnf-hip-flexor-stretch",
    "explainer": {
      "summary": "A standing split-stance hip flexor stretch using press-and-relax PNF.",
      "steps": [
        "Stand in a long split stance, back heel up.",
        "Tuck your hips under.",
        "Press the back foot down and forward for 5 seconds.",
        "Relax and push your hips forward; repeat, then switch."
      ],
      "cues": [
        "Tuck the hips",
        "Press, then relax",
        "Chest tall"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Tuck your tailbone."
        },
        {
          "mistake": "Stance too short",
          "fix": "Step further apart."
        },
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_hip-flexor-stretch",
      "progressionId": "ex_couch-stretch-pnf",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Long split stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press back foot down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, hips forward",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-side-bend",
    "explainer": {
      "summary": "A standing reach over to one side that stretches your side body and obliques.",
      "steps": [
        "Stand tall, feet hip-width apart.",
        "Reach one arm overhead.",
        "Bend sideways away from that arm.",
        "Hold, then switch sides."
      ],
      "cues": [
        "Reach up, then over",
        "Hips stay still",
        "Chest faces forward"
      ],
      "mistakes": [
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest facing forward."
        },
        {
          "mistake": "Hips push far out",
          "fix": "Keep your hips over your feet."
        },
        {
          "mistake": "Collapsing into the bend",
          "fix": "Reach up long first."
        }
      ],
      "breathing": "Exhale as you bend.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_seated-side-bend",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, arm overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bend to the side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-toe-touch-pnf",
    "explainer": {
      "summary": "A standing fold toward your toes using press-and-relax PNF to lengthen the hamstrings.",
      "steps": [
        "Fold forward toward your toes, knees straight.",
        "Press your heels into the floor for 5 seconds.",
        "Relax, breathe out and fold a little deeper.",
        "Repeat 2–3 times, then roll up slowly."
      ],
      "cues": [
        "Press, then relax",
        "Hinge from hips",
        "Relax the neck"
      ],
      "mistakes": [
        {
          "mistake": "Pressing too hard",
          "fix": "Use about half your effort."
        },
        {
          "mistake": "Bouncing",
          "fix": "Hold still between presses."
        },
        {
          "mistake": "Standing up fast",
          "fix": "Roll up slowly, head last."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-hamstring-stretch",
      "progressionId": "ex_elevated-pnf-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Folded toward toes",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Press heels into floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, fold deeper",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_standing-wide-leg-fold",
    "explainer": {
      "summary": "A wide-stance forward fold that stretches hamstrings and inner thighs.",
      "steps": [
        "Stand with feet wide, toes forward.",
        "Hinge forward from your hips.",
        "Place your hands on the floor or blocks.",
        "Hang and hold, walking your hands back between your feet."
      ],
      "cues": [
        "Toes forward",
        "Hinge from hips",
        "Relax the neck"
      ],
      "mistakes": [
        {
          "mistake": "Feet turned out",
          "fix": "Point your toes forward."
        },
        {
          "mistake": "Rounding to reach the floor",
          "fix": "Use blocks under your hands."
        },
        {
          "mistake": "Standing up fast",
          "fix": "Walk your hands up and rise slowly."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_standing-hamstring-stretch",
      "progressionId": "ex_active-standing-straddle-reach",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, toes forward",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge, hands to floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Walk hands between feet",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800025,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_star-jump",
    "explainer": {
      "summary": "An explosive jump that spreads arms and legs into a star in the air, building power.",
      "steps": [
        "Stand with feet together and squat down a little.",
        "Cross your arms in front of your body.",
        "Jump up, spreading arms and legs into a star.",
        "Land softly with feet together and knees bent."
      ],
      "cues": [
        "Explode up",
        "Big star shape",
        "Land soft"
      ],
      "mistakes": [
        {
          "mistake": "Landing with straight legs",
          "fix": "Bend your knees to absorb each landing."
        },
        {
          "mistake": "Small star",
          "fix": "Spread arms and legs fully at the top."
        },
        {
          "mistake": "No dip before the jump",
          "fix": "Squat a little to load the jump."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_jumping-jack",
      "progressionId": "ex_jumping-burpee-to-star-jump",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Small squat, arms crossed",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Jump into a star",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, knees bent",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_star-side-plank",
    "explainer": {
      "summary": "A side plank on a straight arm with top arm and leg raised, working obliques and outer hips.",
      "steps": [
        "Start in a side plank on a straight arm, hand under your shoulder.",
        "Lift your hips into one line.",
        "Raise your top arm and top leg into a star.",
        "Hold, then lower and switch sides."
      ],
      "cues": [
        "Hand under shoulder",
        "Hips high",
        "Top leg straight"
      ],
      "mistakes": [
        {
          "mistake": "Hips drop as the leg lifts",
          "fix": "Lift the leg only as high as your hips can stay up."
        },
        {
          "mistake": "Rolling forward",
          "fix": "Stack your shoulders and hips."
        },
        {
          "mistake": "Bent top leg",
          "fix": "Keep it straight and reach through the heel."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "safetyNote": "Stop if you feel sharp pain in the wrist or shoulder.",
      "regressionId": "ex_side-plank-with-leg-raise",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Side plank on straight arm",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Top arm and leg lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hold, then switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800003,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_starfish-crunch",
    "explainer": {
      "summary": "A crunch from a star shape that brings one hand to the opposite foot, working abs and obliques.",
      "steps": [
        "Lie on your back with arms and legs spread wide in a star.",
        "Lift one arm and the opposite leg.",
        "Meet hand and foot above your middle.",
        "Lower slowly and switch sides."
      ],
      "cues": [
        "Opposite hand to foot",
        "Straight arm and leg",
        "Control the lowering"
      ],
      "mistakes": [
        {
          "mistake": "Bending the knee to cheat",
          "fix": "Keep the leg straight, or reach for the shin."
        },
        {
          "mistake": "Crashing down",
          "fix": "Lower arm and leg over 2 seconds."
        },
        {
          "mistake": "Lifting the head only",
          "fix": "Curl your shoulder off the floor."
        }
      ],
      "breathing": "Exhale as hand and foot meet.",
      "regressionId": "ex_crunch-with-twist",
      "progressionId": "ex_alternating-v-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying in a star",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hand meets opposite foot",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_step-up",
    "explainer": {
      "summary": "A step onto a box holding dumbbells, building single-leg strength in quads and glutes.",
      "steps": [
        "Stand facing a box, holding dumbbells at your sides.",
        "Place one whole foot on the box.",
        "Drive through that foot to stand on the box.",
        "Step down with control and repeat."
      ],
      "cues": [
        "Whole foot on box",
        "Drive through front leg",
        "Step down slowly"
      ],
      "mistakes": [
        {
          "mistake": "Pushing off the back foot",
          "fix": "Let the top leg do the work."
        },
        {
          "mistake": "Knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Box too high",
          "fix": "Use a box that keeps your knee at or below hip height."
        }
      ],
      "breathing": "Exhale as you step up, inhale as you step down.",
      "tempo": "2-0-1",
      "progressionId": "ex_kettlebell-step-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Facing box, dumbbells down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One foot drives up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Step down with control",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_straddle-pancake-good-morning",
    "explainer": {
      "summary": "A standing wide-legged hinge with hands behind your head, stretching and strengthening hamstrings and inner thighs.",
      "steps": [
        "Stand in a wide straddle, toes forward, hands behind your head.",
        "Soften your knees slightly.",
        "Hinge forward with a flat back as far as you control.",
        "Rise back up."
      ],
      "cues": [
        "Back flat",
        "Hips back",
        "Knees point forward"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Hinge only as far as your back stays flat."
        },
        {
          "mistake": "Knees roll in",
          "fix": "Keep your knees pointing forward."
        },
        {
          "mistake": "Bouncing at the bottom",
          "fix": "Move slowly and smoothly."
        }
      ],
      "breathing": "Inhale as you hinge, exhale as you rise.",
      "tempo": "3-0-1",
      "regressionId": "ex_bodyweight-good-morning",
      "progressionId": "ex_seated-straddle-good-morning",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, hands behind head",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge forward, back flat",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rise back up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_sumo-squat",
    "explainer": {
      "summary": "A wide-stance squat with toes turned out that works your glutes and inner thighs.",
      "steps": [
        "Stand with feet wide, toes turned out about 45°.",
        "Sit straight down between your heels.",
        "Keep your knees in line with your toes.",
        "Push up through your heels and squeeze your glutes."
      ],
      "cues": [
        "Knees follow toes",
        "Torso upright",
        "Squeeze at the top"
      ],
      "mistakes": [
        {
          "mistake": "Knees cave in",
          "fix": "Push them out in line with your toes."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Sit straight down with your chest tall."
        },
        {
          "mistake": "Short range",
          "fix": "Lower until your thighs are near parallel."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "2-0-1",
      "regressionId": "ex_wide-stance-squat",
      "progressionId": "ex_sumo-pulse-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, toes out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Sit straight down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand, squeeze glutes",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800011,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_sumo-squat-pry",
    "explainer": {
      "summary": "A wide squat held at the bottom while your elbows pry your knees open, loosening hips and inner thighs.",
      "steps": [
        "Stand wide, toes turned out.",
        "Squat down to the bottom.",
        "Press your elbows into your inner knees.",
        "Shift and rock gently from side to side."
      ],
      "cues": [
        "Elbows press knees",
        "Heels down",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Heels lift",
          "fix": "Narrow your stance a little."
        },
        {
          "mistake": "Rounding the back",
          "fix": "Lift your chest."
        },
        {
          "mistake": "Forcing the stretch",
          "fix": "Rock gently, never bounce."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "regressionId": "ex_deep-squat-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, toes out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Bottom squat, elbows press",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock gently side to side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_superman-hold",
    "explainer": {
      "summary": "A face-down hold that lifts arms, chest and legs to strengthen your lower back and glutes.",
      "steps": [
        "Lie face down, arms reaching overhead, legs straight.",
        "Squeeze your glutes and lift your arms, chest and legs off the floor.",
        "Hold with your neck long and eyes on the floor.",
        "Lower slowly when time is up."
      ],
      "cues": [
        "Squeeze your glutes",
        "Reach long, not high",
        "Eyes on the floor"
      ],
      "mistakes": [
        {
          "mistake": "Cranking the neck up",
          "fix": "Keep your eyes on the floor."
        },
        {
          "mistake": "Lifting too high and pinching the lower back",
          "fix": "Lift only a few centimetres."
        },
        {
          "mistake": "Bent knees",
          "fix": "Keep your legs straight and reach through your toes."
        }
      ],
      "breathing": "Breathe steadily through the hold.",
      "safetyNote": "Stop if you feel a pinch in your lower back.",
      "regressionId": "ex_prone-diagonal-arm-leg-raise",
      "progressionId": "ex_superman-plank-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Face down, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arms, chest and legs lifted",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly to the floor",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800002,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_superman-to-hollow-rock",
    "explainer": {
      "summary": "A roll between a hollow hold and a superman, training front and back of the core together.",
      "steps": [
        "Start in a hollow hold on your back.",
        "Roll onto your front into a superman without touching down.",
        "Roll back to the hollow hold.",
        "Alternate the rolling direction each rep."
      ],
      "cues": [
        "Keep the shape",
        "Arms and legs off floor",
        "Roll as one piece"
      ],
      "mistakes": [
        {
          "mistake": "Arms or legs touch down",
          "fix": "Make each shape smaller and keep them up."
        },
        {
          "mistake": "Losing the hollow",
          "fix": "Press your lower back down before each roll."
        },
        {
          "mistake": "Rolling with momentum",
          "fix": "Move slowly and keep tension."
        }
      ],
      "breathing": "Breathe steadily; exhale as you roll.",
      "regressionId": "ex_hollow-body-rock",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hollow hold on back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Roll onto front, superman",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Roll back to hollow",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800006,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_supine-butterfly-rockers",
    "explainer": {
      "summary": "Lying in a butterfly position and rocking gently, opening the inner thighs while working the abs.",
      "steps": [
        "Lie on your back, soles together, knees open.",
        "Lift your feet a little off the floor.",
        "Let your knees drop wider.",
        "Rock gently, keeping your lower back down."
      ],
      "cues": [
        "Lower back down",
        "Knees relax out",
        "Gentle rocks"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Lift your feet less high."
        },
        {
          "mistake": "Forcing the knees down",
          "fix": "Let gravity open them."
        },
        {
          "mistake": "Rocking fast",
          "fix": "Move slowly."
        }
      ],
      "breathing": "Slow breaths; relax deeper on each breath out.",
      "regressionId": "ex_butterfly-pry",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, soles together",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet lift, knees open",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Rock gently",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800029,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_supine-clamshell",
    "explainer": {
      "summary": "Letting one knee fall open and bringing it back while lying on your back, a gentle hip opener.",
      "steps": [
        "Lie on your back, knees bent, feet flat.",
        "Let one knee fall open to the side.",
        "Bring it back with control.",
        "Switch legs."
      ],
      "cues": [
        "Pelvis stays still",
        "Slow return",
        "Relax the hip"
      ],
      "mistakes": [
        {
          "mistake": "Pelvis rolls",
          "fix": "Let the knee fall less far."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 2 seconds each way."
        },
        {
          "mistake": "Forcing the knee down",
          "fix": "Let it fall on its own."
        }
      ],
      "breathing": "Exhale as the knee opens.",
      "progressionId": "ex_clamshell",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One knee falls open",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Bring it back",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800037,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_supine-leg-circles",
    "explainer": {
      "summary": "Slow circles with one straight leg while lying down, loosening the hip and training core control.",
      "steps": [
        "Lie on your back, one leg straight up.",
        "Keep the other leg long on the floor.",
        "Draw slow circles with the whole raised leg.",
        "Reverse halfway, then switch legs."
      ],
      "cues": [
        "Hips stay still",
        "Slow circles",
        "Long leg"
      ],
      "mistakes": [
        {
          "mistake": "Hips rock side to side",
          "fix": "Make the circles smaller."
        },
        {
          "mistake": "Bent raised knee",
          "fix": "Keep the leg as straight as you comfortably can."
        },
        {
          "mistake": "Rushing",
          "fix": "Take 3–4 seconds per circle."
        }
      ],
      "breathing": "Breathe steadily through the circles.",
      "progressionId": "ex_hip-cars",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, one leg up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Leg draws a circle",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Reverse, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800021,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_supine-leg-lowering",
    "explainer": {
      "summary": "Lowering one straight leg while the other stays up, building active hamstring and hip control.",
      "steps": [
        "Lie on your back, both legs straight up.",
        "Lower one straight leg slowly to the floor.",
        "Keep the other leg pointing up.",
        "Bring it back and switch legs each rep."
      ],
      "cues": [
        "Lower back down",
        "Both legs straight",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Lower back arches",
          "fix": "Lower the leg only as far as your back stays down."
        },
        {
          "mistake": "Top leg drifts down",
          "fix": "Keep it pointing at the ceiling."
        },
        {
          "mistake": "Dropping the leg",
          "fix": "Lower in 3 seconds."
        }
      ],
      "breathing": "Exhale as the leg lowers.",
      "tempo": "3-0-2",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, both legs up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg lowers slowly",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back up, switch legs",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_supine-partner-straddle-opener",
    "explainer": {
      "summary": "Lying with legs up in a V while a partner gently opens them wider, using press-and-relax PNF.",
      "steps": [
        "Lie on your back, legs up in a V, or against a wall.",
        "A partner gently presses your legs wider.",
        "Press back against them for 5 seconds.",
        "Relax and open a little more."
      ],
      "cues": [
        "Lower back down",
        "Press, then relax",
        "Talk to your partner"
      ],
      "mistakes": [
        {
          "mistake": "Partner pushes hard",
          "fix": "Ask for light pressure only."
        },
        {
          "mistake": "Lower back lifts",
          "fix": "Keep it on the floor."
        },
        {
          "mistake": "No partner",
          "fix": "Rest your legs up a wall and let gravity work."
        }
      ],
      "breathing": "Breathe in while pressing, out as you relax deeper.",
      "safetyNote": "With a partner: build pressure slowly and stop at once if either says stop.",
      "progressionId": "ex_partner-pnf-straddle-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, legs up in V",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Partner opens, you press",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Relax, legs open wider",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800031,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_supine-twist",
    "explainer": {
      "summary": "A lying twist with knees falling to one side that releases the lower back and chest.",
      "steps": [
        "Lie on your back, arms out to the sides.",
        "Bring your knees up.",
        "Let them fall to one side.",
        "Look the other way, hold, then switch."
      ],
      "cues": [
        "Shoulders down",
        "Relax fully",
        "Look away"
      ],
      "mistakes": [
        {
          "mistake": "Shoulder lifts off the floor",
          "fix": "Let the knees fall less far."
        },
        {
          "mistake": "Forcing the knees down",
          "fix": "Let gravity do it."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe slowly."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "progressionId": "ex_seated-spinal-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, arms out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees fall to one side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Look away, hold",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_tempo-squat",
    "explainer": {
      "summary": "A squat with a slow 3-second lowering and a pause, building leg strength and control.",
      "steps": [
        "Stand with feet shoulder-width apart.",
        "Lower into a squat over 3 seconds.",
        "Pause for 1 second at the bottom.",
        "Stand up in 1 second."
      ],
      "cues": [
        "Count the seconds",
        "Chest up",
        "Knees over toes"
      ],
      "mistakes": [
        {
          "mistake": "Rushing the lowering",
          "fix": "Count 3 full seconds."
        },
        {
          "mistake": "Bouncing out of the bottom",
          "fix": "Hold a real pause."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push your knees out."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you stand.",
      "tempo": "3-1-1",
      "regressionId": "ex_bodyweight-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, feet shoulder-width",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slow lowering, three seconds",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pause, then stand up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_thread-the-needle",
    "explainer": {
      "summary": "Sliding one arm under your body from all fours, opening the upper back and shoulders.",
      "steps": [
        "Start on all fours.",
        "Slide one arm under your body along the floor.",
        "Lower that shoulder and the side of your head.",
        "Hold, return, then switch sides."
      ],
      "cues": [
        "Hips over knees",
        "Relax the shoulder",
        "Breathe into the back"
      ],
      "mistakes": [
        {
          "mistake": "Hips shift sideways",
          "fix": "Keep your hips over your knees."
        },
        {
          "mistake": "Neck strains",
          "fix": "Rest your head on the floor."
        },
        {
          "mistake": "Rushing",
          "fix": "Hold for 2–3 breaths."
        }
      ],
      "breathing": "Slow breaths into your upper back.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_kneeling-t-spine-rotation",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "All fours",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arm slides under body",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Shoulder and head lower",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800032,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_toe-touch-crunch",
    "explainer": {
      "summary": "A crunch with legs pointing up where you reach for your toes, working the upper abs.",
      "steps": [
        "Lie on your back, legs straight up toward the ceiling.",
        "Reach both arms up toward your toes.",
        "Curl your shoulder blades off the floor as you reach.",
        "Lower your shoulders slowly to the floor."
      ],
      "cues": [
        "Reach up, not forward",
        "Legs stay vertical",
        "Slow lowering"
      ],
      "mistakes": [
        {
          "mistake": "Swinging the arms for height",
          "fix": "Curl your upper back to create the reach."
        },
        {
          "mistake": "Legs drift toward the floor",
          "fix": "Keep your feet over your hips; bend the knees if needed."
        },
        {
          "mistake": "Neck strains",
          "fix": "Keep your chin slightly tucked."
        }
      ],
      "breathing": "Exhale as you reach up.",
      "regressionId": "ex_crunch",
      "progressionId": "ex_v-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Legs up, arms reaching",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shoulders curl toward toes",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower shoulders slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_tree-pose",
    "explainer": {
      "summary": "A yoga balance with one foot on the opposite leg that builds balance and hip control.",
      "steps": [
        "Stand on one leg.",
        "Place the other foot on your inner calf or thigh, not the knee.",
        "Bring your hands to your chest or overhead.",
        "Hold, then switch."
      ],
      "cues": [
        "Press foot and leg together",
        "Stand tall",
        "Eyes on one point"
      ],
      "mistakes": [
        {
          "mistake": "Foot on the knee",
          "fix": "Place it above or below the knee."
        },
        {
          "mistake": "Hip juts out",
          "fix": "Stack your hip over the standing foot."
        },
        {
          "mistake": "Holding your breath",
          "fix": "Breathe slowly."
        }
      ],
      "breathing": "Breathe slowly and steadily.",
      "regressionId": "ex_single-leg-balance-hold",
      "progressionId": "ex_half-moon-pose",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing on one leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Foot on inner leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hands up, hold",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_triangle-pose",
    "explainer": {
      "summary": "A wide-stance side reach over a straight front leg that stretches hamstrings and side body.",
      "steps": [
        "Stand wide, front toes forward, back foot angled in.",
        "Reach forward over your front leg.",
        "Lower your hand to your shin or a block.",
        "Reach the top arm up; hold, then switch."
      ],
      "cues": [
        "Both legs straight",
        "Long sides",
        "Chest open"
      ],
      "mistakes": [
        {
          "mistake": "Rounding forward",
          "fix": "Use a block and open your chest."
        },
        {
          "mistake": "Front knee locked hard",
          "fix": "Keep a micro-bend."
        },
        {
          "mistake": "Hand presses on the knee",
          "fix": "Place it above or below the knee."
        }
      ],
      "breathing": "Slow, steady breaths.",
      "progressionId": "ex_half-moon-pose",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Reach forward over front leg",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hand down, arm up",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_tuck-jump",
    "explainer": {
      "summary": "A vertical jump pulling both knees to your chest, building explosive leg power.",
      "steps": [
        "Stand with feet hip-width apart.",
        "Dip into a quarter squat and swing your arms.",
        "Jump and pull your knees up toward your chest.",
        "Land softly and go again."
      ],
      "cues": [
        "Knees up, not chest down",
        "Land soft",
        "Quick, light contacts"
      ],
      "mistakes": [
        {
          "mistake": "Folding the chest to the knees",
          "fix": "Drive your knees up instead."
        },
        {
          "mistake": "Landing on straight legs",
          "fix": "Bend your knees to absorb the landing."
        },
        {
          "mistake": "Knees cave on landing",
          "fix": "Push your knees out."
        }
      ],
      "breathing": "Exhale as you jump.",
      "safetyNote": "Land softly on bent knees; stop if your knees or ankles hurt.",
      "regressionId": "ex_hurdle-jumps",
      "progressionId": "ex_jumping-skater-to-tuck",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Quarter squat, arms back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees pulled to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Land soft, go again",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_tuck-up",
    "explainer": {
      "summary": "A full-body crunch from lying flat to a tight tuck, working your abs and hip flexors.",
      "steps": [
        "Lie flat, arms overhead, legs straight.",
        "Sit up while pulling your knees into your chest.",
        "Wrap your arms around your shins at the top.",
        "Extend back out to flat without resting."
      ],
      "cues": [
        "Meet in the middle",
        "Control the lowering",
        "Arms and legs together"
      ],
      "mistakes": [
        {
          "mistake": "Flopping back down",
          "fix": "Lower in 2 seconds."
        },
        {
          "mistake": "Using only the arms",
          "fix": "Drive the knees in at the same time."
        },
        {
          "mistake": "Lower back arches on extension",
          "fix": "Keep your legs a little higher off the floor."
        }
      ],
      "breathing": "Exhale as you tuck, inhale as you extend.",
      "regressionId": "ex_seated-knee-tuck",
      "progressionId": "ex_v-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying flat, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Knees hugged to chest",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Extend back out to flat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800004,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_turkish-get-up",
    "explainer": {
      "summary": "Standing up from lying with a kettlebell held overhead, then reversing, building full-body strength and control.",
      "steps": [
        "Lie on your back pressing the bell up, same-side knee bent.",
        "Roll to your elbow, then your hand.",
        "Bridge, sweep the leg through and kneel.",
        "Stand up, then reverse each step."
      ],
      "cues": [
        "Eyes on the bell",
        "Arm stays locked",
        "Move slowly"
      ],
      "mistakes": [
        {
          "mistake": "Bent arm",
          "fix": "Keep your elbow locked."
        },
        {
          "mistake": "Rushing the steps",
          "fix": "Pause at each position."
        },
        {
          "mistake": "Bell drifts",
          "fix": "Keep it over your shoulder."
        }
      ],
      "breathing": "Breathe steadily; do not hold your breath.",
      "safetyNote": "Learn it with no weight or a shoe on your fist first.",
      "regressionId": "ex_shin-box-get-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, bell pressed up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Kneeling, bell overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Standing, bell locked",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800042,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_up-down-plank",
    "explainer": {
      "summary": "A plank that moves between forearms and hands one arm at a time, working core, triceps and shoulders.",
      "steps": [
        "Start in a plank on your forearms, feet hip-width apart.",
        "Place one hand under your shoulder and push up.",
        "Push up on the other hand into a high plank.",
        "Lower back to your forearms one arm at a time and switch the lead arm."
      ],
      "cues": [
        "Hips stay level",
        "Feet wide for balance",
        "Hands under shoulders"
      ],
      "mistakes": [
        {
          "mistake": "Hips rock side to side",
          "fix": "Widen your feet and brace your core."
        },
        {
          "mistake": "Always leading with the same arm",
          "fix": "Switch the leading arm every rep."
        },
        {
          "mistake": "Hips pike up",
          "fix": "Squeeze your glutes and stay in one line."
        }
      ],
      "breathing": "Exhale as you push up, inhale as you lower.",
      "progressionId": "ex_banded-plank-row",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Plank on forearms",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pushed up to high plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower, switch lead arm",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800008,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_upright-row",
    "explainer": {
      "summary": "Pulling dumbbells up along your body to chest height, working shoulders and upper traps.",
      "steps": [
        "Hold dumbbells in front of your thighs.",
        "Pull them up along your body.",
        "Lift your elbows to chest height.",
        "Lower slowly."
      ],
      "cues": [
        "Elbows lead",
        "Dumbbells close",
        "Stop at chest height"
      ],
      "mistakes": [
        {
          "mistake": "Pulling too high",
          "fix": "Stop with elbows at chest height."
        },
        {
          "mistake": "Swinging",
          "fix": "Use lighter weights."
        },
        {
          "mistake": "Shoulder pinch",
          "fix": "Use a wider grip or stop lower."
        }
      ],
      "breathing": "Exhale as you pull up.",
      "tempo": "2-1-1",
      "safetyNote": "Stop if you feel a pinch at the front of the shoulder.",
      "regressionId": "ex_banded-upright-row",
      "progressionId": "ex_kettlebell-high-pull",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbells at thighs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Pull up, elbows high",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800041,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_v-up",
    "explainer": {
      "summary": "A crunch where arms and legs lift together to meet over your hips, working abs and hip flexors.",
      "steps": [
        "Lie flat, arms overhead, legs straight.",
        "Lift your arms and legs together.",
        "Reach your hands toward your feet over your hips.",
        "Lower both slowly to the floor."
      ],
      "cues": [
        "Meet in the middle",
        "Legs straight",
        "Control the lowering"
      ],
      "mistakes": [
        {
          "mistake": "Crashing back down",
          "fix": "Lower in 2–3 seconds."
        },
        {
          "mistake": "Bending the knees",
          "fix": "Lift lower, but keep your legs straight."
        },
        {
          "mistake": "Only the arms move",
          "fix": "Lift legs and arms at the same time."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-0-1",
      "regressionId": "ex_alternating-v-up",
      "progressionId": "ex_v-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying flat, arms overhead",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hands meet feet over hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly to floor",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_walking-lunge",
    "explainer": {
      "summary": "A lunge that steps forward into the next rep, building legs and balance while you travel.",
      "steps": [
        "Stand tall, holding dumbbells at your sides.",
        "Step forward and lower until both knees bend to about 90°.",
        "Push up and bring the back foot forward.",
        "Step straight into the next lunge."
      ],
      "cues": [
        "Chest up",
        "Long steps",
        "Back knee nearly touches"
      ],
      "mistakes": [
        {
          "mistake": "Short, choppy steps",
          "fix": "Take long enough steps that the front heel stays down."
        },
        {
          "mistake": "Front knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Wobbling",
          "fix": "Keep your feet hip-width apart, not in one line."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you step through.",
      "tempo": "2-0-1",
      "regressionId": "ex_alternating-lunge",
      "progressionId": "ex_overhead-lunge",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Standing, dumbbells down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Lunge, both knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Step through to next lunge",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wall-ball-shot",
    "explainer": {
      "summary": "A squat that drives up into a high throw against a wall, working legs, shoulders and conditioning.",
      "steps": [
        "Face a wall, about an arm’s length away, ball at your chest.",
        "Squat until your thighs are near parallel.",
        "Drive up and throw the ball high on the wall.",
        "Catch it and sink straight into the next squat."
      ],
      "cues": [
        "Legs drive the throw",
        "Catch high, then squat",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Throwing with arms only",
          "fix": "Drive hard with your legs first."
        },
        {
          "mistake": "Shallow squats",
          "fix": "Lower until your thighs are near parallel."
        },
        {
          "mistake": "Catching low and stopping",
          "fix": "Catch above your head and flow into the squat."
        }
      ],
      "breathing": "Exhale as you throw.",
      "progressionId": "ex_dumbbell-thruster",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Ball at chest, facing wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Squat down",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Drive up, throw high",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800019,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wall-hamstring-stretch",
    "explainer": {
      "summary": "A lying stretch with one leg resting up a wall, a relaxed way to lengthen the hamstring.",
      "steps": [
        "Lie on your back by a doorway or wall corner.",
        "Rest one straight leg up the wall.",
        "Keep the other leg flat on the floor.",
        "Shuffle closer to deepen, then switch legs."
      ],
      "cues": [
        "Other leg flat",
        "Relax fully",
        "Shuffle closer slowly"
      ],
      "mistakes": [
        {
          "mistake": "Bottom leg bends up",
          "fix": "Keep it straight on the floor."
        },
        {
          "mistake": "Too close too soon",
          "fix": "Start further away from the wall."
        },
        {
          "mistake": "Tense shoulders",
          "fix": "Relax your arms by your sides."
        }
      ],
      "breathing": "Slow breaths; relax a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "regressionId": "ex_reclined-hamstring-stretch",
      "progressionId": "ex_wall-slide-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying beside the wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "One leg up the wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Shuffle closer, hold",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wall-lat-stretch",
    "explainer": {
      "summary": "Hinging forward with hands on a wall that stretches the lats and shoulders.",
      "steps": [
        "Stand a step from a wall, hands on it at shoulder height.",
        "Walk your feet back.",
        "Hinge at your hips.",
        "Let your chest sink between your arms and hold."
      ],
      "cues": [
        "Hinge from hips",
        "Chest sinks",
        "Arms straight"
      ],
      "mistakes": [
        {
          "mistake": "Rounding the back",
          "fix": "Keep your back flat."
        },
        {
          "mistake": "Hands too low",
          "fix": "Place them at shoulder height."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Keep your ribs down."
        }
      ],
      "breathing": "Slow breaths; sink a little deeper on each breath out.",
      "safetyNote": "Ease into a mild stretch; never bounce or push into pain.",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Hands on wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hinge, feet back",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Chest sinks, hold",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800033,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wall-slide-hamstring-stretch",
    "explainer": {
      "summary": "Sliding your heel up a wall to straighten the leg, an active hamstring stretch.",
      "steps": [
        "Lie on your back, one heel on a wall, knee bent.",
        "Slide the heel up the wall until the leg is straight.",
        "Hold for a breath.",
        "Slide down and repeat, then switch legs."
      ],
      "cues": [
        "Slow slide",
        "Hips stay down",
        "Flex the foot"
      ],
      "mistakes": [
        {
          "mistake": "Hips lift off the floor",
          "fix": "Move further from the wall."
        },
        {
          "mistake": "Rushing the slide",
          "fix": "Take 2–3 seconds each way."
        },
        {
          "mistake": "Other leg lifts",
          "fix": "Keep it long on the floor."
        }
      ],
      "breathing": "Exhale as you slide the heel up.",
      "regressionId": "ex_wall-hamstring-stretch",
      "progressionId": "ex_staggered-stance-pnf-hamstring-stretch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Heel on wall, knee bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Heel slides up, leg straight",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Slide down, repeat",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800026,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wall-walk",
    "explainer": {
      "summary": "Walking your feet up a wall from a plank toward a handstand, building shoulder strength.",
      "steps": [
        "Start in a high plank, feet against the wall.",
        "Walk your feet up the wall.",
        "Walk your hands toward the wall.",
        "Go as close as you control, then walk back down."
      ],
      "cues": [
        "Arms straight",
        "Ribs in",
        "Small steps"
      ],
      "mistakes": [
        {
          "mistake": "Walking too close too soon",
          "fix": "Stop where you can hold the position."
        },
        {
          "mistake": "Bent arms",
          "fix": "Keep your elbows straight."
        },
        {
          "mistake": "Sagging back",
          "fix": "Squeeze your glutes."
        }
      ],
      "breathing": "Short, steady breaths.",
      "safetyNote": "Walk down slowly; stop if your wrists or shoulders hurt.",
      "progressionId": "ex_handstand-hold",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "High plank, feet on wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Feet walk up the wall",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Hands walk toward wall",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800034,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_weighted-crunch",
    "explainer": {
      "summary": "A crunch holding a dumbbell on your chest, adding load to build stronger abs.",
      "steps": [
        "Lie on your back, knees bent, feet flat on the floor.",
        "Hold a dumbbell flat against your chest with both hands.",
        "Curl your shoulders off the floor toward your hips.",
        "Lower slowly to the floor."
      ],
      "cues": [
        "Weight stays on chest",
        "Ribs toward hips",
        "Chin off chest"
      ],
      "mistakes": [
        {
          "mistake": "Weight too heavy, form breaks",
          "fix": "Use a lighter dumbbell until every rep is smooth."
        },
        {
          "mistake": "Pushing the weight forward",
          "fix": "Keep it pressed to your chest."
        },
        {
          "mistake": "Dropping back fast",
          "fix": "Take 2 seconds to lower."
        }
      ],
      "breathing": "Exhale as you curl up, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_crunch",
      "progressionId": "ex_cable-crunch",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Dumbbell on chest, knees bent",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Shoulders curled off floor",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_weighted-glute-bridge",
    "explainer": {
      "summary": "A glute bridge with a dumbbell on your hips, adding load to build stronger glutes.",
      "steps": [
        "Lie on your back, knees bent, feet flat.",
        "Hold a dumbbell or plate on your hips.",
        "Drive your hips up and squeeze your glutes.",
        "Lower slowly."
      ],
      "cues": [
        "Squeeze at the top",
        "Push through heels",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Arching the lower back",
          "fix": "Stop at a straight line."
        },
        {
          "mistake": "Weight rolls",
          "fix": "Hold it firmly with both hands."
        },
        {
          "mistake": "Pushing through the toes",
          "fix": "Drive through your heels."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_glute-bridge",
      "progressionId": "ex_deficit-dumbbell-hip-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "On back, weight on hips",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips driven up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wide-leg-glute-bridge-with-band",
    "explainer": {
      "summary": "A wide-stance glute bridge with a mini band above the knees, working glutes and outer hips.",
      "steps": [
        "Lie on your back, feet wide, mini band above your knees.",
        "Push your knees out against the band.",
        "Bridge your hips up and squeeze your glutes.",
        "Lower slowly, keeping the knees out."
      ],
      "cues": [
        "Knees push out",
        "Squeeze at the top",
        "Ribs down"
      ],
      "mistakes": [
        {
          "mistake": "Knees cave in",
          "fix": "Keep pressing out against the band."
        },
        {
          "mistake": "Arching the lower back",
          "fix": "Stop at a straight line."
        },
        {
          "mistake": "Band slips",
          "fix": "Place it just above the knees."
        }
      ],
      "breathing": "Exhale as you lift, inhale as you lower.",
      "tempo": "2-1-1",
      "regressionId": "ex_banded-glute-bridge",
      "progressionId": "ex_banded-hip-thrust",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Feet wide, band above knees",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Hips up, knees out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Lower slowly",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wide-leg-jefferson-curl",
    "explainer": {
      "summary": "A slow roll down between wide legs with a very light weight, stretching hamstrings, inner thighs and back.",
      "steps": [
        "Stand in a wide straddle, holding a very light weight.",
        "Tuck your chin and roll down one vertebra at a time.",
        "Let the weight hang between your legs.",
        "Roll back up the same way."
      ],
      "cues": [
        "Very light weight",
        "Slow, one vertebra",
        "Knees straight, not locked"
      ],
      "mistakes": [
        {
          "mistake": "Weight too heavy",
          "fix": "Start with 2–5 kg or no weight."
        },
        {
          "mistake": "Rolling fast",
          "fix": "Take 5 seconds down and 5 up."
        },
        {
          "mistake": "Bending the knees",
          "fix": "Keep your legs straight."
        }
      ],
      "breathing": "Breathe out as you roll down, in as you roll up.",
      "tempo": "5-1-5",
      "safetyNote": "Very light and slow; skip it if you have back pain.",
      "regressionId": "ex_standing-wide-leg-fold",
      "progressionId": "ex_dumbbell-jefferson-curl",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide straddle, weight held",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Rolled down between legs",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Roll up, head last",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800017,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wide-push-up",
    "explainer": {
      "summary": "A push-up with hands wider than your shoulders that puts more of the work on your chest.",
      "steps": [
        "Place your hands about 1.5 shoulder-widths apart, fingers forward or slightly out.",
        "Step your feet back into a high plank, body in one line.",
        "Lower your chest between your hands to a fist above the floor.",
        "Press back up until your arms are straight."
      ],
      "cues": [
        "Brace your core",
        "Shoulders away from ears",
        "Elbows over wrists"
      ],
      "mistakes": [
        {
          "mistake": "Hands so wide the shoulders ache",
          "fix": "Bring them in until your elbows stack over your wrists at the bottom."
        },
        {
          "mistake": "Short reps",
          "fix": "Lower until your chest is a fist above the floor."
        },
        {
          "mistake": "Hips sag",
          "fix": "Squeeze your glutes and brace your core."
        }
      ],
      "breathing": "Inhale as you lower, exhale as you push up.",
      "tempo": "2-1-1",
      "safetyNote": "Stop if you feel sharp pain at the front of the shoulder.",
      "regressionId": "ex_knee-push-up",
      "progressionId": "ex_archer-push-up",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide hands, high plank",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Chest lowered between hands",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Press back to straight arms",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800001,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wide-stance-eccentric-squat",
    "explainer": {
      "summary": "A wide squat lowered slowly over 4 seconds that builds inner-thigh and leg strength.",
      "steps": [
        "Stand wide, toes turned out.",
        "Lower for 4 slow seconds, as deep as you control.",
        "Keep your knees in line with your toes.",
        "Stand up at normal speed."
      ],
      "cues": [
        "Count four down",
        "Knees follow toes",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Dropping at the end",
          "fix": "Control the last few centimetres too."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push them out over your toes."
        },
        {
          "mistake": "Leaning forward",
          "fix": "Keep your chest tall."
        }
      ],
      "breathing": "Breathe out slowly as you lower.",
      "tempo": "4-0-1",
      "regressionId": "ex_wide-stance-squat",
      "progressionId": "ex_wide-stance-eccentric-squat-with-pause",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, toes out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slow four-second lowering",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up at normal speed",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wide-stance-eccentric-squat-with-pause",
    "explainer": {
      "summary": "A slow wide squat with a 2-second pause at the bottom, building strength in deep positions.",
      "steps": [
        "Stand wide, toes turned out.",
        "Lower for 4 slow seconds.",
        "Pause for 2 seconds at the bottom.",
        "Stand up at normal speed."
      ],
      "cues": [
        "Count four down",
        "Real pause",
        "Knees out"
      ],
      "mistakes": [
        {
          "mistake": "Relaxing in the pause",
          "fix": "Stay tight and keep your chest up."
        },
        {
          "mistake": "Knees cave in",
          "fix": "Push them out over your toes."
        },
        {
          "mistake": "Too deep, back rounds",
          "fix": "Pause only as low as your back stays flat."
        }
      ],
      "breathing": "Breathe out slowly as you lower; breathe steadily in the pause.",
      "tempo": "4-2-1",
      "regressionId": "ex_wide-stance-eccentric-squat",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, toes out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Slow lowering, pause two seconds",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Stand up at normal speed",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800012,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_wide-stance-lunge-to-adductor-slide",
    "explainer": {
      "summary": "A side lunge with the other foot gliding on a slider, working inner-thigh strength and mobility.",
      "steps": [
        "Stand wide with one foot on a slider.",
        "Bend the other knee into a side lunge as the slider foot glides out.",
        "Pull the slider foot back in to stand.",
        "Switch sides after the set."
      ],
      "cues": [
        "Pull with inner thigh",
        "Bent knee over toes",
        "Chest up"
      ],
      "mistakes": [
        {
          "mistake": "Sliding too far",
          "fix": "Glide only as far as you can pull back."
        },
        {
          "mistake": "Bent knee caves in",
          "fix": "Keep it over your middle toes."
        },
        {
          "mistake": "Pushing up with the arms",
          "fix": "Let the inner thigh pull you in."
        }
      ],
      "breathing": "Inhale as you slide out, exhale as you pull in.",
      "tempo": "2-0-1",
      "regressionId": "ex_lateral-lunge",
      "progressionId": "ex_wide-stance-eccentric-squat-with-pause",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Wide stance, foot on slider",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Side lunge, slider glides out",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Pull in to stand",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800014,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_windshield-wipers",
    "explainer": {
      "summary": "A lying rotation that lowers your legs side to side, working your obliques.",
      "steps": [
        "Lie on your back, arms out wide, palms down.",
        "Lift your legs straight up, or bend your knees to 90°.",
        "Lower your legs to one side as far as you can control.",
        "Bring them back through the middle and over to the other side."
      ],
      "cues": [
        "Shoulders stay down",
        "Slow and controlled",
        "Press the arms down"
      ],
      "mistakes": [
        {
          "mistake": "Shoulders lift off the floor",
          "fix": "Lower your legs less far."
        },
        {
          "mistake": "Dropping the legs",
          "fix": "Take 2 seconds each way."
        },
        {
          "mistake": "Straight legs too hard",
          "fix": "Bend your knees to 90°."
        }
      ],
      "breathing": "Exhale as you bring the legs back to the middle.",
      "progressionId": "ex_figure-4-windshield-wipers",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Lying, arms wide, legs up",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Legs lowered to one side",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Back through middle, other side",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800005,
      "updatedBy": "admin"
    }
  },
  {
    "id": "ex_worlds-greatest-stretch",
    "explainer": {
      "summary": "A deep lunge with a twist that opens hips, hamstrings and upper back in one flow.",
      "steps": [
        "Step into a deep lunge, hands inside your front foot.",
        "Drop your back knee or keep it lifted.",
        "Rotate your inside arm up to the ceiling.",
        "Return your hand and repeat, then switch sides."
      ],
      "cues": [
        "Follow the hand with eyes",
        "Sink the hips",
        "Front heel down"
      ],
      "mistakes": [
        {
          "mistake": "Rushing the rotation",
          "fix": "Pause for a breath at the top."
        },
        {
          "mistake": "Front heel lifts",
          "fix": "Step your front foot further forward."
        },
        {
          "mistake": "Hips rise",
          "fix": "Keep them low as you rotate."
        }
      ],
      "breathing": "Exhale as you rotate up.",
      "regressionId": "ex_low-lunge-stretch",
      "progressionId": "ex_lizard-extension-to-twist",
      "diagramFrames": [
        {
          "source": {
            "kind": "rig",
            "pose": "start"
          },
          "caption": "Deep lunge, hands inside",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "peak"
          },
          "caption": "Arm rotates to ceiling",
          "arrows": true
        },
        {
          "source": {
            "kind": "rig",
            "pose": "end"
          },
          "caption": "Return, switch sides",
          "arrows": true
        }
      ],
      "videos": [],
      "updatedAt": 1797292800023,
      "updatedBy": "admin"
    }
  }
];
