import type { ReactNode } from 'react';
import { BAR_Y, FLOOR, type Pt, type Skeleton, type View } from './rig';
import type { PropKind } from './exerciseClips';

/** Where the bench/box sits for clips that use one: [x1, x2, topY]. */
const SURFACE: Record<string, [number, number, number]> = {
  benchPress: [16, 52, 71], fly: [16, 52, 71], skullCrusher: [16, 52, 71],
  inclinePress: [26, 52, 69], inclinePushup: [62, 92, 74], declinePushup: [8, 36, 0],
  oneArmRow: [38, 72, 68], concentrationCurl: [30, 56, 73], wristCurl: [30, 56, 73],
  bulgarian: [6, 30, 0], benchDip: [12, 36, 66], hipThrust: [12, 38, 66],
  stepUp: [46, 72, 0], boxJump: [50, 76, 0],
  hipAirplaneHold: [66, 92, 70], hipHike: [34, 48, 83], benchHipRotate: [56, 80, 0], fig4Stand: [26, 48, 78], elevatedSideLunge: [62, 86, 0],
  pullover: [24, 60, 71], dragonFlag: [12, 62, 71], seatedKneeLift: [30, 54, 71], seatedFigure4: [28, 52, 69],
  elevatedPigeonDrive: [58, 88, 0], ballFootFlare: [34, 66, 59],
};

/** Foam roller x = start + half the distance the body travels, as a real roller does; 'top' = seen from above. */
const ROLLER: Record<string, { from: number; k: number; top?: number }> = {
  calfRoll: { from: 47, k: 0.5 }, hamstringRoll: { from: 32, k: 0.5 }, quadRoll: { from: 15, k: 0.5 }, latRoll: { from: 39, k: 0.5 },
  backRoll: { from: 11, k: 0.5 }, tSpineRoller: { from: 38, k: 0 }, adductorRoll: { from: 39, k: 0.5, top: 62 },
};
/** Wall seen from the side (x), or 'back' when the figure faces the viewer in front of it. */
const WALL: Record<string, number | 'back'> = { ankleCircle: 78, wallLatStretch: 86, wallLegLift: 36, legsUpWall: 62, wallAngels: 'back', wallSplit: 'back' };
/** Which side a high cable or band anchor stands on. */
const HIGH_POST: Record<string, number> = { crunchStanding: 8 };

const ink = 'var(--color-floor)';
const metal = 'var(--color-muted)';

function midpoint(a: Pt, b: Pt): Pt { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }

export function surfaceTop(clip: string, s: Skeleton, kind: 'bench' | 'box'): [number, number, number] {
  const d = SURFACE[clip] ?? (kind === 'box' ? [56, 80, 74] : [26, 58, 72]);
  if (d[2] !== 0) return d;
  // auto height: the lowest foot that sits inside the surface span
  const feet = [s.footN, s.footF, s.toeN, s.toeF].filter((p) => p[0] >= d[0] - 2 && p[0] <= d[1] + 2 && p[1] < FLOOR - 4);
  const y = feet.length ? Math.max(...feet.map((p) => p[1])) + 1 : 74;
  return [d[0], d[1], y];
}

