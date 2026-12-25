import { GAIT_CLIPS } from './gaitClips';
import { MOVE_CLIPS } from './moveClips';
import { BAR_Y, FLOOR, type Clip, type Pose } from './rig';

/** Every clip below is original work for this app (licence: original). */
const BASE: Pose = { x: 50, t: 2, h: 0, a: [5, 10, -5, 2], l: [3, 2, -3, -2] };
const P = (o: Partial<Pose>): Pose => ({ ...BASE, ...o });
const side = (frames: Pose[], o: Partial<Clip> = {}): Clip => ({ view: 'side', frames, ...o });
const front = (frames: Pose[], o: Partial<Clip> = {}): Clip => ({ view: 'front', frames, ...o });

// arm presets (side view)
const HANG: Pose['a'] = [5, 10, -5, 2];
const FWD: Pose['a'] = [85, 90, 78, 85];
const UP: Pose['a'] = [172, 178, 168, 174];
const CHEST: Pose['a'] = [15, 160, 10, 155]; // goblet / medicine ball at chest
const RACK: Pose['a'] = [100, 250, 95, 245]; // front rack
const BACKBAR: Pose['a'] = [-50, 160, -55, 155]; // bar on the back
const SHOULDER: Pose['a'] = [25, 170, 20, 165]; // hands at shoulders, ready to press

// leg presets (side view)
export const STAND: Pose['l'] = [3, 2, -3, -2];
const SQUAT: Pose['l'] = [88, -28, 84, -32];
const HALF: Pose['l'] = [45, -20, 42, -22];

// lying / plank geometry
const plank = (o: Partial<Pose> = {}): Pose => P({ x: 50, t: 68, a: [0, 0, 0, 0], l: [-68, -68, -68, -68], pin: { joint: 'handN', at: [68, FLOOR] }, ...o });
const pushBottom = (o: Partial<Pose> = {}): Pose => plank({ t: 86, a: [-100, 30, -100, 30], l: [-86, -86, -86, -86], ...o });
const lyingBack = (o: Partial<Pose> = {}): Pose => P({ x: 56, t: -90, h: 0, a: [88, 88, 88, 88], l: [90, 90, 90, 90], ...o });
const KNEES_UP: Pose['l'] = [135, 30, 132, 28];
const lyingFront = (o: Partial<Pose> = {}): Pose => P({ x: 50, t: 90, h: -10, a: [92, 92, 92, 92], l: [-90, -90, -90, -90], ...o });
const quadruped = (o: Partial<Pose> = {}): Pose => P({ x: 40, t: 90, a: [0, 0, 0, 0], l: [0, -90, 0, -90], ...o });
const seated = (o: Partial<Pose> = {}): Pose => P({ x: 44, t: 0, l: [90, 0, 90, 0], ...o });
const hang = (o: Partial<Pose> = {}): Pose => P({ x: 50, t: 0, a: [180, 180, 180, 180], l: [0, 0, 0, 0], pin: { joint: 'handN', at: [50, BAR_Y + 2] }, ...o });
const onBench = (o: Partial<Pose> = {}): Pose => P({ x: 44, t: -90, a: [180, 180, 180, 180], l: [100, 0, 100, 0], pin: { joint: 'pelvis', at: [44, 68] }, ...o });

