// The character creator's engine: hundreds of clothing pieces, hairstyles, dyes and patterns on the ninja's skeleton.
//   const wardrobe = await loadWardrobe('wardrobe.glb');
//   const outfit = defaultOutfit();  outfit.slots.top = { n: 'Storm coat', p: 'clouds', c: ['#223', '#a33', '#fc4'] };
//   ninja.dress(wardrobe.build(outfit));      // ninja comes from loadNinja(); ninja.dress(null) puts the original look back
//   wardrobe.items('head')                    // every piece in a slot (without the exclusive ones of honors.js, which wardrobe.get('head', name) knows too);  randomOutfit(wardrobe) makes a new look
// An outfit is plain JSON, so it can be saved, copied or sent to another player as it is.
import { MARKS } from './race-gear.js';
import { FOLDS, LOOK, SHINE, TEXTILE, seams, softness, swung } from './cloth.js';
import { ACT, FACE, SKIN_LIGHT } from './flesh.js';
import { gfx } from './gfx.js';
import { plainRegal, setOf } from './honors.js';
import { MeshoptDecoder } from 'three/addons/loaders/meshopt_decoder.module.js';
import * as THREE from 'three';
import { GU, rim } from './gleam.js';
export const SLOTS = [['head', 'Headwear'], ['face', 'Masks'], ['neck', 'Neck'], ['top', 'Tops'], ['shoulder', 'Shoulders'], ['arms', 'Arms'], ['belt', 'Belts'], ['legs', 'Legs'], ['feet', 'Footwear'], ['back', 'Back']];
export const NEEDED = { top: 'Chest bindings', legs: 'Ninja trousers' };           // these two can be changed but never empty
export const PATTERNS = ['plain', 'net', 'scale', 'tiger', 'stripes', 'pinstripe', 'check', 'waves', 'star', 'clouds', 'camo', 'dots', 'hex', 'lightning', 'brush'];
export const SKINS = ['#ffe0c7', '#f6cba6', '#e8a878', '#d2905f', '#b87545', '#96592f', '#734022', '#4f2b19', '#9fb6d8', '#8fc79a', '#d9695f', '#b79be0'];
export const DYES = ['#1b1c26', '#3b3f4d', '#6e7383', '#aeb4c2', '#f3f1ea', '#5a2d1c', '#8c5a33', '#c9a06a', '#7a1020', '#d22b3c', '#f0633a', '#f79a2c', '#f0b440', '#f7e05a', '#a9cc3b', '#3f9a4a', '#17594a', '#1fa59b', '#6fd2e8', '#2f7fe0', '#2b3568', '#151a3d', '#5b2f91', '#9a5be0', '#d63f9a', '#ffa8c9'];
export const SHAPES = { Athletic: {}, Slim: { chest: .92, waist: .90, hips: .95, arm: .88, leg: .92 }, Strong: { chest: 1.08, waist: 1.02, hips: 1.02, arm: 1.16, leg: 1.08 }, Giant: { chest: 1.15, waist: 1.14, hips: 1.10, arm: 1.24, leg: 1.16 }, Curved: { chest: .93, waist: .86, hips: 1.05, arm: .84, leg: .98 }, Stocky: { chest: 1.06, waist: 1.16, hips: 1.08, arm: 1.08, leg: 1.10 } };
const FIXED = { 3: '#1b1d30', 4: '#8e9ab8', 5: '#6b3f28', 6: '#eee6d3', 7: '#35e0e6', 9: '#a9733f', 10: '#7d6652', 11: '#f7faff', 14: '#b3202f' };
const GLOW = 7, IRIS = 12, HAIR = 13, SKIN = 8;

// ---------- where a point is on the body: along a limb (s), round it (a) and how far out (r). Z is up in here.
const A40 = 40 * Math.PI / 180, Dx = Math.cos(A40), Dz = -Math.sin(A40), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp3 = (z, zs, v) => { if (z <= zs[0]) return v[0]; for (let i = 1; i < zs.length; i++) if (z <= zs[i]) return v[i - 1] + (v[i] - v[i - 1]) * (z - zs[i - 1]) / (zs[i] - zs[i - 1]); return v[v.length - 1]; };
const LZ = [.085, .50, .93], LX = [.155, .142, .100], LY = [.020, -.004, .008];
const REG = { t: { s0: .25, ds: .025, ns: 56, na: 32 }, a: { s0: -.10, ds: .025, ns: 27, na: 20 }, l: { s0: 0, ds: .025, ns: 42, na: 20 } }, out = new Float32Array(5);
function where(r, x, y, z) {                                  // out: s, angle, radius, and the axis point is implied
  if (r === 't') { const Y = y - .012; out[0] = z; out[1] = Math.atan2(Y, x); out[2] = Math.hypot(x, Y); }
  else if (r === 'a') { const X = Math.abs(x) - .205, Y = y - .005, Z = z - 1.44, u = X * Dx + Z * Dz, n = -X * Dz + Z * Dx; out[0] = u; out[1] = Math.atan2(n, Y); out[2] = Math.hypot(n, Y); }
  else { const X = Math.abs(x) - lerp3(z, LZ, LX), Y = y - lerp3(z, LZ, LY); out[0] = z; out[1] = Math.atan2(Y, X); out[2] = Math.hypot(X, Y); }
}
function moveOut(r, p, i, d) {                                // push point i away from the axis of its limb by d
  const x = p[i], y = p[i + 1], z = p[i + 2]; where(r, x, y, z); const R = Math.max(out[2], 1e-4), sg = x < 0 ? -1 : 1;
  if (r === 't') { p[i] += x / R * d; p[i + 1] += (y - .012) / R * d; }
  else if (r === 'a') { const n = Math.sin(out[1]), h = Math.cos(out[1]); p[i] += -Dz * n * d * sg; p[i + 2] += Dx * n * d; p[i + 1] += h * d; }
  else { p[i] += Math.cos(out[1]) * d * sg; p[i + 1] += Math.sin(out[1]) * d; }
}
class Grid {                                                  // furthest (or nearest) cloth in each patch of the body, both sides
  constructor(empty = 0) { this.g = {}; for (const k in REG) for (const s of k === 't' ? [0] : [0, 1]) this.g[k + s] = new Float32Array(REG[k].ns * REG[k].na).fill(empty); this.empty = empty; }
  static at(k, s, a) { const R = REG[k], i = Math.floor((s - R.s0) / R.ds), j = Math.floor((a + Math.PI) / (2 * Math.PI) * R.na) % R.na; return i < 0 || i >= R.ns ? -1 : i * R.na + (j + R.na) % R.na; }
  put(k, side, i, v, max = true) { const g = this.g[k + (k === 't' ? 0 : side)]; if (i >= 0) g[i] = max ? Math.max(g[i], v) : Math.min(g[i], v); }
  // smooth reading between patches
  read(k, side, s, a) {
    const R = REG[k], g = this.g[k + (k === 't' ? 0 : side)], fi = clamp((s - R.s0) / R.ds - .5, 0, R.ns - 1.001), fj = (a + Math.PI) / (2 * Math.PI) * R.na - .5 + R.na, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, q = (a, b) => g[Math.min(a, R.ns - 1) * R.na + b % R.na];
    return (q(i, j) * (1 - v) + q(i, j + 1) * v) * (1 - u) + (q(i + 1, j) * (1 - v) + q(i + 1, j + 1) * v) * u;
  }
  around(k, side, s, a, n = 1) { const R = REG[k], g = this.g[k + (k === 't' ? 0 : side)], i = Math.floor((s - R.s0) / R.ds), j = Math.floor((a + Math.PI) / (2 * Math.PI) * R.na); let m = 9; for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) { const I = i + x; if (I < 0 || I >= R.ns) return 0; m = Math.min(m, g[I * R.na + (j + y + 2 * R.na) % R.na]); } return m; }
  soften() {
    for (const key in this.g) { const R = REG[key[0]], n = R.ns, m = R.na; let g = this.g[key];
      for (const mode of ['max', 'avg', 'avg']) { const o = new Float32Array(g.length); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { let v = 0; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const q = g[clamp(i + x, 0, n - 1) * m + (j + y + m) % m]; v = mode === 'max' ? Math.max(v, q) : v + q / 9; } o[i * m + j] = v; } g = o; }
      this.g[key] = g; }
    return this;
  }
}
function scan(pc, fn) {                                       // visit points spread evenly over a piece's triangles
  const { p, reg, idx } = pc;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, r = reg[idx[t]]; if (!r) continue;
    const L = Math.max(Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), Math.hypot(p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2]), Math.hypot(p[b] - p[c], p[b + 1] - p[c + 1], p[b + 2] - p[c + 2])), n = Math.min(12, Math.ceil(L / .012));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; fn(r, p[a] * w + p[b] * u + p[c] * v, p[a + 1] * w + p[b + 1] * u + p[c + 1] * v, p[a + 2] * w + p[b + 2] * u + p[c + 2] * v); }
  }
}