/** Props drawn behind the figure (furniture) and in front of it (things in hand). */
export function renderProps(kinds: PropKind[], s: Skeleton, view: View, clip: string): { back: ReactNode[]; front: ReactNode[] } {
  const back: ReactNode[] = [];
  const front: ReactNode[] = [];
  const hands = s.grip ?? midpoint(s.handN, s.handF);
  for (const k of kinds) {
    switch (k) {
      case 'bench':
      case 'box': {
        const [x1, x2, y] = surfaceTop(clip, s, k);
        back.push(
          <g key={k} stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none">
            {k === 'box' ? <rect x={x1} y={y} width={x2 - x1} height={FLOOR - y} rx={1.5} fill="var(--color-surface-2)" /> : (
              <>
                <line x1={x1} y1={y} x2={x2} y2={y} strokeWidth={3.5} />
                <line x1={x1 + 3} y1={y} x2={x1 + 3} y2={FLOOR} />
                <line x1={x2 - 3} y1={y} x2={x2 - 3} y2={FLOOR} />
              </>
            )}
          </g>,
        );
        break;
      }
      case 'bar':
        back.push(<g key={k} stroke={ink} strokeWidth={2} strokeLinecap="round"><line x1={22} y1={BAR_Y + 2} x2={78} y2={BAR_Y + 2} strokeWidth={2.4} /><line x1={24} y1={BAR_Y + 2} x2={24} y2={2} /><line x1={76} y1={BAR_Y + 2} x2={76} y2={2} /></g>);
        break;
      case 'parallettes':
        back.push(<g key={k} stroke={ink} strokeWidth={2.4} strokeLinecap="round"><line x1={s.handN[0] - 8} y1={s.handN[1] + 1} x2={s.handN[0] + 8} y2={s.handN[1] + 1} /><line x1={s.handN[0]} y1={s.handN[1] + 1} x2={s.handN[0]} y2={FLOOR} /></g>);
        break;
      case 'machine':
      case 'cable': {
        const postX = s.pelvis[0] < 50 ? 92 : 8;
        back.push(<g key={k} stroke={ink} strokeWidth={2.4} strokeLinecap="round" fill="none"><line x1={postX} y1={10} x2={postX} y2={FLOOR} /><line x1={postX - 4} y1={FLOOR} x2={postX + 4} y2={FLOOR} /><rect x={postX - 3} y={60} width={6} height={14} rx={1} fill="var(--color-surface-2)" /></g>);
        if (k === 'cable') {
          const anchorY = Math.max(14, Math.min(FLOOR - 6, s.handN[1]));
          front.push(<line key="cable-line" x1={postX} y1={anchorY} x2={s.handN[0]} y2={s.handN[1]} stroke={metal} strokeWidth={0.9} strokeDasharray="2 1.5" />);
        }
        if (s.pelvis[1] < FLOOR - 8 && Math.abs(s.footN[1] - FLOOR) < 6) back.push(seat(s.pelvis, 'seat'));
        break;
      }
      case 'trx':
        front.push(<line key={k} x1={78} y1={3} x2={hands[0]} y2={hands[1]} stroke={metal} strokeWidth={1.1} />);
        if (clip === 'trxPike' || clip === 'trxTuck' || clip === 'bridgeWalkout') front.push(<line key="trx-f" x1={78} y1={3} x2={s.footN[0]} y2={s.footN[1]} stroke={metal} strokeWidth={1.1} />);
        break;
      case 'band':
        front.push(<path key={k} d={`M${s.handN[0]} ${s.handN[1]} Q ${(s.handN[0] + s.footN[0]) / 2 + 4} ${(s.handN[1] + s.footN[1]) / 2} ${s.footN[0]} ${s.footN[1]}`} stroke="var(--color-done)" strokeWidth={1.2} fill="none" />);
        break;
      case 'dumbbells':
        front.push(dumbbell(s.handN, 'dbN'), dumbbell(s.handF, 'dbF', 0.6));
        break;
      case 'dumbbell1':
        front.push(dumbbell(s.handN, 'db1'));
        break;
      case 'kettlebell':
        front.push(kettlebell(s.handN, 'kbN'), kettlebell(s.handF, 'kbF', 0.6));
        break;
      case 'kettlebell1':
        front.push(kettlebell(hands, 'kb1'));
        break;
      case 'barbell':
        front.push(view === 'front'
          ? <g key={k} stroke={metal} strokeLinecap="round"><line x1={hands[0] - 30} y1={hands[1]} x2={hands[0] + 30} y2={hands[1]} strokeWidth={1.4} /><line x1={hands[0] - 27} y1={hands[1] - 6} x2={hands[0] - 27} y2={hands[1] + 6} strokeWidth={3} /><line x1={hands[0] + 27} y1={hands[1] - 6} x2={hands[0] + 27} y2={hands[1] + 6} strokeWidth={3} /></g>
          : <circle key={k} cx={s.handN[0]} cy={s.handN[1]} r={7.5} fill="var(--color-surface-2)" stroke={metal} strokeWidth={1.6} />);
        break;
      case 'plate':
        front.push(<circle key={k} cx={hands[0]} cy={hands[1]} r={5.5} fill="var(--color-surface-2)" stroke={metal} strokeWidth={1.4} />);
        break;
      case 'medball':
        front.push(<circle key={k} cx={hands[0]} cy={hands[1] - 1} r={4.8} fill="var(--color-rest)" stroke="var(--color-figure)" strokeWidth={0.8} />);
        break;
      case 'rower':
        back.push(<g key={k} stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none"><line x1={14} y1={FLOOR - 1} x2={84} y2={FLOOR - 1} /><circle cx={86} cy={FLOOR - 8} r={6} /></g>, seat(s.pelvis, 'rseat'));
        break;
      case 'bike':
        back.push(<g key={k} stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none"><line x1={s.pelvis[0]} y1={s.pelvis[1] + 3} x2={s.pelvis[0] + 6} y2={FLOOR} /><line x1={s.pelvis[0] - 6} y1={s.pelvis[1] + 3} x2={s.pelvis[0] + 6} y2={s.pelvis[1] + 3} strokeWidth={3} /><circle cx={s.pelvis[0] + 22} cy={FLOOR - 9} r={9} /><line x1={s.pelvis[0] + 22} y1={FLOOR - 9} x2={s.handN[0]} y2={s.handN[1]} /></g>);
        break;
      case 'treadmill':
        back.push(<g key={k} stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none"><rect x={18} y={FLOOR - 1} width={64} height={4} rx={2} fill="var(--color-surface-2)" /><line x1={80} y1={FLOOR} x2={74} y2={48} /><line x1={74} y1={48} x2={66} y2={48} /></g>);
        break;
      case 'roller': {
        const { from, k: roll, top } = ROLLER[clip] ?? { from: 50, k: 0 };
        const x = from + roll * s.pelvis[0];
        back.push(top !== undefined
          ? <rect key={k} x={x - 4} y={top - 13} width={8} height={26} rx={2} fill="var(--color-rest)" stroke={metal} strokeWidth={1.2} />
          : <g key={k} fill="var(--color-rest)" stroke={metal} strokeWidth={1.2}><circle cx={x} cy={FLOOR - 3.5} r={4.5} /><circle cx={x} cy={FLOOR - 3.5} r={1.5} fill="none" /></g>);
        break;
      }
      case 'wheel':
        front.push(<g key={k} fill="var(--color-surface-2)" stroke={metal} strokeWidth={1.6}><circle cx={s.handN[0]} cy={FLOOR - 3.5} r={5} /><circle cx={s.handN[0]} cy={FLOOR - 3.5} r={1} /></g>);
        break;
      case 'wall': {
        const w = WALL[clip] ?? 90;
        back.push(w === 'back'
          ? <rect key={k} x={14} y={4} width={72} height={clip === 'wallSplit' ? 56 : FLOOR - 2} rx={1.5} fill="var(--color-surface-2)" stroke={ink} strokeWidth={1.5} />
          : <line key={k} x1={w} y1={6} x2={w} y2={FLOOR + 1} stroke={ink} strokeWidth={3.5} strokeLinecap="round" />);
        break;
      }
      case 'towel':
        front.push(<path key={k} d={`M${s.handN[0]} ${s.handN[1] - 3} L ${s.handN[0]} ${s.handN[1]} L ${s.footN[0] + 2} ${s.footN[1]}`} stroke={metal} strokeWidth={2} strokeLinecap="round" fill="none" />);
        break;
      case 'highCable':
      case 'highBand': {
        const postX = HIGH_POST[clip] ?? 92;
        back.push(<g key={k} stroke={ink} strokeWidth={2.4} strokeLinecap="round"><line x1={postX} y1={6} x2={postX} y2={FLOOR} /><line x1={postX - 4} y1={FLOOR} x2={postX + 4} y2={FLOOR} /></g>);
        front.push(<line key={`${k}-line`} x1={postX} y1={9} x2={s.handN[0]} y2={s.handN[1]} {...(k === 'highBand' ? { stroke: 'var(--color-done)', strokeWidth: 1.4 } : { stroke: metal, strokeWidth: 1, strokeDasharray: '2 1.5' })} />);
        break;
      }
      case 'footBall':
        back.push(<circle key={k} cx={(s.footN[0] + s.footF[0]) / 2} cy={FLOOR - 5.5} r={6.5} fill="var(--color-rest)" stroke={metal} strokeWidth={1.2} />);
        break;
      case 'ankleBand':
        front.push(<g key={k} strokeLinecap="round"><line x1={6} y1={FLOOR - 14} x2={6} y2={FLOOR} stroke={ink} strokeWidth={2.4} /><line x1={6} y1={FLOOR - 6} x2={s.footN[0]} y2={s.footN[1]} stroke="var(--color-done)" strokeWidth={1.4} /></g>);
        break;
      case 'none':
        break;
    }
  }
  return { back, front };
}

function seat(p: Pt, key: string) {
  return <g key={key} stroke={ink} strokeWidth={2.2} strokeLinecap="round"><line x1={p[0] - 7} y1={p[1] + 3.5} x2={p[0] + 7} y2={p[1] + 3.5} strokeWidth={3.5} /><line x1={p[0]} y1={p[1] + 3.5} x2={p[0]} y2={FLOOR} /></g>;
}

function dumbbell(p: Pt, key: string, opacity = 1) {
  return (
    <g key={key} opacity={opacity} stroke={metal} strokeLinecap="round">
      <line x1={p[0] - 4} y1={p[1]} x2={p[0] + 4} y2={p[1]} strokeWidth={1.6} />
      <line x1={p[0] - 4} y1={p[1] - 3} x2={p[0] - 4} y2={p[1] + 3} strokeWidth={3} />
      <line x1={p[0] + 4} y1={p[1] - 3} x2={p[0] + 4} y2={p[1] + 3} strokeWidth={3} />
    </g>
  );
}

function kettlebell(p: Pt, key: string, opacity = 1) {
  return (
    <g key={key} opacity={opacity}>
      <path d={`M${p[0] - 2.5} ${p[1] + 2} A 2.6 2.6 0 0 1 ${p[0] + 2.5} ${p[1] + 2}`} stroke={metal} strokeWidth={1.3} fill="none" />
      <circle cx={p[0]} cy={p[1] + 6} r={4.6} fill="var(--color-surface-2)" stroke={metal} strokeWidth={1.4} />
    </g>
  );
}
