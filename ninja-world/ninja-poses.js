// Turns short descriptions of a move ("cut down from the right shoulder, step in") into full animation clips for the fighters' skeleton.
//   const poser = new Poser(ninja);
//   poser.clip('Jab', keys, seconds)     keys: [{ t, ...pose }], see REST for what a pose holds
//   poser.carry('Run', pose)             an existing clip with only the arms and weapon replaced
// Everything is measured in the character's own space: +Z ahead, +X to the character's left, feet on y = 0.
import * as THREE from 'three';
import { calm } from './flow.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), D = Math.PI / 180, UP = V(0, 1, 0);
export const REST = {
  hip: [0, 0, 0], yaw: -18, twist: -6, lean: 5, roll: 0, spin: 0, flip: 0, wheel: 0, twirl: 0, look: 0, nod: 0,      // hips offset; hips and chest turn (degrees, + is to the left); whole-body spin, flip, cartwheel, and a twirl round the body's own length
  fl: [0.13, 0.20, 12, 0, 0], fr: [-0.15, -0.20, -38, 0, 0],                                       // feet: x, z, turn, height, heel lift
  r: [-0.2, 1.1, 0.34], w: [0, 0.8, 0.6], e: [0, 0, 1],                                            // right hand, where the weapon points, where its edge faces
  l: [0.2, 1.25, 0.32], g: 0, two: 0,                                                              // left hand; two = 1 puts it on the weapon, g along the shaft from the right hand
  v: [0, 0.8, 0.6], f: [0, 0, 1],                                                                  // the left weapon's direction and edge
  c: [0, 0.9, 0.2], pin: 0,                                                                        // a chain weight that is placed by hand while pin is 1
};
const KEYS = Object.keys(REST), flat = p => KEYS.flatMap(k => p[k]);
const unflat = a => { const o = {}; let i = 0; for (const k of KEYS) { if (Array.isArray(REST[k])) { o[k] = a.slice(i, i + REST[k].length); i += REST[k].length; } else o[k] = a[i++]; } return o; };
const basis = (x, y, z) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), R = (y = 0, x = 0, z = 0) => Q().setFromEuler(new THREE.Euler(x * D, y * D, z * D, 'YXZ'));

