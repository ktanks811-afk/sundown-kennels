// Clean cuts: a blade takes a rock or a tree apart along a plane, with solid faces where it went through (what a modeller calls a boolean cut).
//   cut(geo, h, slope, { cap, tint, tilt })     cuts a painted shape at a height: [what stays, what falls]. slope, tilt: how much the plane rises along x and z. cap, tint: colour of the cut
//   const c = new Cleave(scene, { copies });  copies: the shapes are drawn as copies in the world (InstancedMesh), otherwise as single meshes
//   c.go(name, geo, material, matrix, { dir, high, tall, wide, color, cap, tint })      name: what the cut is remembered under, so it is worked out only once. dir: where the blade goes. high: height of the cut
//   c.step(dt)   c.clear()
import * as THREE from 'three';
import { matFor } from './kit.js';
const UP = new THREE.Vector3(0, 1, 0), V = () => new THREE.Vector3(), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;

export function cut(geo, h, slope, { cap = null, tint = 0, tilt = 0 } = {}) {
  const names = ['position', 'normal', 'color', 'tint'], size = [3, 3, 3, 1]; if (geo.attributes.twig) { names.push('twig'); size.push(2); }
  const A = names.map(n => geo.attributes[n]), out = [0, 1].map(() => A.map(() => [])), edges = [], P = A[0], N = geo.index, count = N ? N.count : P.count, side = i => P.getY(i) - h - slope * P.getX(i) - tilt * P.getZ(i), up1 = new THREE.Vector3(-slope, 1, -tilt).normalize().toArray(), shut = cap && new THREE.Color(cap).toArray();
  const read = i => A.map((a, k) => { const v = []; for (let j = 0; j < size[k]; j++) v.push(a.getComponent(i, j)); return v; }), mix = (p, q, u) => p.map((v, k) => v.map((x, j) => x + (q[k][j] - x) * u)), push = (o, v) => v.forEach((a, k) => out[o][k].push(...a));
  for (let t = 0; t < count; t += 3) {
    const i = [t, t + 1, t + 2].map(q => N ? N.getX(q) : q), v = i.map(read), d = i.map(side), up = d.filter(x => x > 0).length; if (!up || up === 3) { v.forEach(q => push(up ? 1 : 0, q)); continue; }
    const lone = d.findIndex(x => (x > 0) === (up === 1)), a = v[lone], b = v[(lone + 1) % 3], c = v[(lone + 2) % 3], da = d[lone], ab = mix(a, b, da / (da - d[(lone + 1) % 3])), ac = mix(a, c, da / (da - d[(lone + 2) % 3])), o = up === 1 ? 1 : 0;
    [a, ab, ac].forEach(q => push(o, q)); [ab, b, c, ab, c, ac].forEach(q => push(1 - o, q)); if (!(a[4]?.[0] >= 0)) edges.push([ab[0], ac[0], ab[2]]);
  }
  // the cut runs in closed loops: each is filled from its middle
  const key = p => p.map(x => Math.round(x * 2e3)).join(), at = new Map(), root = k => { while (at.get(k) !== k) k = at.get(k); return k; }; for (const [p, q] of edges) { for (const x of [p, q]) if (!at.has(key(x))) at.set(key(x), key(x)); at.set(root(key(p)), root(key(q))); }
  const loops = new Map(); for (const e of edges) { const k = root(key(e[0])); if (!loops.has(k)) loops.set(k, []); loops.get(k).push(e); }
  for (const L of loops.values()) { const m = [0, 1, 2].map(j => L.reduce((s, e) => s + e[0][j] + e[1][j], 0) / (2 * L.length)); for (const [p, q, c] of L) { const turn = (p[0] - m[0]) * (q[2] - m[2]) - (p[2] - m[2]) * (q[0] - m[0]) < 0, tone = shut || c.map(x => Math.min(1, x * 1.25 + 0.05)); for (const o of [0, 1]) { const T = turn === (o === 0) ? [m, p, q] : [m, q, p]; for (const t of T) push(o, [t, o ? up1.map(x => -x) : up1, shut && t === m ? tone.map(x => x * 0.86) : tone, [tint], [-1, -1]].slice(0, size.length)); } } }
  return out.map(o => { const g = new THREE.BufferGeometry(); names.forEach((n, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(o[k], size[k]))); if (size.length > 4) g.userData.leafed = true; g.computeBoundingSphere(); return g; });
}

