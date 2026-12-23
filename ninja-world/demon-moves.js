// How a body moves when the inner demon has it: bent double, on claws, throwing itself about. Shown by demon-body.js, used by demon.js.
//   CLAWS                 damage and so on of its blows, in the same form as STRIKES in ninja-fight.js
//   teachDemon(ninja)     gives a ninja the moves D_...:  Rake RakeL Twin Pounce Maul Bite Howl are blows, Turn is the takeover, Snap is waking up again
//   TURN                  when things happen in D_Turn, in seconds
import * as THREE from 'three';
import { Poser, REST } from './ninja-poses.js';

export const CLAWS = {
  D_Rake: { dmg: 32, react: 'HurtB', reach: 1.95, freeze: 0.05, cut: true }, D_RakeL: { dmg: 32, react: 'HurtA', reach: 1.95, freeze: 0.05, cut: true }, D_Twin: { dmg: 52, react: 'Stagger', reach: 2.1, freeze: 0.09, heavy: true, cut: true },
  D_Pounce: { dmg: 58, react: 'KnockDown', reach: 2.1, freeze: 0.1, heavy: true, cut: true }, D_Maul: { dmg: 15, react: 'HurtLow', reach: 2.1, freeze: 0.025, cut: true, floor: true }, D_Bite: { dmg: 92, react: 'KnockDown', reach: 2.0, freeze: 0.16, heavy: true, breaks: true, cut: true },
};
export const TURN = { snap: 0.95, maw: 1.55, arms: 2.1, eyes: 2.55, look: 2.85, roar: 3.05, end: 4.0 };

// crouched, elbows out, hands hanging open
const S = { ...REST, yaw: 0, twist: 0, hip: [0, -0.24, 0], lean: 34, nod: -26, fl: [0.28, 0.20, 22, 0, 8], fr: [-0.28, -0.18, -26, 0, 20], r: [-0.42, 0.78, 0.36], l: [0.42, 0.78, 0.36], w: [0, -0.4, 0.8] }, k = (t, ...p) => Object.assign({ ...S }, ...p, { t }), end = (t, ...p) => ({ ...k(t, ...p), hold: true });
// the same pose with left and right changed over
const flip = q => { const o = { ...q }, neg = v => [-v[0], v[1], v[2]], foot = f => [-f[0], f[1], -f[2], f[3], f[4]]; for (const n of ['yaw', 'twist', 'look', 'roll', 'spin', 'wheel']) if (o[n]) o[n] = -o[n]; o.hip = neg(q.hip); o.r = neg(q.l); o.l = neg(q.r); o.fl = foot(q.fr); o.fr = foot(q.fl); return o; };
const up = (h, p = {}) => { const q = { ...S, ...p }; return { ...q, hip: [q.hip[0], q.hip[1] + h, q.hip[2]], r: [q.r[0], q.r[1] + h, q.r[2]], l: [q.l[0], q.l[1] + h, q.l[2]], fl: q.fl.map((x, i) => i === 3 ? x + h : x), fr: q.fr.map((x, i) => i === 3 ? x + h : x) }; };

const RAKE = [k(0), k(0.09, { yaw: -36, twist: -30, look: 30, lean: 14, hip: [0, -0.20, -0.06], r: [-0.50, 1.62, -0.12], l: [0.36, 0.84, 0.40] }), k(0.20, { yaw: 40, twist: 34, look: -30, lean: 44, hip: [0.02, -0.32, 0.16], r: [0.34, 0.72, 0.62], l: [0.46, 0.80, -0.10], fl: [0.24, 0.48, 14, 0, 0], fr: [-0.24, -0.36, -30, 0, 40] }), k(0.29, { yaw: 48, twist: 40, look: -38, lean: 46, hip: [0.02, -0.34, 0.16], r: [0.46, 0.60, 0.36], l: [0.46, 0.80, -0.16], fl: [0.24, 0.48, 14, 0, 0], fr: [-0.24, -0.36, -30, 0, 40] }), end(0.56)];
const WIDE = { lean: 4, nod: -18, hip: [0, -0.20, -0.04], r: [-0.74, 1.30, -0.10], l: [0.74, 1.30, -0.10] }, CROSS = { lean: 40, nod: -20, hip: [0, -0.30, 0.20], r: [0.30, 0.94, 0.52], l: [-0.30, 1.04, 0.52], fl: [0.26, 0.52, 14, 0, 0], fr: [-0.26, -0.34, -26, 0, 40] };
// one after the other, down into somebody on the ground
const DIG = i => { const p = { lean: 62, nod: -34, hip: [0, -0.42, 0.22], yaw: 26, twist: 22, r: [-0.02, 0.30, 0.86], l: [0.44, 1.12, 0.10], fl: [0.34, 0.40, 26, 0, 10], fr: [-0.34, -0.10, -30, 0, 36] }; return i % 2 ? flip({ ...S, ...p }) : p; };
const CLUTCH = { lean: 40, nod: 22, hip: [0, -0.30, 0], r: [0.06, 1.12, 0.30], l: [-0.05, 1.16, 0.33], fl: [0.18, 0.18, 14, 0, 0], fr: [-0.20, -0.20, -24, 0, 24] }, ARCH = { lean: -34, nod: -46, hip: [0, -0.16, 0.12], r: [-0.66, 1.02, -0.36], l: [0.66, 1.02, -0.36], fl: [0.26, 0.16, 20, 0, 0], fr: [-0.26, -0.20, -24, 0, 20] };
const jerk = (t, base, s, more = {}) => k(t, base, { roll: 9 * s, twist: 16 * s, look: -30 * s, r: [base.r[0] - 0.06 * s, base.r[1] + 0.07 * s, base.r[2]], l: [base.l[0] - 0.06 * s, base.l[1] - 0.07 * s, base.l[2]], ...more });
const ON4 = { lean: 72, nod: -44, hip: [0, -0.44, -0.04], r: [-0.36, 0.14, 0.62], l: [0.36, 0.14, 0.62], fl: [0.32, 0.06, 26, 0, 24], fr: [-0.32, -0.22, -30, 0, 40] }, ROAR = { lean: 14, nod: -38, hip: [0, -0.24, 0.10], r: [-0.78, 0.92, 0.12], l: [0.78, 0.92, 0.12], fl: [0.36, 0.24, 28, 0, 0], fr: [-0.36, -0.16, -32, 0, 16] };