export class Poser {
  constructor(ninja) {
    this.n = ninja; const suit = ninja.model.getObjectByName('NinjaBody') || ninja.model.getObjectByProperty('isSkinnedMesh', true), sk = suit.skeleton; this.P0 = {}; this.R0 = {}; this.off = {}; this.up = {}; this.names = [];
    sk.bones.forEach((b, i) => { const m = sk.boneInverses[i].clone().invert(), p = V(), q = Q(); m.decompose(p, q, V()); this.P0[b.name] = p; this.R0[b.name] = q; });
    for (const b of sk.bones) { this.up[b.name] = this.P0[b.parent.name] ? b.parent.name : null; if (this.up[b.name]) this.off[b.name] = this.P0[b.name].clone().sub(this.P0[b.parent.name]).applyQuaternion(this.R0[b.parent.name].clone().invert()); if (!/^(Scarf|Sash)/.test(b.name)) this.names.push(b.name); }
    // the closed hand comes from the punch, and the hand's own directions from the way its fingers curl
    this.fist = {}; for (const t of ninja.animations.find(c => c.name === 'Jab').tracks) { const [b, k] = t.name.split('.'); if (k === 'quaternion' && /Fingers|Thumb/.test(b)) this.fist[b] = new THREE.Quaternion().fromArray(t.values); }
    const s = Math.SQRT1_2; this.hand = {}; for (const [side, m] of [['Right', 1], ['Left', -1]]) { const T = V(-s * m, 0, -s), P = V(s * m, 0, -s); this.hand[side] = { T, inv: basis(T, UP, V().crossVectors(T, UP)).invert(), grip: V(0, 0.082, 0).addScaledVector(P, 0.030) }; }
    this.base = this.P0.Hips.y;
  }
  local(b, W) { return W[this.up[b]].clone().invert().multiply(W[b]); }
  // Where a bone would be if it kept its rest shape on its parent
  follow(b, W) { const p = this.up[b]; return W[p].clone().multiply(this.R0[p].clone().invert()).multiply(this.R0[b]); }
  at(b, W, P) { const p = this.up[b]; return (P[b] = this.off[b].clone().applyQuaternion(W[p]).add(P[p])); }
  aim(q, dir) { const now = UP.clone().applyQuaternion(q); return Q().setFromUnitVectors(now, dir).multiply(q); }
  // Two bones reaching for a point, with the joint bent towards `pole`
  reach(a, b, c, W, P, target, pole) {
    const A = this.at(a, W, P), l1 = this.off[b].length(), l2 = this.off[c].length(), to = target.clone().sub(A), d = Math.min(to.length(), (l1 + l2) * 0.995); to.normalize();
    const k = Math.acos(THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), side = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const u = to.clone().multiplyScalar(Math.cos(k)).addScaledVector(side, Math.sin(k)); W[a] = this.aim(this.follow(a, W), u); this.at(b, W, P); const f = A.clone().addScaledVector(to, d).sub(P[b]).normalize(); W[b] = this.aim(this.follow(b, W), f); this.at(c, W, P); return f;
  }
  // An arm: hand at `grip`, holding something that points along `w` (null for an empty fist)
  arm(side, W, P, grip, w, edge) {
    const H = this.hand[side], m = side === 'Right' ? 1 : -1, S = side + 'Shoulder', U = side + 'UpperArm', L = side + 'LowerArm', N = side + 'Hand', body = W.Chest.clone().multiply(this.R0.Chest.clone().invert());
    this.at(S, W, P); const rest = this.follow(S, W), dir = UP.clone().applyQuaternion(rest), want = grip.clone().sub(P[S]).normalize(); W[S] = this.aim(rest, dir.lerp(want, 0.30).normalize());
    const pole = V(-0.75 * m, -1, -0.35).applyQuaternion(body); let F = null, hq = null, turn = null, off = V(0, 0.08, 0).applyQuaternion(W[S]);
    for (let i = 0; i < 4; i++) {
      F = this.reach(U, L, N, W, P, grip.clone().sub(off), pole); const own = this.follow(N, W);
      if (w) {
        let T = w.clone().addScaledVector(F, -w.dot(F)); const far = T.length(), was = this.held?.[side]; T.normalize();
        // when the weapon swings past the line of the forearm the wrist has to roll over: spread that over a few frames
        if (was) { const o = was.clone().addScaledVector(F, -was.dot(F)).normalize(); let a = Math.atan2(V().crossVectors(o, T).dot(F), o.dot(T)); if (Math.abs(a) > 2.6) a = Math.abs(a) * m; const top = far < 0.2 ? 0.12 : 0.62; T = o.applyAxisAngle(F, THREE.MathUtils.clamp(a, -top, top)); } else if (far < 0.2) T.copy(H.T).applyQuaternion(own).addScaledVector(F, -T.dot(F)).normalize();
        turn = T; hq = basis(T, F, V().crossVectors(T, F)).multiply(H.inv); const aim = w, bend = Math.min(T.angleTo(aim), 38 * D); if (bend > 1e-3) hq.premultiply(Q().setFromAxisAngle(V().crossVectors(T, aim).normalize(), bend));
      } else hq = own;
      off = H.grip.clone().applyQuaternion(hq);
    }
    if (turn) (this.held ||= {})[side] = turn.clone();
    // the wrist's turn is shared with the forearm
    const own = this.follow(N, W), t = own.clone().invert().multiply(hq), tw = Q().set(0, t.y, 0, t.w); if (tw.lengthSq() > 1e-6) { let a = 2 * Math.atan2(tw.y, tw.w); const k = side + 'Roll', was = this.held?.[k] ?? 0; a -= Math.round((a - was) / (Math.PI * 2)) * Math.PI * 2; (this.held ||= {})[k] = a; W[L].multiply(Q().setFromAxisAngle(UP, a * 0.55)); } W[N] = hq; this.at(N, W, P);
    if (!w) return null; const y = w, z = edge.clone().addScaledVector(y, -edge.dot(y)); if (z.lengthSq() < 1e-4) z.copy(F).addScaledVector(y, -F.dot(y)); z.normalize(); return hq.clone().invert().multiply(basis(V().crossVectors(y, z), y, z));
  }
  // One pose, solved. `low` keeps the hips, legs and spine of a sampled clip.
  solve(p, low = null) {
    const W = {}, P = {}, a = k => V(...p[k]), n = k => a(k).normalize(), out = {};
    if (low) { Object.assign(W, low.W); Object.assign(P, low.P); } else {
      P.Hips = V(p.hip[0], this.base + p.hip[1], p.hip[2]); W.Hips = R(p.yaw, p.lean * 0.35, p.roll * 0.4).multiply(this.R0.Hips); this.at('Spine', W, P); W.Spine = R(p.yaw + p.twist * 0.45, p.lean * 0.7, p.roll * 0.7).multiply(this.R0.Spine); this.at('Chest', W, P); W.Chest = R(p.yaw + p.twist, p.lean, p.roll).multiply(this.R0.Chest);
      this.at('Neck', W, P); const hy = p.look + 0.12 * (p.yaw + p.twist), hp = p.nod + p.lean * 0.25; W.Neck = R((p.yaw + p.twist + hy) / 2, (p.lean + hp) / 2, p.roll * 0.4).multiply(this.R0.Neck); this.at('Head', W, P); W.Head = R(hy, hp, p.roll * 0.2).multiply(this.R0.Head);
      for (const [s, k] of [['Left', 'fl'], ['Right', 'fr']]) { const [x, z, yaw, y, heel] = p[k], ank = this.P0[s + 'Foot'].y, foot = R(yaw, heel), kn = V(Math.sin(yaw * D) + (s === 'Left' ? 0.12 : -0.12), 0.1, Math.cos(yaw * D)); this.reach(s + 'UpperLeg', s + 'LowerLeg', s + 'Foot', W, P, V(x, ank + y + 0.11 * Math.sin(Math.max(0, heel) * D), z), kn); W[s + 'Foot'] = foot.clone().multiply(this.R0[s + 'Foot']); this.at(s + 'Toes', W, P); W[s + 'Toes'] = R(yaw, Math.max(0, heel) * 0.15 + Math.min(0, heel)).multiply(this.R0[s + 'Toes']); }
    }
    const frame = low ? W.Chest.clone().multiply(this.R0.Chest.clone().invert()) : null, place = q => low ? V(q[0], q[1] - 1.2, q[2]).applyQuaternion(frame).add(P.Chest) : V(...q), way = k => low ? n(k).applyQuaternion(frame) : n(k);
    // blades stop at the ground
    const w = way('w'), r = place(p.r); if (this.long && !(p.flip % 360) && !(p.wheel % 360)) { const y = (0.0 - r.y) / this.long; if (w.y < y) { const k = Math.sqrt(Math.max(0, 1 - y * y)) / (Math.hypot(w.x, w.z) || 1); w.set(w.x * k, y, w.z * k); } }
    out.ArmR = this.arm('Right', W, P, r, w, way('e'));
    let l = place(p.l), v = way('v'), f = way('f'); if (p.two > 0) {
      // the left hand slides along the shaft until it can reach
      const at = r.clone(), sh = this.at('LeftShoulder', W, P).clone(); let g = p.g; const full = 0.60, s = Math.sign(g) || -1; while (Math.abs(g) > 0.11 && at.copy(r).addScaledVector(w, g).distanceTo(sh) > full) g -= s * 0.01; at.copy(r).addScaledVector(w, g); l.lerp(at, p.two); if (p.two > 0.5) { v = w; f = way('e'); }
    }
    const lq = this.arm('Left', W, P, l, p.two > 0.5 || this.dual ? v : null, f); if (lq && this.dual) out.ArmL = lq;
    for (const b of this.names) { if (this.fist[b]) out[b] = this.fist[b]; else if (b !== 'Hips' && W[b]) out[b] = this.local(b, W); }
    const c = V(...p.c); if (p.spin || p.flip || p.wheel || p.twirl) { const s = R(p.spin, 0), tip = R(0, p.flip, p.wheel).multiply(R(p.twirl)), mid = V(0, 0.95 + Math.max(0, p.hip[1]), 0), turn = q => q.sub(mid).applyQuaternion(tip).add(mid).applyQuaternion(s); turn(P.Hips); if (p.pin < 2) turn(c); W.Hips.premultiply(tip).premultiply(s); }
    // hips are stored in their parent's space, which is the character's space
    out.Hips = W.Hips; out.hips = P.Hips; out.chain = c; out.pin = p.pin; return out;
  }
  bake(name, seconds, fps, at) {
    this.held = null; const N = Math.max(2, Math.round(seconds * fps) + 1), times = new Float32Array(N), rot = {}, hips = [], chain = [], pin = []; for (let i = 0; i < N; i++) { const t = times[i] = i / (N - 1) * seconds, o = at(t); for (const k in o) if (o[k].isQuaternion) { const a = rot[k] ||= [], q = o[k], j = a.length; if (j && a[j - 4] * q.x + a[j - 3] * q.y + a[j - 2] * q.z + a[j - 1] * q.w < 0) a.push(-q.x, -q.y, -q.z, -q.w); else a.push(q.x, q.y, q.z, q.w); } hips.push(...o.hips.toArray()); chain.push(...o.chain.toArray()); pin.push(o.pin, 1, 1); }
    const tracks = Object.entries(rot).map(([k, a]) => new THREE.QuaternionKeyframeTrack(k + '.quaternion', times, a)); tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, hips)); if (this.chain) tracks.push(new THREE.VectorKeyframeTrack('ArmC.position', times, chain), new THREE.VectorKeyframeTrack('ArmC.scale', times, pin)); return calm(new THREE.AnimationClip(name, seconds, tracks), this.sharp || 26);
  }
  // Smooth curves through the keys, easing to a stop where a key says hold.
  clip(name, keys, seconds, fps = 60) {
    const K = keys.map(k => ({ t: k.t, a: flat({ ...REST, ...k }), hold: k.hold })), n = K.length, m = K.map((k, i) => { const p = K[i - 1], q = K[i + 1]; if (!p || !q || k.hold) return k.a.map(() => 0); const h0 = k.t - p.t, h1 = q.t - k.t; return k.a.map((x, j) => { const s0 = (x - p.a[j]) / h0, s1 = (q.a[j] - x) / h1; return s0 * s1 <= 0 ? 0 : (s0 * h1 + s1 * h0) / (h0 + h1); }); });
    return this.bake(name, seconds, fps, t => { let i = 0; while (i < n - 2 && t > K[i + 1].t) i++; const A = K[i], B = K[i + 1], h = B.t - A.t, u = THREE.MathUtils.clamp((t - A.t) / h, 0, 1), u2 = u * u, u3 = u2 * u; return this.solve(unflat(A.a.map((x, j) => (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m[i][j] + (3 * u2 - 2 * u3) * B.a[j] + (u3 - u2) * h * m[i + 1][j]))); });
  }
  sample(clip) { const I = clip.tracks.map(t => [t.name.split('.'), t.createInterpolant()]); return t => { const L = {}, W = {}, P = {}; for (const [[b, k], it] of I) { const v = it.evaluate(t); if (k === 'quaternion') L[b] = Q().fromArray(v); else if (b === 'Hips' && k === 'position') P.Hips = V().fromArray(v); }
    P.Hips ||= this.P0.Hips.clone(); W.Hips = L.Hips || this.R0.Hips.clone(); for (const b of this.order ||= this.sorted()) { if (b === 'Hips' || /Arm|Hand|Finger|Thumb|Shoulder/.test(b)) continue; const p = this.up[b]; W[b] = L[b] ? W[p].clone().multiply(L[b]) : this.follow(b, W); this.at(b, W, P); } return { W, P }; }; }
  sorted() { const d = b => this.up[b] ? 1 + d(this.up[b]) : 0; return [...this.names].sort((a, b) => d(a) - d(b)); }
  carry(name, pose, sway = 0, lean = 0) { const src = this.n.animations.find(c => c.name === name), get = this.sample(src), p = { ...REST, ...pose }; return this.bake(name, src.duration, 30, t => { const b = Math.sin(t / src.duration * Math.PI * 4) * sway; return this.solve({ ...p, r: [p.r[0], p.r[1] + b, p.r[2]], l: [p.l[0], p.l[1] + b, p.l[2]], pin: 0 }, this.bow(get(t), lean)); }); }
  // a deeper forward lean from the waist, with the eyes still ahead
  bow(low, lean) { if (lean) for (const [b, k] of [['Spine', 0.6], ['Chest', 1], ['Neck', 0.7], ['Head', 0.35]]) { low.W[b] = R(0, lean * k).multiply(low.W[b]); this.at(b, low.W, low.P); } return low; }
}
