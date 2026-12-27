// The weapons and throwing tools: names, numbers and 3D models. No pictures or model files, every part is built here.
//   buildWeapon('katana')  ->  { right, left, from, to, chain }   groups with the grip at the origin, the blade along +Y and its edge towards +Z
// power, speed and reach change the fight: power multiplies damage, speed the pace of the swings, reach is added in metres.
import * as THREE from 'three';
import { GU, GLEAM, WORLDLY, rim } from './gleam.js';
export const WEAPONS = [
  { id: 'fists', name: 'Bare hands', power: 1, speed: 1, reach: 0, art: 'Ki blast', color: '#35e0e6' },
  { id: 'katana', name: 'Katana', power: 1.15, speed: 1.05, reach: 0.45, art: 'Moon splitter', color: '#8fe6ff', edge: true },
  { id: 'twin', name: 'Twin blades', power: 0.85, speed: 1.3, reach: 0.25, art: 'Thousand cuts', color: '#5dffb0', edge: true },
  { id: 'great', name: 'Great sword', power: 1.75, speed: 0.72, reach: 0.75, art: 'Earth breaker', color: '#ff3b2e', edge: true, heavy: true },
  { id: 'naginata', name: 'Naginata', power: 1.2, speed: 0.92, reach: 0.95, art: 'Storm wheel', color: '#c79bff', edge: true },
  { id: 'staff', name: 'Battle staff', power: 1, speed: 1.12, reach: 0.75, art: 'Pole vault', color: '#ffd23f' },
  { id: 'club', name: 'Oni club', power: 1.9, speed: 0.66, reach: 0.5, art: 'Meteor smash', color: '#b04dff', heavy: true },
  { id: 'sickle', name: 'Chain sickle', power: 1.05, speed: 0.98, reach: 0.4, art: 'Dragon chain', color: '#ff6ed0', edge: true },
  { id: 'chucks', name: 'Nunchaku', power: 0.95, speed: 1.22, reach: 0.4, art: 'Hurricane', color: '#ffe11f' },
  { id: 'ki', name: 'Energy blade', power: 1.3, speed: 1.12, reach: 0.5, art: 'Final cross', color: '#6fd8ff', edge: true, energy: true },
  { id: 'living', name: 'Living sword', power: 1.08, speed: 1.04, reach: 0.40, art: 'Devour', color: '#ff2f6a', edge: true },
  { id: 'shuriken', name: 'Giant shuriken', power: 1.22, speed: 0.96, reach: 0.50, art: 'Star step', color: '#ffb52e', edge: true },
];
// Not for sale: a blade pulled out of one's own arm in the middle of a fight, see horror.js. It moves like the weapon named in `like`
export const BONE_BLADE = { id: 'bone', name: 'Bone blade', power: 2.35, speed: 0.98, reach: 0.52, art: 'Marrow moon', color: '#ff4a5e', edge: true, like: 'katana' };
// The living sword grows by fighting: 20 levels, and a new body every fourth. LIFE[stage - 1]
export const LIFE = [
  { name: 'Living sword', power: 1.08, reach: 0.40, speed: 1.04 }, { name: 'Waking fang', power: 1.20, reach: 0.47, speed: 1.05, color: '#ff4d3d' }, { name: 'Hungry fang', power: 1.32, reach: 0.55, speed: 1.05, color: '#ff7a1a' }, { name: 'Beast blade', power: 1.44, reach: 0.64, speed: 1.02, color: '#c44dff' }, { name: 'Soul devourer', power: 1.60, reach: 0.75, speed: 1.0, color: '#35f0ff' },
];
export const lifeOf = (() => { const kept = {}; return stage => kept[stage] ||= { ...WEAPONS.find(w => w.id === 'living'), ...LIFE[Math.min(5, Math.max(1, stage)) - 1] }; })();
export const TOOLS = [
  { id: 'kunai', name: 'Kunai', count: 1, dmg: 40 }, { id: 'star', name: 'Throwing stars', count: 3, dmg: 18 }, { id: 'bomb', name: 'Paper bomb', count: 1, dmg: 85 },
  { id: 'smoke', name: 'Smoke bomb', count: 1, dmg: 0 }, { id: 'wind', name: 'Windmill star', count: 1, dmg: 48 }, { id: 'food', name: 'Rice ball', count: 1, dmg: 0 },
];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, sm = THREE.MathUtils.smoothstep;
const STEEL = '#dfe9fb', BRIGHT = '#ffffff', SHADE = '#8ea2cc', DARK = '#39435f', INK = '#1a1238', NAVY = '#1f2a63', RED = '#c8243a', GOLD = '#f0b440', DGOLD = '#b97a22', CREAM = '#f7edd2', WOOD = '#8a4a2a', IRON = '#4b5168';

