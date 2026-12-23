// The body of a final form (final.js): what three bloods grow on one ninja. race-gear.js hands over to this when a form has gear.trio.
//   trioGear(gear, attach, ctx)     one soul takes the left half, the other the right, the own blood keeps the middle; four more arms, a core in the chest, the seal behind
//   trioIdol(form)                  the giant spirit behind it has three heads
// ctx.limbs is what a fight moves: limbs.hit(i) throws arm i (0 to 3), limbs.all(), limbs.guard, limbs.wide: 0 at rest to 1 spread out
import * as THREE from 'three';
import { buildGear, idol, horn, inked, leaf, lit, glow } from './race-gear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, ease = u => u * u * (3 - 2 * u);

// ---------- the halves
const ARM = /Arm$|Hand$/, headed = g => !!(g.ears || g.horns || g.fins);
// what of its gear a blood brings along
function share(g, own) {
  const strands = (g.strands || []).map(s => { const n = Math.min(own ? 3 : s.bone === 'Hips' ? 3 : 4, s.count); return { ...s, count: n, fan: Math.min(s.fan, 0.26 * n), len: s.len * (own ? 1.05 : 0.95) }; });
  return { ...g, strands, hands: 0, ruff: null, skin: null, wings: g.wings && { ...g.wings, pairs: Math.min(2, g.wings.pairs), span: g.wings.span * 1.12 }, ...(own ? {} : { crown: null, mask: null, web: 0, whiskers: false, fangs: false }) };
}
export function trioGear(g, attach, ctx) {
  const { own, a, b, flip, T, seal, arms, core } = g.trio, souls = [[a, flip, T[1]], [b, -flip, T[2]]], sub = c => ({ get flow() { return ctx.flow; }, colors: [c, '#ffffff'], unit: ctx.unit });
  const wings = !!(a.wings || b.wings), taken = { [flip]: headed(a), [-flip]: headed(b) };
  for (const [gear, side, color] of souls) buildGear(share(gear), (bone, x, y, z, o, tick) => {
    if (/^(Left|Right)/.test(bone)) { if ((bone[0] === 'L' ? 1 : -1) !== side) return; } else if (Math.abs(x) > 0.004 && Math.sign(x) !== side) return;
    if (bone === 'Hips' || (bone === 'Chest' && Math.abs(x) <= 0.004)) { const w = new THREE.Group(), i = new THREE.Group(); i.rotation.set(0, side * (bone === 'Hips' ? 0.85 : 0.7), 0); i.add(o); w.add(i); attach(bone, side * 0.05, y, z, w, tick); return; } attach(bone, x, y, z, o, tick);
  }, sub(color));
  buildGear(share({ ...own, wings: wings ? null : own.wings }, true), (bone, x, y, z, o, tick) => { if (ARM.test(bone)) return; if (bone === 'Head' && Math.abs(x) > 0.02 && taken[Math.sign(x)]) return; attach(bone, x, y, z, o, tick); }, sub(T[0]));
  limbs(g, attach, ctx, flip, T, arms); heart(attach, T, core); emblem(attach, seal, T);
}

