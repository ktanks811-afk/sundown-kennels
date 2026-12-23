// How a body moves when something terrible happens to it, see horror.js.
//   teachHorror(ninja)     gives a ninja the moves H_...:  Bitten and Bite (a demon at the neck), Draw (a blade out of the own arm), Grow (a new arm), Rip and Pierced (a heart), Curl and Rise (out of the old skin)
//   WHEN                   when things happen in them, in seconds
import * as THREE from 'three';
import { Poser, REST } from './ninja-poses.js';
export const WHEN = { draw: 0.62, grow: 0.62, pierce: 0.36, out: 1.05, crush: 2.15 };
const S = { ...REST, yaw: 0, twist: 0, fl: [0.20, 0.16, 16, 0, 0], fr: [-0.20, -0.14, -22, 0, 0], r: [-0.34, 0.92, 0.14], l: [0.34, 0.92, 0.14] }, k = (t, ...p) => Object.assign({ ...S }, ...p, { t }), end = (t, ...p) => ({ ...k(t, ...p), hold: true });
const FIGHT = { hip: [0, -0.10, 0], lean: 16, nod: 22, roll: -14, r: [-0.16, 1.50, 0.02], l: [0.20, 1.50, 0.10], look: 24 }, HUNCH = { hip: [0, -0.26, 0], lean: 46, nod: 26, r: [0.20, 1.06, 0.30], l: [0.26, 1.04, 0.20] }, OPEN = { hip: [0, -0.06, 0.04], lean: -16, nod: -34, r: [-0.60, 0.94, -0.06], l: [0.62, 1.34, 0.22] };
const HOLD = { yaw: -12, twist: -10, r: [0.02, 1.26, 0.34], l: [0.12, 1.30, 0.46], look: 0, nod: 16, lean: 10, hip: [0, -0.08, 0] }, THRUST = { yaw: 34, twist: 30, look: -20, lean: 20, hip: [0, -0.14, 0.18], r: [-0.02, 1.28, 0.62], l: [0.34, 1.10, -0.06], fl: [0.20, -0.14, 16, 0, 20], fr: [-0.18, 0.44, 0, 0, 0] }, SHOW = { yaw: -14, twist: -10, lean: -4, nod: -14, r: [-0.24, 1.66, 0.36], l: [0.36, 0.96, 0.06] };
const HANG = { hip: [0, -0.02, -0.04], lean: -10, nod: 26, r: [-0.30, 1.22, 0.40], l: [0.30, 1.22, 0.40], fl: [0.16, 0.10, 12, 0, 26], fr: [-0.16, 0.02, -12, 0, 30] }, BALL = { hip: [0, -0.44, 0], lean: 66, nod: 40, r: [0.14, 0.66, 0.34], l: [-0.14, 0.70, 0.36], fl: [0.18, 0.16, 16, 0, 26], fr: [-0.18, -0.08, -16, 0, 34] };
const shake = (t, base, s, m = {}) => k(t, base, { roll: (base.roll || 0) + 7 * s, twist: (base.twist || 0) + 12 * s, ...m });
const MOVES = {
  H_Bitten: { keys: [k(0), k(0.10, FIGHT, { lean: 26 }), ...[0, 1, 2, 3, 4, 5, 6].map(i => shake(0.26 + i * 0.17, FIGHT, i % 2 ? 1 : -1, { hip: [0.03 * (i % 2 ? 1 : -1), -0.12 - 0.012 * i, 0] })), k(1.52, HUNCH, { lean: 54 }), k(1.68, OPEN, { l: [0.66, 1.06, -0.20], r: [-0.66, 1.10, -0.20] }), end(2.0, HUNCH, { r: [0.10, 1.48, 0.12] }), end(2.6, HUNCH, { r: [0.10, 1.48, 0.12], hip: [0, -0.30, 0] })], cancel: 2.55 },
  H_Bite: { keys: [k(0), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => shake(0.10 + i * 0.17, { lean: 30, nod: 24, hip: [0, -0.02, 0.10], r: [-0.22, 1.36, 0.46], l: [0.22, 1.36, 0.46], look: -14 }, i % 2 ? 0.7 : -0.7)), end(1.5, { lean: 22, hip: [0, -0.02, 0.10], r: [-0.22, 1.36, 0.46], l: [0.22, 1.36, 0.46] })], cancel: 1.45 },
  H_Draw: { keys: [k(0), k(0.20, HOLD), shake(0.32, HOLD, 0.5), shake(0.42, HOLD, -0.5), k(0.54, HOLD, { r: [-0.10, 1.32, 0.36], lean: 16 }), k(WHEN.draw + 0.08, { yaw: -34, twist: -30, look: 30, lean: 2, nod: -10, hip: [0, -0.14, 0], r: [-0.66, 1.50, 0.10], w: [-0.5, 0.8, 0.2], l: [0.30, 1.14, 0.44] }), end(1.15, { yaw: -26, twist: -20, look: 24, hip: [0, -0.10, 0], r: [-0.52, 1.10, 0.10], w: [-0.4, 0.3, 0.8], l: [0.30, 1.06, 0.34] })], cancel: 1.1 },
  H_Grow: { keys: [k(0), k(0.18, HUNCH), shake(0.30, HUNCH, 0.8), shake(0.42, HUNCH, -0.8), k(WHEN.grow - 0.08, HUNCH, { lean: 58, hip: [0, -0.34, 0] }), k(WHEN.grow + 0.12, OPEN), shake(0.90, OPEN, 0.4), shake(1.04, OPEN, -0.4), end(1.45, { ...OPEN, lean: -4, nod: -10, l: [0.46, 1.30, 0.40] })], cancel: 1.4 },
  H_Rip: { keys: [k(0), k(0.22, { yaw: -40, twist: -34, look: 30, lean: 2, hip: [0, -0.08, -0.10], r: [-0.40, 1.24, -0.30], l: [0.20, 1.26, 0.40] }), k(WHEN.pierce + 0.02, THRUST), end(0.80, THRUST, { lean: 24 }), k(WHEN.out, { ...THRUST, yaw: -10, twist: -16, lean: 0, r: [-0.28, 1.30, 0.20] }), end(1.45, SHOW), end(WHEN.crush, SHOW), k(WHEN.crush + 0.10, SHOW, { r: [-0.24, 1.60, 0.38], lean: 2 }), end(4.4, SHOW, { r: [-0.30, 1.40, 0.34] })], cancel: 4.35 },
  H_Pierced: { keys: [k(0), k(WHEN.pierce, { lean: 8 }), k(WHEN.pierce + 0.08, HANG), shake(0.62, HANG, 0.5), shake(0.78, HANG, -0.4), k(WHEN.out, HANG, { lean: 18, hip: [0, -0.04, 0.08] }), end(1.36, { ...HUNCH, r: [0.02, 1.22, 0.24], l: [0.10, 1.26, 0.26] })], cancel: 1.35 },
  H_Curl: { keys: [k(0), k(0.25, HUNCH), shake(0.42, HUNCH, 0.7), shake(0.58, HUNCH, -0.7), k(0.80, BALL), shake(0.95, BALL, 0.4), end(1.12, BALL), end(1.6, BALL)], cancel: 1.55 },
  H_Rise: { keys: [end(0, BALL), end(0.30, BALL), k(0.75, HUNCH, { lean: 20 }), k(1.02, OPEN, { l: [0.62, 1.10, -0.10], r: [-0.62, 1.10, -0.10] }), shake(1.18, OPEN, 0.3), end(1.6, { ...S, lean: 4 })], cancel: 1.55 },
};
let made = null;
export function teachHorror(n) {
  if (n.moves.H_Grow) return; if (!made) { made = {}; const P = new Poser(n); for (const [name, m] of Object.entries(MOVES)) made[name] = [P.clip(name, m.keys, m.keys.at(-1).t, 40), { loop: false, cancel: m.cancel }]; }
  for (const [name, [clip, info]] of Object.entries(made)) n.learn(name, clip, info);
}
