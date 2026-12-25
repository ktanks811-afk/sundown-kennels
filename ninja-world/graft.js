// What a bound weapon has eaten, and how it grows into its ninja's arm.
//   new Graft(arms)            ninja-arms.js calls its step() every frame
//   graft.gulp(strain)         the weapon takes the new shape now, before the body has it
// A weapon bound to its ninja eats every soul with them, so its shape is worked out only from the ninja's own blend (ninja.soul, see strain.js) and nothing new is saved or sent:
// the biggest blood grows on the hilt (HILT), the biggest three take turns along the back of the blade (SPINE), and from the third blood on an eye opens on the hilt.
// At the last stage of the bond, in a form, flesh climbs from the handle over the fist to the elbow: fused(arms) says when.
import * as THREE from 'three';
import { Forge } from './ninja-weapons.js';
import { raceOf } from './races.js';
import { strainKey, weightOf } from './strain.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, BONE = '#f7ecd2', DARK = '#1c0d22', mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const put = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));

// where things grow on each weapon: y of the hilt, how thick it is there, and the line along the back [y, z] from the first to the last
const curve = (y0, y1, z, n = 6) => Array.from({ length: n }, (_, i) => { const y = y0 + (y1 - y0) * i / (n - 1); return [y, z(y)]; }), BLADE = u => -0.075 * u * u - 0.022;
export const SPOT = {
  katana: { hilt: 0.10, r: 0.030, back: curve(0.22, 0.86, y => BLADE((y - 0.11) / 0.88)) }, twin: { hilt: 0.075, r: 0.024, back: curve(0.16, 0.48, y => { const u = (y - 0.075) / 0.525; return -0.020 + 0.05 * u * u - 0.026 * Math.sin(u * Math.PI); }, 5), k: 0.8 },
  great: { hilt: 0.15, r: 0.060, back: curve(0.32, 1.18, () => -0.088, 7), k: 1.45 }, naginata: { hilt: 0.93, r: 0.028, back: curve(1.00, 1.32, y => -0.020 - 0.11 * ((y - 0.925) / 0.515) ** 2, 5), k: 0.95 },
  staff: { hilt: 0.72, r: 0.026, back: curve(0.28, 0.62, () => -0.016, 5) }, club: { hilt: 0.14, r: 0.032, back: curve(0.32, 0.94, y => -0.034 - 0.05 * THREE.MathUtils.smoothstep(y, 0.13, 0.85), 5), k: 1.3 },
  sickle: { hilt: 0.33, r: 0.024, back: curve(0.12, 0.27, () => -0.015, 4), k: 0.8 }, chucks: { hilt: 0.10, r: 0.018, back: curve(-0.09, 0.05, () => -0.015, 4), k: 0.6 }, ki: { hilt: 0.09, r: 0.034, back: curve(0.22, 0.76, y => -0.050 * (1 - ((y - 0.11) / 0.92) ** 4), 5) },
  living: { hilt: 0.13, r: 0.044, back: curve(0.34, 0.80, () => -0.040, 5), k: 1.1 }, shuriken: { hilt: 0.16, r: 0.030, back: curve(0.27, 0.56, y => -0.052 - 0.10 * (y - 0.36) ** 2, 4), k: 1, turns: 4 }, bone: { hilt: 0.12, r: 0.030, back: curve(0.24, 0.8, y => -0.16 * ((y - 0.12) / 0.94) ** 2 - 0.03, 5) },
};