// ---------- four more arms
const lathe = (len, rs) => { const n = rs.length - 1, pts = [V(0.0005, -0.01, 0), ...rs.map((r, i) => V(r, len * i / n, 0)), V(0.0005, len + 0.01, 0)], c = new THREE.CatmullRomCurve3(pts); return new THREE.LatheGeometry(c.getPoints(14).map(p => new THREE.Vector2(Math.max(0.0005, p.x), p.y)), 12); };
const UPPER = 0.33, FORE = 0.34;
function hand(skin, color, claws) {
  const o = new THREE.Group(); o.add(inked(new THREE.SphereGeometry(0.056, 12, 9).scale(0.95, 1, 0.78).translate(0, 0.045, 0), skin, 0.005));
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.026; o.add(inked(horn(claws ? [[x, 0.07, 0], [x * 1.6, 0.125, 0.012], [x * 1.9, 0.165, 0.05]] : [[x, 0.055, 0.012], [x, 0.105, 0.030], [x, 0.080, 0.066], [x, 0.045, 0.058]], claws ? 0.0155 : 0.0205, 9, 7, claws ? 3 : 8), skin, 0.004)); if (claws) o.add(new THREE.Mesh(horn([[x * 1.75, 0.135, 0.02], [x * 1.9, 0.17, 0.05], [x * 1.9, 0.19, 0.10 + 0.03 * (claws - 1)]], 0.011, 7, 5), lit(color))); }
  o.add(inked(horn([[0.04, 0.03, 0.01], [0.062, 0.07, 0.03], [0.03, 0.095, 0.062]], 0.017, 8, 6, 5), skin, 0.004)); return o;
}
function limbs(g, attach, ctx, flip, T, o) {
  const skin = g.skin.c, L = ctx.limbs = { swing: [9, 9, 9, 9], guard: 0, wide: 0, turn: 0, hit(i = this.turn++) { this.swing[((i % 4) + 4) % 4] = 0; }, all() { this.swing = [0, 0.03, 0.06, 0.09]; } }, S = V(), E = V(), G = V(), d = V(), pole = V(), q = new THREE.Quaternion(), P = V();
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1, row = i >> 1, color = s === flip ? T[1] : T[2], h = new THREE.Group(), up = new THREE.Group(), fore = new THREE.Group(), z = o.size * (row ? 0.94 : 1.06), fist = hand(skin, color, o.claws);
    up.add(inked(lathe(UPPER, [0.050, 0.066, 0.060, 0.044]), skin, 0.006), new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.0075, 5, 16).rotateX(Math.PI / 2).translate(0, UPPER * 0.52, 0), lit(color)), new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 9), glow(color, 0.55)));
    fore.add(inked(lathe(FORE, [0.043, 0.057, 0.046, 0.033]), skin, 0.006), new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.010, 5, 16).rotateX(Math.PI / 2).translate(0, FORE * 0.86, 0), lit(color)), new THREE.Mesh(horn([[0, 0.02, 0.048], [0.02, 0.13, 0.056], [-0.012, 0.22, 0.047], [0.008, 0.30, 0.037]], 0.008, 12, 5), lit(color)));
    fore.add(inked(horn([[0, 0.02, -0.035], [0, -0.03, -0.08], [0, -0.09, -0.11]], 0.026, 8, 6), skin, 0.004)); fist.position.y = FORE; fore.add(fist); h.add(up, fore);
    const rest = row ? V(s * 0.60, -0.16, 0.24) : V(s * 0.60, 0.60, 0.02), phase = i * 1.7;
    attach('Chest', 0, 0.02, 0, h, (t, dt, go) => {
      const w = L.swing[i] += dt, D = 0.30, u = clamp(w / D, 0, 1), f = ctx.flow || 0; S.set(s * (0.125 - 0.02 * row), 0.20 - 0.17 * row, -0.075);
      // at rest they breathe, each in its own time. Flying and running they trail behind
      G.copy(rest).add(P.set(0.03 * Math.sin(t * 1.3 + phase), 0.045 * Math.sin(t * 1.9 + phase), 0.04 * Math.cos(t * 1.1 + phase))); if (L.wide) G.lerp(P.set(s * 0.74, row ? -0.30 : 0.72, -0.05), L.wide); if (f) G.lerp(P.set(s * 0.40, row ? -0.22 : 0.16, -0.52), f * 0.8); if (L.guard) G.lerp(P.set(s * 0.10, row ? -0.02 : 0.30, 0.42), L.guard);
      let long = 1; if (u < 1) { const back = u < 0.22 ? ease(u / 0.22) : 0, out = u < 0.22 ? 0 : u < 0.48 ? 1 - (1 - (u - 0.22) / 0.26) ** 3 : 1 - ease((u - 0.48) / 0.52); if (back) G.lerp(P.set(s * 0.42, 0.18 - 0.12 * row, -0.36), back); G.lerp(P.set(s * 0.05, 0.10 - 0.14 * row, 1.12), out); long = 1 + 0.62 * out; }
      d.copy(G).sub(S); const A = UPPER * z * long, B = FORE * z * long, len = clamp(d.length(), 0.06, (A + B) * 0.995); d.normalize(); const x = (A * A - B * B + len * len) / (2 * len), y = Math.sqrt(Math.max(0, A * A - x * x));
      pole.set(s * 0.9, row ? -0.5 : -0.35, -0.65).addScaledVector(d, -pole.dot(d)).normalize(); E.copy(S).addScaledVector(d, x).addScaledVector(pole, y); up.position.copy(S); up.quaternion.setFromUnitVectors(UP, P.copy(E).sub(S).normalize()); up.scale.set(z, z * long, z);
      fore.position.copy(E); G.copy(S).addScaledVector(d, len); fore.quaternion.setFromUnitVectors(UP, P.copy(G).sub(E).normalize()).multiply(q.setFromAxisAngle(UP, s * 0.5)); fore.scale.set(z, z * long, z); fist.scale.set(s * (1 + 0.25 * (long - 1)), 1 / long * (1 + 0.25 * (long - 1)), 1 + 0.25 * (long - 1)); if (go > 0) h.rotation.z = s * go * 0.4; else h.rotation.z = 0;
    });
  }
}