// Collects flat-coloured faces. lit: 1 = polished metal that catches the light and takes on a form's colour, 2 = always glowing
export class Forge {
  constructor() { this.p = []; this.c = []; this.l = []; this.m = null; }
  tri(a, b, c, color, lit = 0) { const k = new THREE.Color(color); for (const v of [a, b, c]) { const q = this.m ? v.clone().applyMatrix4(this.m) : v; this.p.push(q.x, q.y, q.z); this.c.push(k.r, k.g, k.b); this.l.push(lit); } return this; }
  quad(a, b, c, d, color, lit) { return this.tri(a, b, c, color, lit).tri(a, c, d, color, lit); }
  move(m, build) { const was = this.m; this.m = was ? was.clone().multiply(m) : m; build(this); this.m = was; return this; }
  // Skin over a row of rings, each the same number of points. color(i, j) picks the colour of a face.
  loft(rings, color, lit = 0, caps = true) {
    const n = rings[0].length, C = typeof color === 'function' ? color : () => color, L = typeof lit === 'function' ? lit : () => lit;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) this.quad(rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j], C(i, j), L(i, j));
    if (caps) for (const [r, f] of [[rings[0], 0], [rings.at(-1), 1]]) { const o = V(); r.forEach(p => o.addScaledVector(p, 1 / n)); for (let j = 0; j < n; j++) f ? this.tri(o, r[j], r[(j + 1) % n], C(rings.length - 2, j), L(rings.length - 2, j)) : this.tri(o, r[(j + 1) % n], r[j], C(0, j), L(0, j)); }
    return this;
  }
  // A turned shape standing on Y. profile: [y, radius]; sx, sz squash it
  turn(profile, color, { n = 12, sx = 1, sz = 1, lit = 0, off = null } = {}) { return this.loft(profile.map(([y, r]) => Array.from({ length: n }, (_, j) => { const a = -j / n * TAU; const p = V(Math.cos(a) * r * sx, y, Math.sin(a) * r * sz); return off ? p.add(off(y)) : p; })), color, lit); }
  // A flat outline [[z, y], ...] given thickness along X, with a bevel
  plate(pts, thick, color, { bevel = 0.004, lit = 0, rim = null } = {}) {
    const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), inset = (p, k) => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dx / l * k, p[1] - dy / l * k]; }, h = thick / 2, ring = (x, k) => pts.map(p => { const q = inset(p, k); return V(x, q[1], q[0]); });
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); const rings = [ring(-h, bevel), ring(-h * 0.3, 0), ring(h * 0.3, 0), ring(h, bevel)]; if (area > 0) rings.reverse();
    this.loft(rings, rim || color, lit, false); const flatten = pts.map(p => { const q = inset(p, bevel); return new THREE.Vector2(q[0], q[1]); }); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(flatten, [])) for (const s of [-1, 1]) { const P = [a, b, d].map(i => V(s * h, flatten[i].y, flatten[i].x)), nx = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).x; nx * s > 0 ? this.tri(...P, color, lit) : this.tri(P[0], P[2], P[1], color, lit); }
    return this;
  }
  tube(pts, r, color, n = 7, lit = 0) { const cv = new THREE.CatmullRomCurve3(pts), k = pts.length * 4, fr = cv.computeFrenetFrames(k); return this.loft(Array.from({ length: k + 1 }, (_, i) => { const o = cv.getPointAt(i / k), R = typeof r === 'function' ? r(i / k) : r; return Array.from({ length: n }, (_, j) => { const a = j / n * TAU; return o.clone().addScaledVector(fr.normals[i], Math.cos(a) * R).addScaledVector(fr.binormals[i], Math.sin(a) * R); }); }), color, lit); }
  // A handle: dark core with crossed cord, the cord leaving a row of bright diamonds
  wrap(y0, y1, r, cord, gem, { sz = 1.25, rows = 0 } = {}) { const n = 16, k = rows || Math.round((y1 - y0) / 0.0085); return this.loft(Array.from({ length: k + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const a = -j / n * TAU, y = lerp(y0, y1, i / k), w = 1 + 0.06 * Math.cos(i * Math.PI / 3); return V(Math.cos(a) * r * w, y, Math.sin(a) * r * sz * w); })), (i, j) => { const u = ((j + 0.5) / n * 4) % 1 - 0.5, v = ((i + 0.5) / 7) % 1 - 0.5; return Math.abs(u) + Math.abs(v) < 0.24 ? gem : Math.abs(Math.abs(u) + Math.abs(v) - 0.5) < 0.08 ? INK : cord; }); }
  // A blade along Y. spine(y01) and edge(y01) give z, thick the width at the ridge
  blade(y0, y1, spine, edge, thick, { ridge = 0.42, body = STEEL, back = SHADE, hot = BRIGHT, line = 0.70, wave = 0, n = 26, lit = 1 } = {}) {
    const ring = i => { const u = i / n, y = lerp(y0, y1, u), a = spine(u), b = edge(u), t = thick * (typeof ridge === 'object' ? 1 : 1) * sm(1 - u, 0, 0.06) * lerp(1, 0.75, u), z = k => lerp(a, b, k), w = line + wave * Math.sin(u * 46) * 0.05; return [V(t * 0.55, y, z(0)), V(t, y, z(ridge)), V(t * 0.45, y, z(w)), V(0, y, z(1)), V(-t * 0.45, y, z(w)), V(-t, y, z(ridge)), V(-t * 0.55, y, z(0))]; };
    return this.loft(Array.from({ length: n + 1 }, (_, i) => ring(i)).map(r => r.reverse()), (i, j) => [hot, hot, body, back, body, back, back][[1, 2, 3, 4, 5, 0, 6].indexOf(j)] ?? body, lit, true);
  }
  mesh() {
    const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); f('position', this.p, 3); f('color', this.c, 3); f('lit', this.l, 1); g.computeVertexNormals();
    // the ink line grows along normals shared by touching corners, so it has no gaps
    const sum = new Map(), key = i => [0, 1, 2].map(k => Math.round(this.p[i * 3 + k] * 4000)).join(), N = g.attributes.normal, soft = new Float32Array(this.p.length); for (let i = 0; i < N.count; i++) { const k = key(i); let s = sum.get(k); if (!s) sum.set(k, s = V()); s.x += N.getX(i); s.y += N.getY(i); s.z += N.getZ(i); } for (let i = 0; i < N.count; i++) { const s = sum.get(key(i)).clone().normalize(); soft.set([s.x, s.y, s.z], i * 3); } g.setAttribute('soft', new THREE.BufferAttribute(soft, 3));
    const u = { heat: { value: new THREE.Color('#000') }, gleam: { value: -1 }, span: { value: new THREE.Vector2(0, 1) } }; g.computeBoundingBox(); u.span.value.set(g.boundingBox.min.y, g.boundingBox.max.y);
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { Object.assign(s.uniforms, u, GU);
      s.vertexShader = 'attribute float lit;varying float vLit;varying float vAlong;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit; vAlong = position.y + position.z * .8;');
      s.fragmentShader = GLEAM + WORLDLY + 'uniform vec3 heat;uniform float gleam;uniform vec2 span;varying float vLit;varying float vAlong;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float metal = step(.5, vLit) * step(vLit, 1.5), g = (vAlong - span.x) / (span.y - span.x);
        vec3 h = normalize(normalize(vViewPosition) + vec3(.25, .55, .6)); outgoingLight += metal * .45 * smoothstep(.93, .95, abs(dot(normal, h))); outgoingLight = mix(outgoingLight, vColor.rgb, .30 * metal);
        if (metal > .5) outgoingLight = outgoingLight * .42 + .95 * shineOf(worldly(normal), worldly(vViewPosition), vColor.rgb * .9 + .08, 1., .20 + .10 * step(.5, fract(vAlong * 9.)), 1.);
        outgoingLight += metal * heat; outgoingLight += metal * 1.2 * smoothstep(.07, .05, abs(g - gleam)); if (vLit > 1.5) outgoingLight = vColor.rgb * 1.1 + heat * .4; else { ${rim()} }\n#include <opaque_fragment>`); };
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; const line = new THREE.MeshBasicMaterial({ color: '#0d0b1f', side: THREE.BackSide }); line.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 soft;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + soft * .0042;'); };
    const o = new THREE.Mesh(g, line); o.frustumCulled = false; const out = new THREE.Group(); out.add(m, o); out.userData = { heat: u.heat, gleam: u.gleam }; return out;
  }
}
const RAMP = new THREE.DataTexture(new Uint8Array([120, 120, 195, 255, 255, 255]), 6, 1, THREE.RedFormat); RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.needsUpdate = true;
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
const round = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = f(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
// a flat disc lying across the handle
const guard = (F, y, f, thick, c, rim) => F.move(at(0, y, 0, 0, 0, Math.PI / 2), G => G.plate(round(32, f), thick, c, { rim, bevel: 0.005 }));
const tassel = (F, y, z, len, c, c2 = GOLD) => { F.tube([V(0, y, z), V(0.004, y - 0.02, z - 0.02), V(0, y - 0.05, z - 0.03)], 0.004, c2, 5); F.turn([[y - 0.05 - len, 0.020], [y - 0.05 - len * 0.5, 0.017], [y - 0.062, 0.010], [y - 0.05, 0.004]], (i, j) => j % 2 ? c : new THREE.Color(c).multiplyScalar(0.6), { n: 10, off: () => V(0, 0, z - 0.03) }); F.turn([[y - 0.066, 0.012], [y - 0.05, 0.012]], c2, { n: 8, off: () => V(0, 0, z - 0.03) }); };

const MAKE = {
  katana() {
    const F = new Forge(), bow = u => -0.075 * u * u; F.wrap(-0.17, 0.07, 0.0145, NAVY, CREAM); F.turn([[-0.195, 0.012], [-0.188, 0.019], [-0.17, 0.019]], GOLD, { sz: 1.3 }); F.turn([[0.066, 0.018], [0.082, 0.018]], GOLD, { sz: 1.3 });
    guard(F, 0.089, a => 0.050 + 0.007 * Math.cos(a * 4), 0.012, DGOLD, GOLD); F.turn([[0.094, 0.013], [0.125, 0.012]], GOLD, { sz: 1.7 }); tassel(F, -0.19, 0, 0.10, RED);
    F.blade(0.11, 0.99, u => bow(u) - 0.024 + 0.040 * sm(u, 0.93, 1), u => bow(u) + 0.026 - 0.010 * sm(u, 0.9, 1), 0.0085, { wave: 1, line: 0.66 }); return { right: F.mesh(), from: V(0, 0.2, 0.02), to: V(0, 0.98, -0.055) };
  },
  twin() {
    const one = () => { const F = new Forge(); F.wrap(-0.07, 0.055, 0.0135, '#0f5a52', '#c8fff0'); F.move(at(0, -0.105, 0), G => { G.loft(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU, c = V(0, Math.sin(a) * 0.030, Math.cos(a) * 0.030); return [0, 1, 2, 3, 4, 5].map(j => { const b = j / 6 * TAU; return c.clone().multiplyScalar(1 + Math.cos(b) * 0.25).add(V(Math.sin(b) * 0.0075, 0, 0)); }); }), GOLD, 0, false); });
      guard(F, 0.066, a => 0.034 + 0.012 * Math.abs(Math.cos(a)), 0.014, '#128a7a', GOLD); F.blade(0.075, 0.60, u => -0.022 + 0.05 * u * u - 0.026 * Math.sin(u * Math.PI) + 0.012 * sm(u, 0.85, 1), u => 0.020 + 0.075 * u * u + 0.010 * Math.sin(u * Math.PI * 2) - 0.028 * sm(u, 0.8, 1), 0.009, { hot: '#d6fff0', back: '#5f9d98', line: 0.62 }); return F.mesh(); };
    return { right: one(), left: one(), from: V(0, 0.12, 0.01), to: V(0, 0.59, 0.05) };
  },
  great() {
    const F = new Forge(); F.wrap(-0.34, 0.09, 0.019, '#6b1420', GOLD); F.turn([[-0.40, 0.006], [-0.385, 0.026], [-0.355, 0.030], [-0.34, 0.022]], GOLD, { n: 8 });
    F.plate([[-0.15, 0.17], [-0.17, 0.12], [-0.10, 0.10], [0, 0.085], [0.10, 0.10], [0.17, 0.12], [0.15, 0.17], [0.08, 0.155], [0, 0.18], [-0.08, 0.155]], 0.055, GOLD, { rim: DGOLD, bevel: 0.008 }); F.turn([[0, 0.001], [0.004, 0.020], [0.012, 0.024], [0.020, 0.020], [0.024, 0.001]], '#ff5a2c', { n: 10, lit: 2, off: null });
    F.move(at(0.030, 0.135, 0, 0, 0, -Math.PI / 2), G => G.turn([[0, 0.026], [0.006, 0.022], [0.012, 0.001]], '#ff5a2c', { n: 8, lit: 2 })); F.move(at(-0.030, 0.135, 0, 0, 0, Math.PI / 2), G => G.turn([[0, 0.026], [0.006, 0.022], [0.012, 0.001]], '#ff5a2c', { n: 8, lit: 2 }));
    const teeth = u => u > 0.12 && u < 0.86 ? -0.030 * (1 - ((u * 9) % 1)) : 0; F.blade(0.16, 1.42, u => -0.075 + teeth(u) - 0.02 * u + 0.16 * sm(u, 0.88, 1), u => 0.080 + 0.028 * Math.sin(u * 2.6) - 0.02 * sm(u, 0.9, 1), 0.017, { ridge: 0.30, body: '#c4cfe8', back: '#59668f', line: 0.80, n: 63 });
    // a glowing groove down the middle
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 0.30 + i * 0.20, x = s * 0.0225, w = 0.011; const P = [V(x, y, -0.03), V(x, y + 0.075, -0.03 + w), V(x, y + 0.15, -0.03), V(x, y + 0.075, -0.03 - w)]; s > 0 ? F.quad(P[0], P[3], P[2], P[1], '#ff8a3c', 2) : F.quad(...P, '#ff8a3c', 2); }
    return { right: F.mesh(), from: V(0, 0.35, 0.05), to: V(0, 1.42, 0.07) };
  },
  naginata() {
    const F = new Forge(), L = 0.92; F.turn([[-0.70, 0.004], [-0.66, 0.014], [-0.62, 0.017]], STEEL, { n: 8, lit: 1 }); F.turn([[-0.62, 0.0165], [-0.20, 0.0165], [-0.20, 0.0165], [0.20, 0.0165], [L - 0.16, 0.0165], [L - 0.02, 0.0175]], (i, j) => i === 2 ? (j % 2 ? '#4b2a86' : '#36196a') : i === 4 ? NAVY : '#2a1a4c', { n: 10 }); for (const y of [-0.60, -0.21, 0.20, L - 0.17]) F.turn([[y, 0.019], [y + 0.02, 0.019]], GOLD, { n: 10 });
    guard(F, L, a => 0.036 + 0.010 * Math.cos(a * 2) ** 2, 0.014, GOLD, DGOLD); F.blade(L + 0.005, L + 0.52, u => -0.020 - 0.11 * u * u + 0.02 * sm(u, 0.85, 1), u => 0.022 + 0.060 * Math.sin(u * 2.4) - 0.16 * u ** 3, 0.010, { wave: 0.8, line: 0.66, hot: '#f2e6ff', back: '#8d7fc4' });
    tassel(F, L - 0.02, -0.012, 0.16, '#d0308a'); tassel(F, L - 0.02, 0.045, 0.13, '#d0308a'); return { right: F.mesh(), from: V(0, L - 0.05, 0.02), to: V(0, L + 0.5, -0.06) };
  },
  staff() {
    const F = new Forge(), H = 0.86; F.turn([[-H + 0.16, 0.0175], [-0.17, 0.0175], [0.17, 0.0175], [H - 0.16, 0.0175]], (i, j) => i === 1 ? (j % 2 ? '#8c1a22' : '#6b1018') : '#c02a2e', { n: 12 });
    for (const s of [-1, 1]) { const y = v => s * v, P = [[H - 0.17, 0.021], [H - 0.15, 0.027], [H - 0.13, 0.022], [H - 0.03, 0.022], [H - 0.02, 0.029], [H, 0.029], [H + 0.012, 0.020]].map(([a, r]) => [y(a), r]); if (s < 0) P.reverse(); F.turn(P, (i, j) => (s < 0 ? 5 - i : i) === 2 ? (j % 3 ? GOLD : '#fff0a8') : i % 2 ? GOLD : DGOLD, { n: 12, lit: 1 }); F.turn([[y(0.18), 0.021], [y(0.18) + 0.022, 0.021]], GOLD, { n: 12 }); }
    return { right: F.mesh(), from: V(0, 0.35, 0), to: V(0, 0.87, 0), tail: [V(0, -0.35, 0), V(0, -0.87, 0)] };
  },
  club() {
    const F = new Forge(); F.wrap(-0.30, 0.10, 0.018, '#3a2430', '#e2574a', { sz: 1 }); F.turn([[-0.345, 0.012], [-0.335, 0.030], [-0.31, 0.030], [-0.30, 0.018]], GOLD, { n: 8 }); F.turn([[0.10, 0.024], [0.125, 0.032], [0.15, 0.026]], GOLD, { n: 8 });
    const R = y => 0.034 + 0.050 * sm(y, 0.13, 0.85) - 0.022 * sm(y, 0.98, 1.05); F.turn([0.14, 0.24, 0.36, 0.48, 0.60, 0.72, 0.84, 0.94, 1.02, 1.05].map(y => [y, R(y)]), (i, j) => (i + j) % 2 ? IRON : '#3d4258', { n: 8, lit: 1 }); for (const y of [0.30, 0.98]) F.turn([[y, R(y) + 0.007], [y + 0.03, R(y + 0.03) + 0.007]], '#b8322e', { n: 8 });
    for (let k = 0; k < 6; k++) for (let j = 0; j < 8; j++) { const y = 0.38 + k * 0.105, a = -(j + (k % 2) / 2 + 0.5) / 8 * TAU, o = V(Math.cos(a), 0, Math.sin(a)); F.move(new THREE.Matrix4().compose(o.clone().multiplyScalar(R(y) * 0.93).setY(y), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), o), V(1, 1, 1)), G => G.turn([[0, 0.0155], [0.012, 0.013], [0.036, 0.001]], (i, j) => j < 3 ? '#fff3cf' : GOLD, { n: 6, lit: 1 })); }
    return { right: F.mesh(), from: V(0, 0.4, 0), to: V(0, 1.04, 0) };
  },
  sickle() {
    const F = new Forge(); F.wrap(-0.13, 0.10, 0.0155, '#2a1440', '#ff9be0', { sz: 1.1 }); F.turn([[0.10, 0.017], [0.30, 0.016]], WOOD, { n: 10 }); F.turn([[0.285, 0.021], [0.355, 0.021], [0.375, 0.012]], GOLD, { n: 10 }); F.turn([[-0.16, 0.010], [-0.15, 0.020], [-0.13, 0.020]], GOLD, { n: 10 });
    // hooked blade: a crescent that sweeps out and down
    const n = 24, C = V(0, 0.10, 0.02), ring = i => { const u = i / n, a = lerp(95, -8, u) * Math.PI / 180, r1 = 0.265, w = lerp(0.062, 0.002, u ** 1.5), p = (r, x) => V(x, C.y + Math.sin(a) * r, C.z + Math.cos(a) * r * 1.18), t = 0.008 * (1 - u * 0.8); return [p(r1, t * 0.6), p(r1 - w * 0.4, t), p(r1 - w * 0.7, t * 0.4), p(r1 - w, 0), p(r1 - w * 0.7, -t * 0.4), p(r1 - w * 0.4, -t), p(r1, -t * 0.6)]; };
    F.loft(Array.from({ length: n + 1 }, (_, i) => ring(i)), (i, j) => [STEEL, '#ffe3f6', '#ffe3f6', '#ffe3f6', '#ffe3f6', STEEL, SHADE][j], 1); return { right: F.mesh(), from: V(0, 0.33, 0.10), to: V(0, 0.12, 0.34), chain: { from: V(0, -0.16, 0), length: 1.15, links: 26, weight: 'ball' } };
  },
  chucks() {
    const stick = (y0, y1) => { const F = new Forge(); F.turn([[y0, 0.013], [y0 + 0.02, 0.018], [y1 - 0.05, 0.0165], [y1 - 0.01, 0.0165], [y1, 0.010]], (i, j) => i === 1 ? (j % 2 ? '#20242f' : '#2d3344') : GOLD, { n: 10 }); for (const k of [0.25, 0.45, 0.65]) { const y = lerp(y0, y1, k); F.turn([[y, 0.0195], [y + 0.014, 0.0195]], '#ffe11f', { n: 10 }); } return F; };
    const a = stick(-0.12, 0.17).mesh(), b = stick(-0.29, 0.0).mesh(); return { right: a, from: V(0, 0.2, 0), to: V(0, 0.55, 0), chain: { from: V(0, 0.17, 0), length: 0.10, links: 4, stick: b, stickLength: 0.29 } };
  },
  // Flesh and dark steel. 1 sleeps, 2 opens its eye, 3 grows teeth and thorns, 4 has jaws, 5 is a beast with a burning mane
  living(s = 1) {
    const F = new Forge(), hot = ['#ff2f6a', '#ff4d3d', '#ff9a2a', '#d67bff', '#7ff6ff'][s - 1], skin = ['#4a1f3f', '#5a1c30', '#6b2418', '#3a1c5e', '#10304f'][s - 1], deep = '#1c0d22', bone = '#fff0d2', L = 0.84 + 0.115 * s, W = 0.024 + 0.013 * s, base = 0.12 + 0.012 * s;
    F.wrap(-0.18, 0.06, 0.0155, deep, hot); F.tube([V(0, -0.17, 0), V(0.012, -0.215, 0.012), V(0, -0.25, 0.035), V(-0.008, -0.26 - 0.02 * s, 0.075)], u => 0.019 * (1 - u * 0.9), skin, 7); for (const y of [-0.10, -0.02, 0.055]) F.turn([[y - 0.006, 0.015], [y, 0.021], [y + 0.006, 0.015]], skin, { n: 9, sz: 1.2 });
    F.turn([[0.05, 0.016], [0.075, 0.034 + 0.004 * s], [base, 0.040 + 0.006 * s], [base + 0.05, 0.026]], (i, j) => (i + j) % 3 ? skin : deep, { n: 10, sx: 0.62, sz: 1.35 });
    // claws that hold the blade
    for (const [z, k] of [[1, 1], [-1, 0.8]]) for (let i = 0; i < Math.min(3, 1 + (s >> 1)); i++) { const y = base - 0.01 + i * 0.03, l = (0.055 + 0.012 * s) * k; F.tube([V(0, y, z * 0.045), V(0, y + 0.012, z * (0.045 + l * 0.7)), V(0, y + 0.05 + 0.01 * s, z * (0.05 + l))], u => 0.013 * (1 - u * 0.95), i % 2 ? skin : bone, 6); }
    const wob = u => 0.012 * s * Math.sin(u * 9) * (1 - u), tooth = (u, n, d) => u > 0.10 && u < 0.90 ? d * (1 - ((u * n) % 1)) : 0, thorn = s >= 3 ? tooth : () => 0;
    F.blade(base + 0.03, base + L, u => -W * (1 + 0.5 * u) + wob(u) - thorn(u, 5 + s, 0.020 + 0.006 * s) - 0.05 * u * u + (W + 0.03) * sm(u, 0.86, 1), u => W * (1.1 + 0.9 * Math.sin(u * 2.6)) + wob(u) - 0.05 * u * u + (s >= 2 ? tooth(u, 13, 0.010 + 0.003 * s) : 0) - 0.03 * sm(u, 0.9, 1), 0.009 + 0.0016 * s, { ridge: 0.36, body: '#5a4478', back: '#2c1838', hot: s >= 5 ? '#c8fbff' : '#cbb6d8', line: 0.74, n: 78 });
    // glowing veins on both sides
    for (const x of [-1, 1]) for (let i = 0; i < 4 + s * 2; i++) { const u = 0.05 + i / (4 + s * 2) * 0.78, y = base + 0.03 + L * u, z = wob(u) - 0.05 * u * u + 0.007 * Math.sin(i * 2.1), h = 0.045, w = 0.0035 + 0.0012 * s, X = x * (0.0105 + 0.0016 * s) * (1 - u * 0.3), P = [V(X, y - h, z), V(X, y, z - w - 0.004 * (i % 2)), V(X, y + h, z + 0.006), V(X, y, z + w + 0.005 * ((i + 1) % 2))]; x > 0 ? F.quad(P[0], P[1], P[2], P[3], hot, 2) : F.quad(P[3], P[2], P[1], P[0], hot, 2); }
    if (s >= 3) for (let i = 0; i < 2 + s; i++) { const u = 0.06 + i * 0.09, y = base + 0.05 + L * u, z = -W * (1 + 0.5 * u) + wob(u); F.tube([V(0, y, z), V(0, y + 0.03, z - 0.035 - 0.008 * s), V(0, y + 0.085, z - 0.045 - 0.016 * s)], v => (0.013 + 0.001 * s) * (1 - v * 0.95), i % 2 ? bone : skin, 6); }
    const right = F.mesh(), parts = [], add = (build, at) => { const f = new Forge(); build(f); const m = f.mesh(); m.position.copy(at); right.add(m); parts.push(m); return m; };
    // eyes: a ball, a slit that looks about, and a lid
    const eyes = (s >= 4 ? [[0.062, 0.017], [0.115, 0.012]] : s >= 2 ? [[0.03, 0.016 + 0.001 * s]] : [[0.03, 0.013]]).flatMap(([dy, r]) => [-1, 1].map(x => { const at = V(x * (0.024 + 0.004 * s) * (dy > 0.1 ? 0.45 : 1), base - 0.03 + dy, 0.002), ball = add(f => { f.turn([[-r, 0.001], [-r * 0.7, r * 0.72], [0, r], [r * 0.7, r * 0.72], [r, 0.001]], '#fff6da', { n: 12, sx: 0.7, lit: 2 }); }, at), iris = add(f => { f.plate([[-r * 0.5, 0], [0, r * 0.8], [r * 0.5, 0], [0, -r * 0.8]], 0.003, hot, { bevel: 0.0008, lit: 2 }); f.plate([[-r * 0.16, 0], [0, r * 0.72], [r * 0.16, 0], [0, -r * 0.72]], 0.005, '#0a0410', { bevel: 0.0008, lit: 2 }); }, at.clone().add(V(x * r * 0.72, 0, 0))), lid = add(f => f.turn([[-r * 1.12, 0.002], [-r * 0.8, r * 0.85], [0, r * 1.14], [r * 0.8, r * 0.85], [r * 1.12, 0.002]], skin, { n: 12, sx: 0.75 }), at); return { ball, iris, lid, z: iris.position.z, y: iris.position.y, r, x }; }));
    // jaws at the root of the blade, opening towards the edge
    const jaws = s >= 4 ? [1, -1].map(k => { const m = add(f => { const l = 0.13 + 0.035 * (s - 3); f.tube([V(0, 0, 0), V(0, k * 0.022, l * 0.45), V(0, k * 0.004, l)], u => (0.026 + 0.004 * (s - 3)) * (1 - u * 0.75), skin, 8); for (let i = 0; i < 5; i++) for (const x of [-1, 1]) { const z = l * (0.30 + i * 0.15), y = k * 0.012; f.tube([V(x * 0.012, y, z), V(x * 0.013, y - k * 0.016, z + 0.004), V(x * 0.009, y - k * (0.034 + 0.008 * (i === 3)), z + 0.008)], u => 0.0062 * (1 - u * 0.95), bone, 5); } }, V(0, base + 0.052 + k * 0.012, 0.035)); return { m, k }; }) : [];
    // the mane: tongues of flame along the back
    const mane = s >= 5 ? Array.from({ length: 13 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.24, 5, 3).translate(0, 0.12, 0), new THREE.MeshBasicMaterial({ color: i % 3 ? '#35f0ff' : '#d9ffff', transparent: true, opacity: 0.85, depthWrite: false, fog: false })); m.position.set((i % 2 - 0.5) * 0.012, base + 0.04 + i * 0.075, -0.05 - 0.02 * Math.sin(i)); m.renderOrder = 5; m.frustumCulled = false; right.add(m); return m; }) : [];
    const heat = right.userData.heat; for (const m of parts) m.userData.heat.value = heat.value;
    return { right, from: V(0, base + 0.10, 0.01), to: V(0, base + L, -0.03),
      // breath: 0 calm, 1 while it bites
      live(t, bite = 0) { const blink = s === 1 ? 0.12 : t % 3.7 < 0.13 || t % 9.1 < 0.12 ? 0 : 1, turn = Math.sin(Math.floor(t * 0.9) * 2.3) * 0.5; for (const e of eyes) { const o = e.now = (e.now ?? 1) + (blink - (e.now ?? 1)) * 0.35; e.lid.position.y = e.y + e.r * (0.25 + 1.5 * o); e.lid.scale.setScalar(1 - 0.35 * o); e.lid.rotation.z = -e.x * 0.5 * o; e.iris.position.z = e.z + (e.look = (e.look || 0) + (turn - (e.look || 0)) * 0.2) * e.r * 0.6; e.iris.scale.set(1, 1, 1 - 0.4 * bite); }
        const open = 0.18 + 0.10 * Math.sin(t * 2.2) + bite * (0.45 + 0.35 * Math.sin(t * 34)); for (const j of jaws) j.m.rotation.x = -j.k * open; mane.forEach((m, i) => { m.rotation.x = -0.75 + 0.28 * Math.sin(t * 9 + i * 1.1); m.rotation.z = 0.2 * Math.sin(t * 7 + i * 2); m.scale.y = 0.7 + 0.4 * Math.sin(t * 13 + i * 1.9) + 0.4 * bite; }); } };
  },
  // Held by the bar across the ring in its middle; the four blades lie in the plane of the edge
  shuriken() {
    const F = new Forge(), ring = (r, w, x, c, c2) => F.loft([[r - w, -x], [r, -x], [r, x], [r - w, x], [r - w, -x]].map(([q, X]) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return V(X, Math.cos(a) * q, Math.sin(a) * q); })), (i, j) => i === 1 ? (j % 7 ? c : c2) : i % 2 ? c2 : c, 0, false);
    ring(0.150, 0.030, 0.021, '#b8322e', GOLD); ring(0.158, 0.012, 0.012, GOLD, DGOLD); F.wrap(-0.125, 0.125, 0.0155, NAVY, CREAM);
    for (let k = 0; k < 4; k++) F.move(new THREE.Matrix4().makeRotationX(k * Math.PI / 2 + Math.PI / 4), G => {
      G.plate([[-0.055, 0.14], [0.075, 0.13], [0.150, 0.26], [0.158, 0.40], [0.075, 0.60], [-0.045, 0.74], [-0.008, 0.52], [-0.058, 0.36], [-0.030, 0.25]], 0.026, '#aebddb', { rim: BRIGHT, bevel: 0.017, lit: 1 }); G.plate([[-0.012, 0.20], [0.058, 0.20], [0.092, 0.33], [0.050, 0.46], [0.010, 0.36]], 0.030, '#33406e', { rim: GOLD, bevel: 0.004 }); G.plate([[0.022, 0.265], [0.044, 0.30], [0.022, 0.335], [0.0, 0.30]], 0.036, '#ffb52e', { bevel: 0.002, lit: 2 }); });
    return { right: F.mesh(), from: V(0, 0.20, 0.05), to: V(0, 0.60, 0.42) };
  },
  ki() {
    const F = new Forge(); F.wrap(-0.13, 0.07, 0.016, '#e8ecff', '#35c8ff', { sz: 1 }); F.turn([[-0.165, 0.008], [-0.15, 0.021], [-0.13, 0.021]], GOLD, { n: 10 }); F.plate([[-0.085, 0.13], [-0.06, 0.085], [0, 0.070], [0.06, 0.085], [0.085, 0.13], [0.03, 0.105], [0, 0.125], [-0.03, 0.105]], 0.034, GOLD, { rim: DGOLD });
    const right = F.mesh(), glow = (r, c, o, add) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.0, r, 0.92, 10, 12), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: add ? THREE.FrontSide : THREE.DoubleSide })); const p = g.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.92 + 0.5, k = 1 - y ** 5, rr = r * k * (0.8 + 0.25 * Math.sin(Math.min(1, y * 1.4) * Math.PI)), l = Math.hypot(p.getX(i), p.getZ(i)) || 1; p.setXYZ(i, p.getX(i) / l * rr * 0.55, 0.11 + y * 0.92, p.getZ(i) / l * rr * 1.5); } g.frustumCulled = false; g.renderOrder = add ? 6 : 4; return g; };
    const core = glow(0.017, '#ffffff', 1, false), mid = glow(0.034, '#6fd8ff', 0.85, false), far = glow(0.062, '#3aa0ff', 0.40, false); far.renderOrder = 3; mid.renderOrder = 4; core.renderOrder = 5; right.add(core, mid, far); return { right, from: V(0, 0.15, 0.01), to: V(0, 1.03, 0), flame: [mid, far, core] };
  },
};
// stage: how far the living sword has grown, 1 to 5
MAKE.bone = () => {
  const F = new Forge(); F.turn([[-0.20, 0.004], [-0.17, 0.030], [-0.12, 0.024], [-0.05, 0.016], [0.04, 0.017], [0.10, 0.030], [0.14, 0.026]], (i, j) => j % 3 ? '#efe4c8' : '#d8c6a0', { n: 9 }); F.blade(0.12, 1.06, u => -0.16 * u * u - 0.034 + 0.05 * sm(u, 0.90, 1) + 0.010 * Math.sin(u * 40), u => -0.16 * u * u + 0.036 - 0.016 * sm(u, 0.85, 1), 0.0135, { wave: 1, line: 0.55, body: '#e9dcc0', back: '#b39b74' });
  for (let i = 0; i < 4; i++) { const y = 0.26 + i * 0.18, z = -0.16 * ((y - 0.12) / 0.94) ** 2 - 0.03; F.tube([V(0, y, z), V(0, y + 0.03, z - 0.05), V(0, y + 0.09, z - 0.085)], u => 0.016 * (1 - u) + 0.001, i % 2 ? '#d8c6a0' : '#efe4c8', 6); } F.tube([V(0.012, 0.13, 0.02), V(0.016, 0.42, -0.005), V(0.012, 0.74, -0.06)], 0.005, '#c81434', 5);
  return { right: F.mesh(), from: V(0, 0.22, 0.02), to: V(0, 1.05, -0.12) };
};
export const buildWeapon = (id, stage = 1) => MAKE[id] ? MAKE[id](stage) : null;

