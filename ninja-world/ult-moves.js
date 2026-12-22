// How a self-made ultimate is moved: eight ways to gather the power, and the five ways to let it go.
//   teachUlt(ninja, 'sky', 'orb')     gives a fighter U_sky and UR_throw. Built the first time they are needed, then shared
//   CHARGE seconds of gathering, then the release; its blow leaves the body at LEAVE seconds
// Same short pose descriptions as poses.js; see REST in ninja-poses.js for what a pose holds.
import { Poser, REST } from './ninja-poses.js';
export const CHARGE = 2.05, LEAVE = 0.30;
const S = { ...REST, hip: [0, -0.04, 0], r: [-0.20, 1.10, 0.30], l: [0.20, 1.16, 0.32], w: [0, 0.8, 0.5] }, k = (t, ...p) => Object.assign({ ...S }, ...p, { t }), end = (t, ...p) => ({ ...k(t, ...p), hold: true });
const FLAT = { yaw: 0, twist: 0, lean: 0, fl: [0.15, 0.04, 14, 0, 0], fr: [-0.15, 0, -14, 0, 0] }, WIDE = { yaw: 0, twist: 0, fl: [0.36, 0.05, 28, 0, 0], fr: [-0.36, 0, -28, 0, 0] }, LUNGE = { yaw: -20, twist: 8, fl: [0.18, 0.50, 6, 0, 0], fr: [-0.22, -0.46, -46, 0, 34] };
const air = (h, a = 40) => ({ fl: [0.13, 0.12, 6, h, a], fr: [-0.13, -0.10, -6, h - 0.10, a + 12] });
// a pose that trembles while the power builds: faster and harder towards the end
const shake = (from, to, p, n = 10, much = 1) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), s = i % 2 ? 1 : -1, h = p.hip || S.hip, m = much * (0.4 + u); return k(from + (to - from) * u ** 0.8, p, { hip: [h[0] + 0.006 * s * m, h[1] - 0.04 * u * much, h[2]], lean: (p.lean || 0) + (1.6 * s + 4 * u) * m, nod: (p.nod || 0) + 2 * s * m, roll: 1.2 * s * m, r: p.r.map((v, j) => v + 0.010 * s * m * (j ? 1 : -1)), l: p.l.map((v, j) => v - 0.010 * s * m * (j ? 1 : -1)) }); });
const SEAL = { ...FLAT, hip: [0, -0.10, 0], lean: 8, nod: 6, r: [-0.045, 1.24, 0.36], l: [0.045, 1.24, 0.36], w: [0, 1, 0.1] };