// ---------- three hearts beating in one chest
function heart(attach, T, kind) {
  const o = new THREE.Group(), spin = new THREE.Group(), L = T.map((c, i) => { const m = new THREE.Group(), a = i / 3 * Math.PI * 2 + 0.52; m.add(new THREE.Mesh(kind === 1 ? new THREE.OctahedronGeometry(0.019) : new THREE.SphereGeometry(0.0165, 10, 8), lit('#ffffff')), new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), glow(c, 0.85))); m.position.set(Math.cos(a) * 0.030, Math.sin(a) * 0.030, 0); spin.add(m); return m; });
  spin.add(new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0055, 5, kind === 2 ? 6 : 28), lit(T[0]))); o.add(spin); attach('Chest', 0, 0.105, 0.155, o, t => { spin.rotation.z = t * 0.8; L.forEach((m, i) => m.scale.setScalar(1 + 0.35 * Math.max(0, Math.sin(t * 5.2 + i * 2.09)) ** 6)); });
}

// ---------- the seal, standing behind the shoulders
export function sealMesh(strokes, T, R) {
  const sets = new Map(), add = (key, c) => { const k = key + c; if (!sets.has(k)) sets.set(k, { key, c, pos: [], idx: [] }); return sets.get(k); };
  for (const s of strokes) { const G = add(s.arc ? 'ring' : 'sign', s.c), n = s.arc ? Math.max(3, Math.ceil((s.arc[2] - s.arc[1]) * 9)) : 1, w = s.w * 0.85; for (let i = 0; i <= n; i++) { let x, y, nx, ny, k = 1; if (s.arc) { const a = s.arc[1] + (s.arc[2] - s.arc[1]) * i / n; nx = Math.cos(a); ny = Math.sin(a); x = nx * s.arc[0]; y = ny * s.arc[0]; k = Math.min(1, 0.25 + 3 * Math.min(i, n - i) / n); } else { const [p, q, u, v] = s.line, l = Math.hypot(u - p, v - q) || 1; x = i ? u : p; y = i ? v : q; nx = -(v - q) / l; ny = (u - p) / l; k = i && Math.hypot(u, v) > 1 ? 0.15 : 1; } const b = G.pos.length / 3; G.pos.push((x + nx * w * k) * R, (y + ny * w * k) * R, 0, (x - nx * w * k) * R, (y - ny * w * k) * R, 0); if (i) G.idx.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
  const g = new THREE.Group(), rings = [], sign = new THREE.Group(); g.add(sign); for (const { key, c, pos, idx } of sets.values()) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(T[c]).lerp(new THREE.Color('#ffffff'), 0.22), side: THREE.DoubleSide, transparent: true, depthWrite: false })); m.renderOrder = 2; m.position.z = c * 0.006; if (key === 'ring') { g.add(m); rings.push(m); } else sign.add(m); } return { g, rings, sign };
}
function emblem(attach, strokes, T) { const { g, rings, sign } = sealMesh(strokes, T, 0.68), o = new THREE.Group(); o.add(g); attach('Chest', 0, 0.36, -0.42, o, (t, dt, go) => { rings.forEach((m, i) => { m.rotation.z = t * [0.22, -0.34, 0.5][i % 3] + go * 5 * (i % 2 ? -1 : 1); }); sign.rotation.z = -t * 0.12; g.position.y = 0.015 * Math.sin(t * 1.6); }); }

// ---------- three heads on the giant spirit
export function trioIdol(f) {
  const { own, a, b, flip, T, d } = f.gear.trio, g = new THREE.Group(), face = (gear, race, c) => idol({ glow: [c, '#ffffff'], gear, race });
  g.add(face(own, d.race, T[0])); for (const [gear, race, c, s] of [[a, d.a.race, T[1], flip], [b, d.b.race, T[2], -flip]]) {
    const h = face(gear, race, c), add = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.userData.o = o; m.renderOrder = 2; m.frustumCulled = false; h.add(m); };
    add(new THREE.SphereGeometry(0.115, 20, 14).scale(0.92, 1.22, 1.08).translate(0, 0.115, 0.005), 0.42); add(horn([[0, 0.02, -0.01], [-s * 0.06, -0.10, -0.03], [-s * 0.16, -0.20, -0.04]], 0.075, 10, 10, 6), 0.34); for (let i = 0; i < 5; i++) { const l = leaf(0.26 + 0.05 * (i % 2), 0.055); l.rotateX(-0.7).rotateZ((i - 2) * -0.45).translate((i - 2) * 0.035, 0.18, -0.04); add(l, 0.42); }
    h.position.set(s * 0.235, 0.0, -0.03); h.rotation.set(0.04, s * 0.72, -s * 0.16); h.scale.setScalar(0.94); g.add(h);
  } return g;
}
