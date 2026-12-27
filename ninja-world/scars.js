// What big attacks do to the open world, and what stays: craters, trenches that rivers run into, forests blown flat, rock towers brought down.
//   const scars = makeScars(G, W);          W holds what explore.js lends: world, scene, camera, pos, fx (events.js), pieces, puff, smash, dust, shakeBy, changed, busyAt
//   scars.fire({ from, dir, size, colors, kind, flat })   an attack flies on until it hits something. flat: it runs along the ground and tears it open. kind: 'blade' cuts narrow, 'rain' and 'pillar' only leave a crater
//   scars.impact(at, size, colors, { deep, quiet })       a crater of that radius, with everything that belongs to it
//   scars.drag(width, deep, colors)         a line that is being drawn: to(x, z) and end()
//   scars.topple(giant, dir)                a rock tower or an ancient tree falls;  scars.wound(giant, force, dir) only when it has had enough
//   scars.keep() / scars.read(list)         for the save;  scars.heal() makes the land whole again;  scars.paint(ctx, least) draws them on a map, in world units
//   scars.roughen(keep)                     the noise of relief.js, once at the start
//   scars.step(dt)                          every frame
// The height map itself is changed, so world.heightAt, floorAt and near follow without knowing about it. Ground that something was built on is never dug up: `guard`.
//   scars.server(net)                       net: { land, send(message) } while on a server, null when off it: there everybody has the same land, and the player's own waits untouched
//   scars.told(message)                     what another player's attack does, or the whole land as somebody else has it
// Each player has their own scars, and every server has its own as long as somebody is on it. The oldest ones heal when there are more than MAX.
import * as THREE from 'three';
import { gfx } from './gfx.js';
import { Kit } from './kit.js';
import { Shape } from './surface.js';
import { relief } from './relief.js';
export const MAX = 44, TOWERS = 26;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, R = Math.random, clamp = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep, UP = V(0, 1, 0), Z = V(0, 0, 1);
const toSeg = (s, x, z) => { const bx = s.x2 - s.x, bz = s.z2 - s.z, l = bx * bx + bz * bz, k = l ? clamp(((x - s.x) * bx + (z - s.z) * bz) / l, 0, 1) : 0; return Math.hypot(x - s.x - bx * k, z - s.z - bz * k); };
const STUMP = { mesaA: 0.17, mesaB: 0.17, jadeA: 0.15, jadeB: 0.15, ancient: 0.13, ice: 0.22, gem: 0.2 }, STONE = { mesaA: ['#b5502f', '#d67444', '#9c3f2a'], mesaB: ['#b5502f', '#e09660', '#9c3f2a'], jadeA: ['#8c9c90', '#a3b2a2', '#5cb878'], jadeB: ['#8c9c90', '#7c8d84', '#5cb878'], ancient: ['#5f4030', '#7d5a3e', '#4b9a3f'], ice: ['#8fc4e8', '#f4fbff', '#bfe0f4'], gem: ['#5b3fd0', '#b79bff', '#d9c8ff'] };

// cuts a painted shape at a height and closes the cut: [what stays, what falls]
function cut(geo, h, slope) {
  const A = ['position', 'normal', 'color', 'tint'].map(n => geo.attributes[n]), size = [3, 3, 3, 1], out = [0, 1].map(() => A.map(() => [])), edges = [[], []], P = A[0], side = i => P.getY(i) - h - slope * P.getX(i);
  const read = i => A.map((a, k) => { const v = []; for (let j = 0; j < size[k]; j++) v.push(a.array[i * size[k] + j]); return v; }), mix = (p, q, u) => p.map((v, k) => v.map((x, j) => x + (q[k][j] - x) * u)), push = (o, v) => v.forEach((a, k) => out[o][k].push(...a));
  for (let i = 0; i < P.count; i += 3) {
    const v = [read(i), read(i + 1), read(i + 2)], d = [side(i), side(i + 1), side(i + 2)], up = d.filter(x => x > 0).length; if (!up || up === 3) { v.forEach(q => push(up ? 1 : 0, q)); continue; }
    const lone = d.findIndex(x => (x > 0) === (up === 1)), a = v[lone], b = v[(lone + 1) % 3], c = v[(lone + 2) % 3], da = d[lone], ab = mix(a, b, da / (da - d[(lone + 1) % 3])), ac = mix(a, c, da / (da - d[(lone + 2) % 3])), o = up === 1 ? 1 : 0;
    [a, ab, ac].forEach(q => push(o, q)); [ab, b, c, ab, c, ac].forEach(q => push(1 - o, q)); edges[0].push([ab[0], ac[0], ab[2]]);
  }
  // the cut runs in closed loops: each is filled from its middle
  const key = p => p.map(x => Math.round(x * 2e3)).join(), at = new Map(), root = k => { while (at.get(k) !== k) k = at.get(k); return k; }; for (const [p, q] of edges[0]) { for (const x of [p, q]) if (!at.has(key(x))) at.set(key(x), key(x)); at.set(root(key(p)), root(key(q))); }
  const loops = new Map(); for (const e of edges[0]) { const k = root(key(e[0])); if (!loops.has(k)) loops.set(k, []); loops.get(k).push(e); }
  for (const L of loops.values()) { const m = [0, 1, 2].map(j => L.reduce((s, e) => s + e[0][j] + e[1][j], 0) / (2 * L.length)); for (const [p, q, c] of L) { const turn = (p[0] - m[0]) * (q[2] - m[2]) - (p[2] - m[2]) * (q[0] - m[0]) < 0, tone = c.map(x => Math.min(1, x * 1.25 + 0.05)); for (const o of [0, 1]) { const T = turn === (o === 0) ? [m, p, q] : [m, q, p]; for (const t of T) push(o, [t, [0, o ? -1 : 1, 0], tone, [0]]); } } }
  return out.map(o => { const g = new THREE.BufferGeometry(); ['position', 'normal', 'color', 'tint'].forEach((n, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(o[k], size[k]))); g.computeBoundingSphere(); return g; });
}