const spike = (F, pts, r, c, n = 6, lit = 0) => F.tube(pts.map(p => V(...p)), u => r * (1 - u * 0.94), c, n, lit);
const plume = (F, l, w, c, c2) => { F.plate([[0, 0], [-l * 0.45, w * 0.75], [-l, w * 0.35], [-l * 0.62, -w * 0.45], [-l * 0.2, -w * 0.35]], 0.007, c, { rim: c2, bevel: 0.002 }); };
const rock = (F, r, c, c2, s = 1) => F.turn([[-r, r * 0.35], [-r * 0.35, r * 0.95], [r * 0.45, r * 0.85], [r, r * 0.30]], (i, j) => (i * 3 + j * s) % 4 ? c : c2, { n: 5 });
// on the hilt: the root is its middle, the blade goes up, the edge is +z. r is how thick the weapon is there
const HILT = {
  onikai(F, r, c) { for (const s of [1, -1]) { spike(F, [[0, -0.01, s * r * 0.7], [0, 0.015, s * (r + 0.055)], [0, 0.085, s * (r + 0.085)], [0, 0.165, s * (r + 0.060)]], 0.021, i => i % 5 === 4 ? c.glow : BONE, 7); } F.turn([[-0.016, r * 0.9], [0, r * 1.25], [0.016, r * 0.9]], c.deep, { n: 9, sx: 0.7, sz: 1.2 }); },
  ryuuka(F, r, c) { for (let i = 0; i < 4; i++) F.turn([[-0.03 + i * 0.020, r * 1.35 - i * 0.004], [-0.008 + i * 0.020, r * 0.95 - i * 0.004]], (a, j) => j % 2 ? c.main : c.deep, { n: 8, sx: 0.8, sz: 1.2 }); for (const s of [1, -1]) { spike(F, [[0, 0.02, s * r], [0, 0.03, s * (r + 0.06)], [0, -0.02, s * (r + 0.13)], [0, -0.075, s * (r + 0.16)]], 0.016, BONE); spike(F, [[0, 0.02, s * (r + 0.055)], [0, 0.07, s * (r + 0.075)], [0, 0.10, s * (r + 0.115)]], 0.010, BONE); } },
  kitsora(F, r, c) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.cos(a), z = Math.sin(a), l = 0.075 + 0.025 * (i % 2); F.tube([V(x * r * 0.4, 0.02, z * r * 0.8), V(x * r * 0.9, 0.005, z * (r + 0.03)), V(x * r, -l * 0.6, z * (r + 0.045)), V(x * r * 0.8, -l, z * (r + 0.030))], u => 0.020 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)) ** 0.7, i % 3 ? c.main : c.tip, 6); } for (const s of [1, -1]) F.plate([[s * r * 0.4, 0.0], [s * (r + 0.050), 0.015], [s * (r + 0.075), 0.115], [s * r * 0.7, 0.045]], 0.014, c.main, { rim: c.tip, bevel: 0.004 }); },
  tengari(F, r, c) { for (const s of [1, -1]) for (let i = 0; i < 4; i++) F.move(put(0.004 * (i % 2 ? 1 : -1), 0.012 * i - 0.015, s * r * 0.5, (s > 0 ? -1 : 1) * (0.25 + i * 0.27), s > 0 ? Math.PI : 0, 0), G => plume(G, 0.20 - i * 0.025, 0.036, i % 2 ? c.deep : c.main, c.tip)); },
  volfen(F, r, c) { for (const s of [1, -1]) { spike(F, [[0, 0, s * r * 0.8], [0, 0.03, s * (r + 0.035)], [0, 0.105, s * (r + 0.012)]], 0.017, BONE); spike(F, [[0, 0, s * r * 0.8], [0, -0.035, s * (r + 0.03)], [0, -0.085, s * (r + 0.008)]], 0.013, BONE); } for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = Math.cos(a), z = Math.sin(a); spike(F, [[x * r * 0.5, 0.01, z * r], [x * r, 0.0, z * (r + 0.03)], [x * r * 1.3, -0.06 - 0.015 * (i % 3), z * (r + 0.05)]], 0.016, i % 2 ? c.main : c.tip, 5); } },
  gorum(F, r, c) { for (const [x, y, z, k] of [[0, 0, r + 0.012, 0.040], [0, -0.01, -r - 0.018, 0.046], [0, 0.045, r - 0.002, 0.026], [0, 0.042, -r + 0.002, 0.030], [0, -0.045, r + 0.002, 0.022], [r * 0.6, 0.005, 0, 0.026], [-r * 0.6, 0.005, 0, 0.026]]) F.move(put(x, y, z, k * 40, k * 70, k * 25), G => rock(G, k, c.stone, c.deep, 2)); for (const x of [1, -1]) F.move(put(x * (r * 0.6 + 0.022), 0.006, 0, 0, 0, -x * Math.PI / 2), G => G.turn([[0, 0.014], [0.008, 0.001]], c.glow, { n: 5, lit: 2 })); },
  abyssan(F, r, c) { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4, P = Array.from({ length: 6 }, (_, i) => { const u = i / 5, b = a + u * 2.6, q = r * (0.85 + 0.25 * u) + 0.035 * u * u; return V(Math.cos(b) * q * 0.75, 0.03 - 0.17 * u + 0.05 * Math.max(0, u - 0.75) * 4, Math.sin(b) * q); }); F.tube(P, u => 0.0145 * (1 - u * 0.75), (i, j) => j % 3 ? c.main : c.tip, 6); } for (const s of [1, -1]) F.plate([[s * r * 0.6, -0.01], [s * (r + 0.085), 0.075], [s * (r + 0.062), 0.028], [s * (r + 0.088), -0.004], [s * (r + 0.045), -0.022]], 0.010, c.tip, { rim: c.main, bevel: 0.003 }); },
  kumora(F, r, c) { F.turn([[-0.030, 0.006], [-0.012, r * 1.05], [0.016, r * 0.95], [0.034, 0.010]], (i, j) => j % 2 ? c.deep : c.main, { n: 8, sx: 0.75, sz: 1.1 }); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const l = 0.10 + 0.018 * (i % 2), up = 0.075 - i * 0.045; spike(F, [[0.012 * (i % 2 ? 1 : -1), 0.012 - i * 0.010, s * r * 0.7], [0.014 * (i % 2 ? 1 : -1), up + 0.045, s * (r + l * 0.5)], [0.010 * (i % 2 ? 1 : -1), up + 0.02, s * (r + l * 0.72)], [0, up - 0.055, s * (r + l * 0.95)]], 0.0095, c.deep, 5); } for (const x of [1, -1]) for (const z of [-0.012, 0.012]) F.move(put(x * r * 0.72, 0.008, z, 0, 0, -x * Math.PI / 2), G => G.turn([[0, 0.008], [0.007, 0.001]], c.glow, { n: 6, lit: 2 })); },
  novan(F, r, c) { const n = 8, P = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = i % 2 ? r + 0.018 : r + (i % 4 ? 0.055 : 0.105); P.push([Math.cos(a) * q, Math.sin(a) * q * 0.9]); } F.plate(P, 0.012, c.main, { rim: c.tip, bevel: 0.004, lit: 1 }); for (const x of [1, -1]) F.move(put(x * 0.006, 0, 0, 0, 0, -x * Math.PI / 2), G => G.turn([[0, r * 0.75], [r * 0.45, r * 0.5], [r * 0.7, 0.001]], c.glow, { n: 9, lit: 2 })); },
  yureth(F, r, c) { const s = r * 1.15 + 0.022; F.turn([[-s * 0.9, s * 0.45], [-s * 0.35, s * 0.72], [s * 0.25, s], [s * 0.85, s * 0.72], [s * 1.1, 0.002]], c.bone, { n: 10, sx: 0.85 }); for (const x of [1, -1]) for (const z of [0.42, -0.42]) F.move(put(x * s * 0.72, s * 0.12, z * s, 0, 0, -x * Math.PI / 2), G => G.turn([[0, s * 0.27], [0.006, 0.001]], z > 0 ? c.glow : c.deep, { n: 7, lit: 2 })); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, x = Math.cos(a) * r * 0.6, z = Math.sin(a) * r; F.tube([V(x, -s * 0.6, z), V(x * 1.2, -s - 0.05, z * 1.3), V(x * 0.7, -s - 0.11, z * 0.9), V(x * 1.3, -s - 0.15 - 0.02 * (i % 2), z * 1.2)], u => 0.010 * (1 - u * 0.9), i % 2 ? c.tip : c.main, 5, 2); } },
};
// along the back: one piece, growing towards -z and a little up. l about how long, i its place in the row
const SPINE = {
  onikai: (F, l, c, i) => spike(F, [[0, 0, 0.008], [0, 0.015, -l * 0.5], [0, 0.055, -l]], l * 0.22, i % 2 ? c.glow : BONE), ryuuka: (F, l, c) => { F.plate([[0.006, -0.030], [-l, 0.055], [-l * 0.55, 0.040], [0.006, 0.050]], 0.011, c.main, { rim: c.tip, bevel: 0.004 }); },
  kitsora: (F, l, c) => { for (const [k, y, q] of [[1, 0, c.main], [0.8, 0.028, c.tip], [0.7, -0.022, c.main]]) F.tube([V(0, y, 0.006), V(0, y + 0.012, -l * 0.5 * k), V(0, y + 0.060 * k, -l * k)], u => l * 0.20 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2)), q, 6); }, tengari: (F, l, c, i) => F.move(put(0, -0.012, 0.016, -0.75), G => plume(G, l * 1.75, 0.044, i % 2 ? c.main : c.deep, c.tip)),
  volfen: (F, l, c) => { F.plate([[0.006, -0.02], [-l * 0.55, 0.012], [-l * 0.42, 0.024], [-l * 1.05, 0.072], [-l * 0.30, 0.050], [-l * 0.42, 0.040], [0.006, 0.030]], 0.012, c.glow, { rim: c.tip, bevel: 0.004, lit: 2 }); }, gorum: (F, l, c, i) => F.move(put(0, 0.01, -l * 0.18, 0.5 + i, i * 0.9, 0.3), G => rock(G, l * (0.42 + 0.10 * (i % 2)), c.stone, c.deep, 1 + i % 2)),
  abyssan: (F, l, c, i) => F.tube([V(0, 0, 0.006), V(0, 0.012, -l * 0.6), V(0, 0.050, -l * 0.95), V(0, 0.078, -l * 0.65), V(0, 0.060, -l * 0.42)], u => l * 0.17 * (1 - u * 0.75), (a, j) => j % 3 ? c.main : c.tip, 6), kumora: (F, l, c) => spike(F, [[0, 0, 0.006], [0, 0.050, -l * 0.65], [0, 0.045, -l * 0.95], [0, -0.025, -l * 1.2]], l * 0.13, c.deep, 5),
  novan: (F, l, c) => { const P = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? l * 0.16 : l * (i % 4 ? 0.42 : 0.62); P.push([Math.cos(a) * q - l * 0.30, Math.sin(a) * q]); } F.plate(P, 0.010, c.glow, { rim: c.tip, bevel: 0.003, lit: 2 }); }, yureth: (F, l, c) => F.tube([V(0, 0, 0.004), V(0, 0.030, -l * 0.35), V(0, 0.035, -l * 0.75), V(0, 0.085, -l * 1.15)], u => l * 0.16 * (1 - u) ** 0.8 + 0.0005, c.glow, 6, 2),
};
const toneOf = id => { const R = raceOf(id); return { main: R.hair[0] === '#14060a' ? '#8a1024' : mix(R.hair[0], R.glow[0], 0.45), tip: mix(R.hair[1], R.glow[1], 0.35), deep: mix(R.hair[0], '#0d0712', 0.45), glow: R.glow[0], bone: BONE, stone: mix('#7a6d66', R.hair[0], 0.3) }; };

