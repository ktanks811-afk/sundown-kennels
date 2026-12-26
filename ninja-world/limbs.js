// Arms and legs that reach for something (inverse kinematics), on top of whatever the animation does.
//   const limbs = new Limbs(ninja)
//   limbs.ground = (x, z, y) => height      the ground below somebody on uneven land, in the space the ninja stands in; null on a level floor. Each foot finds its own height, the knees bend, the hips sink, the soles lie on the slope
//   limbs.target = point or null            a blow in flight is steered to it, so that fist and foot land on the body instead of beside it
//   limbs.apply(dt)                         after the clip and flow.js have posed the skeleton
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), a = V(), b = V(), c = V(), n = V(), u = V(), w = V(), g = V(), q = Q(), q1 = Q(), q2 = Q(), UP = new THREE.Vector3(0, 1, 0), clamp = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep;
// turns a bone by a rotation given in world directions
const turn = (bone, r) => { bone.parent.getWorldQuaternion(q1); bone.quaternion.premultiply(q1).premultiply(r).premultiply(q1.invert()); bone.updateWorldMatrix(false, true); };
// two bones and a joint: puts `end` on `to`, the joint bending the way it already does
export function reach(up, low, end, to, keep = true) {
  up.getWorldPosition(a); low.getWorldPosition(b); end.getWorldPosition(c); if (keep) end.getWorldQuaternion(q2); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = clamp(a.distanceTo(to), Math.abs(l1 - l2) + 0.01 * l1, (l1 + l2) * 0.998); if (l1 < 1e-4 || l2 < 1e-4) return;
  u.subVectors(b, a); w.subVectors(c, b); n.crossVectors(u, w); if (n.lengthSq() < 1e-8) return; n.normalize(); const now = Math.PI - u.angleTo(w), want = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); turn(low, q.setFromAxisAngle(n, now - want));
  end.getWorldPosition(c); u.subVectors(c, a).normalize(); w.subVectors(to, a).normalize(); turn(up, q.setFromUnitVectors(u, w)); if (keep) { end.parent.getWorldQuaternion(q1); end.quaternion.copy(q1.invert()).multiply(q2); end.updateWorldMatrix(false, true); }
}
const CHAIN = { LeftHand: ['LeftUpperArm', 'LeftLowerArm', 'LeftHand'], RightHand: ['RightUpperArm', 'RightLowerArm', 'RightHand'], LeftFoot: ['LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot'], RightFoot: ['RightUpperLeg', 'RightLowerLeg', 'RightFoot'] };
export class Limbs {
  constructor(ninja) {
    this.n = ninja; const bone = k => ninja.model.getObjectByName(k); this.chain = Object.fromEntries(Object.entries(CHAIN).map(([k, l]) => [k, l.map(bone)])); this.hips = bone('Hips'); this.ground = null; this.target = null; this.k = 0; this.sink = 0; this.used = 0;
    this.feet = ['Left', 'Right'].map(s => ({ c: this.chain[s + 'Foot'], toes: bone(s + 'Toes'), lift: 0, slope: new THREE.Vector3(0, 1, 0) }));
  }
  apply(dt) { this.used = 0; this.stand(dt); this.strike(); }
  stand(dt) {
    const o = this.n.object, on = !!this.ground && !/^(Fly|Backflip|Launch|Knock|Juggle|KnockOut|GetUp)/.test(this.n.current), e = 1 - Math.exp(-dt * 14); this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 10)); if (this.k < 0.02) { this.k = on ? this.k : 0; this.sink = 0; for (const f of this.feet) f.lift = 0; if (!on) return; }
    const size = o.scale.y, y0 = o.position.y; let low = 0; for (const f of this.feet) {
      f.c[2].getWorldPosition(g); let h = 0; if (on) { h = clamp(this.ground(g.x, g.z, y0) - y0, -0.42 * size, 0.42 * size); const s = 0.14 * size, hx = this.ground(g.x + s, g.z, y0) - this.ground(g.x - s, g.z, y0), hz = this.ground(g.x, g.z + s, y0) - this.ground(g.x, g.z - s, y0); u.set(-clamp(hx / (2 * s), -0.7, 0.7), 1, -clamp(hz / (2 * s), -0.7, 0.7)).normalize(); f.slope.lerp(u, e).normalize(); }
      f.lift += (h - f.lift) * (dt > 0 ? e : 1); f.high = (g.y - y0) / size; low = Math.min(low, f.lift); }
    this.sink += (low - this.sink) * (dt > 0 ? e : 1); if (Math.abs(this.sink) + Math.abs(this.feet[0].lift) + Math.abs(this.feet[1].lift) < 0.004) return; this.used = 1;
    // the hips go down with the lower foot, then both legs reach for the ground
    const at = this.feet.map(f => f.c[2].getWorldPosition(new THREE.Vector3())); this.hips.getWorldPosition(g); g.y += this.sink * this.k; this.hips.parent.worldToLocal(g); this.hips.position.copy(g); this.hips.updateWorldMatrix(false, true);
    this.feet.forEach((f, i) => { at[i].y += f.lift * this.k; reach(...f.c, at[i]); const flat = this.k * (1 - sm(f.high, 0.13, 0.26)); if (flat > 0.02) turn(f.c[2], q.setFromUnitVectors(UP, w.copy(UP).lerp(f.slope, flat).normalize())); });
  }
  strike() {
    const N = this.n, m = N.moves[N.current]; if (!this.target || !m || m.edge || m.hit === undefined || m.special || !this.chain[m.limb]) return; const t = N.time, k = sm(t, m.hit - 0.085, m.hit - 0.01) * (1 - sm(t, m.hit + 0.05, m.hit + 0.15)); if (k < 0.02) return;
    const [up, low, end] = this.chain[m.limb], foot = m.limb.endsWith('Foot'), size = N.object.scale.y; end.getWorldPosition(g); up.getWorldPosition(b); w.copy(this.target); if (foot) w.y = g.y; else w.y += clamp(g.y - w.y, -0.16, 0.24) * 0.8; u.subVectors(w, b); const far = u.length(); if (far > 1.7 * size) return; w.addScaledVector(u.divideScalar(far || 1), -(foot ? 0.20 : 0.24)); u.subVectors(w, g); if (u.length() > 0.75 * size) return; g.addScaledVector(u.clampLength(0, 0.36 * size), k); this.used = 2; reach(up, low, end, g);
  }
}
