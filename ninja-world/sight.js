// Frustum culling: what lies outside the picture, or behind a mountain, is not drawn at all.
//   const s = new Sight({ turn, step })      a view a little wider than the camera's, so that a list made with it holds while the camera turns by `turn` or moves by `step`
//   s.moved(camera)                          true when the list has to be made anew
//   s.sees(x, y, z, r)                       is a ball of that size in the picture
//   behind(heightAt, eye, x, y, z)           does the land stand between the eye and a point
import * as THREE from 'three';
const M = new THREE.Matrix4(), P = new THREE.Matrix4(), HORIZON = [0.06, 0.14, 0.24, 0.35, 0.46, 0.57, 0.68, 0.78, 0.87, 0.94];
export class Sight {
  constructor({ turn = 0.14, step = 12 } = {}) { Object.assign(this, { turn, step, at: new THREE.Vector3(1e9, 0, 0), q: new THREE.Quaternion(), wide: 0, tall: 0, planes: new THREE.Frustum(), eye: new THREE.Vector3() }); }
  moved(camera) {
    const e = camera.projectionMatrix.elements, p = camera.position; if (p.distanceToSquared(this.at) < this.step ** 2 && this.q.angleTo(camera.quaternion) < this.turn * 0.9 && Math.abs(e[0] / this.wide - 1) < 0.04 && Math.abs(e[5] / this.tall - 1) < 0.04) return false;
    this.at.copy(p); this.q.copy(camera.quaternion); this.wide = e[0]; this.tall = e[5]; camera.updateMatrixWorld();
    P.copy(camera.projectionMatrix); P.elements[0] = 1 / Math.tan(Math.min(1.5, Math.atan(1 / e[0]) * 1.04 + this.turn)); P.elements[5] = 1 / Math.tan(Math.min(1.5, Math.atan(1 / e[5]) * 1.04 + this.turn)); this.planes.setFromProjectionMatrix(M.multiplyMatrices(P, camera.matrixWorldInverse)); return true;
  }
  // the near and far side are left out: what is that close is always kept, and distance has rules of its own
  sees(x, y, z, r) { for (let i = 0; i < 4; i++) { const p = this.planes.planes[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r - this.step) return false; } return true; }
}
// eye and point are both lifted by the caller as far as the eye may rise before anybody asks again
export function behind(H, ex, ey, ez, x, y, z) { for (const k of HORIZON) if (H(ex + (x - ex) * k, ez + (z - ez) * k) > ey + (y - ey) * k) return true; return false; }
