// Realistic exercise pictures as covers on the Workouts page. A picture shows two or more positions, so a cover
// is a picture plus the part of it with one person. The picture itself is never changed. See DECISIONS.md D148.

/** Part of a picture, as fractions of its width and height. */
export interface Crop { x: number; y: number; w: number; h: number }

export interface PhotoCover {
  exerciseId: string;
  /** Fingerprint of the picture the crop was made for. Another picture has its people in other places. */
  hash: string;
  crop: Crop;
}

/** The standard covers by collection key. A collection without one keeps its drawing. */
export const PHOTO_COVERS: Record<string, PhotoCover> = {
  strength: { exerciseId: 'ex_arnold-press', hash: '1f9b9192c4f9', crop: { x: 0.664, y: 0, w: 0.331, h: 1 } },
  mobility: { exerciseId: 'ex_90-90-overhead-reach', hash: '3797e3bb9963', crop: { x: 0.492, y: 0.05, w: 0.508, h: 0.88 } },
  core: { exerciseId: 'ex_alternating-v-up', hash: '7ef4d24e7ee6', crop: { x: 0.53, y: 0.1, w: 0.47, h: 0.86 } },
  cardio: { exerciseId: 'ex_5-second-max-speed-footwork', hash: 'f871d3b77777', crop: { x: 0.33, y: 0.02, w: 0.33, h: 0.96 } },
  fullBody: { exerciseId: 'ex_dumbbell-shoulder-press', hash: 'eea179a0b54e', crop: { x: 0.52, y: 0, w: 0.36, h: 1 } },
  noEquipment: { exerciseId: 'ex_archer-push-up', hash: '267dd600a114', crop: { x: 0.02, y: 0.6, w: 0.96, h: 0.38 } },
  short: { exerciseId: 'ex_alternating-lunge', hash: '0bc30a2b31f4', crop: { x: 0.632, y: 0.1, w: 0.368, h: 0.9 } },
  power: { exerciseId: 'ex_alternating-bounds', hash: '5ea35b4ddd04', crop: { x: 0.48, y: 0, w: 0.49, h: 1 } },
  legs: { exerciseId: 'ex_bodyweight-squat', hash: '6b912e0a5e9d', crop: { x: 0.655, y: 0.23, w: 0.325, h: 0.77 } },
  hips: { exerciseId: 'ex_90-90-hip-switch', hash: '29a5def81b52', crop: { x: 0, y: 0.1, w: 0.34, h: 0.85 } },
  upperBody: { exerciseId: 'ex_single-arm-dumbbell-row', hash: 'ffebd75b57c2', crop: { x: 0.21, y: 0.497, w: 0.52, h: 0.503 } },
  speed: { exerciseId: 'ex_ali-shuffle', hash: 'c7bded15e512', crop: { x: 0.02, y: 0, w: 0.51, h: 1 } },
  // Stands in until there is a picture of a balance exercise.
  balance: { exerciseId: 'ex_ankle-circles', hash: '9dbdaee0ad39', crop: { x: 0.33, y: 0, w: 0.34, h: 1 } },
};

/**
 * Photos for the guided journeys, by the exercise a journey names as its cover. Looking them up by that exercise also
 * covers copies and journeys started earlier, and leaves a cover you chose yourself alone. See DECISIONS.md D153.
 */
