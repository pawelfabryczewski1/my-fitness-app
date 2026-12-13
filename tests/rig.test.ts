import { describe, expect, it } from 'vitest';
import { CLIPS } from '../src/animation/rig/clips';
import { EXERCISE_RIG, guessRig } from '../src/animation/rig/exerciseClips';
import { FLOOR, L, poseAt, solve, type Skeleton } from '../src/animation/rig/rig';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';

const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('exercise → clip mapping', () => {
  it('every seed exercise has a rig entry with an existing clip', () => {
    for (const ex of EXERCISE_SEEDS) {
      const slug = ex.id.replace(/^ex_/, '');
      const rig = EXERCISE_RIG[slug];
      expect(rig, slug).toBeDefined();
      expect(CLIPS[rig.clip], `${slug} → ${rig.clip}`).toBeDefined();
    }
  });
  it('has no entries for exercises that do not exist', () => {
    const slugs = new Set(EXERCISE_SEEDS.map((e) => e.id.replace(/^ex_/, '')));
    expect(Object.keys(EXERCISE_RIG).filter((k) => !slugs.has(k))).toEqual([]);
  });
  it('seed media points at its own rig entry', () => {
    for (const ex of EXERCISE_SEEDS) {
      const m = ex.media.find((x) => x.kind === 'rig');
      expect(m && m.kind === 'rig' && EXERCISE_RIG[m.animationId], ex.id).toBeTruthy();
    }
  });
  it('guesses a clip for custom exercises', () => {
    expect(guessRig(['chest']).clip).toBe('pushup');
    expect(guessRig(['mobility', 'back']).clip).toBe('catCow');
    expect(CLIPS[guessRig([]).clip]).toBeDefined();
  });
});

describe('rig', () => {
  const sample = [0, 0.13, 0.25, 0.4, 0.5, 0.66, 0.8, 0.95];
  for (const [name, clip] of Object.entries(CLIPS)) {
    it(`${name}: bones keep their length and the figure stays in frame`, () => {
      for (const ph of sample) {
        const s: Skeleton = solve(poseAt(clip, ph), clip.view);
        if (clip.view === 'side') {
          expect(dist(s.pelvis, s.neck)).toBeCloseTo(L.torso, 5);
          expect(dist(s.shoulderN, s.elbowN)).toBeCloseTo(L.ua, 5);
          expect(dist(s.elbowN, s.handN)).toBeCloseTo(L.fa, 5);
        }
        expect(dist(s.hipN, s.kneeN)).toBeCloseTo(L.th, 5);
        expect(dist(s.kneeN, s.footN)).toBeCloseTo(L.sh, 5);
        for (const [j, p] of Object.entries(s)) {
          expect(Number.isFinite(p[0]) && Number.isFinite(p[1]), `${name} ${j}`).toBe(true);
          expect(p[0], `${name} ${j} x @${ph}`).toBeGreaterThan(-12);
          expect(p[0], `${name} ${j} x @${ph}`).toBeLessThan(112);
          expect(p[1], `${name} ${j} y @${ph}`).toBeGreaterThan(-12);
          expect(p[1], `${name} ${j} y @${ph}`).toBeLessThan(FLOOR + 10);
        }
      }
    });
  }

  it('poseAt starts at the first frame and pingpongs back', () => {
    const c = CLIPS.squat;
    expect(poseAt(c, 0).t).toBeCloseTo(c.frames[0].t);
    expect(poseAt(c, 0.5).t).toBeCloseTo(c.frames[1].t);
    expect(poseAt(c, 0.999).t).toBeCloseTo(c.frames[0].t, 0);
  });

  it('pins the requested joint', () => {
    const s = solve(CLIPS.pushup.frames[1], 'side');
    expect(s.handN[0]).toBeCloseTo(68);
    expect(s.handN[1]).toBeCloseTo(FLOOR, 0);
  });

  it('unpinned poses stand on the floor', () => {
    const s = solve(CLIPS.squat.frames[0], 'side');
    expect(Math.max(s.footN[1], s.footF[1], s.toeN[1], s.toeF[1])).toBeCloseTo(FLOOR);
  });
});