export const POSES = {
  // five quick signs, the last one held in front of the face
  signs: () => [k(0), k(0.18, SEAL), k(0.30, SEAL, { r: [-0.05, 1.34, 0.32], l: [0.05, 1.18, 0.38], twist: -7 }), k(0.42, SEAL, { r: [-0.05, 1.16, 0.38], l: [0.05, 1.32, 0.32], twist: 7 }), k(0.54, SEAL, { r: [-0.15, 1.24, 0.32], l: [0.15, 1.24, 0.32], hip: [0, -0.14, 0] }), k(0.66, SEAL, { r: [-0.03, 1.10, 0.40], l: [0.03, 1.20, 0.40], w: [0.7, 0.7, 0] }), k(0.80, SEAL, { r: [-0.04, 1.42, 0.30], l: [0.04, 1.36, 0.32] }), ...shake(0.95, 1.95, { ...WIDE, hip: [0, -0.16, 0], lean: 10, nod: -4, r: [-0.035, 1.38, 0.32], l: [0.045, 1.30, 0.34], w: [0, 1, 0] }, 11, 0.9)],
  // both arms to the sky, carrying everything
  sky: () => { const p = { ...WIDE, hip: [0, -0.10, 0], lean: -8, nod: -30, r: [-0.32, 1.98, 0.02], l: [0.32, 1.98, 0.02], w: [0, 1, 0] }; return [k(0), k(0.26, WIDE, { hip: [0, -0.26, 0.02], lean: 20, r: [-0.34, 0.62, 0.30], l: [0.34, 0.62, 0.30] }), k(0.58, p), ...shake(0.72, 1.95, p, 12, 1)]; },
  // the hands closed round the power beside the hip, the body wound up
  hip: () => { const p = { ...LUNGE, yaw: -58, twist: -32, look: 54, hip: [0, -0.28, -0.08], lean: 8, r: [-0.44, 0.98, -0.20], l: [-0.28, 0.90, -0.06], w: [0, 0.4, -0.8] }; return [k(0), k(0.26, LUNGE, { hip: [0, -0.10, 0.06], r: [-0.06, 1.26, 0.58], l: [0.06, 1.16, 0.58] }), k(0.60, p), ...shake(0.74, 1.95, p, 12, 1)]; },
  // rises off the ground with open arms, legs hanging
  float: () => { const p = { ...FLAT, hip: [0, 0.52, 0], ...air(0.54, 44), lean: -8, nod: -14, r: [-0.64, 1.72, 0.06], l: [0.64, 1.72, 0.06], w: [-0.8, 0.3, 0.3] }; return [k(0), k(0.22, FLAT, { hip: [0, -0.30, 0], lean: 24, nod: 14, r: [-0.20, 0.80, 0.34], l: [0.20, 0.80, 0.34] }), k(0.70, p), ...Array.from({ length: 6 }, (_, i) => k(0.92 + i * 0.2, p, { hip: [0, 0.52 + 0.035 * Math.sin(i * 1.6), 0], roll: 1.5 * Math.sin(i * 2.1), r: [-0.64, 1.72 + 0.03 * (i % 2), 0.06], l: [0.64, 1.75 - 0.03 * (i % 2), 0.06] }))]; },
  // down on one knee, a palm on the ground
  ground: () => { const p = { ...LUNGE, yaw: 0, twist: -14, hip: [0, -0.52, 0.02], lean: 40, nod: -34, fl: [0.24, 0.32, 14, 0, 0], fr: [-0.20, -0.30, -18, 0, 62], r: [-0.14, 0.12, 0.54], l: [0.36, 0.72, 0.22], w: [0, -1, 0.2] }; return [k(0), k(0.28, WIDE, { hip: [0, 0.03, 0], lean: -10, nod: -10, r: [-0.24, 1.92, 0.10], l: [0.42, 1.10, 0.10], w: [0, 1, 0] }), k(0.50, p), k(0.60, p, { hip: [0, -0.56, 0.03] }), ...shake(0.74, 1.95, p, 12, 0.7)]; },
  // one arm straight up, the rest of the body quite calm
  finger: () => { const p = { ...FLAT, yaw: -14, twist: -6, hip: [0, 0, 0], lean: -2, nod: -4, look: 6, r: [-0.20, 2.02, 0.06], l: [0.24, 0.96, -0.12], w: [0, 1, 0] }; return [k(0), k(0.34, FLAT, { yaw: -10, r: [-0.34, 1.00, 0.30], l: [0.24, 0.96, -0.10], nod: 12 }), k(0.76, p), k(1.10, p, { r: [-0.20, 2.03, 0.05] }), k(1.50, p, { nod: 2, r: [-0.21, 2.02, 0.06] }), k(1.95, p, { nod: 6, look: 2 })]; },
  // legs wide, fists low, and a scream at the sky
  roar: () => { const p = { ...WIDE, hip: [0, -0.24, 0], lean: -14, nod: -36, r: [-0.56, 1.02, 0.12], l: [0.56, 1.02, 0.12], w: [-0.6, 0.6, 0.4] }; return [k(0), k(0.36, WIDE, { hip: [0, -0.36, 0.02], lean: 36, nod: 26, r: [-0.10, 0.98, 0.30], l: [0.10, 0.98, 0.30] }), k(0.62, p), ...shake(0.70, 1.95, p, 15, 1.5)]; },
  // two turns on the toes, arms drawing the power round, then a stop
  whirl: () => { const p = { ...LUNGE, hip: [0, -0.22, 0], lean: 10, nod: -8, look: 8, spin: 720, r: [-0.62, 1.40, -0.16], l: [0.26, 1.20, 0.54], w: [-0.6, 0.6, -0.2] }, o = { ...FLAT, hip: [0, 0.08, 0], r: [-0.64, 1.36, 0.02], l: [0.64, 1.36, 0.02], fl: [0.10, 0.03, 8, 0, 36], fr: [-0.10, 0, -8, 0.10, 40] }; return [k(0), k(0.20, LUNGE, { yaw: 30, twist: 24, hip: [0, -0.24, 0], r: [0.20, 1.06, 0.36], l: [0.50, 1.10, 0.0] }), k(0.52, o, { spin: 230 }), k(0.82, o, { spin: 480, r: [-0.60, 1.60, 0], l: [0.60, 1.60, 0] }), k(1.14, p), ...shake(1.26, 1.95, p, 8, 0.8).map(q => ({ ...q, spin: 720 }))]; },
};