// ---------- hair: every style is a list of locks [around, up, length, width, dx, dy, dz, bend, thickness]. Fringe locks have a negative bend.
const HC = [0, .012, 1.725], V = (x, y, z) => new THREE.Vector3(x, y, z), wav = i => Math.sin(i * 12.9898) * 43758.5453 % 1, jit = i => Math.abs(wav(i));
const HERO = [[0, 62, .235, .050, .12, .10, 1], [-38, 58, .225, .047, -.30, .12, 1], [38, 58, .255, .050, .50, .12, 1], [-10, 84, .285, .056, -.05, .42, 1], [75, 64, .275, .052, .80, .30, .85], [-78, 62, .245, .050, -.72, .28, .85], [120, 62, .275, .054, .58, .80, .72], [-122, 62, .265, .054, -.52, .82, .70], [180, 66, .300, .058, .06, 1, .80],
  [72, 34, .225, .046, .9, .25, .80], [-74, 34, .210, .046, -.9, .28, .72], [103, 20, .215, .046, .9, .75, .42], [-104, 20, .205, .046, -.9, .75, .36], [98, 45, .265, .050, .8, .55, 1], [-98, 45, .245, .050, -.8, .52, .95], [150, 38, .275, .054, .42, 1, .30], [-150, 38, .270, .054, -.42, 1, .28], [180, 30, .275, .055, 0, 1, .12],
  [142, 8, .215, .048, .50, .95, -.22], [-142, 8, .215, .048, -.50, .95, -.24], [172, 2, .225, .050, .10, 1, -.42], [-165, -14, .175, .042, -.12, .8, -.75], [158, -16, .165, .040, .25, .75, -.8],
  [30, 46, .155, .030, .42, -.62, -.55, -.55, .42], [-30, 46, .140, .030, -.44, -.62, -.52, -.55, .42], [50, 40, .180, .032, .66, -.40, -.62, -.45, .42], [-52, 40, .170, .032, -.68, -.40, -.62, -.45, .42], [68, 24, .165, .027, .42, -.18, -.92, -.12, .45], [-68, 24, .155, .027, -.42, -.18, -.92, -.12, .45]];