// what the souls in `strain` make of weapon `id`; null for one that ate nobody
export function growth(id, strain, M, { turn = 0, hilt = true, spine = true } = {}) {
  const L = strain?.list, S = SPOT[id]; if (!L?.length || !S) return null; const F = new Forge(), k = S.k || 1, more = Math.min(1.35, 0.85 + 0.07 * weightOf(strain)), top = L.slice(0, 3), T = top.map(q => toneOf(q.race)), y0 = id === 'living' ? M.from.y - 0.10 : S.hilt, back = id === 'living' ? S.back.map(([y, z]) => [y, z * (0.75 + 0.25 * M.to.y)]) : S.back;
  if (hilt) F.move(put(0, y0, 0, 0, 0, 0, 0.75 + 0.25 * k * more), G => HILT[top[0].race](G, S.r / (0.75 + 0.25 * k * more), T[0]));
  if (hilt && L.length > 2) for (const x of [1, -1]) F.move(put(x * (S.r * 0.75 + 0.004), y0 + 0.008, 0, 0, 0, -x * Math.PI / 2), G => { const c = toneOf(strain.last); G.turn([[-0.004, 0.026], [0.006, 0.023]], DARK, { n: 10 }); G.turn([[0.004, 0.020], [0.013, 0.014], [0.016, 0.001]], '#fff6da', { n: 10, lit: 2 }); G.turn([[0.012, 0.0125], [0.0185, 0.001]], c.glow, { n: 8, lit: 2 }); G.turn([[0.017, 0.005], [0.0205, 0.001]], '#0a0410', { n: 6, lit: 2 }); });
  if (spine) back.forEach(([y, z], i) => { const j = i % top.length, l = (0.078 + 0.022 * Math.min(3, top[j].n)) * k * (1 - 0.35 * i / back.length); F.move(put(0, y, z), G => SPINE[top[j].race](G, l, T[j], i)); });
  const m = F.mesh(); if (turn) m.rotation.x = turn; m.userData.heat.value = M.right.userData.heat.value; return m;
}

