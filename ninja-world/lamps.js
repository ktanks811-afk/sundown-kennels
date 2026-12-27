// The light a fighter throws on what is around them when they power up, and the light of blasts.
// three.js builds every lit material again whenever the number of lights in a scene changes, and on a phone that is a stutter each time somebody walks up. So a scene keeps the
// same few lights for good, and they go to whoever shines the most just then. The light falls with the square of the distance, as real light does, on the fighters and on the land alike (lampOn in light.js).
//   const lamp = new Lamp(color); object.add(lamp); lamp.intensity = 3      what a fighter carries. It draws nothing itself
//   hangLamps(scene)                                                        once for every scene fighters are drawn in
import * as THREE from 'three';
import { LU } from './light.js';
const all = [], at = new THREE.Vector3(), eye = new THREE.Vector3(), REACH = 11;
export class Lamp extends THREE.Object3D { constructor(color, intensity = 0) { super(); this.color = color.clone(); this.intensity = intensity; this.pull = 0; all.push(new WeakRef(this)); } }
const home = o => { for (; o.parent; o = o.parent) if (!o.visible) return null; return o; };
export function hangLamps(scene, n = 2) {
  const lights = Array.from({ length: n }, () => { const l = new THREE.PointLight('#ffffff', 0, REACH, 2); scene.add(l); return l; }), best = [];
  scene.onBeforeRender = (r, s, camera) => {
    best.length = 0; eye.setFromMatrixPosition(camera.matrixWorld);
    for (let i = all.length; i--;) { const l = all[i].deref(); if (!l) { all.splice(i, 1); continue; } if (l.intensity > 0.01 && home(l) === scene) { l.pull = l.intensity / (8 + at.setFromMatrixPosition(l.matrixWorld).distanceTo(eye)); best.push(l); } }
    if (best.length > n) best.sort((a, b) => b.pull - a.pull);
    lights.forEach((p, i) => { const l = best[i]; p.intensity = l ? l.intensity : 0; if (l) { p.color.copy(l.color); p.position.setFromMatrixPosition(l.matrixWorld); p.updateMatrixWorld(); }
      const P = LU.lampP.value[i]; if (P) { P.w = l ? REACH * 1.6 : 0; if (l) { at.copy(p.position).add(LU.origin.value); P.x = at.x; P.y = at.y; P.z = at.z; LU.lampC.value[i].copy(l.color).multiplyScalar(l.intensity * 0.55); } } });
  };
}