// rows of locks over the scalp: [height angle, how many, from, to]. f(azimuth, elevation, i, n) gives one lock's shape
const rows = (R, f) => { const L = []; let k = 0; for (const [el, n, a0 = -180, a1 = 180] of R) for (let i = 0; i < n; i++) { const full = a1 - a0 >= 359, az = a0 + (a1 - a0) * (full ? (i + (k % 2) * .5) / n : n > 1 ? i / (n - 1) : .5), e = az * Math.PI / 180, x = Math.sin(e), y = -Math.cos(e), q = f(az, el, x, y, L.length); if (q) L.push([az, el, ...q]); if (i === n - 1) k++; } return L; };
const FR = (n, len, side = .3, w = .030) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; return [t * 58, 46 - 8 * Math.abs(t), len * (1 + .25 * Math.abs(t)), w, t * .55 + side * .3, -.60 + .25 * Math.abs(t), -.62, -.5, .42]; });
const SIDE = (len, w = .028) => [[70, 24, len, w, .30, -.10, -.95, -.12, .45], [-70, 24, len, w, -.30, -.10, -.95, -.12, .45]];
const down = (len, w, out_ = .25, dz = -1) => (az, el, x, y, i) => y < -.75 && el < 50 ? null : [len * (.85 + .3 * jit(i)) * (el > 60 ? 1.15 : 1), w, x * out_, y * out_ + .18, dz, .35, .42];
const bun = (x, y, z, r) => ({ ball: [x, y, z, r] });
export const HAIRS = {
  'Dragon flame': HERO,
  'Battle spikes': [...rows([[84, 1], [60, 7], [34, 9, 60, 300], [8, 7, 90, 270]], (az, el, x, y, i) => [.20 + .07 * jit(i), .050, x * .7, y * .55 + .25, el > 50 ? 1 : .35 + el / 90, .35, .5]), ...FR(4, .13)],
  'Short crop': [...rows([[84, 2], [62, 9], [38, 12, 55, 305], [14, 9, 85, 275]], (az, el, x, y, i) => [.095 + .02 * jit(i), .036, x * .7, y * .5 + .35, .55 - (el < 30 ? .7 : 0), .35, .5]), ...FR(5, .085, .4, .024)],
  'Buzz cut': [],
  'Swept back': rows([[80, 3, -60, 60], [56, 9], [32, 10, 50, 310], [8, 7, 95, 265]], (az, el, x, y, i) => [.20 + .05 * jit(i), .044, x * .35, 1, .16 - (el < 20 ? .5 : 0), .30, .42]),
  'Side sweep': [...rows([[80, 2], [56, 8, 70, 290], [32, 9, 65, 295], [6, 7, 90, 270]], (az, el, x, y, i) => [.15, .044, x * .5 + .3, y * .4 + .45, -.35, .32, .42]), [-28, 58, .22, .046, 1, -.35, -.38, -.55, .42], [-12, 62, .235, .046, .95, -.55, -.52, -.55, .42], [8, 58, .21, .042, .85, -.55, -.75, -.5, .42], [26, 50, .19, .038, .75, -.4, -.9, -.45, .42], [-46, 44, .13, .030, -.45, -.35, -.8, -.4, .42]],
  'One eye fringe': [...rows([[80, 2], [54, 8, 65, 295], [30, 9, 70, 290], [4, 7, 90, 270]], down(.17, .044)), [30, 62, .20, .050, .10, -.55, -.95, -.55, .40], [14, 60, .235, .046, .28, -.55, -.95, -.55, .40], [46, 50, .20, .044, .30, -.35, -1, -.5, .40], [-20, 56, .13, .032, -.6, -.45, -.5, -.5, .4], [-46, 46, .15, .030, -.5, -.3, -.8, -.45, .4]],
  'Curtain bangs': [...rows([[82, 2], [54, 8, 65, 295], [30, 9, 70, 290], [4, 7, 90, 270]], down(.18, .046)), [10, 62, .20, .040, .85, -.55, -.75, -.6, .4], [-10, 62, .20, .040, -.85, -.55, -.75, -.6, .4], [34, 54, .22, .038, .55, -.3, -1, -.5, .4], [-34, 54, .22, .038, -.55, -.3, -1, -.5, .4]],
  'Bowl cut': [...rows([[84, 1], [58, 9, 62, 298], [32, 11, 62, 298]], down(.150, .050, .12)), ...FR(7, .115, 0, .034)],
  'Long straight': [...rows([[84, 2], [56, 8, 65, 295], [30, 9, 72, 288], [2, 8, 92, 268]], (az, el, x, y, i) => [.42 + .05 * jit(i), .052, x * .16, .30, -1, .16, .36]), ...FR(4, .125, 0), ...SIDE(.24, .03)],
  'Long wild': [...rows([[84, 2], [58, 8, 60, 300], [32, 10, 68, 292], [4, 8, 90, 270]], (az, el, x, y, i) => [.32 + .16 * jit(i), .054, x * .55, .55 + .2 * jit(i + 3), -.75 + .7 * jit(i + 7), .30, .42]), ...FR(4, .15), ...SIDE(.21)],
  'High ponytail': [...rows([[60, 8, 50, 310], [34, 9, 62, 298], [8, 7, 92, 268]], (az, el, x, y) => [.125, .046, -x * .45, .55, .75 - el / 200, .16, .30]), [180, 60, .40, .056, .05, 1, -.10, .5], [168, 58, .44, .052, .22, 1, -.45, .5], [-168, 58, .44, .052, -.20, 1, -.40, .5], [180, 52, .47, .054, 0, .9, -.75, .55], [172, 64, .34, .046, .12, 1, .25, .5], ...FR(4, .14), ...SIDE(.18)],
  'Low tail': [...rows([[82, 2], [56, 8, 55, 305], [30, 9, 66, 294]], (az, el, x, y) => [.15, .048, -x * .35, .8, -.55, .22, .34]), [180, -12, .40, .038, 0, .42, -1, .2], [170, -10, .36, .032, .08, .5, -1, .2], [-170, -10, .37, .032, -.08, .5, -1, .2], ...FR(3, .14), ...SIDE(.19)],
  'Twin tails': [...rows([[82, 2], [56, 8, 55, 305], [30, 9, 62, 298], [4, 6, 95, 265]], (az, el, x, y) => [.11, .046, x * .6, .2, .1, .16, .32]), ...[1, -1].flatMap(s => [[s * 100, 48, .36, .050, s * .8, .30, -.55, .6], [s * 108, 44, .40, .046, s * .65, .42, -.95, .6], [s * 92, 44, .37, .042, s * .72, .05, -.95, .6]]), ...FR(5, .12), ...SIDE(.17)],
  'Topknot': [...rows([[60, 9], [34, 11, 55, 305], [8, 7, 92, 268]], (az, el, x, y) => [.105, .044, -x * .55, -y * .45 + .1, .85, .12, .28]), [180, 86, .16, .036, .05, .35, 1, .3], [0, 86, .15, .032, .15, .55, .9, .3], [90, 84, .14, .030, .4, .7, .8, .3], [-90, 84, .14, .030, -.35, .7, .8, .3]],
  'Samurai tail': [...rows([[56, 8, 45, 315], [30, 10, 60, 300], [6, 7, 92, 268]], (az, el, x, y) => [.13, .046, -x * .4, .5, .55, .14, .30]), [180, 70, .24, .040, 0, .75, .75, .5], [174, 68, .26, .034, .2, 1, .35, .5], [-174, 68, .26, .034, -.2, 1, .35, .5]],
  'Bun': [...rows([[60, 8, 45, 315], [34, 10, 58, 302], [8, 7, 92, 268]], (az, el, x, y) => [.12, .046, -x * .45, .55, .5, .14, .28]), bun(0, .125, 1.815, .044), ...SIDE(.17, .022)],
  'Twin buns': [...rows([[82, 2], [58, 9, 45, 315], [32, 10, 58, 302], [6, 7, 92, 268]], (az, el, x, y) => [.105, .046, x * .4, .25, .35, .14, .28]), bun(.078, .035, 1.825, .040), bun(-.078, .035, 1.825, .040), ...FR(5, .11)],
  'Mohawk': [[0, 40, .16, .032, 0, -.55, .9, .4], [0, 58, .20, .036, 0, -.2, 1, .3], [0, 78, .23, .038, 0, .1, 1, .3], [180, 78, .24, .038, 0, .35, 1, .3], [180, 58, .23, .038, 0, .7, .8, .3], [180, 38, .21, .036, 0, 1, .45, .3], [180, 18, .19, .034, 0, 1, .05, .3], [180, -2, .16, .030, 0, 1, -.4, .3]],
  'Undercut': [[-20, 66, .21, .048, .95, -.15, .10, -.5, .45], [6, 70, .22, .050, .95, -.05, .22, .3, .45], [-40, 62, .20, .046, .8, -.4, .1, -.5, .45], [180, 80, .22, .050, .8, .55, .25, .3, .45], [150, 66, .20, .048, .75, .7, .1, .3, .45], [-160, 66, .20, .048, .4, 1, .1, .3, .45], [24, 58, .18, .040, .9, -.3, -.35, -.5, .42]],
  'Afro': rows([[84, 3], [66, 10], [46, 14], [26, 15, 42, 318], [6, 13, 62, 298], [-14, 9, 86, 274]], (az, el, x, y, i) => [.115 + .018 * jit(i), .056, x, y, Math.sin(el * Math.PI / 180) * 1.1, .7, 1, 1]),
  'Big afro': rows([[84, 3], [66, 10], [46, 14], [26, 16, 40, 320], [6, 14, 58, 302], [-14, 10, 80, 280]], (az, el, x, y, i) => [.185 + .02 * jit(i), .076, x, y, Math.sin(el * Math.PI / 180) * 1.1, .8, 1, 1]),
  'High top': rows([[86, 4], [70, 9], [54, 12]], (az, el, x, y, i) => [.165, .046, x * .10, y * .08 + .02, 1, .5, .9, 1]),
  'Short curls': rows([[84, 3], [64, 9], [44, 12], [24, 12, 48, 312], [4, 9, 80, 280]], (az, el, x, y, i) => [.070 + .03 * jit(i), .034, x + .5 * wav(i + 5), y + .5 * wav(i + 9), .2, .9, 1, 1]),
  'Locs': [...rows([[84, 3], [62, 9], [40, 12, 48, 312], [16, 11, 70, 290], [-6, 8, 95, 265]], (az, el, x, y, i) => [.27 + .07 * jit(i), .0165, x * .30, y * .25 + .14, -1, .42, 1, 1])],
  'Locs up': [...rows([[70, 7], [46, 11, 45, 315], [20, 11, 65, 295]], (az, el, x, y, i) => [.15, .0165, -x * .6, .25 - y * .3, .8, .14, .8, 1]), ...Array.from({ length: 11 }, (_, i) => [180 + 25 * wav(i), 76, .26 + .05 * jit(i), .0165, .9 * wav(i + 2), .7 + .3 * jit(i), .55 - 1.1 * jit(i + 4), .55, 1, 1])],
  'Braids': [...rows([[62, 8], [40, 10, 45, 315], [16, 9, 66, 294]], (az, el, x, y, i) => [.12, .0200, x * .3, .8, .05, .13, .5, 2]), ...[-24, -12, 0, 12, 24].map((d, i) => [180 + d, -4, .36 - Math.abs(d) * .002, .0170, d * .006, .30, -1, .25, 1, 2])],
  'Rat tail': [...rows([[84, 2], [62, 9], [38, 12, 55, 305], [12, 9, 85, 275]], (az, el, x, y, i) => [.085, .034, x * .6, y * .4 + .4, .1, .3, .45]), [180, -14, .42, .017, .06, .45, -1, .25, 1, 2], ...FR(4, .07, .2, .022)],
};
const SHAPE_KEYS = ['PowerUp', 'Wild', 'Swept', 'Mane', 'Flame', 'Crown'], SEC = [[-1, 0], [-.55, .55], [0, 1], [.55, .55], [1, 0], [.5, -.5], [0, -.65], [-.5, -.5]], ROUND = [[-1, 0], [-.5, .87], [.5, .87], [1, 0], [.5, -.87], [-.5, -.87]], THIN = [[-1, 0], [0, 1], [1, 0], [0, -1]];
// thin locks that leave the big ones: the last number says how wide the lock they belong to is
const wisps = (l, i) => l.ball || l[9] || l[2] < .1 ? [] : (l[7] < 0 ? [i % 2] : [0, 1]).map(k => { const j = n => jit(i * 7 + k * 3 + n) - .5, sd = k ? 1 : -1; return [l[0] + sd * (7 + 5 * j(1)), l[1] + 9 * j(2), l[2] * (.80 + .4 * j(3)), l[3] * .30, l[4] + sd * .22 + .2 * j(4), l[5] + .3 * j(5), l[6] + .3 * j(6), l[7] ?? .35, .8, 3, l[3]]; });
export function buildHair(name, trim, scalp, bones, fine = false) {
  let L = (HAIRS[name] || HERO).filter(l => trim !== 'none' && !(trim === 'sides' && (l.ball ? l.ball[2] > 1.79 : l[1] > 30))), M = 8, pos = [], uv = [], idx = [], morph = SHAPE_KEYS.map(() => []), un = v => v.normalize(); if (fine) L = L.concat(L.flatMap(wisps));
  const lock = (base, n, d2, LL, w, th, bend, fr, tip, round, target) => {
    const up = Math.abs(n.dot(d2)) < .93 ? V(n.x, n.y, n.z + .02) : V(0, 0, 0).crossVectors(d2, V(1, 0, 0)), sec = round === 3 ? THIN : round ? ROUND : SEC, c1 = fr ? base.clone().add(V(n.x * .45, n.y * .45 - .25, n.z * .45 + .35).multiplyScalar(LL * .42)) : base.clone().addScaledVector(n, LL * (typeof bend === 'number' && bend > 0 ? bend : .42)); tip = tip || base.clone().addScaledVector(n, LL * .22).addScaledVector(d2, LL * .88);
    const P = []; for (let i = 0; i < M; i++) { const s = i / (M - 1); P.push(base.clone().multiplyScalar((1 - s) ** 2).addScaledVector(c1, 2 * s * (1 - s)).addScaledVector(tip, s * s)); }
    for (let i = 0; i < M; i++) { const p = P[i], x = p.x / .115, y = (p.y - .021) / .134, z = (p.z - 1.745) / .131, d = Math.hypot(x, y, z), far = 1.0 + .05 * Math.min(1, i / 2); if (d < far && p.z > 1.64 && i) { p.x *= far / d; p.y = .021 + (p.y - .021) * far / d; p.z = 1.745 + (p.z - 1.745) * far / d; } }      // hair lies on the head, never in it
    const prof = round === 1 ? [.9, 1, 1.02, 1.02, 1, .92, .72, .25] : round === 2 ? [.9, 1.15, .85, 1.15, .85, 1.1, .8, .2] : [.92, 1.06, 1.05, .94, .76, .53, .28, .015];
    for (let i = 0; i < M; i++) { const t = P[Math.min(i + 1, M - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), s = t.clone().cross(up).normalize(), u = s.clone().cross(t); for (const [a, b] of sec) target.push(P[i].x + s.x * a * w * prof[i] + u.x * b * w * th * prof[i], P[i].y + s.y * a * w * prof[i] + u.y * b * w * th * prof[i], P[i].z + s.z * a * w * prof[i] + u.z * b * w * th * prof[i]); }
  };
  L.forEach((l, i) => {
    const o = pos.length / 3;
    if (l.ball) { const [x, y, z, r] = l.ball, g = new THREE.SphereGeometry(r, 14, 10), q = g.attributes.position, c = hs(x, y, z); for (let k = 0; k < q.count; k++) { const a = [c[0] + q.getX(k), c[1] - q.getZ(k), c[2] + q.getY(k) * .9]; pos.push(...a); morph.forEach(m => m.push(...a)); uv.push(.5, .55 + .3 * Math.sin(q.getY(k) / r * 9)); } for (let k = 0; k < g.index.count; k++) idx.push(o + g.index.getX(k)); return; }
    const [az, el, len, w, dx, dy, dz, bend = .35, th = .5, round = 0, big = w] = l, a = az * Math.PI / 180, e = el * Math.PI / 180, n = V(Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)), fr = bend < 0, rope = round && round < 3, base = V(HC[0] + n.x * .082 * (rope ? 1.12 : 1), HC[1] + n.y * .098 * (rope ? 1.1 : 1), HC[2] + n.z * .092 * (rope ? 1.1 : 1)), dr = un(V(dx, dy, dz)), T = (d2, LL, wk, tip, b, k) => lock(base, n, d2, LL, w * wk, th, b, fr, tip, round, k);
    T(dr, len, 1, null, bend === .35 ? .42 : bend, pos); const kk = len < .13 ? Math.min(2.2, .16 / len) : 1, W = Math.max(1, .036 / big) * (rope ? 1.15 : 1);
    T(un(dr.clone().add(fr ? V(0, 0, .35) : V(0, -.05, 1.5))), len * (fr ? 1 : 1.42) * kk, W, null, .42, morph[0]); T(un(dr.clone().addScaledVector(n, fr ? .3 : 1.6)), len * (fr ? 1.15 : 1.45) * kk, 1.05 * W, null, .5, morph[1]);
    T(un(fr ? dr.clone().multiplyScalar(.35).add(V(0, .05, -.2)) : dr.clone().multiplyScalar(.35).add(V(.10, 1.25, .30 + .35 * n.z))), Math.min(.5, len * (fr ? 1 : 1.75) * kk), 1.05 * W, null, .5, morph[2]); T(fr ? dr : un(V(dr.x * .62, .95, -.95 - .35 * Math.max(n.z, 0))), Math.min(.72, len * (fr ? 1.2 : 2.55) * kk), 1.25 * W, null, .34, morph[3]);
    fr ? T(un(dr.clone().add(V(0, 0, .5))), len * .8, W, null, .42, morph[4]) : T(V(0, 0, 1), len * 1.5 * kk, 1.12 * W, V(HC[0] + .30 * n.x * (1 - Math.max(n.z, 0)), HC[1] + .05 + .10 * n.y, HC[2] + .30 + .30 * Math.max(n.z, 0) + .045 * (i % 4)), .55, morph[4]); T(un(dr.clone().add(fr ? V(0, 0, .2) : V(0, .1, .7))), Math.min(.55, len * (fr ? 1 : i % 3 === 0 ? 2.0 : .62) * kk), (!fr && i % 3 === 0 ? 1.2 : .95) * W, null, .42, morph[5]);
    const S = round === 3 ? THIN.length : round ? ROUND.length : SEC.length; for (let k = 0; k < M; k++) for (let j = 0; j < S; j++) uv.push(fine ? i + 1 + .97 * j / S : .5, rope ? .12 + .55 * k / (M - 1) : k / (M - 1));
    for (let k = 0; k < M - 1; k++) for (let j = 0; j < S; j++) { const p = o + k * S + j, q = o + k * S + (j + 1) % S; idx.push(p, q, q + S, p, q + S, p + S); } for (let j = 1; j < S - 1; j++) { idx.push(o, o + j + 1, o + j); const z = o + (M - 1) * S; idx.push(z, z + j, z + j + 1); }
  });
  // which way round the triangles face is the same for every lock, so test one
  const o = pos.length / 3; if (scalp && trim !== 'none') { for (let i = 0; i < scalp.p.length; i++) pos.push(scalp.p[i]); morph.forEach(m => { for (let i = 0; i < scalp.p.length; i++) m.push(scalp.p[i]); }); for (let i = 0; i < scalp.p.length / 3; i++) uv.push(.5, .2); for (const i of scalp.idx) idx.push(o + i); }
  if (!pos.length) { for (let k = 0; k < 9; k++) { pos.push(0); morph.forEach(m => m.push(0)); } uv.push(0, 0, 0, 0, 0, 0); idx.push(0, 1, 2); }      // a closed helmet: no hair at all
  const zup = a => { const r = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { r[i] = a[i]; r[i + 1] = a[i + 2]; r[i + 2] = -a[i + 1]; } return r; }, g = new THREE.BufferGeometry(), n = pos.length / 3;
  g.setAttribute('position', new THREE.BufferAttribute(zup(pos), 3)); g.setIndex(idx); orient(g, L.length ? 0 : -1, o);
  g.computeVertexNormals(); const UV = new Float32Array(uv.length); for (let i = 0; i < uv.length; i += 2) { UV[i] = uv[i]; UV[i + 1] = 1 - uv[i + 1]; } g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  const J = new Uint16Array(n * 4), W = new Float32Array(n * 4), h = bones.indexOf('Head'); for (let i = 0; i < n; i++) { J[i * 4] = h; W[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  const base = g.attributes.position.array; g.morphTargetsRelative = true; g.morphAttributes.position = morph.map((m, k) => { const a = zup(m); for (let i = 0; i < a.length; i++) a[i] -= base[i]; const b = new THREE.BufferAttribute(a, 3); b.name = SHAPE_KEYS[k]; return b; });
  return g;
}
const hs = (x, y, z) => [x * 1.12, (y - .01) * 1.12 + .01, (z - 1.585) * 1.12 + 1.585];
function orient(g, first, scalpStart) {                        // make each closed lock face outwards
  const p = g.attributes.position.array, ix = g.index.array, seen = new Map(); if (first < 0) return;
  // split into shells by contiguous index blocks: each shell only uses its own points
  let a = 0, lo = Infinity, hi = -1; const flush = b => { let vol = 0; for (let t = a; t < b; t += 3) { const i = ix[t] * 3, j = ix[t + 1] * 3, k = ix[t + 2] * 3; vol += p[i] * (p[j + 1] * p[k + 2] - p[j + 2] * p[k + 1]) - p[i + 1] * (p[j] * p[k + 2] - p[j + 2] * p[k]) + p[i + 2] * (p[j] * p[k + 1] - p[j + 1] * p[k]); } if (vol < 0) for (let t = a; t < b; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; } };
  for (let t = 0; t < ix.length; t += 3) { const m = Math.min(ix[t], ix[t + 1], ix[t + 2]), M = Math.max(ix[t], ix[t + 1], ix[t + 2]); if (m >= scalpStart) { flush(t); return; } if (hi >= 0 && m > hi) { flush(t); a = t; lo = m; hi = M; } else { lo = Math.min(lo, m); hi = Math.max(hi, M); } } flush(ix.length);
}

// ---------- outfits
const piece = (n, p = '', c = null) => ({ n, ...(p ? { p } : {}), ...(c ? { c } : {}) });
export const defaultOutfit = () => ({ v: 1, name: 'Ninja', shape: 'Athletic', height: 1, skin: '#e8a878', eyes: 'Fierce', iris: '#35e0e6', mark: '', hair: 'Dragon flame', hairRoot: '#1c1638', hairTip: '#6a5fd0', colors: ['#2b3568', '#8e1530', '#f0b440'],
  slots: { head: piece('Shinobi headband'), face: piece('Cloth half mask'), neck: piece('Long hero scarf', '', ['#d22b3c', '#8e1530', '#f0b440']), top: piece('Training vest'), arms: piece('Gold ring bracers'), belt: piece('Long sash', '', ['#d22b3c', '#8e1530', '#f0b440']), legs: piece('Ninja trousers'), feet: piece('Tabi boots'), back: piece('Back sword') } });
// whole looks for one tap: they change the clothes and leave the ninja's face, hair and body alone
const look = (name, colors, slots) => ({ name, colors, slots: Object.fromEntries(Object.entries(slots).map(([s, v]) => [s, Array.isArray(v) ? piece(...v) : piece(v)])) });
export const LOOKS = [
  look('Storm captain', ['#1f2a52', '#8e1530', '#f0b440'], { top: 'Storm captain coat', arms: 'Fingerless gloves', belt: ['Double belt'], legs: 'Strapped war trousers', feet: 'Fighter boots', back: 'Back sword', shoulder: 'Epaulettes' }),
  look('Warlord', ['#5a1020', '#1b1c26', '#f0b440'], { head: 'Samurai helmet', top: 'Lamellar cuirass', shoulder: 'Warlord pauldrons', arms: 'Layered plate gauntlets', belt: 'Four panel war belt', legs: 'Slim trousers', feet: 'Dragon plate boots' }),
  look('Dragon heir', ['#17594a', '#0e2f2a', '#f0b440'], { head: 'Phoenix crown', top: 'Dragon scale mail', shoulder: 'Dragon horn pauldrons', arms: 'Dragon claw gauntlets', belt: 'Oni mask belt', legs: 'Dragon hakama', feet: 'Tabi boots' }),
  look('Sunburst', ['#f3f1ea', '#d9572b', '#f0b440'], { head: ['Rising sun band', '', ['#d9572b', '#8e1530', '#f0b440']], top: 'Sunburst haori', arms: 'Arm wraps', belt: ['Long sash', '', ['#d9572b', '#8e1530', '#f0b440']], legs: ['Dragon hakama', '', ['#2b2320', '#d9572b', '#f0b440']], feet: 'Straw sandals' }),
  look('Outlaw', ['#24262f', '#7a1020', '#aeb4c2'], { face: 'Cloth half mask', neck: ['Ragged scarf', '', ['#7a1020', '#4a0a14', '#aeb4c2']], top: 'Shredded war coat', arms: 'Full arm wraps', belt: 'Kunai belt', legs: 'Strapped war trousers', feet: 'Buckle boots' }),
  look('Storm king', ['#2b2350', '#5b2f91', '#6fd2e8'], { head: 'King crown', top: 'War harness', shoulder: 'Fur mantle', arms: 'Plate bracers', belt: 'Champion belt', legs: 'Layered war skirt', feet: 'Fur boots', back: 'Storm king cape' }),
  look('Phoenix dancer', ['#c2263a', '#f79a2c', '#f7e05a'], { head: 'Phoenix crown', top: 'Chest bindings', shoulder: 'War shawl', arms: 'Flowing half sleeves', belt: 'Rope belt', legs: 'Phoenix tail skirt', feet: 'Cloud walkers' }),
  look('Night monk', ['#26324a', '#10141f', '#c9a06a'], { neck: 'Bead necklace', top: 'Twin layer war robe', arms: 'Wrist wraps', belt: 'Bead belt', legs: 'Bandaged legs', feet: 'Wrapped sandals' }),
];
export const wearLook = (o, L) => { o.colors = [...L.colors]; o.slots = JSON.parse(JSON.stringify(L.slots)); };
export function randomOutfit(W, keep = {}) {
  const pick = a => a[Math.floor(Math.random() * a.length)], H = Math.random(), hsl = (h, s, l) => '#' + new THREE.Color().setHSL((h + 1) % 1, s, l).getHexString(), deep = Math.random() < .7;
  const main = hsl(H, .25 + Math.random() * .4, deep ? .10 + Math.random() * .16 : .5 + Math.random() * .4), second = hsl(H + pick([.08, .5, .42, .58, .0, .33]), .55 + Math.random() * .3, deep ? .35 + Math.random() * .2 : .12 + Math.random() * .15), trim = pick(['#f0b440', '#f3f1ea', '#aeb4c2', '#d22b3c', '#6fd2e8', hsl(H + .5, .7, .55)]);
  const o = { ...defaultOutfit(), ...keep, colors: [main, second, trim], slots: {} }, odds = { head: .7, face: .45, neck: .55, shoulder: .5, arms: .85, belt: .85, feet: .97, back: .65 };
  for (const [s] of SLOTS) if (Math.random() < (odds[s] ?? 1)) { const it = pick(W.items(s)); o.slots[s] = piece(it.n, ['top', 'legs', 'back'].includes(s) && Math.random() < .28 ? pick(PATTERNS.slice(3)) : ''); if (s === 'neck' || s === 'belt') o.slots[s].c = [second, main, trim]; }
  return Object.assign(o, { shape: pick(Object.keys(SHAPES)), height: +(0.94 + Math.random() * .14).toFixed(2), skin: pick(SKINS.slice(0, 8)), eyes: pick(W.items('eyes')).n, iris: hsl(Math.random(), .8, .55), mark: Math.random() < .35 ? pick(W.items('mark')).n : '', hair: pick(Object.keys(HAIRS)), hairRoot: hsl(Math.random(), .45, .08 + Math.random() * .12), hairTip: hsl(Math.random(), .5, .25 + Math.random() * .5) });
}

const small = x => Math.round(clamp(x, -1, 1) * 127);
export async function loadWardrobe(url, { onProgress } = {}) {
  const load = async (url, onProgress) => { const buf = await new THREE.FileLoader().setResponseType('arraybuffer').loadAsync(url, onProgress), jl = new DataView(buf).getUint32(12, true); return { buf, info: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))).extras, B0: 28 + jl }; };
  // the exclusive pieces have a small file of their own; without it they are simply not there, and everything else still works
  await MeshoptDecoder.ready; const [main, extra, flesh] = await Promise.all([load(url, onProgress), load(url.replace('wardrobe.glb', 'regalia.glb')).catch(() => null), load(url.replace('wardrobe.glb', 'flesh.glb')).catch(() => null)]), { info } = main, bones = info.bones, by = {}, rare = {}, body = {}, cache = new Map();
  for (const it of flesh?.info.items || []) body[it.s + '/' + it.n] = it;
  for (const it of extra?.info.items || []) (rare[it.s] ||= []).push(it);
  for (const it of info.items) (by[it.s] ||= []).push(it); for (const s in by) by[s].sort((a, b) => (b.m || 0) - (a.m || 0));       // m: the master pieces come first
  const armB = new Set(bones.map((b, i) => /UpperArm|LowerArm|Hand|Finger|Thumb/.test(b) ? i : -1)), legB = new Set(bones.map((b, i) => /Leg|Foot|Toes/.test(b) ? i : -1)), chain = new Set(bones.map((b, i) => /Cape|Scarf|Sash/.test(b) ? i : -1));
  // the bare body, the eyes and the face paint exist twice: in fine detail and, with plain = true, as they were
  function get(slot, name, plain = false) {
    const id = slot + '/' + name, better = plain ? null : body[id], key = better ? id : id + '/'; if (cache.has(key)) return cache.get(key); const mine = (by[slot] || []).find(x => x.n === name), it = better || mine || (rare[slot] || []).find(x => x.n === name); if (!it) return null; const { buf, B0 } = better ? flesh : mine ? main : extra;
    const n = it.v, r = new Uint8Array(n * 20), three = new Uint8Array(it.t * 6), mid = B0 + it.o + it.z[0]; MeshoptDecoder.decodeVertexBuffer(r, n, 20, new Uint8Array(buf, B0 + it.o, it.z[0])); MeshoptDecoder.decodeIndexBuffer(three, it.t * 3, 2, new Uint8Array(buf, mid, it.z[1]));
    const q = new DataView(r.buffer), p = new Float32Array(n * 3), nr = new Float32Array(n * 3), zone = new Uint8Array(n), ao = new Float32Array(n), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), reg = new Array(n), wa = new Float32Array(n), wl = new Float32Array(n);
    for (let i = 0; i < n; i++) { const o = i * 20; for (let k = 0; k < 3; k++) { let c = q.getInt16(o + k * 2, true); if (k === 2 && c < -5000) c += 65536; p[i * 3 + k] = c / 25000; nr[i * 3 + k] = q.getInt8(o + 8 + k) / 120; } zone[i] = r[o + 6]; ao[i] = r[o + 7] / 252; for (let k = 0; k < 4; k++) { J[i * 4 + k] = r[o + 12 + k]; const w = W[i * 4 + k] = r[o + 16 + k]; if (armB.has(J[i * 4 + k])) wa[i] += w / 255; if (legB.has(J[i * 4 + k])) wl[i] += w / 255; } }
    const idx = new Uint16Array(three.buffer); let low = 9; for (let i = 0; i < n; i++) low = Math.min(low, p[i * 3 + 2]);
    const headish = slot === 'head' || slot === 'face' || slot === 'eyes' || slot === 'mark' || slot === 'back' || name === 'head' || name === 'scalp';
    for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; where('a', x, y, z); const u = out[0]; reg[i] = headish ? '' : slot === 'arms' ? 'a' : slot === 'feet' || name === 'feet' ? 'l' : slot === 'legs' || name === 'legs' ? (z < .90 && wl[i] > .3 ? 'l' : 't') : wa[i] > .5 && u > .04 ? 'a' : 't'; if (slot === 'shoulder') reg[i] = u > -.02 && Math.abs(x) > .14 ? 'a' : 't'; if (/Finger|Thumb/.test(bones[J[i * 4]]) || Math.abs(p[i * 3 + 1]) > .3) reg[i] = ''; }
    const pc = { it, p, nr, zone, ao, J, W, reg, idx, wa, wl, low, seam: seams(p, zone, idx), soft: softness(it) }; cache.set(key, pc); return pc;
  }
  const add = (G, pc, both) => scan(pc, (r, x, y, z) => { const sd = x < 0 ? 1 : 0; where(r, x, y, z); G.put(r, sd, Grid.at(r, out[0], out[1]), out[2]); if (both && r === 'l') { where('t', x, y, z); G.put('t', 0, Grid.at('t', out[0], out[1]), out[2]); } });
  const own = pc => ({ ...pc, p: pc.p.slice(), reg: pc.reg });
  function lift(pc, over, gap, max = .075) {                   // move a piece outwards until it clears everything under it
    const mine = new Grid(9), top = new Grid(0), d = new Grid(0); scan(pc, (r, x, y, z) => { const sd = x < 0 ? 1 : 0; where(r, x, y, z); const i = Grid.at(r, out[0], out[1]); mine.put(r, sd, i, out[2], false); top.put(r, sd, i, out[2]); });
    for (const k in d.g) for (let i = 0; i < d.g[k].length; i++) { const u = over.g[k][i], sk = k[0] === 't' && REG.t.s0 + (Math.floor(i / REG.t.na) + .5) * REG.t.ds < (pc.it.s === 'top' ? 1.0 : .94) && pc.low < .95, m = sk ? mine.g[k][i] : top.g[k][i]; if (u > 0 && m > 0 && m < 9) d.g[k][i] = clamp(u + gap - m, 0, max); }
    d.soften(); const p = pc.p; for (let i = 0; i < p.length / 3; i++) { const r = pc.reg[i]; if (!r) continue; const sd = p[i * 3] < 0 ? 1 : 0; where(r, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); const m = d.read(r, sd, out[0], out[1]); if (m > 1e-4) moveOut(r, p, i * 3, m); }
  }
  function tuck(pc, under, gap, loose) {                       // press a piece in under a tight one, unless it hangs clearly outside it
    const p = pc.p; for (let i = 0; i < p.length / 3; i++) { const r = pc.reg[i]; if (!r) continue; const sd = p[i * 3] < 0 ? 1 : 0; where(r, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); const m = under.around(r, sd, out[0], out[1]), R = out[2]; if (m > 0 && R > m - gap && R < m + loose) moveOut(r, p, i * 3, m - gap - R); }
  }
  const cols = {}, linear = h => cols[h] ||= new THREE.Color(h);
  // under a mask the mouth, the chin and the nose lie as flat as the mask was made for
  function press(head, mask) {
    const p = head.p, q = mask.p; for (let i = 0; i < p.length; i += 3) { if (head.nr[i + 1] > -.15 || p[i + 2] > 1.72) continue; let near = false; for (let j = 0; j < q.length && !near; j += 3) near = Math.abs(q[j] - p[i]) < .012 && Math.abs(q[j + 2] - p[i + 2]) < .012 && q[j + 1] < p[i + 1] + .03; if (near) for (let k = 0; k < 3; k++) p[i + k] -= head.nr[i + k] * .009; }
  }
  // brows a mask covers do not come through it
  function hide(eyes, mask) {
    const p = eyes.p, q = mask.p; for (let s = -1; s < 2; s += 2) { const own_ = []; let n = 0; for (let i = 0; i < p.length; i += 3) if (eyes.zone[i / 3] === HAIR && p[i] * s > 0) { own_.push(i); for (let j = 0; j < q.length; j += 3) if (Math.abs(q[j] - p[i]) < .009 && Math.abs(q[j + 2] - p[i + 2]) < .009 && q[j + 1] < p[i + 1] + .012) { n++; break; } } if (n > own_.length * .4) for (const i of own_) p[i + 1] += .02; }
  }
  // plain: the simple body and hair, for slow phones
  function build(o, { plain = gfx.level < 1 } = {}) {
    const S = {}; for (const [s] of SLOTS) { const q = o.slots[s], pc = q && get(s, q.n) || (NEEDED[s] && get(s, NEEDED[s])); if (pc) S[s] = Object.assign(own(pc), { look: q || {} }); }
    const base = ['trunk', 'legs', 'feet', 'hands', 'head'].filter(n => !(n === 'feet' && S.feet?.it.hide === 'feet') && !(n === 'hands' && S.arms?.it.hide === 'hands')).map(n => own(get('base', n, plain)));
    const fine = !plain && !!flesh, masked = !!S.face && S.face.low < 1.62; if (fine && S.face) press(base.find(b => b.it.n === 'head'), S.face);
    const skinAt = new Grid(0); for (const pc of base) if (pc.it.n !== 'hands' && pc.it.n !== 'head') add(skinAt, pc, true);
    // bottom layer first. Each later piece is moved clear of the ones before it.
    const G = new Grid(0), over = { base: new Grid(0), legs: new Grid(0), top: new Grid(0) }; const boots = new Grid(0), sleeves = new Grid(0);
    if (S.feet) { add(boots, S.feet); tuck(S.legs, boots, .005, .030); } add(G, S.legs, true);
    if (S.arms) { add(sleeves, S.arms); if (S.top) tuck(S.top, sleeves, .004, .026); }
    const long = S.top.low < .95; if (long) lift(S.top, G, .012); add(G, S.top); if (S.feet) add(G, S.feet);
    if (S.belt) { lift(S.belt, G, .006, .10); add(G, S.belt); } if (S.shoulder) { lift(S.shoulder, G, .005, .05); add(G, S.shoulder); } if (S.neck) { lift(S.neck, G, .003, .05); add(G, S.neck); }
    if (S.back) { let m = 0; const R = REG.t; for (let i = 0; i < R.ns; i++) { const z = R.s0 + i * R.ds; if (z > 1.12 && z < 1.46) for (let j = 21; j < 27; j++) m = Math.max(m, G.g.t0[i * R.na + j]); } const d = clamp(m - .138, 0, .07), p = S.back.p; for (let i = 1; i < p.length; i += 3) p[i] += d; }
    // what each layer is covered by: hidden cloth and skin is left out, so it can never poke through
    for (const s in S) if (s !== 'back') { const pc = S[s], sk = (s === 'top' && long) || s === 'belt', to = [over.base, ...(s === 'feet' || s === 'belt' || s === 'top' ? [over.legs] : []), ...(s !== 'top' && s !== 'legs' && s !== 'feet' ? [over.top] : [])]; scan(pc, (r, x, y, z) => { if (sk && r === 't' && z < 1.0) return; const sd = x < 0 ? 1 : 0; where(r, x, y, z); const i = Grid.at(r, out[0], out[1]); for (const g of to) g.put(r, sd, i, out[2]); }); }
    const list = [...base, ...Object.values(S)], eyes = get('eyes', o.eyes, plain) || get('eyes', 'Fierce', plain), mk = o.mark && get('mark', o.mark, plain); if (!/Blindfold|Battle goggles|Energy visor/.test(S.face?.it.n || '')) { const e = own(eyes); if (fine && S.face) hide(e, S.face); list.push(e); } if (mk) list.push(own(mk));
    // body shape, applied to skin and clothes alike
    const skirted = /kilt|skirt|tabard/i.test(S.legs.it.n), deep = skirted ? .10 : S.top.low < .9 ? .06 : 0, F = { chest: 1, waist: 1, hips: 1, arm: 1, leg: 1, ...SHAPES[o.shape] };
    let nv = 0, ni = 0; for (const pc of list) { nv += pc.p.length / 3; ni += pc.idx.length; }
    const pos = new Float32Array(nv * 3), nrm = new Int8Array(nv * 4), col = new Float32Array(nv * 3), zone = new Float32Array(nv), pat = new Float32Array(nv), thin = new Float32Array(nv), shade = new Float32Array(nv), pc2 = new Float32Array(nv * 3), drape = new Float32Array(nv * 4), face = new Float32Array(nv), J = new Uint8Array(nv * 4), Wt = new Uint8Array(nv * 4), index = []; let v0 = 0, glow = 0;
    for (const pc of list) {
      const { p, it, look = {} } = pc, n = p.length / 3, skinny = it.s === 'base', dyes = (look.c || o.colors).map(linear), P = Math.max(0, PATTERNS.indexOf(look.p || it.pat || 'plain')), hidden = new Uint8Array(n);
      if (it.s === 'base' || it.s === 'legs' || it.s === 'top') for (let i = 0; i < n; i++) { const r = pc.reg[i]; if (!r) continue; const sd = p[i * 3] < 0 ? 1 : 0; where(r, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); hidden[i] = over[it.s].around(r, sd, out[0], out[1]) > out[2] + .0035 ? 1 : 0; }
      if (it.s === 'base' && it.n === 'legs') for (let i = 0; i < n; i++) if (p[i * 3 + 2] > .78) hidden[i] = 1;            // there are always trousers up here
      if (it.n === 'hands' && S.arms?.it.hide === 'handL') for (let i = 0; i < n; i++) if (p[i * 3] > 0) hidden[i] = 1;
      // how loose each point hangs: what stands clear of the body and has nothing hard in it. It is worked out before the body shape changes the numbers
      const loose = new Float32Array(n), place = new Uint8Array(n), soft = it.s === 'base' ? 0 : pc.soft, span = clamp(.97 - pc.low, .2, .55), sheet = it.s === 'legs' && skirted;
      if (it.s === 'top' || it.s === 'legs' || it.s === 'belt' || it.s === 'arms' || it.s === 'shoulder') for (let i = 0; i < n; i++) {
        const r = pc.reg[i], a = i * 3; if (!r || !soft || chain.has(pc.J[i * 4]) || (pc.zone[i] > 2 && pc.zone[i] !== 6)) continue; const x = p[a], y = p[a + 1], z = p[a + 2], sd = x < 0 ? 1 : 0;
        if (r === 'a') { where('a', x, y, z); const clear = out[2] - (skinAt.read('a', sd, out[0], out[1]) || .05); loose[i] = clamp((clear - .022) / .075, 0, 1) * clamp((out[0] - .12) / .2, 0, 1); place[i] = x < 0 ? 2 : 1; }
        else if (z < 1) { const leg = r === 'l' && !sheet; where('l', x, y, z); const clear = leg ? out[2] - (skinAt.read('l', sd, out[0], out[1]) || .05) : 1; loose[i] = leg ? .55 * clamp((clear - .035) / .06, 0, 1) * clamp((.62 - z) / .4, 0, 1) : span / .55 * clamp((.97 - z) / span, 0, 1) ** 1.15; }
      }
      // how far behind the hanging cloth a thigh is drawn, so that a raised knee lifts the skirt instead of coming through it
      const skinBack = ['trunk', 'legs', 'feet'].includes(it.n) && skinny, behind = (z, Z) => skinny ? (skinBack ? .008 + deep * clamp((z - .42) / .18, 0, 1) * clamp((1.03 - z) / .04, 0, 1) : 0) : it.s === 'legs' ? (sheet && Z !== 3 ? 0 : .004 + deep * clamp((z - .42) / .18, 0, 1) * clamp((1.03 - z) / .04, 0, 1)) : 0;
      const flowing = it.s === 'legs' && /hakama|bell bottom|flow/i.test(it.n);
      const shift = it.s === 'back' ? .13 * (F.chest - 1) : 0;
      for (let i = 0; i < n; i++) {
        const a = i * 3, b = v0 + i, z = p[a + 2];
        if (shift) p[a + 1] += shift; else if (it.s !== 'head' && it.s !== 'face' && it.n !== 'head' && it.s !== 'eyes' && it.s !== 'mark') {
          const wA = Math.min(1, pc.wa[i]), skirt = it.s !== 'legs' && it.s !== 'feet' && !skinny || pc.reg[i] === 't', wL = skirt ? 0 : Math.min(1, pc.wl[i]), wT = Math.max(0, 1 - wA - wL);
          where('t', p[a], p[a + 1], z); const kt = lerp3(z, [.2, .95, 1.12, 1.33, 1.47, 1.53], [F.hips, F.hips, F.waist, F.chest, 1 + (F.chest - 1) * .5, 1]), dT = out[2] * (kt - 1) * wT; where('a', p[a], p[a + 1], z); const dA = Math.min(out[2], .2) * (lerp3(out[0], [.0, .10, .45, .53], [1 + (F.arm - 1) * .5, F.arm, 1 + (F.arm - 1) * .6, 1]) - 1) * wA; where('l', p[a], p[a + 1], z); const dL = Math.min(out[2], .2) * (lerp3(z, [.10, .30, .80], [1, F.leg, F.leg]) - 1) * wL;
          if (dT) moveOut('t', p, a, dT); if (dA) moveOut('a', p, a, dA); if (dL) moveOut('l', p, a, dL);
        }
        pos[b * 3] = p[a]; pos[b * 3 + 1] = p[a + 2]; pos[b * 3 + 2] = -p[a + 1]; nrm[b * 4] = small(pc.nr[a]); nrm[b * 4 + 1] = small(pc.nr[a + 2]); nrm[b * 4 + 2] = small(-pc.nr[a + 1]);
        const Z = pc.zone[i], c = Z < 3 ? dyes[Z] : Z === SKIN ? linear(o.skin) : Z === IRIS ? linear(o.iris) : Z === HAIR ? linear(o.hairRoot) : linear(Z === GLOW && it.g || FIXED[Z]), sh = .5 + .5 * pc.ao[i], t = (1 - sh) * .35;
        col[b * 3] = c.r * (sh + t * .55); col[b * 3 + 1] = c.g * (sh + t * .45); col[b * 3 + 2] = c.b * (sh + t * .85); zone[b] = Z; if (fine) face[b] = it.n === 'head' && skinny ? 1 : it.s === 'eyes' ? Z === HAIR ? 3 : Z === 5 ? 0 : 2 : 0; shade[b] = sh; thin[b] = chain.has(pc.J[i * 4]) ? 1 : 0; pat[b] = Z === 0 ? P : 0; pc2[b * 3] = dyes[1].r; pc2[b * 3 + 1] = dyes[1].g; pc2[b * 3 + 2] = dyes[1].b;
        const hang = (loose[i] > .001 && !place[i] && (flowing || sheet || pc.reg[i] !== 'l')) || (flowing && p[a + 2] < .97) || (thin[b] && it.cape) ? 1 : 0; drape[b * 4] = loose[i]; drape[b * 4 + 1] = place[i] + (Z < 3 || Z === 6 ? soft : 0) * .9; drape[b * 4 + 2] = pc.seam[i] + (hang ? 2 : 0); drape[b * 4 + 3] = behind(z, Z);
        for (let k = 0; k < 4; k++) { J[b * 4 + k] = pc.J[i * 4 + k]; Wt[b * 4 + k] = pc.W[i * 4 + k]; }
      }
      for (let t = 0; t < pc.idx.length; t += 3) { const a = pc.idx[t], b = pc.idx[t + 1], c = pc.idx[t + 2]; if (!(hidden[a] && hidden[b] && hidden[c])) index.push(v0 + a, v0 + b, v0 + c); }
      v0 += n;
    }
    const g = new THREE.BufferGeometry(), at = (n, a, s, unit) => g.setAttribute(n, new THREE.BufferAttribute(a, s, unit)); at('position', pos, 3); at('normal', nrm, 4, true);      // directions and weights fit into 8 bits
     at('color', col, 3); at('zone', zone, 1); at('pat', pat, 1); at('shade', shade, 1); at('thin', thin, 1); at('dye2', pc2, 3); at('drape', drape, 4); at('face', face, 1); at('skinIndex', J, 4); at('skinWeight', Wt, 4, true); g.setIndex(index);
    const trim = S.head?.it.hair || 'all', hair = buildHair(o.hair, trim, get('base', 'scalp'), bones, fine);
    return { suit: g, hair, bones, masked, capes: S.back?.it.cape ? info.capes : null, hairColors: [o.hairRoot, o.hairTip], height: o.height || 1, skin: o.skin, lift: S.feet?.it.lift || 0, regal: plainRegal(o.regal), topped: !!setOf(o.slots.head?.n), tris: index.length / 3 + hair.index.count / 3 };
  }
  // one piece on its own, for a picture in a menu
  function preview(slot, name, c) {
    const pc = get(slot, name), n = pc.p.length / 3, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nr = new Float32Array(n * 3), col = new Float32Array(n * 3), d = c.map(linear);
    for (let i = 0; i < n; i++) { pos[i * 3] = pc.p[i * 3]; pos[i * 3 + 1] = pc.p[i * 3 + 2]; pos[i * 3 + 2] = -pc.p[i * 3 + 1]; nr[i * 3] = pc.nr[i * 3]; nr[i * 3 + 1] = pc.nr[i * 3 + 2]; nr[i * 3 + 2] = -pc.nr[i * 3 + 1]; const Z = pc.zone[i], q = Z < 3 ? d[Z] : Z === SKIN ? linear('#e8a878') : Z === IRIS ? linear('#35e0e6') : Z === HAIR ? d[0] : linear(Z === GLOW && pc.it.g || FIXED[Z]), s = .55 + .45 * pc.ao[i]; col[i * 3] = q.r * s; col[i * 3 + 1] = q.g * s; col[i * 3 + 2] = q.b * s; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(pc.idx, 1)); g.computeBoundingBox(); return g;
  }
  return { items: s => by[s] || [], get, build, preview, bones, hairs: Object.keys(HAIRS), count: SLOTS.reduce((n, [s]) => n + (by[s] || []).length, 0) };
}

