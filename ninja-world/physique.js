// The build of a body: how broad, how thick, how tall it is and how it stands. "You are what you eat": strain.js says what the eaten souls do to it (frameOf).
//   const body = new Physique(ninja model)     body.to(frame, now)  frame as in strain.js; without now it grows into it within a second
//   body.shape()     right after the pose of the animation is set: longer arms, wider shoulders, the stoop
//   body.dress(skeleton)     a skeleton whose skin is made thicker or thinner; both skeletons of a ninja go through it
//   body.tall        what the whole ninja is scaled by
// The bones themselves stay what the animations expect. Thickness is laid on top when the skin is drawn, so boneInverses, clothes, weapons and x-ray bones need to know nothing about it.
import * as THREE from 'three';
import { NOFRAME } from './strain.js';
const KEYS = Object.keys(NOFRAME), M = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), X = new THREE.Vector3(), I = new THREE.Matrix4();
// how much of broad and thick each bone takes: across (x), along (y), deep (z). Along the arms the bone gets longer instead
const SKIN = f => { const b = f.broad, t = f.thick, a = f.arm, trunk = (x, z) => [1 + x * b + 0.10 * t, 1, 1 + z * b + 0.18 * t], limb = (k, y = 0) => [1 + k * t, 1 + y * a, 1 + k * t]; return { Hips: trunk(0.45, 0.35), Spine: trunk(0.60, 0.50), Chest: trunk(0.85, 0.60), Neck: [1 + 0.5 * t, 1, 1 + 0.5 * t], Shoulder: [1 + 0.5 * t, 1 + 0.5 * b, 1 + 0.5 * t], UpperArm: limb(1.0, 1), LowerArm: limb(0.95, 1), Hand: [1 + 0.45 * t, 1 + 0.3 * a, 1 + 0.45 * t], Fingers1: limb(0.4), Fingers2: limb(0.4), Thumb: limb(0.4), UpperLeg: limb(0.75), LowerLeg: limb(0.7), Foot: limb(0.35), Toes: limb(0.3) }; };

export class Physique {
  constructor(model) { this.model = model; this.now = { ...NOFRAME }; this.want = NOFRAME; this.k = 1; this.from = this.now; this.skins = []; this.plain = true; this.t = 0; const b = n => { const o = model.getObjectByName(n); return { o, at: o.position.clone() }; }; this.moved = ['Left', 'Right'].flatMap(s => [{ ...b(s + 'UpperArm'), k: f => 1 + 0.75 * f.broad }, { ...b(s + 'LowerArm'), k: f => 1 + f.arm }, { ...b(s + 'Hand'), k: f => 1 + f.arm }]); this.back = ['Spine', 'Chest', 'Neck'].map(n => model.getObjectByName(n)); }
  get tall() { return 1 + this.now.tall; }
  to(frame, now = false) { const f = frame || NOFRAME; if (KEYS.every(k => this.want[k] === f[k])) { if (now) this.k = 1; } else { this.from = { ...this.now }; this.want = f; this.k = 0; } if (now) { this.k = 1; this.set(1); } }
  set(k) { for (const id of KEYS) this.now[id] = this.from[id] + (this.want[id] - this.from[id]) * k; this.plain = KEYS.every(id => Math.abs(this.now[id]) < 1e-4); for (const s of this.skins) this.fit(s); if (this.plain) for (const m of this.moved) m.o.position.copy(m.at); }
  // true while it is still growing. A new body swells past its size and settles
  step(dt) { this.t += dt; if (this.k >= 1) return false; this.k = Math.min(1, this.k + dt / 1.1); const u = this.k; this.set(1 - Math.exp(-5 * u) * Math.cos(10 * u) * (1 - u)); return true; }
  dress(skeleton) { const s = { skeleton, list: [] }; this.skins.push(s); this.fit(s); const plain = skeleton.update; skeleton.update = () => { plain.call(skeleton); const A = skeleton.boneMatrices; for (const [i, m] of s.list) { M.fromArray(A, i * 16).multiply(m); M.toArray(A, i * 16); } }; }
  // for every bone: into its own space, thicker, and back out again
  fit(s) { s.list = []; if (this.plain) return; const T = SKIN(this.now); s.skeleton.bones.forEach((b, i) => { const t = T[b.name.replace(/^(Left|Right)/, '')]; if (!t) return; const inv = s.skeleton.boneInverses[i]; s.list.push([i, I.copy(inv).invert().multiply(M.makeScale(...t)).multiply(inv).clone()]); }); }
  shape(steady, going) {
    if (this.plain) return; for (const m of this.moved) m.o.position.copy(m.at).multiplyScalar(m.k(this.now)); if (!steady) return;
    // the stoop, and the roll of a heavy or a light walk
    const { hunch, heavy } = this.now, step = going ? Math.sin(this.t * (9 - 3 * heavy)) : 0.35 * Math.sin(this.t * 1.5); this.turn(this.back[0], hunch * 0.55, 0.05 * Math.max(0, heavy) * step); this.turn(this.back[1], hunch * 0.65 + 0.025 * heavy * Math.sin(this.t * 1.5), 0.04 * heavy * step); this.turn(this.back[2], -hunch * 0.85, -0.05 * heavy * step);
  }
  turn(b, pitch, roll) { X.set(pitch, 0, roll); const a = X.length(); if (a < 1e-4) return; this.model.getWorldQuaternion(R); X.applyQuaternion(R); b.parent.getWorldQuaternion(Q); R.setFromAxisAngle(X.divideScalar(a), a); b.quaternion.premultiply(Q).premultiply(R).premultiply(Q.invert()); b.updateWorldMatrix(false, true); }
}
