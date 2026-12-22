// Forging weapons in the shop: three steps each, the last one legendary with its own name, colour and glow.
//   STEPS[n]            what step n + 1 takes: coins and materials
//   GAIN[n]             damage of a weapon at step n, on top of its own
//   LEGEND.katana       name and colour once it is legendary
//   new Shine(arms)     what a forged weapon looks like; ninja-arms.js calls its step() every frame
// Iron comes out of smashed rocks, crystal from bandit camps, and sparks lie where lightning struck. Rivals carry some of it too.
import * as THREE from 'three';
export const STEPS = [{ coins: 150, iron: 6 }, { coins: 400, iron: 14, crystal: 2, spark: 1 }, { coins: 900, iron: 24, crystal: 5, spark: 3 }], GAIN = [1, 1.06, 1.13, 1.22], MATS = ['iron', 'crystal', 'spark'];
export const LEGEND = {
  katana: ['Moonfall', '#4fc3ff'], twin: ['Storm fangs', '#2dff8f'], great: ['Dragon wrath', '#ff7a1a'], naginata: ['Heaven piercer', '#ff4fe0'], staff: ['Pillar of suns', '#ffc21a'], club: ['World breaker', '#ff2f55'], sickle: ['Soul reaper', '#a24dff'], chucks: ['Thunder twins', '#4f8dff'], ki: ['Eternal light', '#ffd34f'],
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// flames that lick along the weapon: its own shape, pushed out along the soft normals
const fire = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { c: { value: new THREE.Color() }, t: { value: 0 }, k: { value: 0 }, y0: { value: 0 } },
  vertexShader: 'attribute vec3 soft;uniform float t,k,y0;varying float f;varying float e;void main(){float w=sin(position.y*31.-t*13.)*.5+sin(position.y*53.+position.z*40.-t*21.)*.5;e=smoothstep(y0-.03,y0+.06,abs(position.y));vec3 p=position+soft*(.012+.026*k*(.6+.5*w))*e;p.y+=.03*k*max(w,0.)*e;f=.55+.45*w;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;}',
  fragmentShader: 'uniform vec3 c;uniform float k;varying float f,e;void main(){gl_FragColor=vec4(c*k*(.55+.6*f)*e,1.);\n#include <colorspace_fragment>\n}' });

export class Shine {
  constructor() { this.kept = {}; this.t = 0; }
  // the parts for one weapon model, made once
  parts(id, model) {
    return this.kept[id] ||= (() => {
      const mat = fire(), skins = [model.right, model.left].filter(Boolean).map(g => { const m = new THREE.Mesh(g.children[0].geometry, mat); m.renderOrder = 6; m.frustumCulled = false; g.add(m); return m; }), y = model.from.y; mat.uniforms.y0.value = id === 'chucks' ? -1 : Math.max(0.08, id === 'staff' ? 0.2 : y * 0.75);
      const glow = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), soft = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), crown = new THREE.Group(), len = model.from.distanceTo(model.to), dir = V().copy(model.to).sub(model.from).normalize();
      // rings of light that slide along the blade, and gems circling its root
      const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.006, 5, 26).rotateX(Math.PI / 2), soft); m.renderOrder = 6; crown.add(m); return m; }), gems = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.017).scale(1, 1.9, 1), glow); crown.add(m); return m; }), motes = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.008), glow); crown.add(m); return m; });
      crown.quaternion.setFromUnitVectors(V(0, 1, 0), dir); crown.position.copy(model.from); model.right.add(crown); return { mat, skins, crown, rings, gems, motes, glow, soft, len };
    })();
  }
  step(dt, id, model, level, color) {
    this.t += dt; if (!level && !this.kept[id]) return; const P = this.parts(id, model), t = this.t, on = level >= 2; for (const s of P.skins) s.visible = on; P.crown.visible = level >= 3; if (!on) return;
    P.mat.uniforms.t.value = t; P.mat.uniforms.k.value = level >= 3 ? 1 : 0.45; P.mat.uniforms.c.value.set(color); if (level < 3) return; P.glow.color.set(color).lerp(WHITE, 0.35); P.soft.color.set(color);
    P.rings.forEach((m, i) => { const u = (t * 0.55 + i * 0.5) % 1; m.position.y = u * P.len; m.scale.setScalar((1 - 0.45 * u) * Math.min(1, u * 8, (1 - u) * 5) + 1e-3); m.rotation.z = 0.25 * Math.sin(t * 2 + i); }); P.gems.forEach((m, i) => { const a = t * 2.6 + i * Math.PI / 2; m.position.set(Math.cos(a) * 0.10, 0.02 + 0.02 * Math.sin(t * 3 + i * 2), Math.sin(a) * 0.10); m.rotation.y = -a; });
    P.motes.forEach((m, i) => { const u = (t * (0.5 + 0.05 * i) + i * 0.37) % 1, a = i * 2.4 + t * 1.5; m.position.set(Math.cos(a) * (0.03 + 0.07 * u), P.len * ((i * 0.31) % 1) + 0.16 * u, Math.sin(a) * (0.03 + 0.07 * u)); m.scale.setScalar(Math.sin(u * Math.PI) + 1e-3); });
  }
}
const WHITE = new THREE.Color('#ffffff');