// the flesh over one arm: g goes on the lower arm bone, whose length is `len`, and the knot on the hand
function sleeve(len, hue, strain) {
  const skin = mix(hue, '#1a0716', 0.72), pale = mix(hue, '#2a1020', 0.42), F = new Forge(), top = strain?.list?.slice(0, 3) || [];
  for (let k = 0; k < 7; k++) { const a0 = k / 7 * TAU, way = k % 2 ? 1 : -1, end = 0.10 + 0.30 * ((k * 0.37) % 1), P = Array.from({ length: 6 }, (_, i) => { const u = i / 5, a = a0 + way * u * 1.9, y = len * (1.06 - u * (1.02 - end)), r = 0.060 + 0.018 * Math.sin(u * 5 + k) + 0.012 * u; return V(Math.cos(a) * r, y, Math.sin(a) * r); }); F.tube(P, u => 0.026 * (1 - u * 0.85), k % 3 ? skin : pale, 6); F.tube(P.map(p => p.clone().multiply(V(1.28, 1, 1.28))), u => 0.0085 * (1 - u * 0.8), hue, 4, 2); }
  F.turn([[len * 0.72, 0.054], [len * 0.88, 0.078], [len * 1.02, 0.066], [len * 1.10, 0.040]], (i, j) => (i + j) % 3 ? skin : pale, { n: 11 });
  // what it ate comes out of the arm as well
  for (let i = 0; i < 4; i++) { const q = top.length ? top[i % top.length].race : 'onikai', c = toneOf(q); if (!top.length) c.glow = hue; for (const w of i < 2 ? [0.5, -0.9] : [-0.2]) F.move(new THREE.Matrix4().makeRotationY(w).multiply(put(0, len * (0.86 - i * 0.19), -0.052, 0.9)), G => SPINE[q](G, 0.165 - 0.018 * i, c, i)); }
  const K = new Forge(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, P = Array.from({ length: 6 }, (_, i) => { const u = i / 5, b = a + u * 2.4, r = 0.054 - 0.024 * u; return V(Math.cos(b) * r, -0.055 + 0.185 * u, Math.sin(b) * r); }); K.tube(P, u => 0.017 * (1 - u * 0.8), k % 2 ? skin : pale, 6); K.tube(P.map(p => p.clone().multiply(V(1.3, 1, 1.3))), u => 0.0045 * (1 - u * 0.8), hue, 4, 2); }
  return { arm: F.mesh(), knot: K.mesh() };
}

