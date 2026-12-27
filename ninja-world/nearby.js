// Things that stand in the world for good, drawn in detail only when they are close and in the picture: a short list for each kind, filled anew when the camera has moved or turned, or when the plain copy of one has changed (a tower that fell is hidden there).
//   const n = new Nearby({ group, shapes, items, hold, swap });    items: { n: kind, x, z, mesh, i }, where the plain copy is. Make their material with propMaterial({ swap: -1, uniforms: { swap } })
//   n.update(camera)
// Round the distance where the two change places both are drawn for a moment, one growing out of the other (BAND in kit.js), so nothing jumps.
import * as THREE from 'three';
import { BAND, matFor, propMaterial } from './kit.js';
import { Sight } from './sight.js';
export class Nearby {
  constructor({ group, shapes, items, hold = 48, swap, tall = false, step = 40, casts = true }) {
    Object.assign(this, { items, hold, swap, meshes: {}, plain: [...new Set(items.map(g => g.mesh))], marks: -1, was: 0, casts, sight: new Sight({ step }), near: new Map() }); const mat = propMaterial({ tall, swap: 1, uniforms: { swap } });
    for (const n in shapes) { const m = this.meshes[n] = new THREE.InstancedMesh(shapes[n], matFor(shapes[n], mat), hold); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(hold * 3), 3); m.frustumCulled = false; m.visible = false; m.count = 0; m.userData.far = !casts; group.add(m); shapes[n].computeBoundingSphere(); const s = shapes[n].boundingSphere; this.near.set(n, s.center.length() + s.radius); }
  }
  update(camera) {
    const p = camera.position, S = this.sight; let v = 0; for (const m of this.plain) v += m.instanceMatrix.version; const moved = S.moved(camera); if (v === this.marks && this.was === this.swap.value && !moved) return; this.marks = v; this.was = this.swap.value;
    for (const n in this.meshes) this.meshes[n].count = 0; const far = g => (g.x - p.x) ** 2 + (g.z - p.z) ** 2, R = (this.swap.value * (1 + BAND) + S.step + 5) ** 2, L = this.items.filter(g => far(g) < R); L.sort((a, b) => far(a) - far(b));
    for (const g of L) {
      const m = this.meshes[g.n], c = m.count, A = g.mesh.instanceMatrix.array, o = g.i * 16; if (c >= this.hold || !A[o + 5]) continue;
      // what throws a shadow is kept a little longer: it may stand behind the camera and its shadow before it
      const r = this.near.get(g.n) * Math.hypot(A[o + 4], A[o + 5], A[o + 6]); if (!S.sees(A[o + 12], A[o + 13], A[o + 14], r) && !(this.casts && far(g) < (r + 150) ** 2)) continue;
      m.instanceMatrix.array.set(A.subarray(o, o + 16), c * 16); m.instanceColor.array.set(g.mesh.instanceColor.array.subarray(g.i * 3, g.i * 3 + 3), c * 3); m.count++;
    }
    for (const n in this.meshes) { const m = this.meshes[n]; m.visible = m.count > 0; if (!m.count) continue; for (const [t, q] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(0, m.count * q); t.needsUpdate = true; } }
  }
}