export const CLIPS: Record<string, Clip> = {
  idle: side([P({}), P({ a: [8, 14, -2, 6], t: 3 })], { period: 3 }),

  // ---------- squats ----------
  squat: side([P({ a: HANG }), P({ t: 40, a: FWD, l: SQUAT })], { accent: 'legs' }),
  gobletSquat: side([P({ a: CHEST }), P({ t: 35, a: CHEST, l: SQUAT })], { accent: 'legs' }),
  backSquat: side([P({ a: BACKBAR }), P({ t: 42, a: BACKBAR, l: SQUAT })], { accent: 'legs', period: 2.4 }),
  frontSquat: side([P({ a: RACK }), P({ t: 25, a: RACK, l: SQUAT })], { accent: 'legs', period: 2.4 }),
  thruster: side([P({ t: 30, a: SHOULDER, l: SQUAT }), P({ a: SHOULDER }), P({ a: UP })], { accent: 'body', loop: 'cycle', weights: [1.2, 0.8, 0.7] }),
  wallBall: side([P({ t: 30, a: CHEST, l: SQUAT }), P({ a: SHOULDER }), P({ a: UP, lift: 4 })], { accent: 'body', loop: 'cycle', weights: [1.2, 0.8, 0.7] }),
  pistol: side([P({ a: HANG, l: [3, 2, 40, 40] }), P({ t: 45, a: FWD, l: [95, -40, 85, 85] })], { accent: 'legs', period: 3 }),
  wallSit: side([P({ x: 40, t: 0, a: [10, 30, 5, 25], l: [90, 0, 88, 0] }), P({ x: 40, t: 0, a: [12, 34, 7, 29], l: [90, 0, 88, 0] })], { accent: 'legs', period: 3 }),
  deepSquatHold: side([P({ t: 30, a: [60, 100, 55, 95], l: [110, -30, 106, -34] }), P({ t: 26, a: [60, 100, 55, 95], l: [110, -30, 106, -34] })], { period: 3 }),
  legPress: side([P({ x: 40, t: -50, a: [20, 20, 20, 20], l: [150, 40, 146, 36], pin: { joint: 'pelvis', at: [40, 70] } }), P({ x: 40, t: -50, a: [20, 20, 20, 20], l: [120, 115, 116, 111], pin: { joint: 'pelvis', at: [40, 70] } })], { accent: 'legs' }),
  hackSquat: side([P({ t: -15, a: [-20, 160, -25, 155] }), P({ t: -15, a: [-20, 160, -25, 155], l: [95, -10, 92, -12] })], { accent: 'legs' }),
  legExtension: side([seated({ pin: { joint: 'pelvis', at: [44, 66] }, a: [10, 30, 5, 25] }), seated({ pin: { joint: 'pelvis', at: [44, 66] }, a: [10, 30, 5, 25], l: [90, 90, 90, 90] })], { accent: 'legs' }),

  // ---------- lunges / single leg ----------
  lunge: side([P({ a: HANG, l: [20, 18, -20, -22] }), P({ t: 5, a: HANG, l: [85, 0, -15, -80] })], { accent: 'legs' }),
  bulgarian: side([P({ a: HANG, l: [25, 20, -30, -100] }), P({ t: 15, a: HANG, l: [85, 0, -5, -95] })], { accent: 'legs' }),
  stepUp: side([P({ x: 40, a: HANG, l: [80, -10, 0, 0] }), P({ x: 52, a: HANG, l: [0, 0, -10, -60], lift: 14 })], { accent: 'legs' }),
  lateralLunge: front([P({ a: [10, 40, 10, 40], l: [25, 25, 25, 25] }), P({ t: 10, a: [10, 40, 10, 40], l: [60, -10, 45, 45] })], { accent: 'legs' }),
  cossack: front([P({ a: [20, 60, 20, 60], l: [35, 35, 35, 35] }), P({ x: 58, t: 15, a: [20, 60, 20, 60], l: [80, 0, 70, 70] })], { accent: 'legs', period: 2.6 }),

  // ---------- jumps ----------
  jumpSquat: side([P({ t: 35, a: [-40, -30, -45, -35], l: SQUAT }), P({ a: UP, l: [0, 0, 0, 0], lift: 12 })], { accent: 'legs', period: 1.2 }),
  splitJump: side([P({ t: 5, l: [85, 0, -15, -80] }), P({ l: [10, 5, -10, -10], lift: 10, a: [60, 90, -40, -30] }), P({ t: 5, l: [-15, -80, 85, 0] })], { accent: 'legs', loop: 'cycle', period: 1.6 }),
  tuckJump: side([P({ t: 25, a: [-30, -20, -35, -25], l: HALF }), P({ t: -5, a: [60, 120, 55, 115], l: [120, -10, 115, -15], lift: 22 })], { accent: 'legs', period: 1 }),
  broadJump: side([P({ x: 40, t: 45, a: [-50, -40, -55, -45], l: SQUAT }), P({ x: 52, t: 30, a: [150, 160, 145, 155], l: [40, -20, 35, -25], lift: 14 }), P({ x: 64, t: 40, a: FWD, l: SQUAT })], { accent: 'legs', loop: 'cycle', period: 2 }),
  boxJump: side([P({ x: 36, t: 40, a: [-40, -30, -45, -35], l: SQUAT }), P({ x: 48, t: 10, a: UP, l: [60, -20, 55, -25], lift: 24 }), P({ x: 58, t: 35, a: FWD, l: SQUAT, lift: 16 })], { accent: 'legs', loop: 'cycle', period: 2.2 }),
  pogo: side([P({ a: [20, 40, 15, 35] }), P({ a: [20, 40, 15, 35], lift: 5 })], { accent: 'legs', period: 0.7 }),
  skater: front([P({ x: 38, t: -15, a: [60, 60, 30, 30], l: [20, -20, 60, 30] }), P({ x: 62, t: 15, a: [30, 30, 60, 60], l: [60, 30, 20, -20] })], { accent: 'legs', period: 1.4 }),
  calfRaise: side([P({ a: HANG }), P({ a: HANG, lift: 4 })], { accent: 'legs', period: 1.6 }),
  seatedCalf: side([seated({ pin: { joint: 'pelvis', at: [44, 70] }, a: [40, 90, 35, 85], l: [90, 0, 90, 0] }), seated({ pin: { joint: 'pelvis', at: [44, 66] }, a: [40, 90, 35, 85], l: [90, 0, 90, 0] })], { accent: 'legs', period: 1.6 }),

  // ---------- hinges ----------
  hinge: side([P({ a: HANG }), P({ x: 54, t: 78, h: -10, a: [0, 0, 0, 0], l: [12, 4, 8, 0] })], { accent: 'legs', period: 2.6 }),
  goodMorning: side([P({ a: BACKBAR }), P({ x: 54, t: 75, h: -10, a: [-50 + 75, 160 + 75, -55 + 75, 155 + 75], l: [12, 4, 8, 0] })], { accent: 'legs', period: 2.6 }),
  singleLegRdl: side([P({ a: HANG, l: [3, 2, -3, -2] }), P({ t: 85, h: -10, a: [0, 0, 0, 0], l: [10, 2, -85, -85] })], { accent: 'legs', period: 2.8 }),
  deadlift: side([P({ x: 54, t: 55, h: -15, a: [0, 0, 0, 0], l: [70, -15, 66, -18] }), P({ a: [0, 0, 0, 0] })], { accent: 'body', period: 2.4 }),
  swing: side([P({ x: 54, t: 60, h: -10, a: [-25, -35, -28, -38], l: [25, -10, 22, -12] }), P({ a: [88, 92, 86, 90] })], { accent: 'legs', period: 1.4 }),
  pullThrough: side([P({ x: 54, t: 70, h: -10, a: [-20, -30, -22, -32], l: [20, -5, 16, -8] }), P({ a: [-5, -8, -8, -10] })], { accent: 'legs', period: 2.2 }),
  backExtension: side([P({ x: 46, t: 100, h: -10, a: [40, 120, 35, 115], l: [-40, -40, -40, -40], pin: { joint: 'pelvis', at: [46, 62] } }), P({ x: 46, t: 50, a: [40, 120, 35, 115], l: [-40, -40, -40, -40], pin: { joint: 'pelvis', at: [46, 62] } })], { accent: 'body' }),
  goodHinge: side([P({ a: HANG }), P({ t: 60, a: [0, 0, 0, 0] })]),

  // ---------- glute / floor ----------
  hipThrust: side([P({ x: 50, t: -75, a: [20, 80, 15, 75], l: [75, 0, 72, -2], pin: { joint: 'neck', at: [36, 64] } }), P({ x: 50, t: -95, a: [20, 80, 15, 75], l: [40, 0, 38, -2], pin: { joint: 'neck', at: [36, 64] } })], { accent: 'legs' }),
  glueBridge: side([lyingBack({ l: KNEES_UP, pin: { joint: 'neck', at: [30, 86] } }), lyingBack({ t: -110, a: [70, 70, 70, 70], l: [110, 10, 108, 8], pin: { joint: 'neck', at: [30, 86] } })], { accent: 'legs' }),
  singleBridge: side([lyingBack({ l: [135, 30, 135, 135], pin: { joint: 'neck', at: [30, 86] } }), lyingBack({ t: -110, a: [70, 70, 70, 70], l: [110, 10, 110, 110], pin: { joint: 'neck', at: [30, 86] } })], { accent: 'legs' }),
  donkeyKick: side([quadruped({}), quadruped({ l: [0, -90, -70, 10] })], { accent: 'legs' }),
  fireHydrant: side([quadruped({}), quadruped({ l: [0, -90, -30, -60] })], { accent: 'legs' }),
  clamshell: front([P({ t: 90, a: [90, 90, 80, 80], l: [-70, -110, 70, 110] }), P({ t: 90, a: [90, 90, 80, 80], l: [-70, -110, 115, 65] })], { accent: 'legs' }),
  lateralWalk: front([P({ t: 0, a: [10, 60, 10, 60], l: [20, 10, 8, 8] }), P({ t: 0, a: [10, 60, 10, 60], l: [10, 5, 22, 12] })], { accent: 'legs', period: 1.4 }),
  cableKickback: side([P({ t: 15, a: [40, 50, 35, 45], l: [3, 2, 0, 0] }), P({ t: 25, a: [40, 50, 35, 45], l: [3, 2, -45, -45] })], { accent: 'legs' }),
  legCurl: side([lyingFront({ x: 46, pin: { joint: 'pelvis', at: [46, 70] } }), lyingFront({ x: 46, l: [-90, -190, -90, -190], pin: { joint: 'pelvis', at: [46, 70] } })], { accent: 'legs' }),
  nordic: side([P({ t: 0, a: [10, 60, 10, 60], l: [0, -90, 0, -90] }), P({ t: 70, h: -10, a: [80, 90, 75, 85], l: [70, -90, 70, -90] })], { accent: 'legs', period: 3 }),
  bridgeWalkout: side([lyingBack({ t: -110, a: [70, 70, 70, 70], l: [110, 10, 108, 8], pin: { joint: 'neck', at: [26, 86] } }), lyingBack({ t: -100, a: [80, 80, 80, 80], l: [100, 60, 98, 58], pin: { joint: 'neck', at: [26, 86] } })], { accent: 'legs' }),

  // ---------- push ----------
  pushup: side([plank(), pushBottom()], { accent: 'arms' }),
  kneePushup: side([plank({ t: 50, l: [-60, -150, -60, -150] }), pushBottom({ t: 78, l: [-80, -170, -80, -170] })], { accent: 'arms' }),
  inclinePushup: side([plank({ t: 50, l: [-50, -50, -50, -50], pin: { joint: 'handN', at: [72, 72] } }), plank({ t: 62, a: [-90, 25, -90, 25], l: [-62, -62, -62, -62], pin: { joint: 'handN', at: [72, 72] } })], { accent: 'arms' }),
  declinePushup: side([plank({ t: 100, l: [-90, -90, -90, -90], pin: { joint: 'handN', at: [72, FLOOR] } }), plank({ t: 108, a: [-110, 35, -110, 35], l: [-98, -98, -98, -98], pin: { joint: 'handN', at: [72, FLOOR] } })], { accent: 'arms' }),
  plyoPushup: side([pushBottom(), plank({ pin: { joint: 'handN', at: [68, FLOOR - 6] }, a: [10, 20, 10, 20] })], { accent: 'arms', period: 1.2 }),
  pikePushup: side([P({ x: 54, t: 130, h: -20, a: [0, 0, 0, 0], l: [-45, -45, -45, -45], pin: { joint: 'handN', at: [66, FLOOR] } }), P({ x: 54, t: 150, h: -20, a: [-70, 40, -70, 40], l: [-40, -40, -40, -40], pin: { joint: 'handN', at: [66, FLOOR] } })], { accent: 'arms' }),
  handstand: side([P({ t: 180, h: 0, a: [0, 0, 0, 0], l: [180, 180, 180, 180], pin: { joint: 'handN', at: [50, FLOOR] } }), P({ t: 178, h: 0, a: [2, 2, 2, 2], l: [182, 182, 182, 182], pin: { joint: 'handN', at: [50, FLOOR] } })], { period: 3, accent: 'arms' }),
  dip: side([P({ t: 8, a: [5, 5, 5, 5], l: [20, -60, 20, -60], pin: { joint: 'handN', at: [50, 52] } }), P({ t: 25, a: [-70, 15, -70, 15], l: [30, -50, 30, -50], pin: { joint: 'handN', at: [50, 52] } })], { accent: 'arms' }),
  benchDip: side([P({ t: -5, a: [-20, -10, -20, -10], l: [80, 10, 80, 10], pin: { joint: 'handN', at: [34, 64] } }), P({ t: 0, a: [-90, -5, -90, -5], l: [75, 30, 75, 30], pin: { joint: 'handN', at: [34, 64] } })], { accent: 'arms' }),
  benchPress: side([onBench({}), onBench({ a: [100, 175, 100, 175] })], { accent: 'arms' }),
  inclinePress: side([P({ x: 44, t: -45, a: [135, 135, 135, 135], l: [80, 0, 80, 0], pin: { joint: 'pelvis', at: [44, 66] } }), P({ x: 44, t: -45, a: [60, 150, 60, 150], l: [80, 0, 80, 0], pin: { joint: 'pelvis', at: [44, 66] } })], { accent: 'arms' }),
  fly: side([onBench({}), onBench({ a: [100, 110, 100, 110] })], { accent: 'arms' }),
  skullCrusher: side([onBench({ a: [165, 175, 165, 175] }), onBench({ a: [165, 20, 165, 20] })], { accent: 'arms' }),
  machinePress: side([seated({ t: -10, a: [10, 100, 5, 95], pin: { joint: 'pelvis', at: [40, 66] } }), seated({ t: -10, a: [80, 85, 75, 80], pin: { joint: 'pelvis', at: [40, 66] } })], { accent: 'arms' }),
  standingPress: side([P({ t: 15, a: [10, 100, 5, 95], l: [20, 0, -20, -10] }), P({ t: 15, a: [80, 85, 75, 80], l: [20, 0, -20, -10] })], { accent: 'arms' }),
  chestPass: side([P({ t: 10, a: CHEST, l: [20, 0, -20, -10] }), P({ t: 15, a: [85, 88, 80, 85], l: [20, 0, -20, -10] })], { accent: 'arms', period: 1.2 }),
  crossover: front([P({ t: 0, a: [110, 100, 110, 100], l: [8, 8, 8, 8] }), P({ t: 0, a: [30, -10, 30, -10], l: [8, 8, 8, 8] })], { accent: 'arms' }),
  pecDeck: front([seated({ t: 0, a: [90, 160, 90, 160], l: [10, 10, 10, 10], pin: { joint: 'pelvis', at: [50, 66] } }), seated({ t: 0, a: [40, 150, 40, 150], l: [10, 10, 10, 10], pin: { joint: 'pelvis', at: [50, 66] } })], { accent: 'arms' }),

  // ---------- pull ----------
  pullup: side([hang({ l: [10, -20, 10, -20] }), hang({ a: [-30, 160, -30, 160], l: [10, -20, 10, -20] })], { accent: 'arms', period: 2.4 }),
  deadHang: side([hang({ l: [3, 0, 0, -3] }), hang({ a: [178, 180, 178, 180], l: [5, 2, 2, -1] })], { period: 3 }),
  scapPull: side([hang({}), hang({ a: [170, 172, 170, 172], pin: { joint: 'handN', at: [50, BAR_Y + 2] }, t: -3 })], { accent: 'arms', period: 1.8 }),
  row: side([P({ x: 54, t: 60, h: -10, a: [0, 0, 0, 0], l: [25, -8, 22, -10] }), P({ x: 54, t: 60, h: -10, a: [-75, 10, -75, 10], l: [25, -8, 22, -10] })], { accent: 'arms' }),
  oneArmRow: side([P({ x: 50, t: 85, h: -10, a: [0, 0, 0, 0], l: [0, -90, -10, -5], pin: { joint: 'kneeN', at: [54, 66] } }), P({ x: 50, t: 85, h: -10, a: [-85, 5, 0, 0], l: [0, -90, -10, -5], pin: { joint: 'kneeN', at: [54, 66] } })], { accent: 'arms' }),
  renegadeRow: side([plank(), plank({ a: [-80, 10, 0, 0] })], { accent: 'arms' }),
  invertedRow: side([P({ t: -45, a: [135, 135, 135, 135], l: [-45, -45, -45, -45], pin: { joint: 'footN', at: [30, FLOOR] } }), P({ t: -40, a: [90, 170, 90, 170], l: [-40, -40, -40, -40], pin: { joint: 'footN', at: [30, FLOOR] } })], { accent: 'arms' }),
  seatedRow: side([seated({ t: 15, a: [85, 88, 80, 85], pin: { joint: 'pelvis', at: [40, 80] } }), seated({ t: -5, a: [-40, 80, -45, 75], pin: { joint: 'pelvis', at: [40, 80] } })], { accent: 'arms' }),
  pulldown: side([seated({ t: -10, a: [165, 170, 165, 170], pin: { joint: 'pelvis', at: [46, 66] } }), seated({ t: -15, a: [-20, 165, -25, 160], pin: { joint: 'pelvis', at: [46, 66] } })], { accent: 'arms' }),
  straightArmPulldown: side([P({ t: 25, a: [130, 135, 125, 130] }), P({ t: 25, a: [5, 8, 0, 5] })], { accent: 'arms' }),
  facePull: side([P({ t: -5, a: [90, 92, 85, 88], l: [10, 0, -10, -5] }), P({ t: -5, a: [80, 180, 75, 175], l: [10, 0, -10, -5] })], { accent: 'arms' }),
  pullApart: front([P({ a: [20, 20, 20, 20] }), P({ a: [90, 90, 90, 90] })], { accent: 'arms' }),
  superman: side([lyingFront({ pin: { joint: 'pelvis', at: [50, 89] } }), lyingFront({ t: 75, h: -10, a: [112, 112, 112, 112], l: [-105, -105, -105, -105], pin: { joint: 'pelvis', at: [50, 89] } })], { period: 2.4 }),

  // ---------- shoulders / arms ----------
  press: side([P({ a: SHOULDER }), P({ a: UP })], { accent: 'arms' }),
  arnold: side([P({ a: [20, 175, 15, 170] }), P({ a: UP })], { accent: 'arms' }),
  lateralRaise: front([P({ a: [8, 8, 8, 8] }), P({ a: [88, 92, 88, 92] })], { accent: 'arms' }),
  frontRaise: side([P({ a: [10, 10, 5, 5] }), P({ a: [90, 90, 85, 85] })], { accent: 'arms' }),
  rearFly: front([P({ t: 0, a: [10, 10, 10, 10], l: [6, 6, 6, 6] }), P({ t: 0, a: [80, 80, 80, 80], l: [6, 6, 6, 6] })], { accent: 'arms' }),
  uprightRow: side([P({ a: [5, 5, 0, 0] }), P({ a: [-40, 120, -45, 115] })], { accent: 'arms' }),
  overheadPressFront: front([P({ a: [100, 170, 100, 170] }), P({ a: [165, 175, 165, 175] })], { accent: 'arms' }),
  landmine: side([P({ t: 15, a: [15, 165, 10, 160], l: [20, 0, -20, -10] }), P({ t: 15, a: [140, 145, 10, 160], l: [20, 0, -20, -10] })], { accent: 'arms' }),
  curl: side([P({ a: [3, 5, -3, 0] }), P({ a: [10, 160, 5, 155] })], { accent: 'arms' }),
  concentrationCurl: side([seated({ t: 40, a: [0, 0, -10, 40], pin: { joint: 'pelvis', at: [44, 70] } }), seated({ t: 40, a: [0, 150, -10, 40], pin: { joint: 'pelvis', at: [44, 70] } })], { accent: 'arms' }),
  preacherCurl: side([P({ t: 10, a: [60, 80, 60, 80] }), P({ t: 10, a: [60, 175, 60, 175] })], { accent: 'arms' }),
  trxCurl: side([P({ t: -35, a: [125, 125, 125, 125], l: [-35, -35, -35, -35], pin: { joint: 'footN', at: [30, FLOOR] } }), P({ t: -25, a: [125, 230, 125, 230], l: [-25, -25, -25, -25], pin: { joint: 'footN', at: [30, FLOOR] } })], { accent: 'arms' }),
  wristCurl: side([seated({ t: 25, a: [40, 80, 35, 75], pin: { joint: 'pelvis', at: [44, 70] } }), seated({ t: 25, a: [40, 100, 35, 95], pin: { joint: 'pelvis', at: [44, 70] } })], { accent: 'arms', period: 1.4 }),
  pushdown: side([P({ t: 8, a: [5, 95, 0, 90] }), P({ t: 8, a: [5, 5, 0, 0] })], { accent: 'arms' }),
  overheadExtension: side([P({ a: [165, -15, 160, -20] }), P({ a: [165, 175, 160, 170] })], { accent: 'arms' }),
  kickback: side([P({ x: 54, t: 70, h: -10, a: [-80, 0, 0, 0], l: [20, -5, 15, -8] }), P({ x: 54, t: 70, h: -10, a: [-80, -80, 0, 0], l: [20, -5, 15, -8] })], { accent: 'arms' }),
  trxTriceps: side([P({ t: 40, a: [150, 20, 150, 20], l: [-40, -40, -40, -40], pin: { joint: 'footN', at: [34, FLOOR] } }), P({ t: 35, a: [150, 150, 150, 150], l: [-35, -35, -35, -35], pin: { joint: 'footN', at: [34, FLOOR] } })], { accent: 'arms' }),
  carry: side([P({ a: [2, 2, -2, -2], l: [20, 10, -15, -20] }), P({ a: [2, 2, -2, -2], l: [-15, -20, 20, 10] })], { period: 1.2, accent: 'body' }),

  // ---------- core ----------
  plank: side([pushBottom({ a: [0, 90, 0, 90], t: 81, l: [-81, -81, -81, -81] }), pushBottom({ a: [0, 90, 0, 90], t: 82, l: [-82, -82, -82, -82] })], { period: 3, accent: 'body' }),
  sidePlank: front([P({ t: 70, a: [0, 0, 175, 175], l: [-70, -70, 70, 70], pin: { joint: 'handN', at: [66, FLOOR] } }), P({ t: 76, a: [0, 0, 175, 175], l: [-76, -76, 76, 76], pin: { joint: 'handN', at: [66, FLOOR] } })], { period: 3, accent: 'body' }),
  shoulderTap: side([plank(), plank({ a: [0, 0, 60, 150] })], { accent: 'body', period: 1.4 }),
  mountainClimber: side([plank({ l: [20, -80, -68, -68] }), plank({ l: [-68, -68, 20, -80] })], { accent: 'legs', period: 0.8 }),
  bearCrawl: side([quadruped({ x: 44, l: [20, -80, -10, -90], pin: { joint: 'handN', at: [62, FLOOR] } }), quadruped({ x: 44, l: [-10, -90, 20, -80], pin: { joint: 'handN', at: [62, FLOOR] } })], { accent: 'body', period: 1 }),
  crunch: side([lyingBack({ a: [125, 125, 125, 125], l: KNEES_UP }), lyingBack({ t: -60, a: [118, 118, 118, 118], l: KNEES_UP, pin: { joint: 'pelvis', at: [56, FLOOR - 2] } })], { accent: 'body' }),
  situp: side([lyingBack({ a: [-90, -90, -90, -90], l: KNEES_UP }), lyingBack({ t: 5, a: [95, 95, 95, 95], l: KNEES_UP, pin: { joint: 'pelvis', at: [56, FLOOR - 2] } })], { accent: 'body' }),
  bicycle: side([lyingBack({ t: -60, a: [235, 70, 235, 70], l: [160, 70, 100, 100], pin: { joint: 'pelvis', at: [56, FLOOR - 2] } }), lyingBack({ t: -60, a: [235, 70, 235, 70], l: [100, 100, 160, 70], pin: { joint: 'pelvis', at: [56, FLOOR - 2] } })], { accent: 'body', period: 1.6 }),
  reverseCrunch: side([lyingBack({ l: [180, 90, 180, 90] }), lyingBack({ t: -120, l: [220, 130, 220, 130], pin: { joint: 'neck', at: [36, FLOOR - 2] } })], { accent: 'body' }),
  deadBug: side([lyingBack({ a: [180, 180, 180, 180], l: [180, 90, 180, 90] }), lyingBack({ a: [262, 262, 180, 180], l: [180, 90, 100, 100] })], { accent: 'body', period: 2.4 }),
  birdDog: side([quadruped({}), quadruped({ a: [0, 0, 90, 90], l: [0, -90, -90, -90] })], { accent: 'body', period: 2.4 }),
  hollowHold: side([lyingBack({ t: -70, a: [250, 250, 250, 250], l: [112, 112, 112, 112], pin: { joint: 'pelvis', at: [56, FLOOR - 2] } }), lyingBack({ t: -73, a: [253, 253, 253, 253], l: [109, 109, 109, 109], pin: { joint: 'pelvis', at: [56, FLOOR - 2] } })], { period: 3, accent: 'body' }),
  legRaise: side([lyingBack({ l: [95, 95, 95, 95] }), lyingBack({ l: [175, 175, 175, 175] })], { accent: 'body' }),
  flutterKicks: side([lyingBack({ t: -85, l: [110, 110, 98, 98] }), lyingBack({ t: -85, l: [98, 98, 110, 110] })], { accent: 'legs', period: 0.6 }),
  vUp: side([lyingBack({ a: [268, 268, 268, 268] }), lyingBack({ t: -35, a: [145, 145, 145, 145], l: [145, 145, 145, 145], pin: { joint: 'pelvis', at: [56, FLOOR - 2] } })], { accent: 'body' }),
  hangingKneeRaise: side([hang({ l: [5, 0, 5, 0] }), hang({ l: [100, -10, 100, -10] })], { accent: 'body' }),
  hangingLegRaise: side([hang({ l: [5, 5, 5, 5] }), hang({ l: [95, 95, 95, 95] })], { accent: 'body', period: 2.4 }),
  russianTwist: side([P({ t: -40, a: [60, 120, 50, 110], l: [60, -30, 60, -30] }), P({ t: -40, a: [90, 100, 30, 120], l: [60, -30, 60, -30] })], { accent: 'body', period: 1.2 }),
  slam: side([P({ a: UP, lift: 2 }), P({ t: 60, a: [40, 40, 35, 35], l: HALF })], { accent: 'body', period: 1.1 }),
  woodchop: side([P({ t: -10, a: [150, 160, 145, 155], l: [10, 0, -10, -5] }), P({ t: 35, a: [40, 30, 35, 25], l: [30, -10, -10, -5] })], { accent: 'body' }),
  pallof: side([P({ a: CHEST, l: [10, 0, -10, -5] }), P({ a: FWD, l: [10, 0, -10, -5] })], { accent: 'arms', period: 2.4 }),
  windmill: side([P({ a: [178, 180, 0, 0] }), P({ x: 56, t: 80, a: [178 + 0, 180, 0, 0], l: [10, 0, 0, 0] })], { accent: 'body', period: 3 }),
  trxPike: side([plank({ l: [-63, -63, -63, -63], pin: { joint: 'handN', at: [66, FLOOR] }, t: 70 }), P({ t: 150, a: [0, 0, 0, 0], l: [-80, -80, -80, -80], pin: { joint: 'handN', at: [66, FLOOR] } })], { accent: 'body' }),
  trxTuck: side([plank({ t: 90, l: [-90, -90, -90, -90] }), plank({ t: 90, l: [20, -70, 20, -70] })], { accent: 'body' }),

  // ---------- full body / cardio ----------
  burpee: side([P({ a: UP, lift: 6 }), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT }), plank(), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT })], { loop: 'cycle', accent: 'body', period: 2.6 }),
  sprawl: side([P({ a: HANG }), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT }), pushBottom({ a: [0, 0, 0, 0] })], { accent: 'body', period: 2 }),
  jumpingJack: front([P({ a: [8, 8, 8, 8], l: [3, 3, 3, 3] }), P({ a: [160, 170, 160, 170], l: [18, 18, 18, 18], lift: 3 })], { accent: 'body', period: 0.9 }),
  plankJack: side([plank(), plank({ pin: { joint: 'handN', at: [68, FLOOR - 3] } })], { accent: 'legs', period: 0.8 }),
  highKnees: side([P({ a: [60, 150, -30, -20], l: [90, 0, -5, -5] }), P({ a: [-30, -20, 60, 150], l: [-5, -5, 90, 0] })], { accent: 'legs', period: 0.6 }),
  buttKicks: side([P({ a: [40, 120, -30, 20], l: [-5, -150, 3, 0] }), P({ a: [-30, 20, 40, 120], l: [3, 0, -5, -150] })], { accent: 'legs', period: 0.6 }),
  run: side([P({ t: 8, a: [50, 130, -40, 30], l: [50, -10, -25, -70], lift: 2 }), P({ t: 8, a: [-40, 30, 50, 130], l: [-25, -70, 50, -10], lift: 2 })], { accent: 'legs', period: 0.8 }),
  inchworm: side([P({ x: 50, t: 100, h: -20, a: [0, 0, 0, 0], l: [0, 0, 0, 0] }), plank()], { accent: 'body', period: 3 }),
  kbClean: side([P({ x: 54, t: 60, h: -10, a: [-25, -35, 0, 0], l: [25, -10, 22, -12] }), P({ a: [20, 165, 0, 0] })], { accent: 'body', period: 1.6 }),
  kbSnatch: side([P({ x: 54, t: 60, h: -10, a: [-25, -35, 0, 0], l: [25, -10, 22, -12] }), P({ a: [175, 178, 0, 0] })], { accent: 'body', period: 1.6 }),
  getUp: side([lyingBack({ a: [180, 180, 88, 88], l: [135, 30, 90, 90] }), P({ x: 46, t: -25, a: [178, 180, -40, -40], l: [135, 30, 90, 90], pin: { joint: 'pelvis', at: [46, FLOOR - 2] } }), P({ a: [178, 180, 0, 0] })], { accent: 'body', period: 5 }),
  devilPress: side([pushBottom(), P({ x: 54, t: 60, a: [0, 0, 0, 0], l: [25, -10, 22, -12] }), P({ a: UP })], { loop: 'cycle', accent: 'body', period: 2.6 }),
  manMaker: side([plank(), plank({ a: [-80, 10, 0, 0] }), P({ t: 40, a: SHOULDER, l: SQUAT }), P({ a: UP })], { loop: 'cycle', accent: 'body', period: 4 }),
  rotationalThrow: side([P({ t: 0, a: [-40, 60, -45, 55], l: [10, 0, -10, -5] }), P({ t: 10, a: [85, 88, 80, 85], l: [15, 0, -20, -10] })], { accent: 'body', period: 1.2 }),
  rower: side([seated({ t: 25, a: [85, 88, 80, 85], l: [120, -40, 120, -40], pin: { joint: 'footN', at: [74, FLOOR - 6] } }), seated({ t: -20, a: [-30, 80, -35, 75], l: [92, 92, 92, 92], pin: { joint: 'footN', at: [74, FLOOR - 6] } })], { accent: 'body', period: 2 }),
  bike: side([seated({ t: 25, a: [70, 80, 65, 75], l: [100, 10, 50, -20], pin: { joint: 'pelvis', at: [42, 56] } }), seated({ t: 25, a: [70, 80, 65, 75], l: [50, -20, 100, 10], pin: { joint: 'pelvis', at: [42, 56] } })], { accent: 'legs', period: 0.7 }),

  // ---------- mobility ----------
  armCircles: front([P({ a: [90, 90, 90, 90] }), P({ a: [100, 110, 100, 110] }), P({ a: [90, 90, 90, 90] }), P({ a: [80, 70, 80, 70] })], { loop: 'cycle', accent: 'arms', period: 1.2 }),
  legSwing: side([P({ a: [90, 90, 5, 5], l: [70, 70, 0, 0] }), P({ a: [90, 90, 5, 5], l: [-35, -35, 0, 0] })], { accent: 'legs', period: 1.4 }),
  hipCircles: front([P({ t: -8, x: 46, a: [30, 160, 30, 160], l: [14, 14, 14, 14] }), P({ t: 8, x: 54, a: [30, 160, 30, 160], l: [14, 14, 14, 14] })], { period: 1.8 }),
  catCow: side([quadruped({ h: -30, t: 95 }), quadruped({ h: 25, t: 80 })], { period: 3 }),
  worldsGreatest: side([P({ t: 70, a: [0, 0, 0, 0], l: [85, 0, -25, -80] }), P({ t: 55, a: [0, 0, 170, 175], l: [85, 0, -25, -80] })], { accent: 'body', period: 3 }),
  hipFlexorStretch: side([P({ t: 0, a: [10, 30, 5, 25], l: [80, 0, -10, -90] }), P({ x: 54, t: -5, a: [10, 30, 5, 25], l: [95, -10, -30, -110] })], { period: 3.2 }),
  forwardFold: side([P({ x: 54, t: 110, h: -20, a: [0, 0, 0, 0], l: [8, 0, 5, 0] }), P({ x: 54, t: 118, h: -25, a: [0, 0, 0, 0], l: [8, 0, 5, 0] })], { period: 3.2 }),
  quadStretch: side([P({ a: [5, 10, -40, -60], l: [3, 2, -10, -170] }), P({ a: [5, 10, -45, -62], l: [3, 2, -14, -172] })], { period: 3 }),
  pigeon: side([P({ t: 5, a: [3, 3, 3, 3], l: [72, -85, -100, -92] }), P({ t: 82, a: [100, 100, 100, 100], l: [72, -85, -100, -92] })], { period: 3.4 }),
  figure4: side([lyingBack({ a: [150, 150, 150, 150], l: [135, 30, 150, 75] }), lyingBack({ a: [160, 160, 160, 160], l: [165, 80, 175, 95] })], { period: 3.2 }),
  childsPose: side([P({ t: 112, h: -10, a: [70, 75, 70, 75], l: [70, -90, 70, -90] }), P({ t: 118, h: -10, a: [64, 70, 64, 70], l: [72, -90, 72, -90] })], { period: 4 }),
  downDog: side([P({ x: 54, t: 135, h: -10, a: [0, 0, 0, 0], l: [-40, -40, -40, -40], pin: { joint: 'handN', at: [72, FLOOR] } }), P({ x: 54, t: 135, h: -10, a: [0, 0, 0, 0], l: [-40, -55, -40, -40], pin: { joint: 'handN', at: [72, FLOOR] } })], { period: 2.4 }),
  cobra: side([lyingFront({ a: [-40, 60, -40, 60], pin: { joint: 'pelvis', at: [46, FLOOR - 2] } }), lyingFront({ t: 35, h: -20, a: [8, 8, 8, 8], l: [-95, -95, -95, -95], pin: { joint: 'pelvis', at: [46, FLOOR - 2] } })], { period: 3.2 }),
  openBook: side([lyingBack({ a: [100, 100, 100, 100], l: [135, 30, 132, 28] }), lyingBack({ a: [100, 100, 260, 260], l: [135, 30, 132, 28] })], { accent: 'arms', period: 3 }),
  chestStretch: side([P({ a: [-80, -80, 5, 10], t: 8 }), P({ a: [-88, -88, 5, 10], t: 12 })], { period: 3 }),
  crossBody: front([P({ a: [90, 270, 8, 8] }), P({ a: [95, 275, 8, 8] })], { period: 3 }),
  tricepsStretch: side([P({ a: [170, -10, 120, 230] }), P({ a: [175, -5, 125, 235] })], { period: 3 }),
  dislocate: side([P({ a: [10, 10, 10, 10] }), P({ a: [180, 180, 180, 180] }), P({ a: [260, 260, 260, 260] })], { accent: 'arms', period: 3 }),
  ninetyNinety: front([P({ t: 0, a: [10, 10, 10, 10], l: [105, 15, -105, -165], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: 0, a: [10, 10, 10, 10], l: [105, 165, -105, -15], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { period: 3 }),
  calfStretch: side([P({ t: 20, a: [80, 85, 75, 80], l: [30, 0, -25, -25] }), P({ t: 24, a: [80, 85, 75, 80], l: [34, -6, -25, -25] })], { period: 3 }),
  butterfly: front([P({ t: 0, a: [15, -15, 15, -15], l: [115, -60, 115, -60], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: 0, a: [15, -15, 15, -15], l: [100, -75, 100, -75], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { period: 3 }),
  scapPushup: side([plank(), plank({ t: 66, l: [-66, -66, -66, -66] })], { accent: 'arms', period: 1.6 }),
  superYRaise: side([lyingFront({ pin: { joint: 'pelvis', at: [50, 89] } }), lyingFront({ t: 85, a: [118, 118, 118, 118], pin: { joint: 'pelvis', at: [50, 89] } })], { accent: 'arms', period: 2 }),

  // ---------- reels (seed v26) ----------
  squatFloorTouch: side([P({ a: HANG }), P({ t: 62, h: -20, a: [8, 4, -50, -35], l: [100, -34, 96, -38] }), P({ a: HANG }), P({ t: 62, h: -20, a: [-50, -35, 8, 4], l: [100, -34, 96, -38] })], { accent: 'legs', loop: 'cycle', period: 2.8 }),
  kneeDrivePushup: side([plank(), pushBottom(), plank(), plank({ t: 62, a: [0, 0, 20, 110], l: [40, -30, -64, -64] })], { accent: 'body', loop: 'cycle', period: 2.6 }),
  highKneesRdl: side([P({ a: [-30, -20, 60, 150], l: [-3, -3, 90, 0] }), P({ a: [60, 150, -30, -20], l: [90, 0, -3, -3], lift: 2 }), P({ a: [-30, -20, 60, 150], l: [-3, -3, 90, 0] }), P({ t: 85, h: -10, a: [0, 0, 0, 0], l: [10, 2, -85, -85] })], { accent: 'legs', loop: 'cycle', period: 2.6, weights: [0.5, 0.5, 1, 1.4] }),
  kneelTuckJump: side([P({ a: HANG, l: [0, -90, 0, -90] }), P({ t: 25, a: [-50, -40, -55, -45], l: [30, -90, 30, -90] }), P({ t: 32, a: [60, 100, 55, 95], l: SQUAT }), P({ t: -5, a: [60, 120, 55, 115], l: [120, -10, 115, -15], lift: 22 }), P({ t: 30, a: [30, 60, 25, 55], l: SQUAT })], { accent: 'legs', loop: 'cycle', period: 3 }),
  kneel180Tuck: side([P({ a: [40, 60, 35, 55], l: [0, -90, 0, -90] }), P({ a: [10, 60, -10, 40], l: [5, -10, -5, -10], lift: 8 }), P({ t: -32, a: [-60, -100, -55, -95], l: [-88, 28, -84, 32] }), P({ t: 5, a: [-60, -120, -55, -115], l: [-120, 10, -115, 15], lift: 22 }), P({ t: -30, a: [-30, -60, -25, -55], l: [-88, 28, -84, 32] })], { accent: 'legs', loop: 'cycle', period: 3 }),
  stepInOut: front([P({ a: [25, 60, 25, 60], l: [4, 4, 4, 4], lift: 9 }), P({ a: [35, 70, 35, 70], l: [34, 20, 34, 20] })], { accent: 'legs', period: 0.9 }),
  frontFootLift: side([P({ t: 10, a: [40, 120, 35, 115], l: [85, 0, -15, -80] }), P({ t: 0, a: [20, 90, -20, 40], l: [98, 30, -8, -75], pin: { joint: 'footF', at: [33, FLOOR - 1] } })], { accent: 'legs', period: 1.2 }),
  hipTwistJump: front([P({ t: 0, a: [40, 120, 40, 120], l: [38, -14, 38, -14] }), P({ t: -6, a: [70, 100, 20, 40], l: [22, -12, -14, 26], lift: 7 }), P({ t: 0, a: [40, 120, 40, 120], l: [38, -14, 38, -14] }), P({ a: [12, 12, 12, 12], l: [5, 3, 5, 3], lift: 14 }), P({ t: 0, a: [40, 120, 40, 120], l: [38, -14, 38, -14] }), P({ t: 6, a: [20, 40, 70, 100], l: [-14, 26, 22, -12], lift: 7 })], { accent: 'legs', loop: 'cycle', period: 3.6 }),
  pushupBurpee: side([P({ a: UP, lift: 6 }), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT }), plank(), pushBottom(), plank(), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT })], { loop: 'cycle', accent: 'body', period: 3.4 }),
  tuckBurpee: side([P({ t: -5, a: [60, 120, 55, 115], l: [120, -10, 115, -15], lift: 22 }), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT }), plank(), P({ t: 45, a: [60, 60, 55, 55], l: SQUAT }), P({ t: 25, a: [-30, -20, -35, -25], l: HALF })], { loop: 'cycle', accent: 'body', period: 3 }),

  // ---------- reels, second set ----------
  seatedBoxJump: side([P({ x: 34, t: 22, a: [-35, -25, -40, -30], l: [88, 4, 85, 0] }), P({ x: 46, t: 8, a: UP, l: [70, -25, 65, -30], lift: 26 }), P({ x: 58, t: 32, a: FWD, l: SQUAT, lift: 16 }), P({ x: 60, a: HANG, lift: 16 })], { accent: 'legs', loop: 'cycle', period: 2.8, weights: [1.3, 0.7, 1, 1] }),
  stepUpJump: side([P({ x: 42, t: 18, a: [-40, -20, -30, -10], l: [78, -14, 4, -14] }), P({ x: 52, t: 0, a: [-25, 20, 70, 130], l: [4, -2, 92, 0], lift: 26 })], { accent: 'legs', period: 1.3 }),
  straightLegBound: side([P({ t: -3, a: [-30, 20, 45, 100], l: [48, 42, -8, -12], lift: 2 }), P({ t: 0, a: [5, 50, 5, 50], l: [6, 2, -6, -10] }), P({ t: -3, a: [45, 100, -30, 20], l: [-8, -12, 48, 42], lift: 2 }), P({ t: 0, a: [5, 50, 5, 50], l: [-6, -10, 6, 2] })], { accent: 'legs', loop: 'cycle', period: 1.2 }),
  bulgarianJump: side([P({ t: 18, a: [-35, -20, -40, -25], l: [85, 0, -5, -95] }), P({ t: 4, a: [50, 95, 45, 90], l: [12, -6, -35, -95], lift: 9 })], { accent: 'legs', period: 1.4 }),
  singleLegDrop: side([P({ x: 34, a: HANG, l: [3, 0, -3, -4], lift: 14 }), P({ x: 42, t: 4, a: [40, 70, -20, 20], l: [22, 8, -8, -30], lift: 13 }), P({ x: 58, t: 22, a: [50, 85, 30, 70], l: [58, -22, 2, -75] }), P({ x: 58, t: 21, a: [48, 83, 28, 68], l: [56, -21, 1, -74] })], { accent: 'legs', loop: 'cycle', period: 3, weights: [1, 0.6, 1.6, 0.4] }),
  kneelSquatJump: side([P({ a: HANG, l: [0, -90, 0, -90] }), P({ t: 25, a: [-50, -40, -55, -45], l: [30, -90, 30, -90] }), P({ t: 32, a: [60, 100, 55, 95], l: SQUAT }), P({ a: HANG })], { accent: 'legs', loop: 'cycle', period: 3 }),
  snapDown: side([P({ a: UP, lift: 3 }), P({ t: 34, a: [-40, -30, -45, -35], l: [62, -22, 58, -26] }), P({ t: 33, a: [-40, -30, -45, -35], l: [60, -21, 56, -25] }), P({ a: UP, lift: 3 })], { accent: 'legs', loop: 'cycle', period: 2.6, weights: [0.4, 1.4, 1, 0.6] }),
  doubleTapSquat: front([P({ t: 0, a: [40, 120, 40, 120], l: [46, -10, 46, -10] }), P({ a: [30, 110, 30, 110], l: [3, 3, 3, 3], lift: 4 }), P({ a: [30, 110, 30, 110], l: [6, 0, 6, 0] }), P({ a: [30, 110, 30, 110], l: [3, 3, 3, 3], lift: 4 })], { accent: 'legs', loop: 'cycle', period: 1.6, weights: [1.4, 0.6, 0.5, 0.6] }),
  singleLegSideHop: front([P({ x: 42, a: [40, 60, 40, 60], l: [2, 2, 14, -30] }), P({ x: 50, a: [45, 65, 45, 65], l: [2, 2, 14, -30], lift: 5 }), P({ x: 58, a: [40, 60, 40, 60], l: [2, 2, 14, -30] }), P({ x: 50, a: [45, 65, 45, 65], l: [2, 2, 14, -30], lift: 5 })], { accent: 'legs', loop: 'cycle', period: 1 }),
  heisman: front([P({ x: 38, a: [25, 100, 25, 100], l: [48, -30, 3, 3] }), P({ x: 46, a: [20, 80, 20, 80], l: [22, 16, 22, 16] }), P({ x: 62, a: [25, 100, 25, 100], l: [3, 3, 48, -30] }), P({ x: 54, a: [20, 80, 20, 80], l: [22, 16, 22, 16] })], { accent: 'legs', loop: 'cycle', period: 2, weights: [1.4, 0.6, 1.4, 0.6] }),
  crissCross: front([P({ a: [25, 60, 25, 60], l: [28, 22, 28, 22] }), P({ a: [20, 70, 20, 70], l: [-12, -14, -12, -14], lift: 2 })], { accent: 'legs', period: 0.9 }),
  hopStick: side([P({ x: 34, t: 28, a: [-45, -35, -50, -40], l: HALF }), P({ x: 46, t: 8, a: [70, 100, 60, 90], l: [40, -10, -10, -50], lift: 13 }), P({ x: 62, t: 24, a: [55, 90, 30, 70], l: [58, -22, 0, -78] }), P({ x: 62, t: 23, a: [53, 88, 28, 68], l: [56, -21, -1, -77] })], { accent: 'legs', loop: 'cycle', period: 2.6, weights: [1, 0.6, 1.6, 0.4] }),
  lateralDropBound: front([P({ x: 26, a: [12, 20, 12, 20], l: [4, 3, 4, 3], lift: 13 }), P({ x: 42, t: 8, a: [30, 60, 50, 60], l: [24, -14, 20, -20] }), P({ x: 58, t: 4, a: [70, 80, 70, 80], l: [28, 16, 22, 10], lift: 12 }), P({ x: 74, t: 10, a: [30, 60, 50, 60], l: [20, -14, 34, -30] })], { accent: 'legs', loop: 'cycle', period: 2.6, weights: [1, 0.7, 0.7, 1.6] }),
  lateralHop: front([P({ x: 36, a: [30, 100, 30, 100], l: [20, -14, 20, -14] }), P({ x: 50, a: [55, 110, 55, 110], l: [26, -26, 26, -26], lift: 16 }), P({ x: 64, a: [30, 100, 30, 100], l: [20, -14, 20, -14] }), P({ x: 50, a: [55, 110, 55, 110], l: [26, -26, 26, -26], lift: 16 })], { accent: 'legs', loop: 'cycle', period: 1.8 }),
  rdlHop: side([P({ t: 85, h: -10, a: [0, 0, 0, 0], l: [10, 2, -85, -85] }), P({ t: 0, a: [60, 140, -30, 20], l: [2, -2, 90, 0], lift: 9 })], { accent: 'legs', period: 1.8 }),
  plankSki: side([plank(), plank({ t: 78, l: [40, -48, 34, -54] })], { accent: 'body', period: 1.2 }),
  bandInOut: front([P({ a: [25, 90, 25, 90], l: [10, 2, 10, 2] }), P({ a: [25, 90, 25, 90], l: [30, 18, 10, 2] }), P({ a: [25, 90, 25, 90], l: [30, 18, 30, 18] }), P({ a: [25, 90, 25, 90], l: [10, 2, 30, 18] })], { accent: 'legs', loop: 'cycle', period: 1.4 }),
  bandTaps: front([P({ a: [30, 130, 30, 130], l: [10, 4, 8, 0] }), P({ x: 47, a: [30, 130, 30, 130], l: [42, 36, 8, -2] })], { accent: 'legs', period: 1.6 }),
  squatSideKick: front([P({ a: [40, 130, 40, 130], l: [42, -12, 42, -12] }), P({ a: [30, 130, 30, 130], l: [12, 8, 12, 8] }), P({ x: 46, t: -6, a: [35, 130, 35, 130], l: [58, 56, 6, 4] }), P({ a: [30, 130, 30, 130], l: [12, 8, 12, 8] })], { accent: 'legs', loop: 'cycle', period: 2.6, weights: [1.2, 0.6, 1.2, 0.6] }),
  bandHipOpener: front([P({ a: [35, -35, 35, -35], l: [4, 3, 4, 3] }), P({ a: [35, -35, 35, -35], l: [28, -18, 4, 3] }), P({ a: [35, -35, 35, -35], l: [82, 6, 4, 3] }), P({ a: [35, -35, 35, -35], l: [28, -18, 4, 3] })], { accent: 'legs', loop: 'cycle', period: 2.8 }),
  // ---------- hip mobility videos (seed v28) ----------
  singleLegOpener: front([P({ a: [30, 5, 30, 5], l: [145, 5, 78, 82], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: 4, a: [30, 5, 30, 5], l: [195, 75, 78, 82], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ a: [30, 5, 30, 5], l: [145, 5, 78, 82], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: -4, a: [30, 5, 30, 5], l: [98, -80, 78, 82], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { accent: 'legs', loop: 'cycle', period: 3.6 }),
  ninetyFrontLift: front([P({ a: [10, 10, 10, 10], l: [100, 92, 100, -88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ a: [10, 10, 10, 10], l: [100, 92, 98, -125], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { accent: 'legs', period: 2.6 }),
  ninetyBackLift: front([P({ a: [10, 10, 10, 10], l: [92, 80, 100, -88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ a: [10, 10, 10, 10], l: [92, 128, 100, -88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { accent: 'legs', period: 2.6 }),
  hipHurdle: front([P({ a: [10, 10, 10, 10], l: [92, 82, 100, -88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: -6, a: [15, 10, 20, 10], l: [128, 100, 100, -88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: -3, a: [15, 10, 20, 10], l: [140, 15, 100, -88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { accent: 'legs', period: 3 }),
  halfKneelRotate: front([P({ a: [35, -35, 35, -35], l: [88, 0, 4, 178] }), P({ x: 47, t: -3, a: [35, -35, 35, -35], l: [50, 40, 10, 178] })], { accent: 'legs', period: 2.6 }),
  frogFootLift: front([P({ t: 0, h: 0, a: [20, 5, 20, 5], l: [95, 60, 95, 60], pin: { joint: 'pelvis', at: [50, 84] } }), P({ t: 0, a: [20, 5, 20, 5], l: [95, 125, 95, 60], pin: { joint: 'pelvis', at: [50, 84] } }), P({ t: 0, a: [20, 5, 20, 5], l: [95, 60, 95, 60], pin: { joint: 'pelvis', at: [50, 84] } }), P({ t: 0, a: [20, 5, 20, 5], l: [95, 60, 95, 125], pin: { joint: 'pelvis', at: [50, 84] } })], { accent: 'legs', loop: 'cycle', period: 3.2 }),
  sideLegLift: side([quadruped({ l: [-32, -32, 0, -90] }), quadruped({ l: [-86, -86, 0, -90] })], { accent: 'legs', period: 2 }),
  kneelSitBack: side([P({ a: [40, 60, 35, 55], l: [35, 35, 0, -90] }), P({ x: 42, t: 55, h: -15, a: [95, 95, 90, 90], l: [62, 62, 60, -90] })], { accent: 'legs', period: 2.8 }),
  halfKneelSide: front([P({ x: 44, a: [35, -35, 35, -35], l: [88, 4, 4, 178] }), P({ x: 56, a: [35, -35, 35, -35], l: [100, -22, 40, 178] })], { accent: 'legs', period: 2.8 }),
  squatFold: side([P({ t: 24, a: [48, 25, 44, 21], l: [118, -28, 114, -32] }), P({ x: 46, t: 132, h: 10, a: [-18, 34, -22, 30], l: [6, -2, 2, -6] })], { accent: 'legs', period: 3 }),
  squatKneeDrop: front([P({ a: [40, 130, 40, 130], l: [96, -8, 96, -8] }), P({ x: 48, t: -3, a: [40, 130, 40, 130], l: [40, 60, 96, -8] }), P({ a: [40, 130, 40, 130], l: [96, -8, 96, -8] }), P({ x: 52, t: 3, a: [40, 130, 40, 130], l: [96, -8, 40, 60] })], { accent: 'legs', loop: 'cycle', period: 3.4 }),
  squatReach: front([P({ a: [15, -5, 15, -5], l: [96, -8, 96, -8] }), P({ t: -8, a: [165, 172, 12, -8], l: [96, -8, 96, -8] }), P({ a: [15, -5, 15, -5], l: [96, -8, 96, -8] }), P({ t: 8, a: [12, -8, 165, 172], l: [96, -8, 96, -8] })], { accent: 'arms', loop: 'cycle', period: 3.6 }),
  squatShift: front([P({ x: 42, t: -5, a: [40, -130, 40, -130], l: [92, 20, 98, -32] }), P({ x: 58, t: 5, a: [40, -130, 40, -130], l: [98, -32, 92, 20] })], { accent: 'legs', period: 2.4 }),
  kneelSquatRock: side([P({ x: 46, t: 30, a: [85, 90, 80, 85], l: [68, -90, 64, -92] }), P({ x: 40, t: 40, h: -10, a: [90, 92, 85, 88], l: [112, -34, 108, -38] })], { accent: 'legs', period: 2.6 }),
  seatedLegOver: front([P({ a: [30, 5, 30, 5], l: [55, 60, 62, 66], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ a: [30, 5, 30, 5], l: [100, 104, 62, 66], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ a: [30, 5, 30, 5], l: [80, 84, 62, 66], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { accent: 'legs', period: 2.4 }),
  halfKneelOver: front([P({ a: [35, -35, 35, -35], l: [72, -12, 4, 178] }), P({ a: [35, -35, 35, -35], l: [118, 4, 4, 178] }), P({ a: [35, -35, 35, -35], l: [90, 24, 4, 178] })], { accent: 'legs', period: 2.6 }),
  halfKneelCars: front([P({ a: [35, -35, 90, 95], l: [80, -8, 4, 178] }), P({ a: [35, -35, 90, 95], l: [122, 10, 4, 178] }), P({ a: [35, -35, 90, 95], l: [88, 82, 4, 178] })], { accent: 'legs', period: 3.4 }),
  quadRockBack: side([quadruped({ l: [-25, 60, 0, -90] }), P({ x: 32, t: 74, a: [55, 58, 55, 58], l: [40, 95, 48, -90] })], { accent: 'legs', period: 2.8 }),
  fig4Reverse: side([P({ x: 46, t: -22, a: [-22, -20, -26, -24], l: [125, 40, 135, 10] }), P({ x: 50, t: -86, h: 25, a: [0, 0, -4, -4], l: [105, 60, 92, 0] })], { accent: 'legs', period: 2.4 }),
  hipAirplaneHold: side([P({ x: 46, t: 60, h: -10, a: [30, 45, 26, 41], l: [-82, -82, 6, 0] }), P({ x: 46, t: 60, h: -10, a: [30, 45, 26, 41], l: [-70, -100, 6, 0] })], { accent: 'legs', period: 3 }),
  hipHike: front([P({ x: 50, t: 5, a: [35, -35, 35, -35], l: [2, 2, -4, -4], pin: { joint: 'footF', at: [46, 82] } }), P({ x: 50, t: -5, a: [35, -35, 35, -35], l: [4, -6, 5, 5], pin: { joint: 'footF', at: [46, 82] } })], { accent: 'legs', period: 1.8 }),
  sideLyingLift: front([P({ t: 84, a: [-60, -100, 100, 100], l: [-84, -84, 92, 92] }), P({ t: 84, a: [-60, -100, 100, 100], l: [-84, -84, 132, 132] })], { accent: 'legs', period: 2 }),
  hamSweep: side([P({ x: 48, t: 5, a: HANG, l: [28, 28, -4, -6] }), P({ x: 42, t: 82, h: -10, a: [15, 20, 5, 10], l: [62, 62, 40, -28] })], { accent: 'legs', period: 2.4 }),
  bearDog: side([P({ x: 42, t: 88, a: [0, 0, 0, 0], l: [15, -65, 15, -65], pin: { joint: 'handN', at: [66, FLOOR] } }), P({ x: 46, t: 135, h: -10, a: [45, 45, 45, 45], l: [-38, -38, -38, -38], pin: { joint: 'handN', at: [66, FLOOR] } })], { accent: 'body', period: 2.6 }),
  benchHipRotate: front([P({ a: [35, -35, 35, -35], l: [52, 0, 2, 2] }), P({ a: [35, -35, 35, -35], l: [80, -16, 2, 2] })], { accent: 'legs', period: 2.4 }),
  fig4Stand: side([P({ x: 42, t: 35, a: [70, 85, 65, 80], l: [90, 60, 88, -8] }), P({ x: 52, t: 8, a: [60, 85, 55, 80], l: [55, -45, 4, -2] })], { accent: 'legs', period: 2.8 }),
  elevatedSideLunge: front([P({ x: 42, a: [25, 60, 25, 60], l: [62, 62, 4, 2], pin: { joint: 'footF', at: [38, FLOOR] } }), P({ x: 34, t: 8, a: [40, 110, 40, 110], l: [80, 80, 52, -40], pin: { joint: 'footF', at: [38, FLOOR] } })], { accent: 'legs', period: 2.6 }),
  elevatedPigeonDrive: side([P({ x: 46, t: 12, a: [35, 40, 30, 35], l: [88, 75, -20, -75] }), P({ x: 50, t: 4, a: [30, 40, 25, 35], l: [72, 78, -32, -36] })], { accent: 'legs', period: 2.4 }),
  ballFootFlare: front([P({ a: [30, 0, 30, 0], l: [12, 2, 12, 2], pin: { joint: 'pelvis', at: [50, 56] } }), P({ a: [30, 0, 30, 0], l: [12, 42, 12, 42], pin: { joint: 'pelvis', at: [50, 56] } })], { accent: 'legs', period: 1.8 }),
  bridgeMarch: side([lyingBack({ t: -110, a: [70, 70, 70, 70], l: [110, 10, 108, 8], pin: { joint: 'neck', at: [30, 86] } }), lyingBack({ t: -110, a: [70, 70, 70, 70], l: [175, 70, 108, 8], pin: { joint: 'neck', at: [30, 86] } }), lyingBack({ t: -110, a: [70, 70, 70, 70], l: [110, 10, 108, 8], pin: { joint: 'neck', at: [30, 86] } }), lyingBack({ t: -110, a: [70, 70, 70, 70], l: [110, 10, 175, 70], pin: { joint: 'neck', at: [30, 86] } })], { accent: 'legs', loop: 'cycle', period: 2.4 }),
  bandDropSquat: front([P({ a: [160, 170, 160, 170], l: [5, 2, 5, 2] }), P({ a: [30, 110, 30, 110], l: [56, -8, 56, -8] })], { accent: 'legs', period: 1.6 }),
  kneelBlock: front([P({ a: [30, 110, 30, 110], l: [6, 178, 6, 178] }), P({ x: 46, a: [60, 55, 60, 55], l: [74, 74, 52, 178] }), P({ a: [30, 110, 30, 110], l: [6, 178, 6, 178] }), P({ x: 54, a: [60, 55, 60, 55], l: [52, 178, 74, 74] })], { accent: 'legs', loop: 'cycle', period: 3 }),
  kBlock: front([P({ a: [40, 80, 40, 80], l: [42, -10, 42, -10] }), P({ x: 48, a: [55, 50, 55, 50], l: [10, 98, 86, -4] }), P({ a: [40, 80, 40, 80], l: [42, -10, 42, -10] }), P({ x: 52, a: [55, 50, 55, 50], l: [86, -4, 10, 98] })], { accent: 'legs', loop: 'cycle', period: 2.6 }),
  hurdleSitSwitch: front([P({ t: -22, a: [40, 60, 70, 75], l: [98, -80, 88, 88], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: 0, a: [30, 10, 30, 10], l: [140, 10, 140, 10], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } }), P({ t: 22, a: [70, 75, 40, 60], l: [88, 88, 98, -80], pin: { joint: 'pelvis', at: [50, FLOOR - 3] } })], { accent: 'legs', period: 3.4 }),

  ...MOVE_CLIPS,
  ...GAIT_CLIPS,
};