const made = new Map(), STEEP = 0.42, TURNS = 6, LIFE = 3.4, M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), a = V(), b = V(), ax = V();
let edge = null; const slash = () => edge ||= new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
export class Cleave {
  constructor(scene, { n = 5, copies = false } = {}) { this.scene = scene; this.n = n; this.copies = copies; this.list = []; this.i = 0; this.live = 0; }
  slot() {
    let s = this.list.find(o => !o.on); if (s) return s; if (this.list.length >= this.n) return this.list[this.i++ % this.n];
    const mesh = () => { const m = this.copies ? new THREE.InstancedMesh(undefined, undefined, 1) : new THREE.Mesh(); if (this.copies) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); else m.matrixAutoUpdate = false; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; this.scene.add(m); return m; };
    s = { on: false, low: mesh(), top: mesh(), line: new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 40, 1).rotateX(-Math.PI / 2), slash()), at: new THREE.Matrix4(), dir: V(), mid: V() }; s.line.frustumCulled = false; s.line.renderOrder = 8; s.line.visible = false; this.scene.add(s.line); this.list.push(s); return s;
  }
  go(name, geo, mat, matrix, { dir, high = 1.1, tall = 4, wide = 1, color = null, cap = null, tint = 0 } = {}) {
    const k = matrix.elements[5] || 1, h = Math.min(high / k, tall * 0.55), tree = tall > wide * 2.4; matrix.decompose(a, Q, S);
    // the plane falls away from the blow. Six ways round the shape and a few heights are enough, and each is cut only once
    b.set(dir.x, 0, dir.z).normalize().applyQuaternion(Q.clone().invert()); const turn = Math.round(Math.atan2(b.x, b.z) / 6.2832 * TURNS), w = turn / TURNS * 6.2832, H = Math.max(0.1, Math.round(h * 4) / 4), id = [name, (turn + TURNS) % TURNS, H].join();
    let g = made.get(id); if (!g) { if (made.size > 60) for (const [q, L] of made) { if (this.list.some(s => s.on && s.g === L)) continue; L.forEach(x => x.dispose()); made.delete(q); break; } g = cut(geo, H, -STEEP * Math.sin(w), { cap, tint, tilt: -STEEP * Math.cos(w) }); made.set(id, g); }
    const s = this.slot(); s.on = true; s.t = 0; s.g = g; s.at.copy(matrix); s.k = k; s.tree = tree; s.wide = wide * k; s.dir.set(Math.sin(w), 0, Math.cos(w)).applyQuaternion(Q).setY(0).normalize(); s.mid.set(0, H, 0).applyMatrix4(matrix); s.high = s.mid.y - a.y;
    for (const [m, x] of [[s.low, g[0]], [s.top, g[1]]]) { m.geometry = x; m.material = matFor(geo, mat); m.visible = true; if (this.copies) { m.instanceColor.setXYZ(0, ...(color ? new THREE.Color(color).toArray() : [1, 1, 1])); m.instanceColor.needsUpdate = true; } }
    s.line.visible = true; s.line.position.copy(s.mid); s.line.quaternion.setFromUnitVectors(UP, a.copy(s.dir).multiplyScalar(STEEP).setY(1).normalize()); this.live++; this.put(s); return s;
  }
  set(m, x) { if (this.copies) { m.setMatrixAt(0, x); m.instanceMatrix.needsUpdate = true; } else { m.matrix.copy(x); m.matrixWorldNeedsUpdate = true; } }
  put(s) {
    // for a moment nothing moves but the bright line. Then the upper part slides down the cut, and tips over: a tree falls flat, the top of a rock drops beside it
    const t = Math.max(0, s.t - 0.13), rest = s.tree ? s.wide * 0.5 : s.high * 0.42, slide = Math.min(1, t * t * 2.6), over = clamp((t - (s.tree ? 0.28 : 0.34)) / (s.tree ? 1.05 : 0.5), 0, 1), fall = over * over, hop = over >= 1 ? Math.exp(-(t - 1.33) * 5) * Math.abs(Math.sin((t - 1.33) * 9)) * 0.05 : 0, gone = smooth(s.t, LIFE - 0.6, LIFE), far = s.wide * (s.tree ? 0.7 * slide + 0.5 * fall : 0.85 * slide + 0.75 * fall);
    a.copy(s.mid).addScaledVector(s.dir, far); a.y = THREE.MathUtils.lerp(s.mid.y - STEEP * Math.min(far, s.wide), s.mid.y - s.high + rest, fall) + hop * s.wide - gone * s.wide * 1.2; ax.crossVectors(UP, s.dir).normalize(); T.makeTranslation(a.x, a.y, a.z).multiply(M.makeRotationAxis(ax, (s.tree ? 1.46 : 0.95) * fall - hop)); M.makeTranslation(-s.mid.x, -s.mid.y, -s.mid.z); T.multiply(M).multiply(s.at); this.set(s.top, T);
    T.copy(s.at); T.elements[13] -= gone * (s.high + 0.6); this.set(s.low, T);
    const u = s.t / 0.22; s.line.visible = u < 1; if (u < 1) { s.line.scale.setScalar(s.wide * (0.7 + 1.5 * u)); slash().opacity = 1 - u * u; } return over;
  }
  step(dt) { if (!this.live) return; let n = 0; for (const s of this.list) { if (!s.on) continue; const was = s.over || 0; s.t += dt; s.over = this.put(s); if (was < 1 && s.over >= 1) this.landed?.(a.copy(s.mid).addScaledVector(s.dir, s.wide * 1.4).setY(s.mid.y - s.high), s); if (s.t >= LIFE) { s.on = s.low.visible = s.top.visible = s.line.visible = false; s.over = 0; } else n++; } this.live = n; }
  clear() { for (const s of this.list) { s.on = s.low.visible = s.top.visible = s.line.visible = false; s.over = 0; } this.live = 0; }
}
