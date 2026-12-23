// The people cut out of the realistic exercise pictures by scripts/cut-today-figures.py.
import type { Pose } from '../../../domain/today/today';
import feet from '../figures/feet.webp';
import jump from '../figures/jump.webp';
import knee from '../figures/knee.webp';
import lunge from '../figures/lunge.webp';
import press from '../figures/press.webp';
import push from '../figures/push.webp';
import reach from '../figures/reach.webp';
import rollout from '../figures/rollout.webp';
import row from '../figures/row.webp';
import run from '../figures/run.webp';
import split from '../figures/split.webp';
import squat from '../figures/squat.webp';

/** `standing`: tall and narrow, so it may be cut at the legs and leaves room beside it. */
export interface Figure { src: string; standing: boolean }
const tall = (src: string): Figure => ({ src, standing: true });
const wide = (src: string): Figure => ({ src, standing: false });

export const FIGURES: Record<Pose, Figure> = {
  feet: tall(feet), jump: tall(jump), knee: tall(knee), lunge: tall(lunge), press: tall(press), squat: tall(squat),
  push: wide(push), reach: wide(reach), rollout: wide(rollout), row: wide(row), run: wide(run), split: wide(split),
};
