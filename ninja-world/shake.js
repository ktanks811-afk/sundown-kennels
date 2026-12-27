// Camera shake. How hard it shakes is a number k that dies away (0.5 a good blow, 1 a heavy one, 3 a giant falling); each place keeps its own. This turns it into movement:
//   const quake = new Shake();
//   quake.kick(dir, k)                       a blow with a direction: the camera is thrown that way and swings back
//   quake.move(camera, k, dt, { metres, turn })      once a frame, after the camera has found its place. turn: how far it also tilts, in radians. Pass k = 0 when the device asks for less motion
// The trembling is smooth noise in three sizes, a different one for each direction, so it never swings to and fro in a line as plain waves do; and it grows faster than k, so small blows stay small.
import * as THREE from 'three';
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }, noise = (t, s) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), a = hash(i + s * 57); return a + (hash(i + 1 + s * 57) - a) * u; }, rough = (t, s) => noise(t * 11, s) * 0.6 + noise(t * 23, s + 7) * 0.3 + noise(t * 47, s + 13) * 0.16;
const thrown = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), STIFF = 34, DAMP = 0.42;
export class Shake {
  constructor() { this.t = Math.random() * 90; this.x = new THREE.Vector3(); this.v = new THREE.Vector3(); }
  kick(dir, k = 1) { if (dir?.lengthSq() > 1e-6) this.v.addScaledVector(thrown.copy(dir).normalize(), k * 1.7).clampLength(0, 5); }
  still() { this.x.set(0, 0, 0); this.v.set(0, 0, 0); }
  move(camera, k, dt, { metres = 0.04, turn = 0.012 } = {}) {
    this.t += dt; for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 0.008) { const h = Math.min(left, 0.008); this.v.addScaledVector(this.x, -STIFF * STIFF * h).multiplyScalar(Math.exp(-2 * DAMP * STIFF * h)); this.x.addScaledVector(this.v, h); }
    if (k <= 0) return this.still(); const a = Math.min(4, k) ** 1.25 * Math.min(1, k * 4), t = this.t; if (a < 0.004 && this.x.lengthSq() < 1e-7) return;
    up.set(0, 1, 0).applyQuaternion(camera.quaternion); right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(right, rough(t, 1) * a * metres).addScaledVector(up, rough(t, 2) * a * metres).addScaledVector(this.x, metres / 0.04);
    if (turn) camera.quaternion.multiply(q.setFromEuler(e.set(rough(t, 3) * a * turn * 0.6, rough(t, 4) * a * turn * 0.6, rough(t, 5) * a * turn)));
  }
}