export function makeScars(G, W) {
  const { world, scene, camera, pos, fx, pieces, crack, puff, smash } = W, { sound, motion, calm } = G, L = world.land, { N, CELL, HALF, H, nd, SL } = L, U = world.uniforms, H0 = H.slice();
  const list = [], broken = new Map(), later = [], runs = [], falls = [], felled = []; let clock = 0, hotN = 0, wave = null, saveT = 0;
  const a = V(), b = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = V(), C1 = new THREE.Color();
  const near = (p, d) => clamp(1 - Math.hypot(p.x - pos.x, p.y - pos.y, p.z - pos.z) / d, 0, 1), after = (t, f) => later.push({ t: clock + t, f }), changed = () => { saveT = 1.2; }, ground = (x, z) => Math.max(0, world.heightAt(x, z)), H00 = (x, z) => { const i = clamp(Math.floor((x + HALF) / CELL), 0, N - 1), j = clamp(Math.floor((z + HALF) / CELL), 0, N - 1); return H0[j * N + i]; };

  // ---------- what must keep its ground: everything that was built, and what stands by itself
  const keepers = new Map(), SQ = 256, sq = v => Math.floor(v / SQ), protect = (x, z, r, soft) => { const k = { x, z, r, soft }, q = r + soft; for (let i = sq(x - q); i <= sq(x + q); i++) for (let j = sq(z - q); j <= sq(z + q); j++) { const n = i * 4096 + j; if (!keepers.has(n)) keepers.set(n, []); keepers.get(n).push(k); } };
  const WIDE = { falls: 260, volcano: 800, crater: 520, rustfang: 190, skyshrine: 0, jade: 90 }; for (const p of world.info.places) { const r = WIDE[p.id] ?? Math.max(p.r * 1.15, 90); if (r) protect(p.x, p.z, r, 45); } for (const [x, z, , l] of world.info.bridges) protect(x, z, l * 0.75, 30);
  { const seen = new Set(); for (const L2 of L.solids.values()) for (const s of L2) if (!seen.has(s)) { seen.add(s); protect(s.x, s.z, s.r + (s.giant ? 1 : 5), s.giant ? 12 : 22); } } for (const c of world.clearings) protect(c.x, c.z, c.r + 8, 26); for (const [x, z, r] of W.keepers || []) protect(x, z, r, 26);
  const guard = (x, z) => { let k = 1; const L2 = keepers.get(sq(x) * 4096 + sq(z)); if (L2) for (const q of L2) { const d = Math.hypot(q.x - x, q.z - z) - q.r; if (d < q.soft) { if (d <= 0) return 0; k = Math.min(k, sm(d, 0, q.soft)); } } return k; };

  // ---------- the height map, worked out again from the untouched one wherever something has changed
  const span = s => { const q = s.r * (s.k ? 2.1 : 1.85) + CELL * 2; return [Math.min(s.x, s.x2) - q, Math.min(s.z, s.z2) - q, Math.max(s.x, s.x2) + q, Math.max(s.z, s.z2) + q]; }, cell = v => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
  // The graphics chip gets only the changed rows, but only once it has the whole map. Before that, rows alone would leave the rest of the land at 0, level with the sea.
  // A phone can also take the graphics away and give them back empty: then everything is sent again
  const sent = new Set(); for (const t of [L.hTex, L.nTex]) t.onUpdate = () => sent.add(t);
  G.renderer.domElement.addEventListener('webglcontextrestored', () => { sent.clear(); for (const t of [L.hTex, L.nTex]) { t.clearUpdateRanges(); t.needsUpdate = true; } });
  const carve = ([x0, z0, x1, z1]) => {
    const i0 = cell(x0), i1 = cell(x1), j0 = cell(z0), j1 = cell(z1), here = list.filter(s => { const q = span(s); return q[0] < x1 && q[2] > x0 && q[1] < z1 && q[3] > z0; });
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const n = j * N + i, x = (i + 0.5) * CELL - HALF, z = (j + 0.5) * CELL - HALF, base = H0[n]; let h = base, burn = 0, g = -1;
      for (const s of here) {
        const q = toSeg(s, x, z) / s.r; if (q > (s.k ? 2.1 : 1.85)) continue; if (g < 0) g = guard(x, z); const wob = 0.10 * Math.sin(x * 0.11 + z * 0.07) + 0.08 * Math.sin(z * 0.19 - x * 0.05);
        burn = Math.max(burn, (1 - sm(q + wob, s.k ? 0.85 : 0.9, s.k ? 1.95 : 1.7)) * (0.12 + 0.88 * g) * (0.80 + 0.20 * sm(q, 0.95, 0.25))); const d = s.d * s.u * g; if (q < 1) { const k = (1 - q * q) ** 1.15; h -= d * k; if (s.wet && base < 34) h = Math.min(h, THREE.MathUtils.lerp(h, -5, sm(k, 0.12, 0.55) * g * s.u)); } else if (q < 1.65 && base > 1) h += d * (s.k ? 0.20 : 0.30) * Math.sin((q - 1) / 0.65 * Math.PI) * (1.65 - q) * 1.5;
      }
      H[n] = Math.max(h, Math.min(base, Math.max(base - 46, -12))); nd[n * 4 + 2] = Math.round(burn * 255);
    }
    const k0 = Math.max(0, i0 - 1), k1 = Math.min(N - 1, i1 + 1), l0 = Math.max(0, j0 - 1), l1 = Math.min(N - 1, j1 + 1), T = L.texel;
    for (let j = l0; j <= l1; j++) { for (let i = k0; i <= k1; i++) { const n = j * N + i, gx = (T(i + 1, j) - T(i - 1, j)) / (2 * CELL), gz = (T(i, j + 1) - T(i, j - 1)) / (2 * CELL), l = 1 / Math.hypot(gx, 1, gz); SL[n] = Math.hypot(gx, gz); nd[n * 4] = (-gx * l * 0.5 + 0.5) * 255; nd[n * 4 + 1] = (-gz * l * 0.5 + 0.5) * 255; nd[n * 4 + 3] = clamp((H[n] + 40) / 50, 0, 1) * 255; }
      for (const t of sent) t.addUpdateRange((j * N + k0) * 4, (k1 - k0 + 1) * 4); }      // three.js counts four numbers to a texel here, also where there is one
    L.hTex.needsUpdate = L.nTex.needsUpdate = true;
    // lowest and highest ground in every square, for skipping what is out of sight
    for (let l = 0; l < L.LEVELS; l++) { const n = 128 >> l, k = N / n, B = L.bounds[l]; for (let j = Math.floor(l0 / k); j <= Math.floor(l1 / k); j++) for (let i = Math.floor(k0 / k); i <= Math.floor(k1 / k); i++) { let lo = 1e9, up = -1e9; if (!l) for (let p = -1; p <= k; p++) for (let q = -1; q <= k; q++) { const h = T(i * k + q, j * k + p); lo = Math.min(lo, h); up = Math.max(up, h); } else for (const o of [0, 1, n * 2, n * 2 + 1]) { const q = (j * 2 * n * 2 + i * 2 + o) * 2; lo = Math.min(lo, L.bounds[l - 1][q]); up = Math.max(up, L.bounds[l - 1][q + 1]); } B[(j * n + i) * 2] = lo; B[(j * n + i) * 2 + 1] = up; } }
  };
  const regrowAll = () => { for (const s of [L.plants, L.far, L.grass]) { s.cache.clear(); s.at = null; } };
  const regrow = s => world.regrow({ x: (s.x + s.x2) / 2, z: (s.z + s.z2) / 2, r: Math.max(41, Math.hypot(s.x2 - s.x, s.z2 - s.z) / 2 + s.r * 2.6) });
  // plants ask this: gone in the hole itself, blown over around it, pointing away from it
  L.fallen = (x, z) => { let best = null, low = 9; for (const s of list) { if (s.young) continue; const far = s.r * 2.6; if (x < Math.min(s.x, s.x2) - far || x > Math.max(s.x, s.x2) + far || z < Math.min(s.z, s.z2) - far || z > Math.max(s.z, s.z2) + far) continue; const q = toSeg(s, x, z) / s.r + 0.16 * Math.sin(x * 0.13 + z * 0.17); if (q < 2.3 && q < low) { low = q; best = s; } } return best && { gone: low < 1.15, away: awayFrom(best, x, z) }; };
  const awayFrom = (s, x, z) => { const bx = s.x2 - s.x, bz = s.z2 - s.z, l = bx * bx + bz * bz, k = l ? clamp(((x - s.x) * bx + (z - s.z) * bz) / l, 0, 1) : 0, dx = x - s.x - bx * k, dz = z - s.z - bz * k; return Math.atan2(dx + bx * 0.0012 * s.r, dz + bz * 0.0012 * s.r); };

  // ---------- trees that topple in a wave, before the plants are planted anew
  const TREES = ['round', 'pine', 'firn', 'palm', 'bamboo', 'dead'], CAP = 110, stand = {}; for (const n of TREES) { const m = stand[n] = new THREE.InstancedMesh(L.fine[n], L.plantMat, CAP); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3).fill(1), 3); m.frustumCulled = false; m.count = 0; scene.add(m); }
  const mow = (x, z, r) => { const g = L.grass, c = g.cell; if (g.at === 'off' || Math.hypot(x - camera.position.x, z - camera.position.z) > r + 100) return; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) g.cache.delete(i * 4096 + j); g.at = null; };
  const fell = (s, x, z, reach, pace = 150) => {
    mow(x, z, s.r * 1.8);
    const P = L.plants, c = P.cell; if (P.at === 'off') return; let any = false;
    for (let i = Math.floor((x - reach) / c); i <= Math.floor((x + reach) / c); i++) for (let j = Math.floor((z - reach) / c); j <= Math.floor((z + reach) / c); j++) { const q = P.cache.get(i * 4096 + j); if (!q) continue; for (const n in q) { if (n === 'log' || n === 'stump' || n === 'rock') continue; const m = q[n].m; for (let k = 0; k < m.length; k += 16) { if (!m[k + 5]) continue; const X = m[k + 12], Z2 = m[k + 14], d = Math.hypot(X - x, Z2 - z); if (d > reach || guard(X, Z2) < 0.05) continue; if (stand[n] && felled.length < 260 && felled.filter(f => f.n === n).length < CAP) { const o = k / 16 * 3; felled.push({ n, p: V(X, m[k + 13], Z2), m: new THREE.Matrix4().fromArray(m, k).setPosition(0, 0, 0), away: awayFrom(s, X, Z2) + (R() - 0.5) * 0.4, wait: d / pace, t: 0, c: [q[n].c[o], q[n].c[o + 1], q[n].c[o + 2]] }); } for (let e = 0; e < 11; e++) m[k + e] = 0; any = true; } } }
    if (any) { P.dirty = true; P.gone = P.gone.filter(g => Math.hypot(g[0][g[1] + 12] - x, g[0][g[1] + 14] - z) > reach); }
  };
  const stepTrees = dt => {
    if (!felled.length) { if (stand.round.live) { for (const n of TREES) stand[n].count = 0; stand.round.live = false; } return; } stand.round.live = true; const n = {}; for (const k of TREES) n[k] = 0;
    for (let i = felled.length - 1; i >= 0; i--) if ((felled[i].t += dt) > felled[i].wait + 2.1) felled.splice(i, 1);
    for (const f of felled) { const u = clamp((f.t - f.wait) / 0.85, 0, 1), lie = 1.48 * (u < 0.86 ? (u / 0.86) ** 2.3 : 1 - 0.05 * Math.sin((u - 0.86) / 0.14 * Math.PI)), m = stand[f.n], i = n[f.n]++; if (i >= CAP) continue; a.set(Math.cos(f.away), 0, -Math.sin(f.away)); M.makeRotationAxis(a, lie).multiply(f.m).setPosition(f.p.x, ground(f.p.x, f.p.z) - 0.2, f.p.z); m.setMatrixAt(i, M); m.instanceColor.array.set(f.c, i * 3); if (u >= 0.86 && !f.down) { f.down = true; if (R() < 0.35) puff(f.p.x + Math.sin(f.away) * 5, f.p.y + 0.6, f.p.z + Math.cos(f.away) * 5, 1.6, 7, W.dust(f.p.x, f.p.z)); } }
    for (const k of TREES) { stand[k].count = Math.min(CAP, n[k]); stand[k].instanceMatrix.needsUpdate = stand[k].instanceColor.needsUpdate = true; }
  };

  // ---------- adding and healing
  const glowing = s => { const i = hotN++ % 3; for (const o of list) if (o.hot === i) o.hot = undefined; s.hot = i; s.age = 0; U.hotC.value[i].set(s.c); shine(s); }, shine = s => { const i = s.hot; if (i === undefined) return; const k = Math.max(0, 1 - s.age / 30) ** 1.4; U.hot.value[i].set(s.x, s.z, s.x2, s.z2); U.hotK.value[i].set(s.r * 1.5, k); if (k <= 0) s.hot = undefined; };
  const remove = s => { const i = list.indexOf(s); if (i < 0) return; list.splice(i, 1); if (s.hot !== undefined) U.hotK.value[s.hot].y = 0; carve(span(s)); regrow(s); }, enough = () => { while (list.length > MAX) { const old = list.find(s => !s.busy); if (!old) return; remove(old); } };
  const flatBy = s => { for (const g of L.giants) if (!broken.has(g.id) && toSeg(s, g.x, g.z) < s.r * 0.92 + g.r * 0.35) { const w = awayFrom(s, g.x, g.z); wound(g, s.r * 1.1, V(Math.sin(w), 0, Math.cos(w))); } };
  // a crater. Where there is one already it gets bigger instead
  const crater = (x, z, r, d, c) => {
    const old = list.find(s => !s.k && Math.hypot(s.x - x, s.z - z) < Math.max(s.r, r) * 0.6); if (old) { const top = Math.max(old.r, r, Math.min(72, Math.max(old.r, r) * 1.13)); Object.assign(old, { r: top, d: Math.min(top * 0.5, Math.max(old.d, d) * 1.15), c, young: 0 }); list.splice(list.indexOf(old), 1); list.push(old); glowing(old); return old; }
    const s = { k: 0, x, z, x2: x, z2: z, r, d, u: 0, c, age: 0 }; list.push(s); glowing(s); enough(); return s;
  };
  const settle = s => { s.busy = false; s.young = false; s.u = 1; carve(span(s)); regrow(s); flatBy(s); changed(); };

  // ---------- light, dust and noise for something of that size
  const cloud = (p, r, n = 26) => { const tone = W.dust(p.x, p.z); for (let i = 0; i < n; i++) { const w = i / n * TAU + R() * 0.3, v = r * (0.9 + R() * 0.7); fx.smoke(p.x + Math.cos(w) * r * 0.45, p.y + 1 + R() * r * 0.1, p.z + Math.sin(w) * r * 0.45, r * (0.07 + R() * 0.11), 1.7 + R(), i % 3 ? tone : '#8d7d78', Math.cos(w) * v, r * (0.12 + R() * 0.22), Math.sin(w) * v); } };
  const flash = (p, r, c, t) => fx.flash(p, Math.min(r, camera.position.distanceTo(p) * 0.42), c, t);
  const boom = (p, r, colors, k = 1) => {
    const wet = world.heightAt(p.x, p.z) < 0.5, loud = near(p, 900), tone = W.dust(p.x, p.z); flash(p.clone().setY(p.y + r * 0.2), r * 1.35, colors[0], 0.65); flash(p.clone().setY(p.y + r * 0.2), r * 0.8, '#ffffff', 0.4); fx.shock(p.clone(), r * 3.4, colors[0], r * 0.36, 1.25); fx.shock(p.clone(), r * 1.8, '#ffffff', r * 0.2, 0.7); fx.pillar(p.clone(), r * 0.3, r * 9, colors[0], 1.3);
    cloud(p, r, 34); for (let i = 0; i < 9; i++) fx.smoke(p.x + (R() - 0.5) * r * 0.5, p.y + i * r * 0.14, p.z + (R() - 0.5) * r * 0.5, r * (0.11 + R() * 0.12), 2.6, wet ? '#eef8ff' : i % 2 ? '#7a666a' : '#5a4a52', 0, r * (0.32 + i * 0.035), 0);
    pieces.burst(p.clone().setY(p.y + 1), wet ? ['#e8f8ff', '#9fdcf0'] : [tone, '#6a5048', '#4a3a40'], { n: 46, size: 0.03 * r + 0.25, speed: r * 0.9, up: r * 0.8, life: 2.4 }); sound.play('impact', { level: 300 * Math.max(0.2, loud) }); if (loud > 0.3) sound.play('crash'); W.shakeBy(2.6 * k * near(p, 60 + r * 9)); if (near(p, 500) > 0) motion.burst(colors[0], 0.6);
  };
  const splash = (p, r) => { world.ripple?.(p.x, p.z, r * 0.6, 1.2); for (let i = 0; i < 12; i++) { const w = i / 12 * TAU; fx.smoke(p.x + Math.cos(w) * r * 0.4, 0.6, p.z + Math.sin(w) * r * 0.4, r * (0.12 + R() * 0.1), 1.1, i % 2 ? '#ffffff' : '#cfeefa', Math.cos(w) * r * 0.7, r * (0.5 + R() * 0.6), Math.sin(w) * r * 0.7, -r * 1.1); } };

  // ---------- a line torn into the ground, wherever its head goes
  const drag = (r, d, colors) => {
    let s = null, dry = 0, last = V(), first = true; return {
      get scar() { return s; },
      to(x, z) {
        const base = H00(x, z); if (!s) { s = { k: 1, x, z, x2: x, z2: z, r, d, u: 1, c: colors[0], age: 0, busy: true, young: true, wet: base < 0 ? 1 : 0 }; list.push(s); glowing(s); enough(); last.set(x, 0, z); } if (Math.hypot(x - s.x, z - s.z) < Math.hypot(s.x2 - s.x, s.z2 - s.z)) return; s.x2 = x; s.z2 = z; if (base < 0) s.wet = 1; if (base > 1) dry++; s.age = 0; shine(s);
        const gone = Math.hypot(x - last.x, z - last.z); if (gone >= CELL * 0.9 || first) { first = false; carve(span(s)); fell(s, x, z, r * 2.2); last.set(x, 0, z); changed(); }
      },
      end() {
        if (!s) return; const me = s; s = null; if (dry < 2) return remove(me); const long = q => Math.hypot(q.x2 - q.x, q.z2 - q.z), way = q => Math.atan2(q.x2 - q.x, q.z2 - q.z), old = list.find(q => q !== me && q.k && !q.busy && Math.hypot(q.x - me.x, q.z - me.z) < me.r * 1.5 + 8 && Math.abs(Math.atan2(Math.sin(way(q) - way(me)), Math.cos(way(q) - way(me)))) < 0.22);
        if (old) { me.r = Math.min(34, Math.max(old.r, me.r) * 1.07); me.d = Math.min(me.r * 0.7, Math.max(old.d, me.d) * 1.1); me.wet ||= old.wet; if (long(old) > long(me)) { me.x2 = old.x2; me.z2 = old.z2; } remove(old); } carve(span(me)); after(1.5, () => list.includes(me) && settle(me)); changed();
      },
    };
  };

  // ---------- rock towers and ancient trees
  const cuts = {}, halves = n => cuts[n] ||= cut(L.big[n], STUMP[n], /mesa|jade/.test(n) ? 0.012 : 0.2), rubbleGeo = (() => { const k = new Kit(); k.add(new THREE.DodecahedronGeometry(1, 0), '#ffffff', null, { tint: 1, top: '#d8d0d0' }); return k.geometry(); })();
  const one = (geo, m, col) => { const o = new THREE.InstancedMesh(geo, L.giantMat, 1); o.setMatrixAt(0, m); o.setColorAt(0, C1.set(col)); o.frustumCulled = false; return o; }, hash = n => { const x = Math.sin(n * 91.7) * 4375.5; return x - Math.floor(x); };
  const ruin = (g, w) => {      // what lies there afterwards, the same every time
    const root = new THREE.Group(), stump = one(halves(g.n)[0], g.m, g.col), n = 16, rub = new THREE.InstancedMesh(rubbleGeo, L.giantMat, n), tones = STONE[g.n], long = g.tall * 0.62, thick = Math.max(g.r, g.tall * 0.05), solids = []; rub.frustumCulled = false;
    for (let i = 0; i < n; i++) { const h = q => hash(g.id * 17 + i * 5 + q), along = i < 11 ? thick * 0.9 + long * (i + h(0)) / 11 : -thick * h(0), off = (h(1) - 0.5) * thick * 1.9, x = g.x + Math.sin(w) * along + Math.cos(w) * off, z = g.z + Math.cos(w) * along - Math.sin(w) * off, s = thick * (0.16 + 0.30 * h(2)) * (g.n === 'ancient' ? 0.8 : 1), y = world.heightAt(x, z), safe = guard(x, z) > 0 && y > 0.5; M.compose(a.set(x, y + s * 0.25, z), Q.setFromEuler(new THREE.Euler(h(3) * 6, h(4) * 6, 0)), S.set(s, s * 0.75, s * 1.15).multiplyScalar(safe ? 1 : 1e-4)); rub.setMatrixAt(i, M); rub.setColorAt(i, C1.set(tones[i % (g.n === 'ancient' ? 2 : 3)])); if (safe && s > 2.4) solids.push(world.solid(x, z, s * 0.85, y - 4, y + s * 0.8)); }
    root.add(stump, rub); scene.add(root); return { root, solids };
  };
  const hide = (g, on) => { M.copy(g.m); if (on) M.makeScale(0, 0, 0).setPosition(g.x, 0, g.z); g.mesh.setMatrixAt(g.i, M); g.mesh.instanceMatrix.needsUpdate = true; }, base = g => g.m.elements[13];
  const mend = id => { const q = broken.get(id), g = L.giants[id]; if (!q) return; broken.delete(id); q.root?.removeFromParent(); for (const s of q.solids || []) world.unsolid(s); hide(g, false); W.fallen?.(g, false); g.solid.y1 = g.y1; g.solid.shape = entire[g.n] || g.solid.shape; g.hp = undefined; };
  const entire = {}, stumps = {}, down = (g, w) => { hide(g, true); W.fallen?.(g, true); entire[g.n] ||= g.solid.shape; g.solid.shape = stumps[g.n] ||= new Shape(halves(g.n)[0]); g.solid.y1 = base(g) + STUMP[g.n] * g.m.elements[5]; const q = { w }; broken.set(g.id, q); if (broken.size > TOWERS) mend(broken.keys().next().value); return q; };
  const topple = (g, dir) => {
    if (broken.has(g.id)) return false; const w = Math.atan2(dir.x, dir.z), q = down(g, w), y = base(g) + STUMP[g.n] * g.m.elements[5], hinge = V(g.x + Math.sin(w) * g.r * 0.7, y, g.z + Math.cos(w) * g.r * 0.7), pivot = new THREE.Group(), top = one(halves(g.n)[1], M.copy(g.m).premultiply(new THREE.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z)).clone(), g.col); pivot.position.copy(hinge); pivot.add(top); scene.add(pivot);
    const p = V(g.x, y, g.z), size = clamp(g.r, 8, 50), T = STONE[g.n]; flash(p.clone(), size * 1.1, '#fff0d0', 0.4); pieces.burst(p, T, { n: 40, size: size * 0.05, speed: size * 0.9, up: size * 0.5, dir: dir.clone(), life: 2 }); if (gfx.level) crack.go(b.copy(p).setY(p.y - size * 0.45), { shape: g.n === 'ancient' ? 'splinter' : 'rock', scale: [size * 1.5, size * 0.9, size * 1.5], tones: T, dir, speed: size * 0.55, up: size * 0.4, life: 3.4, floor: null, spin: 3 }); cloud(p, size, 14); sound.play('crash'); sound.play('impact', { level: 220 }); W.shakeBy(2 * near(p, 700)); falls.push({ g, q, w, pivot, t: 0, turn: 0.02, v: 0.10, axis: V(Math.cos(w), 0, -Math.sin(w)), long: g.tall * (1 - STUMP[g.n]), groan: 0 }); changed(); return true;
  };
  const wound = (g, force, dir) => { if (!g || broken.has(g.id)) return false; g.hp = (g.hp ?? g.r * 1.05) - force; if (g.hp <= 0) return topple(g, dir); const p = V(g.x - dir.x * g.r, clamp(pos.y, base(g) + 6, g.solid.y1), g.z - dir.z * g.r); pieces.burst(p, STONE[g.n], { n: 26, size: 0.9, speed: 16, up: 12, dir: dir.clone().negate(), life: 1.8 }); sound.play('crash'); return false; };
  const stepFalls = dt => {
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i], g = f.g; f.t += dt; if (!f.hit) {
        f.v += (0.10 + 1.25 * Math.sin(Math.min(f.turn, 1.57))) * dt * clamp(95 / f.long, 0.55, 1.5); f.turn += f.v * dt; f.pivot.quaternion.setFromAxisAngle(f.axis, f.turn); if ((f.groan -= dt) < 0) { f.groan = 0.16; const p = f.pivot.position; fx.smoke(p.x + (R() - 0.5) * g.r, p.y, p.z + (R() - 0.5) * g.r, clamp(g.r * 0.2, 2, 9), 1.6, W.dust(p.x, p.z), 0, 4, 0); W.shakeBy(0.35 * near(p, 500)); }
        // the tip, or its middle, reaches the ground
        const tip = k => a.copy(f.pivot.position).add(b.set(Math.sin(f.w) * Math.sin(f.turn), Math.cos(f.turn), Math.cos(f.w) * Math.sin(f.turn)).multiplyScalar(f.long * k)); if (f.turn < 2.4 && [0.45, 0.75, 1].every(k => { const p = tip(k); return p.y - g.r * 0.45 > ground(p.x, p.z); })) continue; f.hit = f.t; const thick = clamp(g.r, 8, 46);
        for (let k = 0; k < 7; k++) { const p = tip((k + 0.7) / 7.4).clone(), x = p.x, z = p.z; p.y = ground(x, z); if (world.heightAt(x, z) < 0) splash(p, thick); else { cloud(p, thick * 0.8, 9); if (guard(x, z) > 0.3) smash(x, p.y + 1, z, Math.min(26, thick), false); } pieces.burst(p.clone().setY(p.y + 2), STONE[g.n], { n: 14, size: thick * 0.07, speed: thick * 0.7, up: thick * 0.6, life: 2.2 }); if (gfx.level && k % 2) crack.go(b.set(x, p.y, z), { shape: g.n === 'ancient' ? 'splinter' : 'rock', scale: [thick * 1.3, thick * 0.75, thick * 1.3], tones: STONE[g.n], speed: thick * 0.5, up: thick * 0.5, life: 4, floor: p.y, spin: 3 }); if (k === 3) { fx.shock(p, f.long * 0.7, '#ffe9c8', thick * 0.4, 1.1); sound.play('impact', { level: 300 * Math.max(0.25, near(p, 900)) }); sound.play('crash'); W.shakeBy(3 * near(p, 800)); } } Object.assign(f.q, broken.get(g.id) === f.q ? ruin(g, f.w) : {}); changed(); continue;
      }
      const u = (f.t - f.hit) / 1.5; f.pivot.position.y -= dt * clamp(g.r, 10, 40) * (0.5 + u); f.pivot.scale.setScalar(1 - 0.12 * u); if (u >= 1) { f.pivot.removeFromParent(); falls.splice(i, 1); }
    }
  };

  // ---------- the sea steps aside for a moment
  const part = (x, z, r) => { if (!wave) { wave = { t: 0, r, x, z, x2: x, z2: z }; sound.play('gather', { level: 120 }); } wave.x2 = x; wave.z2 = z; wave.t = 0; wave.r = Math.max(wave.r, r); };
  const stepSea = dt => { if (!wave) return; wave.t += dt; wave.o = Math.min(1, (wave.o || 0) + dt * 5); const k = wave.o * (1 - sm(wave.t, 1.8, 3.0)); U.part.value.set(wave.x, wave.z, wave.x2, wave.z2); U.partW.value = wave.r * k; const l = Math.hypot(wave.x2 - wave.x, wave.z2 - wave.z); if (R() < dt * (6 + l * 0.08)) { const u = R(), w = Math.atan2(wave.x2 - wave.x, wave.z2 - wave.z), side = R() < 0.5 ? 1 : -1, x = wave.x + (wave.x2 - wave.x) * u + Math.cos(w) * wave.r * k * side, z = wave.z + (wave.z2 - wave.z) * u - Math.sin(w) * wave.r * k * side; fx.smoke(x, 1, z, wave.r * (0.14 + R() * 0.12), 0.9, R() < 0.5 ? '#ffffff' : '#cfeefa', 0, 9 + R() * 12, 0, -20); } if (wave.t > 3) { if (!calm) splash(V((wave.x + wave.x2) / 2, 0, (wave.z + wave.z2) / 2), wave.r * 1.5); sound.play('crash'); wave = null; U.partW.value = 0; } };

  // ---------- an attack on its way
  const impact = (at, r, colors = ['#ffb050', '#ffffff'], { deep = 0.5, quiet = false } = {}) => {
    const { x, z } = at, wet = H00(x, z) < 0.5, p = V(x, ground(x, z), z); if (!quiet) boom(p, r, colors); if (wet) { splash(p, r * 1.4); return null; } if (W.busyAt?.(x, z, r)) return null; const s = crater(x, z, r, r * deep, colors[0]); if (!s.busy) { s.busy = true; s.grow = s.u; s.t = 0; if (s.u < 1) s.young = true; fell(s, x, z, s.r * 2.2); } after(1.7, () => list.includes(s) && settle(s)); changed(); return s;
  };
  const fire = ({ from, dir, size, colors, kind = 'beam', flat = false }) => {
    const d = dir.clone().normalize(), blade = kind === 'blade'; if (kind === 'rain' || kind === 'pillar') flat = false; if (runs.length > 3) return null;
    const run = { from: from.clone(), p: from.clone(), d, size, colors, blade, flat, s: 0, far: flat ? 110 + size * 9 : 1100, v: flat ? 230 : 330, line: null, o: null, puffed: 0 }; if (flat) { d.y = 0; d.normalize(); run.s = 9 + size * 0.6; run.line = drag(size * (blade ? 0.42 : 0.55), size * (blade ? 0.42 : 0.34), colors); sound.play('beam'); } else { run.o = fx.comet(colors[0], '#ffffff', size * 0.10 + 0.6, size * 2.4 + 20); run.o.position.copy(from); run.o.quaternion.setFromUnitVectors(Z, d); scene.add(run.o); sound.play('dash'); } runs.push(run); return run;
  };
  const read = d => {
    if (!d || typeof d !== 'object') return; const ok = q => Array.isArray(q) && q.every(Number.isFinite), lim = v => clamp(v, -HALF, HALF);
    for (const q of (Array.isArray(d.land) ? d.land : []).filter(q => ok(q) && q.length >= 8).slice(-MAX)) { const s = { k: q[0] ? 1 : 0, x: lim(q[1]), z: lim(q[2]), x2: lim(q[3]), z2: lim(q[4]), r: clamp(q[5], 8, 80), d: clamp(q[6], 1, 40), wet: q[7] ? 1 : 0, u: 1, c: '#ff7a2c', age: 99 }; if (Math.hypot(s.x2 - s.x, s.z2 - s.z) > 900 || list.some(o => o.x === s.x && o.z === s.z && o.x2 === s.x2)) continue; list.push(s); carve(span(s)); regrow(s); } enough();
    for (const q of (Array.isArray(d.towers) ? d.towers : []).filter(ok).slice(-TOWERS)) { const g = L.giants[q[0]]; if (!g || broken.has(g.id)) continue; Object.assign(down(g, q[1]), ruin(g, q[1])); }
  };
  // ---------- on a server
  let net = null, mine = null, due = 0, heard = null; const r1 = p => [p.x, p.y, p.z].map(v => Math.round(v * 10) / 10), tell = (k, m) => { due = 3; net.send({ k, ...m }); }, whole = () => ({ land: list.map(s => [s.k, ...[s.x, s.z, s.x2, s.z2, s.r].map(Math.round), +s.d.toFixed(1), s.wet ? 1 : 0]), towers: [...broken].map(([id, q]) => [id, +q.w.toFixed(2)]) });
  // the land becomes what somebody else has; only what differs is touched
  const match = d => { if (!Array.isArray(d?.land) || !Array.isArray(d.towers)) return; const now = whole().land, key = q => q.join(), want = new Set(d.land.map(key)), old = list.filter((s, i) => !want.has(key(now[i]))); for (const s of old) remove(s); const up = new Set(d.towers.map(t => t[0])); for (const id of [...broken.keys()]) if (!up.has(id)) mend(id); const have = new Set(now.map(key)); read({ land: d.land.filter(q => !have.has(key(q))), towers: d.towers }); };
  const swap = d => { api.finish(); for (const s of [...list]) remove(s); for (const id of [...broken.keys()]) mend(id); read(d); const h = world.heightAt(pos.x, pos.z); if (pos.y < h) pos.y = h; };
  const api = {
    server(n) { if (!n && !net) return; if (!net) { api.finish(); mine = whole(); } net = n; due = 0; heard = null; swap(n ? n.land : mine); if (!n) mine = null; },
    told(m) {
      if (!net) return; if (m.k === 'land') { heard = m.land; return; } const v = q => V(+q[0] || 0, +q[1] || 0, +q[2] || 0);
      if (m.k === 'fire') fire({ from: v(m.p), dir: v(m.d), size: m.r, colors: m.c, kind: m.kind, flat: m.flat }); if (m.k === 'impact') impact(v(m.p), m.r, m.c, m); if (m.k === 'topple' && L.giants[m.i]) topple(L.giants[m.i], v(m.d));
    },
    list, broken, giants: L.giants, part, after, heightBefore: H00, guard, get count() { return list.length + broken.size; }, get moving() { return runs.length + falls.length + later.length + felled.length > 0; },
    // once, before anything is read: the noise of relief.js goes onto the untouched land. keep: more places that stay as they are
    // the feet of rock towers and great trees reach further out than what they are counted with
    roughen(keep) { const feet = L.giants.map(g => [g.x, g.z, Math.hypot(g.m.elements[0], g.m.elements[2]) * (g.n === 'ancient' ? 0.2 : /ice|gem/.test(g.n) ? 0.35 : 1.15), 16]); relief(L, H0, L.biomes, guard, [...keep, ...feet]); L.rTex.needsUpdate = true; carve([-HALF, -HALF, HALF, HALF]); regrowAll(); },
    fire(o) { const run = fire(o); if (run && net) tell('fire', { p: r1(o.from), d: [o.dir.x, o.dir.y, o.dir.z], r: o.size, c: o.colors.slice(0, 2), kind: o.kind || 'beam', flat: !!o.flat }); return run; },
    impact(at, r, colors, more = {}) { const q = impact(at, r, colors, more); if (net) tell('impact', { p: r1(at), r, c: (colors || ['#ffb050', '#ffffff']).slice(0, 2), deep: more.deep ?? 0.5, quiet: !!more.quiet }); return q; },
    topple(g, dir) { const q = topple(g, dir); if (q && net) tell('topple', { i: g.id, d: [dir.x, 0, dir.z] }); return q; },
    wound(g, force, dir) { const q = wound(g, force, dir); if (q && net) tell('topple', { i: g.id, d: [dir.x, 0, dir.z] }); return q; },
    drag(...q) { const line = drag(...q); return { get scar() { return line.scar; }, to: line.to, end() { line.end(); if (net) due = 3; } }; },
    step(dt) {
      clock += dt; for (let i = later.length - 1; i >= 0; i--) if (later[i].t <= clock) later.splice(i, 1)[0].f(); for (const s of list) { if (s.busy && !s.k) { s.t += dt; const u = Math.min(1, s.grow + s.t / 0.32); if (u !== s.u || s.t <= dt) { s.u = u; carve(span(s)); if (u >= 1) mow(s.x, s.z, s.r * 1.8); } } if (s.hot !== undefined) { s.age += dt; shine(s); } }
      for (let i = runs.length - 1; i >= 0; i--) if (travel(runs[i], dt)) { const q = runs.splice(i, 1)[0]; q.line?.end(); if (q.o) fx.drop(q.o); } stepFalls(dt); stepTrees(dt); stepSea(dt); if (saveT > 0 && (saveT -= dt) <= 0) W.changed();
      // once an attack of this player is over, the others get the land as it is now. Whoever still has one under way waits with what they heard
      if (net && !api.moving) { if (due > 0) { if ((due -= dt) <= 0) { heard = null; net.send({ k: 'land', land: whole() }); } } else if (heard) { const d = heard; heard = null; match(d); } }
    },
    // everything still on its way is finished at once
    finish() { for (const q of runs.splice(0)) { q.line?.end(); if (q.o) fx.drop(q.o); } for (const f of falls.splice(0)) { f.pivot.removeFromParent(); if (!f.hit && broken.get(f.g.id) === f.q) Object.assign(f.q, ruin(f.g, f.w)); } felled.length = 0; stepTrees(0); while (later.length) later.shift().f(); wave = null; U.partW.value = 0; },
    keep: () => net ? mine : whole(),
    // a save that is brought in while online goes to the player's own land
    read(d) { if (!net) return read(d); if (d && typeof d === 'object') mine = { land: [...mine.land, ...(Array.isArray(d.land) ? d.land : [])].slice(-MAX), towers: [...mine.towers, ...(Array.isArray(d.towers) ? d.towers : [])].slice(-TOWERS) }; },
    heal() { if (net) return; api.finish(); for (const s of [...list]) remove(s); for (const id of [...broken.keys()]) mend(id); W.changed(); },
    paint(x, least = 40) {
      x.save(); x.lineCap = 'round'; for (const pass of [0, 1, 2]) for (const s of list) { const r = Math.max(least, s.r * 1.25), water = s.wet || H[cell(s.z) * N + cell(s.x)] < -0.5; if (pass === 2 && !water) continue; x.beginPath(); x.moveTo(s.x, s.z); x.lineTo(s.x2 + 0.1, s.z2); x.lineWidth = r * [2, 1.5, 0.9][pass]; x.strokeStyle = ['rgba(26,18,56,.55)', '#5a3a3c', '#3fb4d8'][pass]; x.stroke(); }
      for (const id of broken.keys()) { const g = L.giants[id], r = Math.max(least * 0.8, g.r); x.beginPath(); for (const q of [0.785, 2.356]) { x.moveTo(g.x - Math.cos(q) * r, g.z - Math.sin(q) * r); x.lineTo(g.x + Math.cos(q) * r, g.z + Math.sin(q) * r); } x.lineWidth = r * 0.55; x.strokeStyle = '#5a3a3c'; x.stroke(); } x.restore();
    },
  };
  const travel = (q, dt) => {
    const step = q.v * dt, n = Math.max(1, Math.ceil(step / 4)); for (let i = 0; i < n; i++) {
      q.s += step / n; q.p.copy(q.from).addScaledVector(q.d, q.s); const { x, z } = q.p, h = world.heightAt(x, z), end = q.s >= q.far || Math.max(Math.abs(x), Math.abs(z)) > HALF - 60;
      if (q.flat) {
        q.p.y = Math.max(0, h); const was = H00(x, z); if (was < 0.5) part(x, z, q.size * (q.blade ? 0.5 : 0.75)); const tall = world.near(x, z).find(s => s.giant && !broken.has(s.giant.id) && Math.hypot(s.x - x, s.z - z) < s.r + 2); if (tall) { q.line.to(x, z); if (!wound(tall.giant, q.size, q.d)) { impact(q.p, q.size * 0.8, q.colors); return true; } }
        if (was - (q.high ??= was) > 70 || q.s > 46 && guard(x, z) < 0.25) { q.line.to(x, z); return true; } if (guard(x, z) > 0.12 || q.line.scar) q.line.to(x, z); if (end) { if (was > 0.5) { if (q.blade) boom(q.p, q.size * 0.6, q.colors, 0.6); else impact(q.p, q.size, q.colors); } else boom(q.p, q.size * 0.8, q.colors, 0.6); return true; } continue;
      }
      const wall = world.near(x, z).find(s => q.p.y > s.y0 && q.p.y < s.y1 && (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r); if (wall) { const at = q.p.clone(); boom(at, q.size * 0.8, q.colors); if (wall.giant) wound(wall.giant, q.size * 1.2, q.d.clone().setY(0).normalize()); return true; }
      if (q.p.y <= Math.max(0, h) + 0.5) { q.p.y = Math.max(0, h); if (h < 0.5 && q.blade) part(x, z, q.size * 0.5); impact(q.p, q.size, q.colors); return true; } if (end) { boom(q.p, q.size * 0.5, q.colors, 0.4); return true; }
    }
    if (q.o) q.o.position.copy(q.p); while (q.puffed < q.s) { q.puffed += q.flat ? 7 : 14; const w = Math.atan2(q.d.x, q.d.z); if (!q.flat) { fx.smoke(q.p.x, q.p.y, q.p.z, 1.2 + q.size * 0.05, 0.9, R() < 0.5 ? '#ffffff' : q.colors[0], 0, 0, 0); continue; } const wet = world.heightAt(q.p.x, q.p.z) < 0.3; for (const e of [-1, 1]) { const x = q.p.x + Math.cos(w) * e * q.size * 0.35, z = q.p.z - Math.sin(w) * e * q.size * 0.35; fx.smoke(x, q.p.y + 1, z, q.size * (0.10 + R() * 0.09), 1.5, wet ? '#eef8ff' : R() < 0.6 ? W.dust(x, z) : '#6d5f64', Math.cos(w) * e * q.size * 0.7, q.size * (0.3 + R() * 0.3), -Math.sin(w) * e * q.size * 0.7, -6); } if (R() < 0.6) pieces.burst(q.p.clone().setY(q.p.y + 1), wet ? ['#e8f8ff', '#9fdcf0'] : [W.dust(q.p.x, q.p.z), '#5a4840', q.colors[0]], { n: 6, size: 0.25 + q.size * 0.022, speed: q.size * 0.6, up: q.size * 0.8, life: 1.7 }); if (R() < 0.4) flash(q.p.clone().setY(q.p.y + 2), q.size * 0.5, q.colors[0], 0.25); W.shakeBy(0.8 * near(q.p, 350)); }
    return false;
  };
  return api;
}
