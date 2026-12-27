// Makes movement flow.
//   calm(clip)              takes the jerks out of a clip once, when it is made: a wrist or elbow that rolls over in one picture is given a few pictures to do it, everything else stays as sharp as it was
//   const flex = new Flex(ninja)      a living body on top of the clips: it leans into a run and out of a stop, a blow shakes it from the side it came from, and the eyes stay on `flex.look`
//   flex.jolt(direction, strength)    a blow, in world directions;   flex.apply(dt) after the clip has posed the skeleton
import * as THREE from 'three';

const chain = name => /^(Left|Right)/.test(name) && /Shoulder|Arm|Hand/.test(name) ? name.startsWith('Left') ? 'L' : 'R' : name === 'ArmL' ? 'L' : name === 'ArmR' ? 'R' : name, LIMIT = 20, SPAN = 4;
const speeds = (v, T) => {                                         // how much the turning speed changes at each picture
  const n = T.length, w = new Float32Array(n * 3), j = new Float32Array(n); for (let i = 1; i < n; i++) { const o = i * 4 - 4, k = i * 4, ax = -v[o], ay = -v[o + 1], az = -v[o + 2], aw = v[o + 3]; let bx = v[k], by = v[k + 1], bz = v[k + 2], bw = v[k + 3]; let x = bw * ax + bx * aw + by * az - bz * ay, y = bw * ay - bx * az + by * aw + bz * ax, z = bw * az + bx * ay - by * ax + bz * aw, c = bw * aw - bx * ax - by * ay - bz * az; if (c < 0) { x = -x; y = -y; z = -z; c = -c; } const s = Math.hypot(x, y, z), a = s < 1e-7 ? 0 : 2 * Math.atan2(s, c) / s / Math.max(1e-4, T[i] - T[i - 1]); w[i * 3] = x * a; w[i * 3 + 1] = y * a; w[i * 3 + 2] = z * a; }
  for (let i = 2; i < n; i++) j[i - 1] = Math.hypot(w[i * 3] - w[i * 3 - 3], w[i * 3 + 1] - w[i * 3 - 2], w[i * 3 + 2] - w[i * 3 - 1]); return j;
};
export function calm(clip, limit = LIMIT) {
  const groups = {}; for (const t of clip.tracks) { const [b, k] = t.name.split('.'); if (k === 'quaternion' && t.times.length > 6 && !/Finger|Thumb|Scarf|Sash|Cape/.test(b)) (groups[chain(b)] ||= []).push(t); }
  for (const list of Object.values(groups)) for (let pass = 0; pass < 5; pass++) {
    // the joints of one arm share the same weights, so that a hand and what it holds turn together
    const n = Math.max(...list.map(t => t.times.length)); if (list.some(t => t.times.length !== n)) { if (pass) break; for (const t of list) smooth(t, limit); break; }
    const top = new Float32Array(n); for (const t of list) { const j = speeds(t.values, t.times); for (let i = 0; i < n; i++) top[i] = Math.max(top[i], j[i]); } if (!blur(list, top, limit)) break;
  }
  return clip;
}
const smooth = (t, limit) => { for (let i = 0; i < 5; i++) if (!blur([t], speeds(t.values, t.times), limit)) break; };
function blur(list, top, limit) {
  const n = top.length, k = new Float32Array(n); let any = false; for (let i = 0; i < n; i++) { if (top[i] <= limit) continue; any = true; const m = Math.min(1, (top[i] - limit) / (limit * 2) + 0.2); for (let d = -SPAN; d <= SPAN; d++) if (k[i + d] !== undefined) k[i + d] = Math.max(k[i + d], m * (1 - Math.abs(d) / (SPAN + 1))); } if (!any) return false;
  const W = [0.24, 0.20, 0.12, 0.06]; for (const t of list) { const v = t.values, from = v.slice(); for (let i = 1; i < n - 1; i++) { if (!k[i]) continue; const o = i * 4, q = [0, 0, 0, 0], reach = Math.min(3, i, n - 1 - i); for (let d = -reach; d <= reach; d++) { const p = o + d * 4, s = from[o] * from[p] + from[o + 1] * from[p + 1] + from[o + 2] * from[p + 2] + from[o + 3] * from[p + 3] < 0 ? -1 : 1, w = W[Math.abs(d)] * s; for (let c = 0; c < 4; c++) q[c] += from[p + c] * w; } const l = Math.hypot(...q); if (l < 1e-3) continue; let l2 = 0; for (let c = 0; c < 4; c++) { v[o + c] = from[o + c] + (q[c] / l - from[o + c]) * k[i]; l2 += v[o + c] ** 2; } l2 = Math.sqrt(l2); for (let c = 0; c < 4; c++) v[o + c] /= l2; } } return true;
}

