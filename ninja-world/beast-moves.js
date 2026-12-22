// How the giant beasts move: walking and running on any number of legs, and the big moves, blended into each other. Used by beasts.js.
//   move.speed, move.turn        heights per second ahead, and how sharply it turns (-1 to 1)
//   move.play('swipeL')          starts a move; move.name and move.t say where it is, move.hits holds the moments its blow lands
//   move.air = true              no ground under it: it swims, gallops or flaps through the air
//   move.look(yaw, pitch)        where the head turns
//   move.onStep = leg => {}      a foot comes down
// A move is a table of moments [time, { channel: value }]. Channels it leaves out go back to rest. Angles in radians, lengths in beast units.
//   x y z pitch yaw roll   the whole body      sp sy sr   chest against hips      np ny   neck      hp hy hr   head      jaw
//   L R   hand or front paw, moved [x out, y up, z ahead] from rest      LL RL   back foot      lh rh   turn of the hand      wing   0 folded to 1 up, -1 down
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = THREE.MathUtils.clamp, TAU = Math.PI * 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = u => u * u * (3 - 2 * u), snap = u => 1 - (1 - u) ** 3;

// len: how long it takes; hits: when the blow lands; cancel: from when the next one may start; hold: stays in its last pose
const QUAD = {
  swipeL: { len: 0.95, hits: [0.36], cancel: 0.56, keys: [[0.20, { z: -0.12, y: 0.10, pitch: -0.24, sy: -0.35, roll: 0.10, L: [0.22, 0.75, 0.05], np: -0.1, ny: 0.15, jaw: 0.25 }], [0.36, { z: 0.34, y: -0.05, pitch: 0.06, sy: 0.42, roll: -0.12, L: [-0.34, 0.30, 0.80], np: 0.15, jaw: 0.5 }, 1], [0.50, { z: 0.34, y: -0.10, pitch: 0.12, sy: 0.50, L: [-0.45, 0.05, 0.42], np: 0.12, jaw: 0.3 }], [0.95, {}]] },
  swipeR: { mirror: 'swipeL' },
  bite: { len: 1.0, hits: [0.42], cancel: 0.62, keys: [[0.24, { z: -0.25, y: -0.12, pitch: 0.10, np: -0.35, hp: -0.25, jaw: 0.75, L: [0.05, 0, -0.1], R: [0.05, 0, -0.1] }], [0.40, { z: 0.55, y: 0.05, pitch: -0.05, np: 0.45, hp: 0.0, jaw: 0.95, L: [0.05, 0.25, 0.3], R: [0.05, 0.25, 0.3] }, 1], [0.46, { z: 0.58, np: 0.5, hp: 0.12, jaw: 0, hr: 0.2, L: [0.05, 0, 0.25], R: [0.05, 0, 0.25] }], [0.62, { z: 0.50, np: 0.35, ny: 0.35, hr: -0.4, jaw: 0 }], [1.0, {}]] },
  slam: { len: 1.35, hits: [0.66], cancel: 0.95, keys: [[0.34, { z: -0.25, y: 0.42, pitch: -0.95, L: [0.10, 0.85, 0.35], R: [0.10, 0.85, 0.35], np: 0.35, jaw: 0.7, LL: [0.08, 0, 0.05], RL: [0.08, 0, 0.05] }], [0.50, { z: -0.20, y: 0.50, pitch: -1.02, L: [0.12, 0.95, 0.42], R: [0.12, 0.95, 0.42], np: 0.25, jaw: 0.8 }], [0.66, { z: 0.36, y: -0.26, pitch: 0.16, L: [0.12, 0, 0.32], R: [0.12, 0, 0.32], np: 0.35, jaw: 0.35 }, 1], [0.92, { z: 0.34, y: -0.22, pitch: 0.12, L: [0.12, 0, 0.32], R: [0.12, 0, 0.32], np: 0.2 }], [1.35, {}]] },
  beam: { len: 2.6, hits: [0.95], till: 2.05, cancel: 2.35, keys: [[0.55, { z: -0.22, y: -0.10, pitch: -0.12, np: -0.55, hp: -0.35, jaw: 0.35, L: [0.14, 0, 0.12], R: [0.14, 0, 0.12] }], [0.85, { z: -0.26, y: -0.14, pitch: -0.14, np: -0.62, hp: -0.40, jaw: 0.45, L: [0.16, 0, 0.14], R: [0.16, 0, 0.14] }], [0.97, { z: 0.10, y: -0.16, pitch: 0.02, np: 0.22, hp: 0.02, jaw: 0.95, L: [0.18, 0, 0.26], R: [0.18, 0, 0.26] }, 1], [2.05, { z: -0.10, y: -0.18, pitch: 0.0, np: 0.16, hp: 0.02, jaw: 0.90, L: [0.18, 0, 0.10], R: [0.18, 0, 0.10] }], [2.6, {}]] },
  roar: { len: 2.3, hits: [0.62], cancel: 1.9, keys: [[0.45, { y: -0.20, z: -0.18, pitch: 0.16, np: 0.55, hp: 0.35, L: [0.12, 0, 0.1], R: [0.12, 0, 0.1] }], [0.68, { y: 0.08, z: 0.05, pitch: -0.24, np: -0.50, hp: -0.42, jaw: 1.0, L: [0.16, 0, 0.12], R: [0.16, 0, 0.12] }, 1], [1.75, { y: 0.04, z: 0.03, pitch: -0.20, np: -0.42, hp: -0.38, jaw: 0.95, L: [0.16, 0, 0.12], R: [0.16, 0, 0.12] }], [2.3, {}]] },
  hurt: { len: 0.6, hits: [], cancel: 0.36, keys: [[0.10, { z: -0.28, y: -0.08, pitch: -0.16, roll: 0.16, np: -0.35, ny: 0.4, hr: 0.3, jaw: 0.6, L: [0.1, 0.12, -0.1] }, 1], [0.6, {}]] },
  crouch: { len: 0.24, hits: [], cancel: 0.2, keys: [[0.20, { y: -0.34, pitch: 0.10, np: -0.15 }], [0.24, { y: -0.30 }]] },
  land: { len: 0.7, hits: [0.06], cancel: 0.42, keys: [[0.09, { y: -0.42, pitch: 0.12, np: 0.2, L: [0.14, 0, 0.1], R: [0.14, 0, 0.1], jaw: 0.3 }, 1], [0.7, {}]] },
};
const BIPED = {
  swipeL: { len: 1.0, hits: [0.40], cancel: 0.60, keys: [[0.24, { z: -0.10, pitch: -0.10, sy: -0.75, sp: -0.12, L: [0.30, 0.95, -0.30], R: [0.05, 0.15, 0.25], lh: -0.6, np: -0.05, ny: 0.5, jaw: 0.3 }], [0.40, { z: 0.28, y: -0.08, pitch: 0.14, sy: 0.70, sp: 0.18, L: [-0.62, 0.35, 0.95], R: [0.15, 0.1, -0.25], lh: -1.3, ny: -0.45, jaw: 0.65, RL: [0, 0, 0.22] }, 1], [0.56, { z: 0.30, y: -0.12, pitch: 0.18, sy: 0.95, sp: 0.25, L: [-0.95, -0.05, 0.62], R: [0.15, 0.1, -0.3], lh: -0.8, ny: -0.6, jaw: 0.4, RL: [0, 0, 0.22] }], [1.0, {}]] },
  swipeR: { mirror: 'swipeL' },
  bite: { len: 1.0, hits: [0.44], cancel: 0.64, keys: [[0.26, { z: -0.18, y: -0.05, sp: -0.25, L: [0.25, 0.45, -0.35], R: [0.25, 0.45, -0.35], np: -0.2, jaw: 0.4 }], [0.44, { z: 0.38, y: -0.12, pitch: 0.12, sp: 0.35, L: [-0.36, 0.62, 0.92], R: [-0.36, 0.62, 0.92], lh: -1.5, rh: -1.5, np: -0.15, jaw: 0.8 }, 1], [0.60, { z: 0.38, y: -0.12, pitch: 0.12, sp: 0.30, L: [-0.40, 0.55, 0.82], R: [-0.40, 0.55, 0.82], lh: -1.4, rh: -1.4, jaw: 0.6 }], [1.0, {}]] },
  slam: { len: 1.45, hits: [0.70], cancel: 1.0, keys: [[0.38, { z: -0.10, y: 0.06, pitch: -0.12, sp: -0.42, L: [-0.20, 1.75, 0.0], R: [-0.20, 1.75, 0.0], lh: -2.6, rh: -2.6, np: -0.3, jaw: 0.7 }], [0.54, { z: -0.08, y: 0.10, pitch: -0.16, sp: -0.50, L: [-0.22, 1.82, -0.12], R: [-0.22, 1.82, -0.12], lh: -2.8, rh: -2.8, np: -0.3, jaw: 0.8 }], [0.70, { z: 0.30, y: -0.32, pitch: 0.42, sp: 0.55, L: [-0.32, -0.42, 0.74], R: [-0.32, -0.42, 0.74], lh: -0.9, rh: -0.9, np: -0.4, jaw: 0.4 }, 1], [1.0, { z: 0.30, y: -0.30, pitch: 0.38, sp: 0.5, L: [-0.32, -0.42, 0.74], R: [-0.32, -0.42, 0.74], lh: -0.9, rh: -0.9, np: -0.45 }], [1.45, {}]] },
  beam: { len: 2.6, hits: [0.95], till: 2.05, cancel: 2.35, keys: [[0.55, { z: -0.12, y: -0.10, sp: -0.35, L: [0.32, 0.40, -0.10], R: [0.32, 0.40, -0.10], np: -0.45, hp: -0.3, jaw: 0.4 }], [0.85, { z: -0.14, y: -0.12, sp: -0.42, L: [0.36, 0.44, -0.16], R: [0.36, 0.44, -0.16], np: -0.5, hp: -0.35, jaw: 0.5 }], [0.97, { z: 0.10, y: -0.20, pitch: 0.12, sp: 0.32, L: [0.30, 0.10, -0.30], R: [0.30, 0.10, -0.30], np: -0.20, hp: -0.12, jaw: 1.0 }, 1], [2.05, { z: 0.0, y: -0.22, pitch: 0.10, sp: 0.26, L: [0.32, 0.12, -0.34], R: [0.32, 0.12, -0.34], np: -0.18, hp: -0.10, jaw: 0.95 }], [2.6, {}]] },
  roar: { len: 2.3, hits: [0.62], cancel: 1.9, keys: [[0.45, { y: -0.16, pitch: 0.12, sp: 0.55, L: [-0.35, 0.35, 0.45], R: [-0.35, 0.35, 0.45], np: 0.4, hp: 0.3 }], [0.68, { y: -0.04, pitch: -0.08, sp: -0.42, L: [0.48, 0.55, 0.0], R: [0.48, 0.55, 0.0], lh: -0.9, rh: -0.9, np: -0.45, hp: -0.35, jaw: 1.0, LL: [0.08, 0, 0], RL: [0.08, 0, 0] }, 1], [1.75, { y: -0.05, pitch: -0.06, sp: -0.36, L: [0.50, 0.50, 0.02], R: [0.50, 0.50, 0.02], lh: -0.9, rh: -0.9, np: -0.4, hp: -0.32, jaw: 0.95, LL: [0.08, 0, 0], RL: [0.08, 0, 0] }], [2.3, {}]] },
  hurt: { len: 0.6, hits: [], cancel: 0.36, keys: [[0.10, { z: -0.22, y: -0.05, pitch: -0.14, sp: -0.35, sy: 0.35, np: -0.3, ny: 0.5, hr: 0.25, jaw: 0.6, L: [0.2, 0.3, -0.1], R: [0.2, 0.2, 0.1] }, 1], [0.6, {}]] },
  crouch: { len: 0.24, hits: [], cancel: 0.2, keys: [[0.20, { y: -0.30, pitch: 0.18, sp: 0.2, L: [0.1, 0.05, -0.45], R: [0.1, 0.05, -0.45] }], [0.24, { y: -0.28, pitch: 0.18 }]] },
  land: { len: 0.75, hits: [0.06], cancel: 0.45, keys: [[0.09, { y: -0.40, pitch: 0.32, sp: 0.35, L: [-0.05, -0.32, 0.45], R: [0.3, 0.45, -0.3], np: -0.4, jaw: 0.4, LL: [0.08, 0, 0], RL: [0.08, 0, 0] }, 1], [0.32, { y: -0.36, pitch: 0.30, sp: 0.32, L: [-0.05, -0.30, 0.45], R: [0.3, 0.45, -0.3], np: -0.4 }], [0.75, {}]] },
};
const BIRD = {
  swipeL: { len: 0.95, hits: [0.38], cancel: 0.58, keys: [[0.22, { z: -0.10, y: 0.12, pitch: -0.35, wing: 0.9, LL: [0.05, 0.55, 0.15], jaw: 0.3, np: 0.2 }], [0.38, { z: 0.26, y: 0.05, pitch: -0.30, wing: -0.3, LL: [-0.05, 0.42, 0.85], jaw: 0.6, np: 0.35 }, 1], [0.54, { z: 0.28, pitch: -0.05, wing: 0.1, LL: [0, 0.05, 0.55], jaw: 0.3 }], [0.95, {}]] },
  swipeR: { mirror: 'swipeL' },
  bite: { len: 0.95, hits: [0.40], cancel: 0.58, keys: [[0.22, { z: -0.16, pitch: -0.28, np: -0.55, hp: -0.2, wing: 0.7, jaw: 0.5 }], [0.40, { z: 0.34, y: -0.08, pitch: 0.38, np: 0.55, hp: 0.15, wing: 0.25, jaw: 0.2 }, 1], [0.54, { z: 0.30, y: -0.06, pitch: 0.34, np: 0.42, jaw: 0.6, wing: 0.2 }], [0.95, {}]] },
  slam: { len: 1.4, hits: [0.70], cancel: 1.0, keys: [[0.36, { y: 0.30, z: -0.10, pitch: -0.55, wing: 1.2, np: 0.3, jaw: 0.7 }], [0.54, { y: 0.45, z: -0.10, pitch: -0.60, wing: 1.3, np: 0.3, jaw: 0.8, LL: [0, 0.2, 0], RL: [0, 0.2, 0] }], [0.70, { y: -0.18, z: 0.22, pitch: 0.28, wing: -0.75, np: -0.3, jaw: 0.4 }, 1], [0.98, { y: -0.14, z: 0.2, pitch: 0.22, wing: -0.55, np: -0.3 }], [1.4, {}]] },
  beam: { len: 2.6, hits: [0.95], till: 2.05, cancel: 2.35, keys: [[0.55, { z: -0.16, pitch: -0.40, np: -0.45, hp: -0.3, wing: 0.9, jaw: 0.4 }], [0.85, { z: -0.18, pitch: -0.45, np: -0.5, hp: -0.3, wing: 1.1, jaw: 0.5 }], [0.97, { z: 0.10, y: -0.06, pitch: 0.12, np: 0.2, hp: -0.05, wing: 0.45, jaw: 1.0 }, 1], [2.05, { z: 0, y: -0.06, pitch: 0.10, np: 0.15, hp: -0.05, wing: 0.55, jaw: 0.95 }], [2.6, {}]] },
  roar: { len: 2.3, hits: [0.62], cancel: 1.9, keys: [[0.45, { y: -0.12, pitch: 0.30, np: 0.5, hp: 0.3, wing: -0.35 }], [0.68, { y: 0.06, pitch: -0.45, np: -0.15, hp: -0.25, wing: 1.15, jaw: 1.0 }, 1], [1.75, { y: 0.04, pitch: -0.40, np: -0.12, hp: -0.25, wing: 1.0, jaw: 0.95 }], [2.3, {}]] },
  hurt: { len: 0.6, hits: [], cancel: 0.36, keys: [[0.10, { z: -0.25, pitch: -0.3, roll: 0.2, np: -0.4, ny: 0.4, wing: 0.7, jaw: 0.7 }, 1], [0.6, {}]] },
  crouch: { len: 0.24, hits: [], cancel: 0.2, keys: [[0.20, { y: -0.26, pitch: 0.2, wing: 1.1 }], [0.24, { y: -0.2, wing: 1.1 }]] },
  land: { len: 0.7, hits: [0.06], cancel: 0.42, keys: [[0.09, { y: -0.30, pitch: 0.2, np: -0.2, wing: 0.8, jaw: 0.3 }, 1], [0.7, {}]] },
};
const SPIDER = {
  swipeL: { len: 0.9, hits: [0.34], cancel: 0.54, keys: [[0.20, { z: -0.12, y: 0.10, pitch: -0.30, L: [-0.10, 1.25, 0.10], R: [0.1, 0.4, 0.05], hp: -0.1 }], [0.34, { z: 0.26, y: -0.06, pitch: 0.05, L: [-0.75, 0.10, 0.85], R: [0.1, 0.3, 0.05] }, 1], [0.48, { z: 0.26, y: -0.08, pitch: 0.08, L: [-0.80, 0, 0.72] }], [0.9, {}]] },
  swipeR: { mirror: 'swipeL' },
  bite: { len: 0.95, hits: [0.42], cancel: 0.6, keys: [[0.24, { z: -0.22, y: 0.14, pitch: -0.35, L: [0, 0.95, 0.1], R: [0, 0.95, 0.1], jaw: 0.9 }], [0.42, { z: 0.42, y: -0.12, pitch: 0.18, L: [-0.35, 0, 0.55], R: [-0.35, 0, 0.55], jaw: 0.0, hp: 0.2 }, 1], [0.58, { z: 0.40, y: -0.10, pitch: 0.16, L: [-0.35, 0, 0.5], R: [-0.35, 0, 0.5], jaw: 0.4 }], [0.95, {}]] },
  slam: { len: 1.4, hits: [0.68], cancel: 0.98, keys: [[0.36, { z: -0.20, y: 0.40, pitch: -0.85, L: [-0.10, 1.5, 0.20], R: [-0.10, 1.5, 0.20], jaw: 0.9 }], [0.52, { z: -0.20, y: 0.46, pitch: -0.92, L: [-0.10, 1.65, 0.25], R: [-0.10, 1.65, 0.25], jaw: 1 }], [0.68, { z: 0.28, y: -0.34, pitch: 0.20, L: [-0.3, 0, 0.6], R: [-0.3, 0, 0.6] }, 1], [0.95, { z: 0.26, y: -0.30, pitch: 0.16, L: [-0.3, 0, 0.6], R: [-0.3, 0, 0.6] }], [1.4, {}]] },
  beam: { len: 2.6, hits: [0.95], till: 2.05, cancel: 2.35, keys: [[0.85, { z: -0.22, y: -0.18, pitch: -0.30, hp: -0.2, jaw: 0.8 }], [0.97, { z: 0.14, y: -0.10, pitch: 0.06, hp: 0, jaw: 1 }, 1], [2.05, { z: 0.02, y: -0.12, pitch: 0.04, jaw: 0.95 }], [2.6, {}]] },
  roar: { len: 2.3, hits: [0.62], cancel: 1.9, keys: [[0.45, { y: -0.32, pitch: 0.12, hp: 0.2 }], [0.68, { y: 0.30, pitch: -0.62, L: [0.25, 1.35, 0.1], R: [0.25, 1.35, 0.1], jaw: 1 }, 1], [1.2, { y: 0.28, pitch: -0.58, L: [0.10, 1.15, 0.2], R: [0.35, 1.45, 0.05], jaw: 0.6 }], [1.75, { y: 0.28, pitch: -0.58, L: [0.35, 1.45, 0.05], R: [0.10, 1.15, 0.2], jaw: 1 }], [2.3, {}]] },
  hurt: { len: 0.6, hits: [], cancel: 0.36, keys: [[0.10, { z: -0.25, y: -0.12, pitch: -0.2, roll: 0.16, jaw: 0.8, L: [0.1, 0.4, -0.1] }, 1], [0.6, {}]] },
  crouch: { len: 0.24, hits: [], cancel: 0.2, keys: [[0.20, { y: -0.42 }], [0.24, { y: -0.38 }]] },
  land: { len: 0.7, hits: [0.06], cancel: 0.42, keys: [[0.09, { y: -0.52, pitch: 0.06, jaw: 0.6 }, 1], [0.7, {}]] },
};
const SETS = { quad: QUAD, biped: BIPED, bird: BIRD, spider: SPIDER };
const ONE = ['x', 'y', 'z', 'pitch', 'yaw', 'roll', 'sp', 'sy', 'sr', 'np', 'ny', 'hp', 'hy', 'hr', 'jaw', 'lh', 'rh', 'wing'], THREE_ = ['L', 'R', 'LL', 'RL'], SWAP = { L: 'R', R: 'L', LL: 'RL', RL: 'LL', lh: 'rh', rh: 'lh' }, TURN = new Set(['x', 'yaw', 'roll', 'sy', 'sr', 'ny', 'hy', 'hr']);
const turned = keys => keys.map(([t, p, how]) => [t, Object.fromEntries(Object.entries(p).map(([k, v]) => [SWAP[k] || k, TURN.has(k) ? -v : v])), how]);
for (const S of Object.values(SETS)) for (const k in S) if (S[k].mirror) S[k] = { ...S[S[k].mirror], keys: turned(S[S[k].mirror].keys) };
export const clipOf = (plan, name) => SETS[plan][name];

