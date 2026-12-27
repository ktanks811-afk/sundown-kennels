// Things that stand in the world for good, drawn in detail only when they are close: a short list for each kind, filled anew when the camera has moved on or when the plain copy of one has changed (a tower that fell is hidden there).
//   const n = new Nearby({ group, shapes, items, hold, swap });    items: { n: kind, x, z, mesh, i }, where the plain copy is. Make their material with propMaterial({ swap: -1, uniforms: { swap } })
//   n.update(camera.position)
import * as THREE from 'three';
import { matFor, propMaterial } from './kit.js';
export class Nearby {
  constructor({ group, shapes, items, hold = 48, swap, tall = false, step = 40, casts = true }) {
    Object.assign(this, { items, hold, swap, step, meshes: {}, plain: [...new Set(items.map(g => g.mesh))], at: new THREE.Vector3(1e9, 0, 0), marks: -1, was: 0 }); const mat = propMaterial({ tall, swap: 1, uniforms: { swap } });
    for (const n in shapes) { const m = this.meshes[n] = new THREE.InstancedMesh(shapes[n], matFor(shapes[n], mat), hold); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(hold * 3), 3); m.frustumCulled = false; m.visible = false; m.count = 0; m.userData.far = !casts; group.add(m); }
  }
  update(p) {
    let v = 0; for (const m of this.plain) v += m.instanceMatrix.version; if (v === this.marks && this.was === this.swap.value && Math.hypot(p.x - this.at.x, p.z - this.at.z) < this.step) return; this.marks = v; this.was = this.swap.value; this.at.copy(p);
    for (const n in this.meshes) this.meshes[n].count = 0; const far = g => (g.x - p.x) ** 2 + (g.z - p.z) ** 2, R = (this.swap.value + this.step + 5) ** 2, L = this.items.filter(g => far(g) < R); L.sort((a, b) => far(a) - far(b));
    for (const g of L) { const m = this.meshes[g.n], c = m.count; if (c >= this.hold) continue; m.instanceMatrix.array.set(g.mesh.instanceMatrix.array.subarray(g.i * 16, g.i * 16 + 16), c * 16); m.instanceColor.array.set(g.mesh.instanceColor.array.subarray(g.i * 3, g.i * 3 + 3), c * 3); m.count++; }
    for (const n in this.meshes) { const m = this.meshes[n]; m.visible = m.count > 0; if (!m.count) continue; for (const [t, q] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(0, m.count * q); t.needsUpdate = true; } }
  }
}