// the weapon and the arm are one: only at the last stage of the bond, in a form
export const fused = A => A.tie?.stage >= 5 && !!A.n.form && !A.n.transforming;
const free = o => { o?.removeFromParent(); o?.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); };
export class Graft {
  constructor(arms) { this.A = arms; this.parts = []; this.key = ''; this.k = 0; this.flesh = null; this.fkey = ''; this.f = 0; this.t = 0; }
  gulp(strain) { this.early = strain; this.until = this.t + 6; this.bite = 1; }
  step(dt, M) {
    const A = this.A, tie = A.tie; this.t += dt; let s = tie && M ? A.n.soul : null; if (this.early) { if (this.t > this.until || strainKey(s) === strainKey(this.early)) this.early = null; else if (tie && M) s = this.early; }
    const key = s ? `${A.id}${A.shape || 1}:${strainKey(s)}` : '';
    if (key !== this.key) { const grown = !!this.key && !!key && key.split(':')[0] === this.key.split(':')[0]; this.parts.forEach(free); this.parts = []; this.key = key; this.k = 0; this.pulse = grown ? 1 : 0; if (key) { const n = SPOT[A.id]?.turns || 0, add = (to, how) => { const m = growth(A.id, s, M, how); if (m) { to.add(m); this.parts.push(m); } }; add(M.right, { spine: !n }); for (let i = 0; i < n; i++) add(M.right, { hilt: false, turn: Math.PI / 4 + i * Math.PI / 2 }); if (M.left) add(M.left); } }
    if (this.parts.length) { this.k = Math.min(1, this.k + dt * 1.6); const u = this.k, o = u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2, w = 1 + 0.012 * Math.sin(this.t * 2.3); for (const m of this.parts) m.scale.set(Math.max(0.01, o) * w, 0.25 + 0.75 * Math.max(0.01, o), Math.max(0.01, o) * w); }
    // one body
    const on = !!M && fused(A); if (on) { const fk = `${tie.hue}${strainKey(s)}`; if (fk !== this.fkey) { this.strip(); this.fkey = fk; this.flesh = ['Right', ...(M.left ? ['Left'] : [])].map(side => { const L = A.n.model.getObjectByName(side + 'LowerArm'), H = A.n.model.getObjectByName(side + 'Hand'), q = sleeve(H.position.length(), tie.hue, s); L.add(q.arm); (side === 'Right' ? A.R : A.L).add(q.knot); return q; }); } }
    this.f = Math.min(1, Math.max(0, this.f + dt * (on ? 2.2 : -3))); if (this.flesh) { if (!on && this.f <= 0) { this.strip(); return; } const u = this.f, e = 1 - (1 - u) ** 3, beat = 1 + 0.035 * Math.max(0, Math.sin(this.t * 6.5)) ** 4, show = A.shown !== false; for (const q of this.flesh) { q.knot.visible = q.arm.visible = show; q.knot.scale.setScalar(Math.max(0.01, Math.min(1, u * 2.5)) * beat); const a = Math.max(0.01, e); q.arm.scale.set(a * beat, 1, a * beat); } }
  }
  strip() { for (const q of this.flesh || []) { free(q.arm); free(q.knot); } this.flesh = null; this.fkey = ''; }
}