// legs: [bones, phase of the step]. The feet of a beast on four legs land one after the other when it walks and in pairs when it runs
const q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), a = V(), b = V(), c = V(), d = V(), e = V(), UP = V(0, 1, 0), X = V(1, 0, 0), E = new THREE.Euler();
export class Mover {
  constructor(beast) {
    const B = beast.bones, info = beast.info, P = this.plan = info.plan; this.b = beast; this.set = SETS[P]; this.speed = 0; this.turn = 0; this.run = 0; this.phase = 0; this.time = Math.random() * 9; this.air = false; this.flight = 0; this.name = null; this.t = 0; this.pace = 1; this.breath = 1; this.head = [0, 0]; this.want = [0, 0]; this.bob = 0;
    this.now = Object.fromEntries([...ONE.map(k => [k, 0]), ...THREE_.map(k => [k, [0, 0, 0]])]); this.from = structuredClone(this.now); this.legs = [];
    const leg = (A, S, F, o) => { const L = { hip: B[A], knee: B[S], foot: B[F], ...o, hock: o.hock && B[o.hock] }; L.rest = (L.hock || L.foot).rest.clone(); L.sole = L.foot.rest.clone(); L.l1 = L.knee.rest.distanceTo(L.hip.rest); L.l2 = L.rest.distanceTo(L.knee.rest); this.legs.push(L); return L; };
    if (P === 'quad') { for (const [s, k] of [['L', 0], ['R', 0.5]]) { leg(s + 'A', s + 'B', s + 'C', { walk: k + 0.25, run: k * 0.24, arm: s, front: 1 }); leg(s + 'T', s + 'S', s + 'P', { hock: s + 'H', walk: k, run: 0.5 + k * 0.24, arm: s + 'L' }); } }
    if (P === 'biped') { this.arms = ['L', 'R'].map((s, i) => { const L = { hip: B[s + 'A'], knee: B[s + 'B'], foot: B[s + 'C'], arm: s, side: i ? -1 : 1 }; L.rest = L.foot.rest.clone(); L.l1 = L.knee.rest.distanceTo(L.hip.rest); L.l2 = L.rest.distanceTo(L.knee.rest); return L; }); if (!info.float) for (const [s, k] of [['L', 0], ['R', 0.5]]) leg(s + 'T', s + 'S', s + 'P', { walk: k, run: k, arm: s + 'L' }); }
    if (P === 'bird') for (const [s, k] of [['L', 0], ['R', 0.5], ['M', 0.25]]) leg(s + 'T', s + 'S', s + 'P', { walk: k, run: k, arm: s + 'L' });
    if (P === 'spider') info.legs.forEach(([n, foot], i) => { for (const [s, k] of [['L', 0], ['R', 0.5]]) { const L = leg(s + n + 'A', s + n + 'B', s + n + 'C', { walk: (k + i * 0.5) % 1, run: (k + i * 0.5) % 1, arm: i ? null : s, spider: 1 }); L.out = V(foot[0] * (s === 'L' ? 1 : -1), foot[1], foot[2]).sub(L.foot.rest); } });
    this.stride = { quad: [0.42, 0.95], biped: [0.46, 0.80], bird: [0.34, 0.70], spider: [0.38, 0.62] }[P]; this.abs = new Map();
  }
  look(yaw, pitch) { this.want[0] = clamp(yaw, -0.8, 0.8); this.want[1] = clamp(pitch, -0.6, 0.6); }
  get clip() { return this.name && this.set[this.name]; } get free() { return !this.name || this.t >= this.clip.cancel; } get hits() { return this.clip?.hits || []; }
  play(name, pace = 1) { const K = this.set[name]; if (!K) return null; for (const k of ONE) this.from[k] = this.now[k]; for (const k of THREE_) for (let i = 0; i < 3; i++) this.from[k][i] = this.now[k][i]; this.name = name; this.t = 0; this.pace = pace; return K; }
  sample() {
    const N = this.now, C = this.clip; if (!C) return; let p = null, k = null; for (const q of C.keys) { if (q[0] > this.t) { k = q; break; } p = q; } k ||= C.keys.at(-1); const t0 = p ? p[0] : 0, u = clamp((this.t - t0) / Math.max(1e-3, k[0] - t0), 0, 1), w = k[2] ? u ** 2.2 : ease(u);
    for (const c of ONE) { const A = p ? p[1][c] || 0 : this.from[c]; N[c] = A + ((k[1][c] || 0) - A) * w; } for (const c of THREE_) for (let i = 0; i < 3; i++) { const A = p ? p[1][c]?.[i] || 0 : this.from[c][i]; N[c][i] = A + ((k[1][c]?.[i] || 0) - A) * w; }
  }
  // sets a bone's turn, given in the beast's own directions
  set_(bone, q) { const up = this.abs.get(bone.parent); this.abs.set(bone, q.clone()); if (up) bone.quaternion.copy(up).invert().multiply(q); else bone.quaternion.copy(q); }
  add(bone, x, y, z) { if (!bone) return; q3.setFromEuler(E.set(x, y, z, 'YXZ')); const up = this.abs.get(bone.parent); bone.quaternion.copy(q3); this.abs.set(bone, up ? up.clone().multiply(q3) : q3.clone()); }
  where(bone, out) { return out.copy(bone.home).applyQuaternion(this.abs.get(bone.parent) || q3.identity()).add(bone.parent.at || out.clone().set(0, 0, 0)); }
  // two bones reach for a point, bending toward `pole`
  reach(L, goal, pole) {
    const h = this.where(L.hip, L.hip.at ||= V()); a.copy(goal).sub(h); let l = a.length(); const far = (L.l1 + L.l2) * 0.998; if (l > far) { a.multiplyScalar(far / l); l = far; } const low = Math.abs(L.l1 - L.l2) * 1.02 + 0.02; if (l < low) { a.setLength(low); l = low; }
    const cos = clamp((L.l1 * L.l1 + l * l - L.l2 * L.l2) / (2 * L.l1 * l), -1, 1), n = b.copy(a).divideScalar(l); c.copy(pole).addScaledVector(n, -pole.dot(n)); if (c.lengthSq() < 1e-6) c.set(0, 0, 1); c.normalize();
    d.copy(n).multiplyScalar(L.l1 * cos).addScaledVector(c, L.l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));                     // hip to knee
    this.aim(L.hip, e.copy(L.knee.rest).sub(L.hip.rest), d); (L.knee.at ||= V()).copy(h).add(d); e.copy(h).add(a).sub(L.knee.at); const to = e.clone(); this.aim(L.knee, e.copy(L.rest).sub(L.knee.rest), to); return (L.end ||= V()).copy(L.knee.at).add(to);
  }
  aim(bone, was, is) { q1.setFromUnitVectors(was.normalize(), X.clone().copy(is).normalize()); this.set_(bone, q1); }
  update(dt) {
    const B = this.b.bones, N = this.now, P = this.plan, float = this.b.info.float; this.time += dt; const T = this.time;
    if (this.name) { this.t += dt * this.pace; this.sample(); if (this.t >= this.clip.len) { this.name = null; for (const k of ONE) N[k] = 0; for (const k of THREE_) N[k].fill(0); } }
    const S = Math.abs(this.speed), going = Math.min(1, S / 0.35), run = this.run = damp(this.run, clamp((S - 0.9) / 1.1, 0, 1), 6, dt), fly = this.flight = damp(this.flight, this.air ? 1 : 0, 5, dt), len = this.stride[0] + (this.stride[1] - this.stride[0]) * run, duty = 0.62 - 0.22 * run; this.go_ = damp(this.go_ || 0, going, 8, dt); const G = this.go_;
    const beat = this.air ? (P === 'bird' ? 0.95 : 0.75 + 0.5 * run) : S * duty / (len || 1); this.phase = (this.phase + dt * beat * (this.speed < 0 ? -1 : 1) + 1) % 1; const ph = this.phase * TAU; for (const i of [0, 1]) this.head[i] = damp(this.head[i], this.want[i], 5, dt);
    // the whole body: breathing, the weight shifting from step to step, leaning into turns
    const br = Math.sin(T * 1.5) * 0.012 * this.breath, gallop = P === 'quad' ? run : 0, bounce = G * (P === 'quad' ? 0.030 + 0.07 * run : P === 'spider' ? 0.015 : 0.045 + 0.03 * run), tw = P === 'quad' && run > 0.4 ? 1 : 2; let y = br + N.y + Math.sin(ph * tw + 0.6) * bounce * (1 - fly * 0.4) - 0.05 * run, z = N.z, pitch = N.pitch + Math.sin(ph + 0.4) * 0.13 * gallop * G, roll = N.roll + this.turn * -0.20 * (0.4 + run), yaw = N.yaw;
    if (P === 'biped') { pitch += 0.10 * G + 0.20 * run; roll += Math.sin(ph) * 0.045 * G * (1 - fly); yaw += Math.sin(ph) * 0.08 * G * (1 - fly); if (float) { y += 0.18 + Math.sin(T * 1.2) * 0.05; pitch += 0.12 * run; } } if (P === 'bird') { pitch += 0.12 * run + fly * 0.42; roll += Math.sin(ph) * 0.05 * G * (1 - fly); y += fly * Math.sin(ph) * -0.10; } if (P === 'biped' && fly) pitch += fly * 0.35 * run;
    if (fly > 0.01 && P !== 'bird') y += fly * Math.sin(T * 1.7) * 0.05;
    this.abs.clear(); const root = B.body; root.at = V(root.rest.x + N.x, root.rest.y + y, root.rest.z + z); root.position.copy(root.at); this.set_(root, q0.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')));
    const wave = Math.sin(ph + 1.8) * 0.16 * gallop * G; for (const n of ['chest', 'hips', 'neck', 'neck2', 'head', 'jaw']) { const k = B[n]; if (!k) continue; this.where(k, k.at ||= V());
      if (n === 'chest') this.add(k, N.sp + br * 1.6 - wave + (P === 'biped' ? Math.sin(ph * 2) * 0.03 * G : 0), N.sy + this.turn * 0.14 - (P === 'biped' ? Math.sin(ph) * 0.16 * G * (1 - fly) : 0), N.sr); else if (n === 'hips') this.add(k, wave, -this.turn * 0.10 - (P === 'quad' ? N.sy * 0.25 : 0), 0);
      else if (n === 'neck') this.add(k, N.np * (B.neck2 ? 0.6 : 1) - pitch * 0.55 + this.head[1] * 0.4 + br + Math.sin(T * 0.9) * 0.02 + 0.20 * gallop - (P === 'bird' ? fly * 0.1 : 0), N.ny * 0.7 + this.head[0] * 0.45 + this.turn * 0.2, 0); else if (n === 'neck2') this.add(k, N.np * 0.5 + Math.sin(T * 0.9 - 0.8) * 0.03 + 0.1 * gallop, N.ny * 0.3 + this.head[0] * 0.25, 0);
      else if (n === 'head') this.add(k, N.hp - pitch * 0.35 + this.head[1] * 0.6 - 0.12 * gallop + Math.sin(T * 0.7) * 0.02 + (P === 'biped' ? -0.3 * run - (N.sp || 0) * 0.45 : 0), N.hy + this.head[0] * 0.55 + (N.ny || 0) * 0.3 + Math.sin(T * 0.43) * 0.05 - (P === 'biped' ? (N.sy || 0) * 0.55 : 0), N.hr); else this.add(k, 0.07 + Math.max(0, N.jaw) * 0.62 + 0.10 * run + br, 0, 0); }
    for (const [s, k] of [['LJ', 1], ['RJ', -1]]) if (B[s]) { this.where(B[s], B[s].at ||= V()); this.add(B[s], -0.25 * N.jaw + Math.sin(T * 3 + k) * 0.04, k * 0.45 * N.jaw, k * 0.3 * N.jaw); }
    // legs: planted while they carry, lifted while they swing; in the air they trail, or go on galloping
    const goal = V(), pole = V(); for (const L of this.legs) {
      const u = (this.phase + (L.walk + ((run > 0.5 ? L.run : L.walk) - L.walk))) % 1, plant = u < duty, k = plant ? 0.5 - u / duty : -0.5 + ease((u - duty) / (1 - duty)), up = plant ? 0 : Math.sin((u - duty) / (1 - duty) * Math.PI), lift = (0.16 + 0.14 * run) * (P === 'spider' ? 1.5 : 1), side = Math.sign(L.rest.x), O = L.arm && N[L.arm];
      if (plant && L.up && G > 0.4 && !this.air && this.onStep) this.onStep(L); L.up = !plant;                // a foot comes down
      goal.copy(L.rest); goal.z += k * len * G * (P === 'spider' ? 1 : 1) + this.turn * side * -0.0; goal.y += up * lift * G; if (P === 'spider') goal.x += side * 0.03 * Math.sin(T * 1.3 + L.walk * 9) * (1 - G);
      if (fly > 0.01) { const back = P === 'bird' ? [-0.30, 0.30] : P === 'biped' ? [-0.22, 0.10] : P === 'spider' ? [-0.05, 0.12] : L.front ? [0.10, 0.18] : [-0.22, 0.12], w = P === 'quad' ? 0.55 + 0.45 * run : 0.2; goal.z += fly * (back[0] * (0.35 + 0.65 * run) - k * len * G * (1 - w)); goal.y += fly * (back[1] + y); }
      if (O) { goal.x += O[0] * side; goal.y += O[1]; goal.z += O[2]; }
      if (L.hock) { const tilt = (plant ? -0.25 : 0.55) * up * G + Math.max(0, -y) * 0.9 + fly * 0.5; e.copy(L.rest).sub(L.foot.rest); this.hockTurn = tilt; goal.sub(L.rest).add(L.foot.rest).add(e.applyAxisAngle(UP.clone().set(1, 0, 0), tilt)); }
      pole.copy(P === 'spider' ? V(L.rest.x * 0.15, 1, 0) : L.front ? V(side * 0.10, 0, -1) : P === 'biped' ? V(side * 0.30, 0, 1) : V(side * 0.12, 0, 1)); const end = this.reach(L, goal, pole);
      if (L.hock) { this.set_(L.hock, q1.setFromAxisAngle(UP.clone().set(1, 0, 0), this.hockTurn)); this.set_(L.foot, q1.setFromAxisAngle(UP.clone().set(1, 0, 0), up * 0.9 * G + fly * 0.7)); }
      else if (L.spider) { d.copy(goal).sub(L.rest); this.set_(L.foot, q1.setFromAxisAngle(V(0, 0, 1), side * -0.25 * up * G + (O ? side * clamp(O[1], 0, 1) * 0.5 : 0) + fly * side * 0.4)); }
      else { const lash = O ? clamp(O[1] * 1.1, 0, 1.2) : 0; this.set_(L.foot, q1.setFromAxisAngle(UP.clone().set(1, 0, 0), (L.front ? 1 : 0.6) * up * G * (0.7 + 0.6 * run) + fly * (L.front ? 0.5 : 0.8) - (L.front ? lash * 0.9 : lash * 0.5))); }
    }
    if (this.arms) for (const L of this.arms) { const O = N[L.arm], s = L.side, sw = Math.sin(ph + (s > 0 ? Math.PI : 0)) * G * (1 - fly * 0.8); this.where(L.hip, L.hip.at ||= V());
      goal.copy(L.rest).sub(B.chest.rest).applyQuaternion(this.abs.get(B.chest)).add(B.chest.at); goal.x += s * (0.02 * Math.sin(T * 1.1 + s) + 0.04 * G); goal.z += sw * (0.22 + 0.22 * run); goal.y += Math.abs(sw) * 0.10 + 0.12 * run; if (fly) { goal.z -= fly * (0.35 * run); goal.x += fly * s * 0.16; goal.y += fly * 0.14; } goal.x += O[0] * s; goal.y += O[1]; goal.z += O[2];
      this.reach(L, goal, V(s * 0.75, -0.15, -1)); q2.copy(this.abs.get(L.knee)); q1.setFromAxisAngle(UP.clone().set(1, 0, 0), N[s > 0 ? 'lh' : 'rh'] * 0.75 + 0.1 * Math.sin(T * 0.8)); this.set_(L.foot, q3.copy(q2).slerp(Q(), 0.45).multiply(q1)); }
    // wings: folded on the ground, beating in the air
    if (B.LWA) { const flap = Math.sin(ph), open = clamp(fly + Math.max(0, N.wing) * 0.9 + 0.12 * run, 0, 1), lag = Math.sin(ph - 0.9), fold = 1 - open, wd = N.wing; for (const s of [1, -1]) { const p = s > 0 ? 'L' : 'R', W = [B[p + 'WA'], B[p + 'WB'], B[p + 'WC']]; W.forEach(k => k && this.where(k, k.at ||= V()));
      const bird = P === 'bird', f = bird ? 1 : 0.8; for (const k of W) if (k) this.where(k, k.at); this.add(W[0], 0, s * (0.62 * fold), s * (-0.52 * fold + fly * f * (0.12 + 0.62 * flap) + wd * 0.75 + br * 2)); this.where(W[1], W[1].at); this.add(W[1], 0, s * (bird ? 0.72 * fold : 0.95 * fold), s * ((bird ? -0.62 : -0.35) * fold + fly * f * 0.42 * lag + wd * 0.30)); if (W[2]) { this.where(W[2], W[2].at); this.add(W[2], 0, s * 0.62 * fold, s * (-0.30 * fold + fly * 0.35 * Math.sin(ph - 1.5) + wd * 0.2)); } } }
  }
}