export const JOURNEY_PHOTOS: Record<string, PhotoCover> = {
  'ex_goblet-squat': { exerciseId: 'ex_bodyweight-squat', hash: '6b912e0a5e9d', crop: { x: 0.691, y: 0.276, w: 0.257, h: 0.703 } },
  'ex_hollow-body-hold': { exerciseId: 'ex_ab-rollout', hash: '896d6829729b', crop: { x: 0.029, y: 0.573, w: 0.923, h: 0.35 } },
  'ex_push-up': { exerciseId: 'ex_archer-push-up', hash: '267dd600a114', crop: { x: 0.05, y: 0.654, w: 0.901, h: 0.277 } },
  'ex_pull-up': { exerciseId: 'ex_band-assisted-pull-up', hash: '75a833fd9e02', crop: { x: 0.524, y: 0, w: 0.423, h: 0.992 } },
  'ex_front-split-hold': { exerciseId: 'ex_active-split-pulses', hash: 'ba051f464df6', crop: { x: 0, y: 0.036, w: 0.975, h: 0.434 } },
  'ex_box-jump': { exerciseId: 'ex_alternating-single-leg-hops', hash: '79357990a8c9', crop: { x: 0.386, y: 0, w: 0.225, h: 0.88 } },
  'ex_bulgarian-split-squat': { exerciseId: 'ex_alternating-lunge', hash: '0bc30a2b31f4', crop: { x: 0.674, y: 0.136, w: 0.301, h: 0.831 } },
  'ex_broad-jump': { exerciseId: 'ex_alternating-bounds', hash: '5ea35b4ddd04', crop: { x: 0.52, y: 0.007, w: 0.406, h: 0.923 } },
};

/** How far you can zoom in: the longer side of the frame is at least this part of the picture. */
export const MIN_SIDE = 0.15;
/** Frame shapes, width divided by height: a standing person to somebody lying down. */
export const SHAPES = { min: 0.4, max: 3.2 };

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);
const around = (c: Crop, w: number, h: number): Crop => ({ x: clamp(c.x + (c.w - w) / 2, 0, 1 - w), y: clamp(c.y + (c.h - h) / 2, 0, 1 - h), w, h });

/** Width divided by height of the cropped part, for a picture of this ratio. */
export const cropRatio = (c: Crop, picture: number) => (picture * c.w) / c.h;

export const moveCrop = (c: Crop, dx: number, dy: number): Crop => ({ ...c, x: clamp(c.x + dx, 0, 1 - c.w), y: clamp(c.y + dy, 0, 1 - c.h) });

/** The longer side as a part of the picture. 1 = as much as fits. */
export const cropSide = (c: Crop) => Math.max(c.w, c.h);
/** Same middle and shape, another size. */
export function sizeCrop(c: Crop, side: number): Crop {
  const k = clamp(side, MIN_SIDE, 1) / cropSide(c);
  return around(c, c.w * k, c.h * k);
}

/** Same middle and longer side, another shape. */
export function shapeCrop(c: Crop, shape: number, picture: number): Crop {
  const rel = clamp(shape, SHAPES.min, SHAPES.max) / picture; // w / h in fractions
  const side = cropSide(c);
  return rel >= 1 ? around(c, side, side / rel) : around(c, side * rel, side);
}

/**
 * Finds the people in a small copy of a picture (RGBA) on its plain background: the parts that touch each other
 * and are clearly different from the edges. Gives a first frame to start from; the person decides the rest.
 */
export function findPositions(rgba: ArrayLike<number>, w: number, h: number): Crop[] {
  const at = (x: number, y: number) => (y * w + x) * 4;
  const edge: number[][] = [[], [], []];
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) for (let ch = 0; ch < 3; ch++) edge[ch].push(rgba[at(x, y) + ch]);
  const bg = edge.map((v) => v.sort((a, b) => a - b)[v.length >> 1]);
  const todo = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) todo[i] = bg.some((v, ch) => Math.abs(rgba[i * 4 + ch] - v) > 45) ? 1 : 0;
  const found: Crop[] = [];
  for (let start = 0; start < w * h; start++) {
    if (!todo[start]) continue;
    let [x0, y0, x1, y1, n] = [w, h, 0, 0, 0];
    const stack = [start];
    todo[start] = 0;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w; const y = (i - x) / w;
      n++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) {
        for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) { const k = yy * w + xx; if (todo[k]) { todo[k] = 0; stack.push(k); } }
      }
    }
    if (n < w * h * 0.02) continue; // shadows and specks
    const pad = 0.02;
    const x = Math.max(0, x0 / w - pad); const y = Math.max(0, y0 / h - pad);
    found.push({ x, y, w: Math.min(1, x1 / w + pad) - x, h: Math.min(1, y1 / h + pad) - y });
  }
  return found.sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2) > 0.3 ? 1 : b.y + b.h / 2 - (a.y + a.h / 2) > 0.3 ? -1 : a.x - b.x);
}