const MOVES = {
  D_Rake: { keys: RAKE, hit: 0.18, cancel: 0.27, step: [0.05, 0.20, 0.40], limb: 'RightHand' },
  D_RakeL: { keys: RAKE.map(q => ({ ...flip(q), t: q.t, hold: q.hold })), hit: 0.18, cancel: 0.27, step: [0.05, 0.20, 0.40], limb: 'LeftHand' },
  D_Twin: { keys: [k(0), k(0.16, WIDE), k(0.28, CROSS), k(0.40, CROSS, { r: [0.42, 0.80, 0.30], l: [-0.42, 0.88, 0.30] }), end(0.70)], hit: 0.26, cancel: 0.40, step: [0.14, 0.28, 0.75], parts: [[0.17, 0.32, 'RightHand']] },
  D_Pounce: { keys: [k(0), end(0.14, ON4, { t: 0.14 }), k(0.30, up(0.72, { lean: 30, nod: -30, r: [-0.46, 1.52, 0.30], l: [0.46, 1.52, 0.30], fl: [0.20, -0.24, 10, 0.20, 60], fr: [-0.20, -0.36, -10, 0.10, 60] })), k(0.46, up(0.44, { lean: 52, nod: -36, r: [-0.24, 1.10, 0.80], l: [0.24, 1.10, 0.80], fl: [0.20, -0.20, 10, 0.16, 60], fr: [-0.20, -0.34, -10, 0.08, 60] })), k(0.56, ON4, { r: [-0.24, 0.34, 0.80], l: [0.24, 0.34, 0.80] }), end(0.86)], hit: 0.48, cancel: 0.62, step: [0.14, 0.50, 2.5], limb: 'RightHand' },
  D_Maul: { keys: [k(0), k(0.10, up(0.10, { lean: 40, r: [-0.50, 1.40, 0.20], l: [0.40, 1.20, 0.30] })), ...[0, 1, 2, 3, 4, 5].map(i => k(0.20 + i * 0.10, DIG(i))), end(1.06)], hits: [0, 1, 2, 3, 4, 5].map(i => 0.19 + i * 0.10), cancel: 0.78, step: [0.02, 0.20, 0.55], parts: [0, 1, 2, 3, 4, 5].map(i => [0.12 + i * 0.10, 0.20 + i * 0.10, i % 2 ? 'LeftHand' : 'RightHand']) },
  // it is the chest that bites: both hands pull them in
  D_Bite: { keys: [k(0), k(0.15, { lean: -20, nod: -30, hip: [0, -0.20, -0.10], r: [-0.70, 1.40, 0.10], l: [0.70, 1.40, 0.10] }), k(0.30, { lean: 20, nod: -44, hip: [0, -0.26, 0.24], r: [-0.30, 1.14, 0.72], l: [0.30, 1.14, 0.72], fl: [0.28, 0.54, 16, 0, 0], fr: [-0.28, -0.30, -26, 0, 40] }), k(0.38, { lean: 2, nod: -46, hip: [0, -0.24, 0.30], r: [-0.16, 1.12, 0.42], l: [0.16, 1.12, 0.42], fl: [0.28, 0.54, 16, 0, 0], fr: [-0.28, -0.30, -26, 0, 40] }), end(0.62, { lean: 8, nod: -40, hip: [0, -0.26, 0.28], r: [-0.20, 1.08, 0.44], l: [0.20, 1.08, 0.44], fl: [0.28, 0.54, 16, 0, 0], fr: [-0.28, -0.30, -26, 0, 40] }), end(0.92)], hit: 0.35, cancel: 0.70, step: [0.14, 0.34, 0.85], limb: 'RightHand' },
  D_Howl: { keys: [k(0), k(0.26, CLUTCH), end(0.44, CLUTCH, { hip: [0, -0.34, 0] }), k(0.56, ARCH), ...[0, 1, 2, 3, 4, 5].map(i => jerk(0.66 + i * 0.11, ARCH, i % 2 ? 0.4 : -0.4, { hip: [0, -0.18, 0.14] })), end(1.56)], hit: 0.55, cancel: 1.36, step: [0, 0.1, 0] },
  // the takeover: it hits from the inside, bends the back the wrong way, drops on all fours, looks up, and stands roaring
  D_Turn: { keys: [{ ...REST, t: 0 }, k(0.16, CLUTCH), k(0.40, CLUTCH, { hip: [0, -0.40, 0], lean: 54 }), jerk(0.52, CLUTCH, 1), jerk(0.64, CLUTCH, -1), jerk(0.76, CLUTCH, 1, { hip: [0, -0.42, 0], lean: 56 }), k(TURN.snap - 0.05, CLUTCH, { hip: [0, -0.44, 0], lean: 60 }), k(TURN.snap + 0.07, ARCH, { hip: [0, 0.02, 0.10] }), jerk(1.18, ARCH, 1), jerk(1.30, ARCH, -1), jerk(1.42, ARCH, 0.8), k(TURN.maw + 0.03, ARCH, { lean: -44, hip: [0, -0.10, 0.20], r: [-0.76, 1.24, -0.34], l: [0.76, 1.24, -0.34] }), jerk(1.76, ARCH, -0.8), jerk(1.90, ARCH, 0.6),
    k(TURN.arms - 0.03, ON4, { nod: 16 }), k(TURN.arms + 0.10, ON4, { nod: 20, hip: [0, -0.48, -0.04] }), end(TURN.eyes, ON4, { nod: 10 }), end(TURN.look - 0.04, ON4, { nod: 12 }), k(TURN.look + 0.04, ON4, { nod: -46, look: 14, roll: 8 }), end(TURN.roar - 0.06, ON4, { nod: -50, look: 16, roll: 12 }), k(TURN.roar + 0.12, ROAR), jerk(3.32, ROAR, 0.3), jerk(3.46, ROAR, -0.3), jerk(3.60, ROAR, 0.3), jerk(3.74, ROAR, -0.2), end(TURN.end)], cancel: TURN.end - 0.02 },
  D_Snap: { keys: [k(0, CLUTCH, { r: [-0.10, 1.40, 0.16], l: [0.10, 1.40, 0.16] }), jerk(0.12, CLUTCH, 0.7, { r: [-0.12, 1.36, 0.16], l: [0.12, 1.36, 0.16] }), jerk(0.24, CLUTCH, -0.7, { r: [-0.12, 1.36, 0.16], l: [0.12, 1.36, 0.16] }), end(0.36, CLUTCH, { hip: [0, -0.38, 0], r: [-0.12, 1.28, 0.18], l: [0.12, 1.28, 0.18] }), k(0.48, { ...REST, yaw: 0, twist: 0, lean: -8, nod: -10, hip: [0, 0.0, 0.04], r: [-0.62, 0.94, 0.10], l: [0.62, 0.94, 0.10], fl: [0.24, 0.16, 18, 0, 0], fr: [-0.24, -0.16, -20, 0, 0] }), end(0.90, { ...REST, yaw: 0, twist: 0, lean: -4, nod: 0, r: [-0.52, 0.92, 0.12], l: [0.52, 0.92, 0.12], fl: [0.24, 0.16, 18, 0, 0], fr: [-0.24, -0.16, -20, 0, 0] })], cancel: 0.70 },
};
const path = ([a, b, far], T) => Array.from({ length: Math.ceil(T * 60) + 1 }, (_, i) => far * THREE.MathUtils.smoothstep(i / 60, a, b));

let made = null;
export function teachDemon(n) {
  if (n.moves.D_Rake) return; if (!made) {
    made = {}; const P = new Poser(n);
    for (const [name, m] of Object.entries(MOVES)) { const T = m.keys.at(-1).t, last = m.hits?.at(-1) ?? m.hit, first = m.hits?.[0] ?? m.hit; made[name] = [P.clip(name, m.keys, T, 40), { loop: false, hit: last, hits: m.hits, cancel: m.cancel, root: m.step && path(m.step, T), ...(m.limb || m.parts ? { limb: m.limb || m.parts[0][2], parts: m.parts, trail: [Math.max(0, first - 0.11), last + 0.08] } : {}) }]; }
  }
  for (const [name, [clip, info]] of Object.entries(made)) n.learn(name, clip, info);
}