// ---------- wear and tear from a fight, drawn from the position on the body: torn 0 to 1 opens the cloth, dusty 0 to 1 covers everything in dirt
export const WEAR = `uniform float torn,dusty;uniform vec3 skinC;
float wh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
vec3 battered(vec3 c,vec3 at,vec3 n,float cloth,float sh){
  if(torn+dusty<.01)return c;vec3 an=abs(n);vec2 q=vec2(an.z>=an.x?at.x+3.:at.z+7.,at.y);
  float d=wn(q*7.)*.6+wn(q*19.)*.4+.22*(1.-smoothstep(.1,1.,at.y)),k=smoothstep(1.02-.44*dusty,1.30-.44*dusty,d+.18);c=mix(c,vec3(.36,.25,.16)*(.55+.6*wn(q*60.)),k*mix(.38,.62,cloth)*step(.01,dusty));
  if(cloth>.5)for(int i=0;i<2;i++){vec2 g=q*(i==0?vec2(6.5,5.2):vec2(9.5,8.3))+float(i)*17.3,id=floor(g),f=fract(g)-.5;float h=wh(id+3.1);if(h>torn*(i==0?.62:.42))continue;float a=(wh(id)-.5)*2.4+.5,s=sin(a),o=cos(a);f=mat2(o,-s,s,o)*f;f.y+=(wn(g*5.)-.5)*.13;float grow=smoothstep(h,h+.3,torn*.9),w=(.05+.13*wh(id+9.))*grow*(1.-pow(abs(f.x)*2.3,2.)),e=abs(f.y)-w;
    c=mix(c,vec3(.035,.025,.06),1.-smoothstep(.012,.03,e));c=mix(c,skinC*(.45+.5*sh),1.-smoothstep(-.022,-.008,e));}
  return c;}
`;
// ---------- the shader for dressed characters: dyes per vertex, patterns drawn from the position on the body, and the 300 forms' colours on top
export function suitMaterial(ramp, u) {
  const m = new THREE.MeshToonMaterial({ name: 'Outfit', vertexColors: true, gradientMap: ramp });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, GU, u);
    swung(s, u);
    s.vertexShader = ACT + 'varying float vFace;varying vec4 vDrape;attribute float zone,pat,shade;varying float vShade;attribute vec3 dye2;varying float vZone,vPat;varying vec3 vDye2,vRest,vRestN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=acted(transformed);vFace=face;vZone=zone;vShade=shade;vPat=pat;vDye2=dye2;vRest=position;vRestN=normal;vDrape=vec4(step(1.5,drape.z),fract(drape.y)/.9,drape.z,swAir.w*drape.x);');
    s.fragmentShader = `${LOOK}${TEXTILE}${WEAR}${MARKS}${FACE}varying vec4 vDrape;uniform vec3 cloth0,cloth1,cloth2,glowC,evoC,auraC;uniform float wornBy,evoEye;varying float vShade;varying float vZone,vPat;varying vec3 vDye2,vRest,vRestN;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float ed(float d){return smoothstep(-1.,1.,d/max(fwidth(d),1e-5));}
float pattern(int k,vec2 p){
  if(k==1){vec2 q=abs(fract(mat2(.707,-.707,.707,.707)*p*70.)-.5);return ed(.36-max(q.x,q.y));}
  if(k==2||k==7){vec2 q=p*vec2(k==2?26.:15.,k==2?34.:26.);float r=floor(q.y);float b=1.;for(int i=0;i<2;i++){float R=r+float(i);vec2 c=vec2(fract(q.x+.5*mod(R,2.))-.5,(q.y-R)*.62-.0);float d=length(c);if(d<.56||i==1){b=k==2?ed(.47-d)*1.:ed(sin(d*26.)+.1);if(k==2)b=1.-b;break;}}return b;}
  if(k==3){float s=sin(p.y*85.+n2(p*vec2(14.,9.))*7.);return ed(s*.5+.12-abs(fract(p.x*3.4+.5)-.5)*-.9-.55);}
  if(k==4)return ed(abs(fract(p.y*16.)-.5)-.25);
  if(k==5)return ed(abs(fract(p.x*34.)-.5)-.44);
  if(k==6){vec2 q=step(.5,fract(p*13.));return .5*(q.x+q.y);}
  if(k==8){vec2 q=p*13.;q.x*=1.1547;q.y+=.5*mod(floor(q.x),2.);vec2 c=fract(q)-.5;float a=atan(c.y,c.x),d=length(c);return ed(.07-abs(sin(a*3.))*d)*step(d,.5)+ed(abs(d-.46)*-1.+.03);}
  if(k==9){vec2 q=p*vec2(7.,11.);float c=n2(q)+.5*n2(q*2.1);float f=fract(c*3.2);return ed(.16-abs(f-.5));}
  if(k==10){float c=n2(p*16.)+.5*n2(p*34.);return c>.92?1.:c>.68?.45:0.;}
  if(k==11){vec2 q=p*17.;q.x+=.5*mod(floor(q.y),2.);return ed(.24-length(fract(q)-.5));}
  if(k==12){vec2 q=p*22.,r=vec2(1.,1.732),h=r*.5;vec2 a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return ed(max(dot(g,normalize(r)),g.x)-.44);}
  if(k==13){vec2 q=p*vec2(9.,5.);float z=abs(fract(q.y*2.)-.5)*1.1;return ed(.09-abs(fract(q.x+z*.6)-.5));}
  if(k==14){float a=p.x*.8+p.y;float b=n2(vec2(a*9.,(p.x-p.y)*90.));return ed(sin(a*17.)*.8+b-.72);}
  return 0.;}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { int z=int(vZone+.5);vec3 an=abs(vRestN);vec2 q=vec2(an.z>=an.x?vRest.x:vRest.z,vRest.y);if(an.y>max(an.x,an.z)*1.6)q=vRest.xz;float k=vPat>.5?pattern(int(vPat+.5),q):0.;
      vec3 second=vDye2;vec3 form=z==0?cloth0:z==1?cloth1:cloth2;
      diffuseColor.rgb=mix(diffuseColor.rgb,second,k*.85);if(z<3)diffuseColor.rgb=mix(diffuseColor.rgb,mix(form,cloth1,k*.85)*vShade,wornBy);if(vDrape.y>.02||z==${6})diffuseColor.rgb=textile(diffuseColor.rgb,vRest,step(.5,vDrape.x),vDrape.w*.06,vDrape.z-2.*step(.5,vDrape.x),z==2?1.:0.,vDrape.y);
      if(z==4)metalK=.75;else if(z==5)sheenK=.35;else if(z==2)sheenK=.55;else if(z==0||z==1)sheenK=vDrape.y<.02?.6:.10;if(z==10){vec4 fr=folds(vRest*vec3(75.,28.,75.));diffuseColor.rgb*=.72+.5*smoothstep(.38,.62,fr.x);}
      if(z!=${GLOW}&&z!=${IRIS})diffuseColor.rgb=battered(diffuseColor.rgb,vRest,vRestN,z<3?1.:0.,vShade);
      if(z==${SKIN})diffuseColor.rgb=mix(diffuseColor.rgb,tintC*(.55+.45*vShade),tintK);if(z==${SKIN}){skinK=1.;diffuseColor.rgb=visage(diffuseColor.rgb*mix(vec3(.80,.62,.62),vec3(1.),smoothstep(.62,.97,vShade)),vRest);}if(z==${IRIS}&&vFace>1.5){irisK=iris(vRest);}if(vFace>1.5&&vFace<2.5){float closed=1.-smoothstep(.72,.9,act.y);irisK*=closed;diffuseColor.rgb*=mix(.03,irisK*step(11.5,vZone)+step(vZone,11.5),closed);}if(z<6||z==${SKIN})diffuseColor.rgb=mix(diffuseColor.rgb,markC,marks(vRest,vRestN)*.85); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FOLDS).replace('#include <opaque_fragment>', SKIN_LIGHT + SHINE + rim('auraC') + '\n#include <opaque_fragment>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { int z=int(vZone+.5);if(z==${GLOW}||z==${IRIS})totalEmissiveRadiance+=mix(z==${IRIS}?mix(vColor.rgb,evoC,evoEye)*irisK:vColor.rgb,glowC,wornBy*.8)*(z==${IRIS}?.75+evoEye*.9*(1.-wornBy):.75);if(z<6||z==${SKIN})totalEmissiveRadiance+=markC*marks(vRest,vRestN)*.55; }`);
  };
  return m;
}
