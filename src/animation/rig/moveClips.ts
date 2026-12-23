/**
 * Clips for moves that used to borrow a different movement (D143): neck and wrist work, foam rolling,
 * arm balances, crab positions, wall and chair moves, and moves best seen from above.
 * Hands and feet that stay on the floor are placed with `plant`, so they don't slide.
 * Original work for this app (licence: original).
 */
import { FLOOR, plant, type Clip, type Pose, type Pt, type Skeleton, type Target } from './rig';

type Targets = Parameters<typeof plant>[1];
const BASE: Pose = { x: 50, t: 2, h: 0, a: [5, 10, -5, 2], l: [3, 2, -3, -2] };
const P = (o: Partial<Pose>): Pose => ({ ...BASE, ...o });
const side = (frames: Pose[], o: Partial<Clip> = {}): Clip => ({ view: 'side', frames, ...o });
const front = (frames: Pose[], o: Partial<Clip> = {}): Clip => ({ view: 'front', frames, ...o });
/** Seen from above, lying on a mat. */
const top = (frames: Pose[], o: Partial<Clip> = {}): Clip => front(frames, { mat: true, ...o });

/** Ankles and hands on the floor sit half a line width above it. */
const G = FLOOR - 1;
/** Side view pose with the pelvis at a fixed point and hands / feet planted. */
const at = (pelvis: Pt, o: Partial<Pose>, to: Targets = {}): Pose => plant(P({ ...o, pin: { joint: 'pelvis', at: pelvis } }), to);
const hands = (t: Target): Targets => ({ handN: t, handF: t });
const feet = (t: Target): Targets => ({ footN: t, footF: t });
/** Kneeling with both knees at kneeX and the tops of the feet on the floor. */
const kneel = (pelvisX: number, kneeX: number, o: Partial<Pose>, to: Targets = {}): Pose => {
  const dx = kneeX - pelvisX;
  const thigh = (Math.asin(dx / 17) * 180) / Math.PI;
  return at([pelvisX, G - Math.sqrt(17 * 17 - dx * dx)], { l: [thigh, -90, thigh, -90], toe: [-90, -90], ...o }, to);
};
const toHead = (dx = 5, dy = 0) => (s: Skeleton): Pt => [s.head[0] + dx, s.head[1] + dy];
const pinned = (x: number, y: number) => ({ pin: { joint: 'pelvis' as const, at: [x, y] as Pt } });

const GUARD: Pose['a'] = [35, 150, 30, 145];
const HIPS: Pose['a'] = [-45, 50, -48, 47]; // hands on the hips
const BENT: Pose['l'] = [130, 20, 128, 18]; // knees up, feet on the floor
const plankAt = (o: Partial<Pose> = {}): Pose => P({ t: 68, a: [0, 0, 0, 0], l: [-68, -68, -68, -68], pin: { joint: 'handN', at: [68, FLOOR] }, ...o });

