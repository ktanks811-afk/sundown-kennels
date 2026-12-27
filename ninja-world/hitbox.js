// Hit boxes: a fighter is made of capsules that hang on the bones, and a blow is a ray sent along the fist, the foot or the blade.
//   meet(limbs, foe)               limbs: [root bone, tip point] of what strikes. Gives { gap, at, part, bone, dir }: how far the blow passed by (0: it went in), where it met the skin, and what it met: head, body, arm or leg
//   swept(foe, p, q, r)            something of radius r flew from p to q in this frame: where it touched the fighter, or null
import * as THREE from 'three';
const V = () => new THREE.Vector3(), BOX = [['head', 'Head', 'Neck', 0.13, 0.10], ['body', 'Chest', 'Hips', 0.17], ['arm', 'LeftUpperArm', 'LeftLowerArm', 0.065], ['arm', 'LeftLowerArm', 'LeftHand', 0.055], ['arm', 'RightUpperArm', 'RightLowerArm', 0.065], ['arm', 'RightLowerArm', 'RightHand', 0.055], ['leg', 'LeftUpperLeg', 'LeftLowerLeg', 0.095], ['leg', 'LeftLowerLeg', 'LeftFoot', 0.07], ['leg', 'RightUpperLeg', 'RightLowerLeg', 0.095], ['leg', 'RightLowerLeg', 'RightFoot', 0.07]];
const pool = BOX.map(([part, bone, , r]) => ({ part, bone, r, a: V(), b: V() })), d1 = V(), d2 = V(), w = V(), pa = V(), pb = V();
export function capsules(foe) { const n = foe.n, k = n.object.scale.y; BOX.forEach(([, a, b, r, more = 0], i) => { const c = pool[i]; n.bone(a, c.a); n.bone(b, c.b); if (more) c.a.addScaledVector(w.copy(c.a).sub(c.b).normalize(), more * k); c.r = r * k; }); return pool; }
// the closest points of two stretches (Ericson, Real-Time Collision Detection 5.1.9)
function closest(p1, q1, p2, q2, o1, o2) {
  d1.subVectors(q1, p1); d2.subVectors(q2, p2); w.subVectors(p1, p2); const a = d1.lengthSq(), e = d2.lengthSq(), f = d2.dot(w), c = d1.dot(w), b = d1.dot(d2), m = a * e - b * b, one = x => Math.min(1, Math.max(0, x)); let s = m > 1e-9 && a > 1e-9 ? one((b * f - c * e) / m) : 0, t = e > 1e-9 ? (b * s + f) / e : 0;
  if (t < 0) { t = 0; s = a > 1e-9 ? one(-c / a) : 0; } else if (t > 1) { t = 1; s = a > 1e-9 ? one((b - c) / a) : 0; } o1.copy(p1).addScaledVector(d1, s); o2.copy(p2).addScaledVector(d2, t); return s;
}
const start = V(), end = V(), out = V();
export function meet(limbs, foe) {
  const [root, tip] = limbs; let best = null; start.copy(root); end.copy(tip); const long = start.distanceTo(end) || 1; end.addScaledVector(out.subVectors(tip, root).normalize(), 0.12);
  // of all capsules the ray touches, the first on its way counts; if it touches none, the one it came closest to
  for (const c of capsules(foe)) { const s = closest(start, end, c.a, c.b, pa, pb), gap = Math.max(0, pa.distanceTo(pb) - c.r - 0.04), score = gap > 0 ? 10 + gap : s; if (best && score >= best.score) continue; out.subVectors(pa, pb); if (out.lengthSq() < 1e-6) out.subVectors(root, pb); const at = V().copy(pb).addScaledVector(out.setY(out.y * 0.5).normalize(), c.r); best = { score, gap, at, part: c.part, bone: c.bone }; }
  best.dir = V().subVectors(tip, root).divideScalar(long); return best;
}
export function swept(foe, p, q, r) { let best = null; for (const c of capsules(foe)) { const s = closest(p, q, c.a, c.b, pa, pb); if (pa.distanceTo(pb) > c.r + r || best && s >= best.s) continue; best = { s, at: V().copy(pb).addScaledVector(out.subVectors(pa, pb).normalize(), c.r), part: c.part, bone: c.bone }; } return best; }