// ---------- the living body
const Q = new THREE.Quaternion(), P = new THREE.Quaternion(), R = new THREE.Quaternion(), v = new THREE.Vector3(), ax = new THREE.Vector3(), SHARE = [['Spine', 0.34], ['Chest', 0.46], ['Neck', -0.10], ['Head', 0.42]], UPSIDE = 0.35;
export class Flex {
  constructor(ninja) { this.n = ninja; this.bones = SHARE.map(([b, k]) => ({ b: ninja.model.getObjectByName(b), k })); this.head = this.bones[3].b; this.x = new THREE.Vector3(); this.v = new THREE.Vector3(); this.lean = new THREE.Vector3(); this.was = null; this.speed = new THREE.Vector3(); this.look = null; this.eyes = new THREE.Vector2(); this.k = 0; this.rest = ninja.model.getObjectByName('Head').getWorldQuaternion(new THREE.Quaternion()); this.root = ninja.model.getWorldQuaternion(new THREE.Quaternion()).invert(); }
  jolt(dir, k) { ax.set(dir.z, 0, -dir.x); if (ax.lengthSq() < 1e-6) return; this.v.addScaledVector(ax.normalize(), k * 7); this.v.y += k * 4 * (Math.random() - 0.5); this.v.clampLength(0, 11); }
  // the part that was hit is thrown back by itself: a head snaps round, an arm is knocked aside
  snap(bone, dir, k = 1) { const b = (this.named ||= {})[bone] ||= this.n.model.getObjectByName(bone); ax.set(dir.z, 0, -dir.x); if (!b || ax.lengthSq() < 1e-6) return; ax.normalize(); ax.y = (Math.random() - 0.5) * 0.9; this.blow = { b, axis: ax.clone(), t: 0, k: k * ({ Head: 0.62, Chest: 0.26 }[bone] || 0.46) }; }
  still() { this.blow = null; this.x.set(0, 0, 0); this.v.set(0, 0, 0); this.lean.set(0, 0, 0); this.was = null; this.eyes.set(0, 0); }
  apply(dt, steady) {
    const o = this.n.object; if (dt > 0) {
      // a change of speed pulls at the body
      v.copy(o.position).sub(this.was || o.position); v.y = 0; const jump = v.length() > 0.6; v.divideScalar(dt); if (jump || !this.was) { v.copy(this.speed); } (this.was ||= new THREE.Vector3()).copy(o.position); ax.copy(v).sub(this.speed).multiplyScalar(1 - Math.exp(-dt * 9)); this.speed.add(ax); const a = steady ? 0.020 / dt : 0; this.lean.lerp(v.set(ax.z * a, 0, -ax.x * a).clampLength(0, 0.20), 1 - Math.exp(-dt * 10));
      for (let h = Math.min(dt, 0.05), i = 0, m = Math.ceil(h / 0.0085), s = h / m; i < m; i++) { this.v.addScaledVector(this.x, -210 * s).multiplyScalar(Math.exp(-13 * s)); this.x.addScaledVector(this.v, s); } this.x.clampLength(0, 0.55);
    }
    const m = this.x.length() + this.lean.length(); if (m > 0.003) for (const { b, k } of this.bones) { v.copy(this.x).multiplyScalar(k).addScaledVector(this.lean, Math.abs(k)); this.turn(b, v); }
    const B = this.blow; if (B) { B.t += dt; const a = B.k * Math.exp(-B.t * 9) * Math.sin(Math.min(1, B.t * 24) * 1.57) * Math.cos(B.t * 11); if (B.t > 0.5) this.blow = null; else this.turn(B.b, v.copy(B.axis).multiplyScalar(a)); }
    // eyes on the other one, as far as a neck turns
    let yaw = 0, nod = 0, on = 0; if (this.look && steady) { b0.setFromMatrixPosition(this.head.matrixWorld); v.copy(this.look).sub(b0); this.n.model.getWorldQuaternion(P); v.applyQuaternion(Q.copy(P).invert()); this.face(ax); yaw = Math.atan2(v.x, v.z) - Math.atan2(ax.x, ax.z); yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); nod = Math.atan2(v.y, Math.hypot(v.x, v.z)) - Math.asin(THREE.MathUtils.clamp(ax.y, -1, 1)); on = Math.abs(yaw) < 1.5 && ax.y > -0.6 ? 1 : 0; }
    if (dt > 0) { const e = 1 - Math.exp(-dt * 9); this.eyes.x += (on * THREE.MathUtils.clamp(yaw, -0.6, 0.6) * 0.8 - this.eyes.x) * e; this.eyes.y += (on * THREE.MathUtils.clamp(nod, -UPSIDE, UPSIDE) * 0.7 - this.eyes.y) * e; }
    if (Math.abs(this.eyes.x) + Math.abs(this.eyes.y) > 0.01) { const y = this.n.model.getWorldQuaternion(P); ax.set(0, 1, 0).multiplyScalar(this.eyes.x); v.set(-this.eyes.y, 0, 0).add(ax).applyQuaternion(y); this.turn(this.head, v); }
  }
  // where the face points, in the character's own space
  face(out) { this.head.getWorldQuaternion(Q); this.n.model.getWorldQuaternion(P); return out.set(0, 0, 1).applyQuaternion(R.copy(this.rest).invert()).applyQuaternion(Q).applyQuaternion(P.invert()); }
  // turns a bone round a world axis; the axis is as long as the angle
  turn(b, axis) { const a = axis.length(); if (a < 1e-4) return; b.parent.getWorldQuaternion(Q); R.setFromAxisAngle(w0.copy(axis).divideScalar(a), a); b.quaternion.premultiply(Q).premultiply(R).premultiply(Q.invert()); }
}
const b0 = new THREE.Vector3(), w0 = new THREE.Vector3();