export const MOVE_CLIPS: Record<string, Clip> = {
  // ---------- neck, wrists, ankles ----------
  neckTilt: front([P({ t: 0, a: [8, 6, 8, 6], l: [4, 2, 4, 2] }), P({ t: 0, h: 32, a: [8, 6, 8, 6], l: [4, 2, 4, 2] }), P({ t: 0, a: [8, 6, 8, 6], l: [4, 2, 4, 2] }), P({ t: 0, h: -32, a: [8, 6, 8, 6], l: [4, 2, 4, 2] })], { loop: 'cycle', period: 5 }),
  wristCircle: side([P({ a: [80, 88, 74, 82], hand: [40, 34] }), P({ a: [80, 90, 74, 84], hand: [90, 84] }), P({ a: [80, 88, 74, 82], hand: [140, 134] }), P({ a: [80, 86, 74, 80], hand: [90, 84] })], { loop: 'cycle', accent: 'arms', period: 2 }),
  wristStretch: side([P({ a: [86, 90, 40, 100], hand: [90, 100], ...pinned(50, 58) }), plant(P({ a: [86, 90, 40, 100], hand: [5, 80], ...pinned(50, 58) }), { handF: (s) => [s.handN[0] - 1, s.handN[1] + 4] })], { accent: 'arms', period: 3.4 }),
  ankleCircle: side([
    at([50, 57], { a: HIPS, l: [38, 6, 0, 0], toe: [-45, 0] }, { handF: [76, 46] }), at([50, 57], { a: HIPS, l: [38, 14, 0, 0], toe: [-10, 0] }, { handF: [76, 46] }),
    at([50, 57], { a: HIPS, l: [38, 10, 0, 0], toe: [30, 0] }, { handF: [76, 46] }), at([50, 57], { a: HIPS, l: [38, 2, 0, 0], toe: [-10, 0] }, { handF: [76, 46] }),
  ], { loop: 'cycle', accent: 'legs', period: 2.4 }),
  kneelWristRock: side([kneel(40, 40, { t: 72, h: 5, a: [0, 0, 0, 0], hand: [-90, -90] }, hands([62, G])), kneel(32, 40, { t: 68, h: 5, a: [20, 20, 20, 20], hand: [-90, -90] }, hands([62, G]))], { accent: 'arms', period: 3 }),
  seatedWristLean: side([at([46, 89], { t: -22, a: [-20, -20, -20, -20], l: BENT, hand: [90, 90] }, { ...hands([28, G]), ...feet([74, G]) }), at([53, 89], { t: -36, a: [-20, -20, -20, -20], l: BENT, hand: [90, 90] }, { ...hands([28, G]), ...feet([74, G]) })], { accent: 'arms', period: 3 }),

  // ---------- standing ----------
  shadowBox: side([
    P({ t: 6, a: GUARD, l: [22, 4, -20, -28] }), P({ x: 52, t: 10, a: [88, 91, 30, 145], l: [26, 4, -20, -30] }), P({ t: 6, a: GUARD, l: [22, 4, -20, -28] }), P({ x: 53, t: 14, a: [35, 150, 90, 92], l: [28, 4, -18, -38] }),
  ], { loop: 'cycle', accent: 'arms', period: 1.6 }),
  lungeArmCircle: side([
    ...[5, 170, 290, 410, 530, 650, 725].map((arm, i) => (i === 0 || i === 6
      ? at([46, 57], { a: [arm, arm, arm - 8, arm - 8] }, { footN: [48, G], footF: [45, G] })
      : at([46, 70], { t: 2, a: [arm, arm, arm - 8, arm - 8], l: [80, 0, -15, -70], toe: [0, -45] }, { footN: [62, G], footF: [22, G - 4] }))),
  ], { loop: 'cycle', weights: [0, 1.2, 0.8, 0.8, 0.8, 0.8, 1.2], accent: 'arms', period: 4.4 }),
  balanceHold: side([P({ a: HIPS, l: [2, 1, -2, -1] }), P({ a: HIPS, l: [35, -45, 0, 0] }), P({ t: 3, a: HIPS, l: [37, -43, 1, 0] })], { weights: [1, 1, 2], accent: 'legs', period: 4 }),
  sideCrunchStand: front([P({ t: 0, a: [110, 240, 110, 240], l: [5, 3, 5, 3] }), P({ x: 48, t: 20, a: [78, 212, 120, 250], l: [112, 0, 2, 2] })], { accent: 'body', period: 1.8 }),
  tSpineTurn: front([
    P({ t: 0, a: [25, -120, 25, -120], l: [6, 4, 6, 4] }), P({ t: 0, h: 6, sw: 0.45, a: [70, 160, -45, 20 - 180], l: [6, 4, 6, 4] }), P({ t: 0, a: [25, -120, 25, -120], l: [6, 4, 6, 4] }), P({ t: 0, h: -6, sw: 0.45, a: [-45, -160, 70, 160], l: [6, 4, 6, 4] }),
  ], { loop: 'cycle', accent: 'arms', period: 3.4 }),
  shrug: front([P({ t: 0, a: [6, 4, 6, 4], l: [4, 2, 4, 2] }), P({ t: 0, shrug: 4.5, a: [6, 4, 6, 4], l: [4, 2, 4, 2] })], { accent: 'arms', period: 2 }),
  cubanPress: front([P({ t: 0, a: [8, 8, 8, 8] }), P({ t: 0, a: [90, 5, 90, 5] }), P({ t: 0, a: [90, 178, 90, 178] }), P({ t: 0, a: [165, 178, 165, 178] })], { accent: 'arms', period: 3.6 }),
  towelCurl: side([P({ a: [3, 40, -3, 34], l: [2, 1, -2, -1] }), P({ a: [3, 92, -3, 86], l: [2, 1, -2, -1] }), P({ t: -2, a: [3, 95, -3, 89], l: [2, 1, -2, -1] })], { weights: [1, 1, 2], accent: 'arms', period: 3.4 }),
  skiErg: side([P({ x: 46, t: 4, a: [140, 160, 136, 156] }), P({ x: 44, t: 55, h: -10, a: [-15, -50, -18, -54], l: [48, -22, 45, -24] })], { accent: 'body', period: 1.6 }),
  crunchStanding: side([at([46, 57.5], { t: 0, a: [120, 220, 116, 216], l: [15, -10, 12, -12] }, { ...hands(toHead()), ...feet([47, G]) }), at([42, 60], { t: 50, h: 18, a: [120, 220, 116, 216], l: [30, -20, 28, -22] }, { ...hands(toHead(5, 2)), ...feet([47, G]) })], { accent: 'body', period: 2 }),
  crunchKneeling: side([kneel(38, 38, { t: 4, a: [120, 220, 116, 216] }, hands(toHead(6))), kneel(33, 38, { t: 72, h: 18, a: [120, 220, 116, 216] }, hands(toHead(6, 2)))], { accent: 'body', period: 2.2 }),
  figure8: front([
    P({ t: 0, fs: [0.75, 1, 1, 1, 1], a: [30, 15, 25, -20], l: [48, -14, 48, -14], hold: 0 }), P({ t: 0, fs: [0.75, 1, 1, 1, 1], a: [5, -28, 5, -28], l: [48, -14, 48, -14], hold: 0.5 }),
    P({ t: 0, fs: [0.75, 1, 1, 1, 1], a: [25, -20, 30, 15], l: [48, -14, 48, -14], hold: 1 }), P({ t: 0, fs: [0.75, 1, 1, 1, 1], a: [5, -28, 5, -28], l: [48, -14, 48, -14], hold: 0.5 }),
  ], { loop: 'cycle', accent: 'arms', period: 2.4 }),
  standingFigure4: side([
    at([50, 57], { a: [70, 85, 65, 80], l: [75, -41, 0, 0], fs: [1, 0.8, 0.85, 1, 1] }, { footF: [50, G] }), at([42, 69], { t: 38, a: [80, 88, 76, 84], l: [95, 25, 85, -20], fs: [1, 0.85, 0.35, 1, 1] }, { footF: [50, G] }),
  ], { accent: 'legs', period: 3.2 }),
  standingSplit: side([at([42, 57], { t: 140, h: 5, a: [0, 0, 0, 0], l: [-3, -3, 0, 0] }, hands([62, G])), at([44, 57], { t: 152, h: 5, a: [0, 0, 0, 0], l: [-140, -140, 0, 0], toe: [-60, 0] }, hands([62, G]))], { accent: 'legs', period: 3.4 }),
  halfMoon: front([P({ t: 84, a: [2, 2, -30, 60], l: [0, 0, 30, 30], ...pinned(45, 57) }), P({ t: 94, a: [0, 0, 180, 180], l: [0, 0, 88, 88], ...pinned(46, 57) })], { accent: 'legs', period: 3.4 }),
  wallLatStretch: side([at([60, 57], { t: 5, a: [70, 100, 66, 96] }, { ...hands([84, 44]), ...feet([59, G]) }), at([37, 58], { t: 76, a: [80, 95, 76, 91] }, { ...hands([84, 44]), ...feet([42, G]) })], { accent: 'arms', period: 3.4 }),
  wallAngels: front([P({ t: 0, a: [72, 165, 72, 165], l: [5, 3, 5, 3] }), P({ t: 0, a: [160, 174, 160, 174], l: [5, 3, 5, 3] })], { accent: 'arms', period: 3 }),
  wallLegLift: side([at([41, 57], { t: 0, a: [8, 10, 0, 4], l: [45, 45, 0, 0] }), at([41, 57], { t: 0, a: [8, 10, 0, 4], l: [92, 92, 0, 0] }), at([41, 57], { t: 0, a: [8, 10, 0, 4], l: [82, 82, 0, 0] }), at([41, 57], { t: 0, a: [8, 10, 0, 4], l: [108, 108, 0, 0] })], { weights: [1, 1.2, 0.8, 1.2], accent: 'legs', period: 5 }),

  // ---------- chair, bench ----------
  seatedKneeLift: side([at([42, 68], { a: [-20, 10, -24, 6], l: [90, 0, 88, 0] }, { ...hands([39, 71]), ...feet([59, G]) }), at([42, 68], { t: -3, a: [-20, 10, -24, 6], l: [145, 15, 88, 0] }, { ...hands([39, 71]), footF: [59, G] })], { accent: 'legs', period: 2 }),
  seatedFigure4: side([at([40, 66], { t: 0, a: [40, 80, 36, 76], l: [80, 85, 88, 0], fs: [1, 0.65, 0.55, 1, 1] }, { ...hands([55, 60]), footF: [57, G] }), at([40, 66], { t: 48, a: [-20, 60, -24, 56], l: [80, 85, 88, 0], fs: [1, 0.65, 0.55, 1, 1] }, { ...hands([57, 61]), footF: [57, G] })], { accent: 'legs', period: 3.4 }),
  pullover: side([P({ t: -90, a: [178, 180, 178, 180], l: [100, 0, 100, 0], ...pinned(54, 68) }), P({ t: -90, a: [252, 264, 252, 264], l: [100, 0, 100, 0], ...pinned(54, 68) })], { accent: 'arms', period: 2.6 }),
  dragonFlag: side([
    plant(P({ t: -150, h: 62, a: [-120, 90, -120, 90], l: [150, 150, 150, 150], toe: [-50, -50], pin: { joint: 'neck', at: [32, 67] } }), hands([19, 69])), plant(P({ t: -104, h: 14, a: [-120, 90, -120, 90], l: [104, 104, 104, 104], toe: [-50, -50], pin: { joint: 'neck', at: [32, 67] } }), hands([19, 69])),
  ], { accent: 'body', period: 3.6 }),

  // ---------- foam roller, ab wheel ----------
  calfRoll: side([38, 50].map((x) => at([x, 82], { t: -45, a: [-20, -20, -20, -20], l: [88, 88, 130, 20] }, { ...hands([x === 38 ? 18 : 22, G]), footF: [64, G] })).map((p) => ({ ...p, toe: [0, p.toe?.[1] ?? 0] as [number, number] })), { accent: 'legs', period: 3 }),
  hamstringRoll: side([36, 48].map((x) => at([x, 81], { t: -45, a: [-20, -20, -20, -20], l: [90, 82, 130, 20] }, { ...hands([x === 36 ? 17 : 21, G]), footF: [62, G] })).map((p) => ({ ...p, toe: [0, p.toe?.[1] ?? 0] as [number, number] })), { accent: 'legs', period: 3 }),
  quadRoll: side([at([42, 81], { t: 83, h: -12, a: [27, 90, 27, 90], l: [-89, -93, -89, -93], toe: [-50, -50] }), at([54, 81], { t: 83, h: -12, a: [-27, 90, -27, 90], l: [-89, -93, -89, -93], toe: [-50, -50] })], { accent: 'legs', period: 3 }),
  adductorRoll: top([P({ t: 0, a: [50, 172, 50, 172], l: [84, 8, 6, 4], ...pinned(46, 58) }), P({ t: 0, a: [42, 176, 58, 168], l: [84, 8, 8, 6], ...pinned(54, 58) })], { accent: 'legs', period: 3 }),
  latRoll: front([P({ t: 66, h: 12, a: [92, 92, 0, 0], l: [-88, -90, 80, 82], ...pinned(38, 86) }), P({ t: 66, h: 12, a: [92, 92, 0, 0], l: [-88, -90, 80, 82], ...pinned(48, 86) })].map((p) => plant(p, { handF: [70, G] }, 'front')), { accent: 'arms', period: 3 }),
  backRoll: side([50, 62].map((x) => at([x, 79], { t: -90, h: 10, a: [190, 330, 190, 330], l: BENT }, { ...hands(toHead(1, -5)), ...feet([80, G]) })), { accent: 'body', period: 3 }),
  tSpineRoller: side([at([56, 89], { t: -56, h: 20, a: [190, 330, 190, 330], l: BENT }, { ...hands(toHead(1, -5)), ...feet([80, G]) }), at([56, 89], { t: -76, h: -28, a: [190, 330, 190, 330], l: BENT }, { ...hands(toHead(1, -5)), ...feet([80, G]) })], { accent: 'body', period: 3.2 }),
  abRollout: side([kneel(30, 30, { t: 62, a: [0, 0, 0, 0] }, hands([53, 87])), at([43, 81], { t: 80, h: -8, a: [70, 70, 70, 70], l: [-52, -90, -52, -90], toe: [-90, -90] }, hands([86, 87]))], { accent: 'body', period: 3 }),

  // ---------- arm balances, push-ups ----------
  crow: side([
    at([40, 78], { t: 60, a: [0, 0, 0, 0], l: [130, -10, 130, -10] }, { ...hands([62, G]), ...feet([48, G]) }), at([42, 68], { t: 94, h: -20, a: [-40, 25, -40, 25], l: [72, -95, 72, -95], toe: [-60, -60] }, hands([62, G])),
  ], { weights: [1, 1.4], accent: 'arms', period: 3.6 }),
  crane: side([
    at([40, 78], { t: 60, a: [0, 0, 0, 0], l: [130, -10, 130, -10] }, { ...hands([62, G]), ...feet([48, G]) }), at([42, 68], { t: 94, h: -20, a: [-40, 25, -40, 25], l: [72, -95, 72, -95], toe: [-60, -60] }, hands([62, G])),
    at([44, 63], { t: 86, h: -20, a: [-10, -8, -10, -8], l: [72, -100, 72, -100], toe: [-60, -60] }, hands([62, G])),
  ], { weights: [1, 1, 1.4], accent: 'arms', period: 4.2 }),
  tuckPlanche: side([
    at([40, 79], { t: 50, a: [0, 0, 0, 0], l: [130, -10, 130, -10] }, { ...hands([54, G]), ...feet([50, G]) }), at([41, 70], { t: 82, h: -15, a: [-10, -15, -10, -15], l: [100, -70, 100, -70], toe: [-60, -60] }, hands([54, G])),
  ], { weights: [1, 1.4], accent: 'arms', period: 3.6 }),
  tPushup: side([plankAt({ t: 86, a: [-100, 30, -100, 30], l: [-86, -86, -86, -86] }), plankAt(), plankAt({ t: 66, a: [0, 0, 180, 180], l: [-66, -66, -66, -66] }), plankAt()], { loop: 'cycle', weights: [1, 0.8, 1.2, 0.8], accent: 'arms', period: 3.4 }),
  // The knee travels out to the side (towards the viewer), so that leg is drawn shorter.
  spidermanPushup: side([
    plankAt(), plankAt({ t: 84, a: [-100, 30, -100, 30], l: [58, -100, -84, -84], fs: [1, 0.6, 0.75, 1, 1] }), plankAt(), plankAt({ t: 84, a: [-100, 30, -100, 30], l: [-84, -84, 58, -100], fs: [1, 1, 1, 0.6, 0.75] }),
  ], { loop: 'cycle', accent: 'body', period: 3.4 }),
  frogger: side([
    at([47.6, 74], { t: 68, a: [0, 0, 0, 0], l: [-68, -68, -68, -68] }, hands([68, G])), at([48, 77], { t: 52, h: -20, a: [0, 0, 0, 0], l: [110, -20, 106, -24] }, { ...hands([68, G]), ...feet([60, G]) }), at([50, 77], { t: 22, a: [55, 110, 50, 105], l: [110, -20, 106, -24] }, feet([60, G])),
  ], { weights: [1, 0.8, 1], accent: 'legs', period: 2.2 }),
  pigeonPushup: side([at([46, 84], { t: 40, a: [0, 0, 0, 0], l: [78, -84, -80, -84], toe: [-60, -80] }, hands([66, G])), at([46, 84], { t: 74, h: -10, a: [-90, 30, -90, 30], l: [78, -84, -80, -84], toe: [-60, -80] }, hands([66, G]))], { accent: 'arms', period: 2.6 }),

  // ---------- crab positions ----------
  crabReach: side([
    at([50, 85], { t: -38, a: [-20, -10, -20, -10], l: BENT }, { ...hands([29, G]), ...feet([72, G]) }), at([54, 72], { t: -76, h: 12, a: [150, 140, 0, 0], l: BENT }, { handF: [30, G], ...feet([72, G]) }),
    at([50, 85], { t: -38, a: [-20, -10, -20, -10], l: BENT }, { ...hands([29, G]), ...feet([72, G]) }), at([54, 72], { t: -76, h: 12, a: [0, 0, 150, 140], l: BENT }, { handN: [30, G], ...feet([72, G]) }),
  ], { loop: 'cycle', accent: 'body', period: 2.2 }),
  reverseTabletop: side([at([48, 88], { t: -30, a: [-20, -10, -20, -10], l: BENT }, { ...hands([30, G]), ...feet([70, G]) }), at([53, 74], { t: -72, a: [0, 0, 0, 0], l: BENT }, { ...hands([30, G]), ...feet([70, G]) })], { weights: [1, 1.3], accent: 'legs', period: 3 }),
  reversePlank: side([at([46, 89], { t: -25, a: [-10, -10, -10, -10], l: [88, 88, 88, 88] }, hands([30, G])), at([50, 76], { t: -65, h: 5, a: [0, 0, 0, 0], l: [64, 64, 64, 64] }, hands([30, G]))], { weights: [1, 1.3], accent: 'legs', period: 3.2 }),

  // ---------- kneeling and sitting stretches ----------
  kneelQuadLean: side([kneel(42, 57, { t: 2, a: [30, 60, 26, 56] }), kneel(46, 57, { t: -55, h: 5, a: [0, 0, 0, 0] }, hands([24, G]))], { accent: 'legs', period: 3.4 }),
  camelPose: side([kneel(50, 50, { t: 0, a: HIPS }), kneel(53, 50, { t: -58, h: -20, a: [0, 0, 0, 0] }, hands([34, G - 4]))], { weights: [1, 1.3], accent: 'legs', period: 3.8 }),
  camelHold: side([kneel(50, 50, { t: 0, a: HIPS }, hands((s) => [s.pelvis[0] - 3, s.pelvis[1] - 4])), kneel(53, 50, { t: -34, h: -18, a: [-70, 60, -74, 56] }, hands((s) => [s.pelvis[0] - 5, s.pelvis[1] - 3]))], { weights: [1, 1.3], accent: 'legs', period: 3.8 }),
  seatedSideBend: front([
    P({ t: 0, a: [168, 176, 25, -10], l: [82, 84, 82, 84], ...pinned(50, 88) }), P({ t: -36, a: [205, 222, 40, 60], l: [82, 84, 82, 84], ...pinned(50, 88) }), P({ t: 0, a: [25, -10, 168, 176], l: [82, 84, 82, 84], ...pinned(50, 88) }), P({ t: 36, a: [40, 60, 205, 222], l: [82, 84, 82, 84], ...pinned(50, 88) }),
  ], { loop: 'cycle', accent: 'arms', period: 5 }),
  frogPress: front([P({ t: 0, fs: [0.55, 1, 0.6, 1, 0.6], a: [55, 10, 55, 10], l: [70, 70, 70, 70], ...pinned(50, 80) }), P({ t: 0, fs: [0.55, 1, 0.6, 1, 0.6], a: [68, 14, 68, 14], l: [90, 74, 90, 74], ...pinned(50, 87) })], { accent: 'legs', period: 2.8 }),

  // ---------- lying on the back, side view ----------
  happyBaby: side([at([60, 90], { t: -84, h: 12, a: [150, 160, 150, 160], l: [215, 180, 218, 183], toe: [0, 0] }, hands((s) => s.footN)), at([58, 90], { t: -82, h: 12, a: [150, 160, 150, 160], l: [228, 188, 231, 191], toe: [0, 0] }, hands((s) => s.footN))], { accent: 'legs', period: 3 }),
  reclinedLegPull: side([at([54, 89], { t: -90, a: [120, 130, 120, 130], l: [160, 160, 90, 90] }, hands((s) => s.kneeN)), at([54, 89], { t: -88, h: 8, a: [120, 130, 120, 130], l: [198, 198, 90, 90] }, hands((s) => s.kneeN))], { accent: 'legs', period: 3.4 }),
  kneeToChest: side([at([54, 89], { t: -90, a: [80, 85, 80, 85], l: [90, 90, 90, 90] }), at([54, 89], { t: -88, h: 8, a: [120, 130, 120, 130], l: [205, 70, 90, 90] }, hands((s) => [s.kneeN[0] + 3, s.kneeN[1]]))], { weights: [1, 1.2], accent: 'legs', period: 3.4 }),

  proneCurlHold: side([P({ t: 92, h: -8, a: [70, 110, 66, 106], l: [-90, -90, -90, -90], toe: [-60, -60], ...pinned(47, 88) }), P({ t: 92, h: -8, a: [70, 110, 66, 106], l: [-90, -135, -90, -135], ...pinned(47, 88) }), P({ t: 92, h: -8, a: [70, 110, 66, 106], l: [-90, -139, -90, -139], ...pinned(47, 88) })], { weights: [1, 1, 2], accent: 'legs', period: 3.6 }),

  /** On the back, hips up: heels slide out and pull back in. */
  heelSlideCurl: side([[82, 80, -108], [68, 74, -124]].map(([foot, y, t]) => at([48, y], { t, h: -90 - t, a: [80, 82, 80, 82], l: [120, 60, 120, 60], toe: [0, 0] }, feet([foot, G - 1]))), { accent: 'legs', period: 2.8 }),
  ballLegCurl: side([[83, 79, -110], [69, 76, -118]].map(([foot, y, t]) => at([50, y], { t, h: -90 - t, a: [80, 82, 80, 82], l: [120, 60, 120, 60], toe: [0, 0] }, feet([foot, 78]))), { accent: 'legs', period: 2.8 }),
  singleHeelSlide: side([[82, 80, -108], [68, 74, -124]].map(([foot, y, t]) => at([48, y], { t, h: -90 - t, a: [80, 82, 80, 82], l: [120, 60, 118, 118], toe: [0, 0] }, { footN: [foot, G - 1] })), { accent: 'legs', period: 2.8 }),
  proneBandCurl: side([P({ t: 92, h: -8, a: [70, 110, 66, 106], l: [-90, -90, -90, -90], toe: [-60, -60], ...pinned(47, 88) }), P({ t: 92, h: -8, a: [70, 110, 66, 106], l: [-90, -188, -90, -188], ...pinned(47, 88) })], { accent: 'legs', period: 2.2 }),

  // ---------- seen from above ----------
  floorAngels: top([P({ t: 0, fs: [1, 0.7, 0.4, 0.7, 0.4], a: [85, 175, 85, 175], l: [14, 0, 14, 0], ...pinned(50, 66) }), P({ t: 0, fs: [1, 0.7, 0.4, 0.7, 0.4], a: [155, 172, 155, 172], l: [14, 0, 14, 0], ...pinned(50, 66) })], { accent: 'arms', period: 3 }),
  scorpion: top([
    P({ t: 0, a: [92, 90, 92, 90], l: [5, 4, 5, 4], ...pinned(50, 52) }), P({ t: 0, a: [92, 90, 92, 90], l: [-38, -105, 5, 4], ...pinned(50, 52) }), P({ t: 0, a: [92, 90, 92, 90], l: [5, 4, 5, 4], ...pinned(50, 52) }), P({ t: 0, a: [92, 90, 92, 90], l: [5, 4, -38, -105], ...pinned(50, 52) }),
  ], { loop: 'cycle', accent: 'legs', period: 4 }),
  wipers: top([
    P({ t: 0, fs: [1, 0.3, 0.3, 0.3, 0.3], a: [92, 90, 92, 90], l: [0, 0, 0, 0], ...pinned(50, 54) }), P({ t: 0, a: [92, 90, 92, 90], l: [76, 76, -76, -76], ...pinned(50, 54) }),
    P({ t: 0, fs: [1, 0.3, 0.3, 0.3, 0.3], a: [92, 90, 92, 90], l: [0, 0, 0, 0], ...pinned(50, 54) }), P({ t: 0, a: [92, 90, 92, 90], l: [-76, -76, 76, 76], ...pinned(50, 54) }),
  ], { loop: 'cycle', accent: 'legs', period: 4 }),
  bentWipers: top([
    P({ t: 0, fs: [1, 0.35, 1, 0.35, 1], a: [92, 90, 92, 90], l: [0, 0, 0, 0], ...pinned(50, 54) }), P({ t: 0, a: [92, 90, 92, 90], l: [80, 5, -80, -5], ...pinned(50, 54) }),
    P({ t: 0, fs: [1, 0.35, 1, 0.35, 1], a: [92, 90, 92, 90], l: [0, 0, 0, 0], ...pinned(50, 54) }), P({ t: 0, a: [92, 90, 92, 90], l: [-80, -5, 80, 5], ...pinned(50, 54) }),
  ], { loop: 'cycle', accent: 'legs', period: 4 }),
  wallSplit: front([P({ t: 180, fs: [0.85, 1, 1, 1, 1], a: [-75, -60, -75, -60], l: [186, 183, 186, 183], ...pinned(50, 57) }), P({ t: 180, fs: [0.85, 1, 1, 1, 1], a: [-75, -60, -75, -60], l: [232, 230, 232, 230], ...pinned(50, 57) })], { weights: [1, 1.3], accent: 'legs', period: 4 }),

  // ---------- daily and game day (seed v30) ----------
  bellyBreath: side([
    at([54, 89], { t: -90, a: [140, 60, 140, 60], l: BENT }, { handN: [46, 85], handF: [38, 85], ...feet([78, G]) }),
    at([54, 89], { t: -90, a: [140, 60, 140, 60], l: BENT }, { handN: [46, 80.5], handF: [38, 84.5], ...feet([78, G]) }),
  ], { accent: 'body', period: 5 }),
  legsUpWall: side([P({ t: -90, a: [70, 85, 66, 82], l: [205, 100, 203, 98], ...pinned(56, 89) }), P({ t: -90, a: [70, 85, 66, 82], l: [172, 174, 170, 172], ...pinned(56, 89) })], { weights: [0.6, 2], accent: 'legs', period: 5 }),
  buildUpRun: side([
    P({ t: 3, a: [25, 110, -20, 60], l: [25, -15, -8, -35], lift: 1 }), P({ t: 3, a: [-20, 60, 25, 110], l: [-8, -35, 25, -15], lift: 1 }),
    P({ t: 7, a: [40, 125, -32, 45], l: [42, -12, -18, -55], lift: 2 }), P({ t: 7, a: [-32, 45, 40, 125], l: [-18, -55, 42, -12], lift: 2 }),
    P({ t: 12, a: [58, 140, -48, 35], l: [66, -10, -28, -82], lift: 3 }), P({ t: 12, a: [-48, 35, 58, 140], l: [-28, -82, 66, -10], lift: 3 }),
    P({ t: 12, a: [58, 140, -48, 35], l: [66, -10, -28, -82], lift: 3 }), P({ t: 12, a: [-48, 35, 58, 140], l: [-28, -82, 66, -10], lift: 3 }),
  ], { loop: 'cycle', weights: [1.5, 1.5, 1.2, 1.2, 0.9, 0.9, 0.9, 0.9], accent: 'legs', period: 4 }),
  lowScoop: side([
    P({ t: 22, h: -8, a: [40, 70, 35, 65], l: [48, -28, 44, -30] }),
    at([40, 72], { t: 62, h: -20, a: [10, 20, 6, 16], l: [95, -10, 20, -80] }, { ...hands([66, 86]), footN: [54, G] }),
    P({ t: 4, a: [20, 130, 14, 124], l: [4, -4, -2, -6] }),
  ], { loop: 'cycle', weights: [0.8, 1, 1.4], accent: 'legs', period: 3.4 }),
  highCatch: side([
    P({ t: 26, h: -18, a: [60, 120, 55, 115], l: [70, -40, 66, -44] }),
    P({ t: 0, h: -14, a: [172, 176, 168, 172], l: [0, -4, 92, 4], lift: 8 }),
    P({ t: 14, a: [20, 130, 14, 124], l: [44, -28, 40, -32] }),
    P({ t: 4, a: [20, 130, 14, 124], l: [4, -4, -2, -6] }),
  ], { loop: 'cycle', weights: [0.8, 0.8, 0.7, 1.2], accent: 'body', period: 3.2 }),
  kneelDive: front([
    P({ x: 28, t: 0, a: [30, 150, 30, 150], l: [4, 178, 4, 178] }),
    P({ x: 34, t: 45, a: [100, 100, -110, -110], l: [-32, 225, 36, 150] }),
    P({ x: 40, t: 84, a: [92, 90, -100, -94], l: [-84, 262, 80, 112] }),
  ], { weights: [1, 0.4, 1.4], accent: 'body', period: 3.4 }),
};