// ---------- a chain that swings, with something heavy on its end
export function buildChain({ length, links, weight, stick }) {
  const F = new Forge(); { const r = 0.013, t = 0.0042; F.loft(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU, c = V(Math.cos(a) * r * 0.72, Math.sin(a) * r * 1.35, 0); return [0, 1, 2, 3].map(j => { const b = j / 4 * TAU, o = c.clone().normalize(); return c.clone().addScaledVector(o, Math.cos(b) * t).add(V(0, 0, Math.sin(b) * t)); }); }), (i, j) => j === 0 ? '#e8eefc' : '#97a3c4', 0, false); }
  const src = F.mesh(), mesh = new THREE.InstancedMesh(src.children[0].geometry, src.children[0].material, links); mesh.frustumCulled = false; mesh.castShadow = true; const ink = new THREE.InstancedMesh(src.children[1].geometry, src.children[1].material, links); ink.frustumCulled = false; ink.instanceMatrix = mesh.instanceMatrix; const root = new THREE.Group(); root.add(mesh, ink);
  let end = stick || null; if (weight) { const W = new Forge(); W.turn([[-0.055, 0.004], [-0.042, 0.030], [0, 0.042], [0.042, 0.030], [0.055, 0.010]], (i, j) => j % 2 ? '#5b6280' : '#444b66', { n: 8, lit: 1 }); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, o = V(Math.cos(a), 0, Math.sin(a)); W.move(new THREE.Matrix4().compose(o.clone().multiplyScalar(0.036), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), o), V(1, 1, 1)), G => G.turn([[0, 0.012], [0.030, 0.001]], GOLD, { n: 5, lit: 1 })); } end = W.mesh(); } if (end) root.add(end);
  return { root, mesh, end, links, length };
}