const RELEASE = {
  // both palms forward, and the push of the beam back through the body
  push: () => { const p = { ...LUNGE, yaw: 0, twist: 0, hip: [0, -0.24, 0.10], lean: 14, nod: -8, r: [-0.05, 1.34, 0.66], l: [0.05, 1.18, 0.66], w: [0, 0.2, 1] }; return [k(0, LUNGE, { yaw: -50, twist: -28, look: 46, hip: [0, -0.26, -0.10], r: [-0.42, 1.04, -0.16], l: [-0.26, 0.96, -0.02] }), k(0.30, p, { hip: [0, -0.22, 0.14] }), ...Array.from({ length: 8 }, (_, i) => k(0.40 + i * 0.11, p, { hip: [0.006 * (i % 2 ? 1 : -1), -0.25, 0.09 - 0.012 * i], lean: 14 - 0.8 * i, r: [-0.05, 1.34 + 0.012 * (i % 2), 0.65 - 0.006 * i] })), k(1.45, p, { hip: [0, -0.22, 0.02] })]; },
  // from over the head, down and ahead with the whole back
  throw: () => { const up = { ...WIDE, hip: [0, -0.02, -0.06], lean: -20, nod: -14, r: [-0.26, 2.0, -0.10], l: [0.26, 2.0, -0.10], w: [0, 1, -0.3] }, p = { ...LUNGE, yaw: 0, twist: 0, hip: [0, -0.34, 0.16], lean: 42, nod: -26, r: [-0.16, 1.06, 0.70], l: [0.16, 1.06, 0.70], w: [0, -0.2, 1] }; return [k(0, up), k(0.12, up, { lean: -26 }), k(0.30, p, { hip: [0, -0.30, 0.18] }), k(0.44, p, { lean: 46 }), k(1.05, p, { lean: 36, hip: [0, -0.28, 0.14] }), k(1.45, p, { lean: 30, hip: [0, -0.24, 0.12] })]; },
  // one arm drops like a hammer: whatever is up there comes down
  call: () => { const up = { ...WIDE, hip: [0, 0.02, 0], lean: -10, nod: -22, twist: -14, r: [-0.26, 2.0, -0.06], l: [0.40, 1.20, 0.30], w: [0, 1, 0] }, p = { ...WIDE, hip: [0, -0.32, 0.06], lean: 28, nod: -22, twist: 12, r: [-0.20, 0.74, 0.62], l: [0.46, 1.06, -0.16], w: [0, -0.5, 0.9] }; return [k(0, up), k(0.14, up, { r: [-0.28, 2.03, -0.12] }), k(0.30, p), k(0.42, p, { hip: [0, -0.36, 0.06] }), k(1.0, p, { lean: 22 }), k(1.45, p, { lean: 18, nod: -12 })]; },
  // both hands tear it up out of the earth
  lift: () => { const low = { ...WIDE, hip: [0, -0.46, 0.02], lean: 38, nod: -16, r: [-0.26, 0.34, 0.46], l: [0.26, 0.34, 0.46], w: [0, -0.4, 0.9] }, p = { ...WIDE, hip: [0, 0.0, 0], lean: -14, nod: -18, r: [-0.36, 1.86, 0.24], l: [0.36, 1.86, 0.24], w: [0, 0.9, 0.3] }; return [k(0, low), k(0.14, low, { hip: [0, -0.52, 0.02] }), k(0.30, p, { hip: [0, 0.05, 0] }), k(0.46, p), ...Array.from({ length: 6 }, (_, i) => k(0.60 + i * 0.14, p, { r: [-0.36, 1.86 + 0.02 * (i % 2), 0.24], l: [0.36, 1.88 - 0.02 * (i % 2), 0.24] })), k(1.45, p, { lean: -8 })]; },
  // a long straight blow with everything behind it
  punch: () => { const back = { ...LUNGE, yaw: -52, twist: -34, look: 50, hip: [0, -0.24, -0.12], lean: 4, r: [-0.52, 1.22, -0.34], l: [0.10, 1.32, 0.46], w: [-0.4, 0.5, -0.8] }, p = { ...LUNGE, yaw: 24, twist: 26, look: -14, hip: [0, -0.30, 0.18], lean: 20, nod: -10, r: [-0.02, 1.30, 0.74], l: [0.34, 1.06, -0.10], w: [0, 0.1, 1] }; return [k(0, back), k(0.14, back, { hip: [0, -0.28, -0.16] }), k(0.30, p), k(0.42, p, { hip: [0, -0.32, 0.22] }), k(1.0, p), k(1.45, p, { hip: [0, -0.26, 0.14] })]; },
};
export const RELEASES = { beam: 'push', orb: 'throw', rain: 'call', beast: 'punch', blade: 'call', storm: 'lift', fist: 'punch', quake: 'lift' };

const made = new Map(), get = (n, name, keys, seconds) => { if (!made.has(name)) made.set(name, new Poser(n).clip(name, keys(), seconds, 30)); return made.get(name); };
export function teachUlt(n, pose, shape) {
  const r = RELEASES[shape] || 'push', L = [[`U_${pose}`, POSES[pose] || POSES.signs, 1.95], [`UR_${r}`, RELEASE[r], 1.45]];
  for (const [name, keys, seconds] of L) if (!n.moves[name]) n.learn(name, get(n, name, keys, seconds), { hold: true });
  return L.map(l => l[0]);
}