// ---------- things to throw. Points along +Y in flight, spins are added by whoever throws them.
export function buildTool(id) {
  const F = new Forge();
  if (id === 'kunai' || id === 'bomb') { F.loft([[-0.0, 0.012], [0.04, 0.034], [0.19, 0.0005]].map(([y, w]) => [V(0.009 * w / 0.034, y, 0), V(0, y, w), V(-0.009 * w / 0.034, y, 0), V(0, y, -w)]), (i, j) => j % 2 ? STEEL : i ? SHADE : DARK, 1); F.turn([[-0.10, 0.009], [0.0, 0.009]], (i, j) => j % 2 ? RED : '#8e1530', { n: 8 }); F.move(at(0, -0.122, 0), G => G.loft(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [0, 1, 2, 3].map(j => { const b = j / 4 * TAU, r = 0.021 + Math.cos(b) * 0.005; return V(Math.sin(b) * 0.005, Math.sin(a) * r, Math.cos(a) * r); }); }), SHADE, 0, false));
    if (id === 'bomb') { F.plate([[-0.026, -0.04], [0.026, -0.04], [0.024, -0.20], [-0.022, -0.21]], 0.004, '#fff3d0', { bevel: 0.001 }); for (const s of [-1, 1]) F.plate([[-0.014, -0.075], [0.014, -0.075], [0.014, -0.16], [-0.014, -0.16]].map(p => p), 0.0065, RED, { bevel: 0.002 }); } }
  if (id === 'star' || id === 'wind') { const k = id === 'wind' ? 3.6 : 1, n = 4, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, p = (r, d) => [Math.cos(a + d) * r * k, Math.sin(a + d) * r * k]; P.push(p(0.030, -0.55), p(0.062, -0.10), p(0.095, 0.16), p(0.046, 0.30)); } F.plate(P, 0.010 * (k > 1 ? 2.2 : 1), k > 1 ? '#5f8dff' : STEEL, { rim: k > 1 ? GOLD : SHADE, bevel: 0.007 * k, lit: 1 }); F.plate(round(14, () => 0.017 * k), 0.014 * (k > 1 ? 2.4 : 1), k > 1 ? RED : DARK, { rim: GOLD, bevel: 0.003 * k }); }
  if (id === 'smoke') { F.turn([[-0.05, 0.001], [-0.042, 0.028], [-0.015, 0.049], [0.015, 0.049], [0.042, 0.028], [0.05, 0.012]], (i, j) => i === 2 ? '#c04dff' : j % 2 ? '#3a3560' : '#2b2750', { n: 12 }); F.tube([V(0, 0.05, 0), V(0.008, 0.07, 0), V(0.024, 0.082, 0)], 0.005, CREAM, 5); }
  if (id === 'food') { const T = [[-0.062, -0.045], [-0.048, -0.060], [0.048, -0.060], [0.062, -0.045], [0.020, 0.052], [0, 0.062], [-0.020, 0.052]]; F.plate(T, 0.05, '#fffdf4', { bevel: 0.009 }); F.plate([[-0.026, -0.0615], [0.026, -0.0615], [0.026, -0.006], [-0.026, -0.006]], 0.054, '#1d3a2a', { bevel: 0.002 }); }
  return F.mesh();
}
