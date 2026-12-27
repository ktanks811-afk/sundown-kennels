// The giant beast inside each race, as something to look at and to move. How it fights is in beast-form.js (open world) and beast-duel.js (duels).
//   await loadBeast('kitsora')                     fetches the body once; the ten files in beasts/ are made by tools/beasts/make.py
//   const b = new Beast('kitsora', look, unit)     scene.add(b.object); look: { rank, colors }, see beastLook(form); unit: how many times bigger than a ninja it is drawn
//   b.play('swipeL')  b.go(speed)  b.update(dt)    clips are in beast-moves.js; speed is in its own heights per second
//   b.at('head', out)                              where a part of it is now, in the scene
// It is about 2 units tall before `unit`, stands on y = 0 and looks along +Z. Every bone rests without a turn, so turns are about the beast's own axes.
import { GU, rim, RIM_U } from './gleam.js';
import * as THREE from 'three';
import { strands } from './race-gear.js';
import { Mover } from './beast-moves.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), INK = '#0d0b1f', kept = new Map(), mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const ramp = new THREE.DataTexture(new Uint8Array([96, 96, 176, 176, 255, 255, 255, 255]), 8, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

export const loadBeast = race => { if (!kept.has(race)) { const p = fetch(`beasts/${race}.glb`).then(r => { if (!r.ok) throw new Error(`beast ${race}: ${r.status}`); return r.arrayBuffer(); }).then(read); p.catch(() => kept.delete(race)); kept.set(race, p); p.then(v => { p.value = v; }, () => {}); } return kept.get(race); };
export const beastReady = race => !!kept.get(race)?.value;
function read(buf) {
  const d = new DataView(buf), n = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), from = 28 + n, KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array };
  const [P, N, J, W, F] = j.accessors.map(a => { const v = j.bufferViews[a.bufferView], T = KIND[a.componentType]; return new T(buf.slice(from + v.byteOffset, from + v.byteOffset + v.byteLength)); }), info = j.extras, count = P.length / 4, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), pal = new Float32Array(count);
  for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[i * 4 + k] * info.unit; nor[i * 3 + k] = N[i * 4 + k] / 127; } pal[i] = N[i * 4 + 3]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('pal', new THREE.BufferAttribute(pal, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(F, 1)); return { geometry: g, info };
}

// ---------- colours: fur, light, dark, bone, glow, mouth, accent, eye
const COATS = {
  kitsora: c => [mix(c.fur, '#ff7f1f', 0.66), mix(c.tip, '#fff6e6', 0.62), '#2b1518', '#fff3dc', c.glow, '#a3263a', c.tip, mix(c.glow, '#ffe04a', 0.6)],
  volfen: c => [mix(c.fur, '#2f6fc4', 0.62), mix(c.tip, '#ffffff', 0.55), '#101a33', '#eef4ff', c.glow, '#6a2a5a', c.tip, '#fff27a'],
  novan: c => ['#262a63', '#fff3c4', '#0e1030', '#fff6dc', c.glow, '#c8382a', mix(c.cloth[1], '#ff7a1f', 0.5), '#ffffff'],
  ryuuka: c => [mix(c.hair[0], c.hair[1], 0.38), mix(c.tip, '#ffe9a0', 0.5), '#0a2320', '#f4e3b8', c.glow, '#a3263a', mix(c.hair[0], c.glow, 0.30), '#ffd23f'],
  onikai: c => ['#a81c33', '#ffb09a', '#180a12', '#eadfd0', c.glow, '#4a0716', c.cloth[2], '#ffe35a'],
  gorum: c => ['#6b5a50', '#a8947f', '#2a2320', '#c9b8a2', '#ff8a1f', '#ff5a1a', '#8fe0ff', '#fff0b0'],
  abyssan: c => [mix(c.hair[0], c.hair[1], 0.30), '#a8ecf0', '#071a36', '#f3dfc8', c.glow, '#5a1e5a', '#ff7ab8', '#fff36a'],
  yureth: c => ['#dfe8e6', '#ffffff', '#1c2a3a', '#ece6d2', c.glow, '#2a1a3a', '#2f6e70', c.glow],
  tengari: c => ['#26233f', mix(c.tip, '#8f86ff', 0.45), '#14121f', '#d8d2ea', c.glow, '#a3263a', '#8a7ab8', '#ffe14a'],
  kumora: c => ['#3a2152', '#e6b8ff', '#170d24', '#efe6da', c.glow, '#7a1f4a', '#8a3fc0', '#8dffb0'],
};
const coat = c => [c.fur, c.tip, '#1c1524', '#f2e6d0', c.glow, '#a3263a', c.tip, c.glow];
// what the beast of a race form looks like
export const beastLook = form => { const g = form.gear || {}, duo = form.duo, c = { fur: g.strands?.[0]?.c?.[0] || form.hair[1], tip: duo ? form.glow[1] : g.strands?.[0]?.c?.[1] || form.glow[1], glow: form.glow[duo ? 1 : 0], hair: form.hair, cloth: form.cloth }; return { race: form.race, rank: form.rank, step: form.step, path: form.path || 0, colors: c, glow: form.glow, duo: !!duo }; };

export class Beast {
  constructor(race, look, unit = 1) {
    const src = kept.get(race).value, { info } = src; this.race = race; this.info = info; this.look = look; this.unit = unit; this.object = new THREE.Group(); const body = this.body = new THREE.Group(); this.object.add(body); this.object.scale.setScalar(unit);
    const list = info.bones.map(([name, up, x, y, z]) => { const b = new THREE.Bone(); b.name = name; b.rest = V(x, y, z); b.up_ = up; return b; }); this.bones = Object.fromEntries(list.map(b => [b.name, b])); this.list = list;
    for (const b of list) { const p = list[b.up_]; b.position.copy(b.rest); if (p) { b.position.sub(p.rest); p.add(b); } else body.add(b); b.home = b.position.clone(); }
    const skeleton = this.skeleton = new THREE.Skeleton(list, list.map(b => new THREE.Matrix4().makeTranslation(-b.rest.x, -b.rest.y, -b.rest.z)));
    const cols = (COATS[race] || coat)(look.colors); this.cols = cols; const U = this.U = { pals: { value: cols.map(c => new THREE.Color(c)) }, heat: { value: 0.75 }, white: { value: 0 }, flash: { value: new THREE.Color(look.glow[0]) }, tb: { value: 0 }, lit: { value: 0.16 } };
    const m = new THREE.MeshToonMaterial({ gradientMap: ramp }); m.onBeforeCompile = s => { Object.assign(s.uniforms, GU, U);
      s.vertexShader = 'attribute float pal;varying float vPal;varying vec3 vBP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPal=pal;vBP=position;');
      s.fragmentShader = RIM_U + 'uniform vec3 pals[8];uniform float heat,white,tb,lit;uniform vec3 flash;varying float vPal;varying vec3 vBP;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nint pi=int(vPal+.5);diffuseColor.rgb=pals[pi];float hot=pi==4||pi==7?1.:0.;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*lit;totalEmissiveRadiance+=pals[pi]*hot*heat*(pi==7?1.35:.85+.25*sin(tb*3.+vBP.y*5.));float rim=1.-max(0.,dot(normalize(normal),normalize(vViewPosition)));totalEmissiveRadiance+=flash*(smoothstep(.62,.70,rim)*.34*heat+white*1.6);`).replace('#include <opaque_fragment>', rim() + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'beast'; const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>').replace('#include <begin_vertex>', 'vec3 transformed=position+normalize(normal)*.0085;'); }; ink.customProgramCacheKey = () => 'beastink';
    for (const mat of [m, ink]) { const s = new THREE.SkinnedMesh(src.geometry, mat); s.frustumCulled = false; s.castShadow = mat === m; body.add(s); s.bind(skeleton, new THREE.Matrix4()); } this.mats = [m, ink];
    this.ctx = { flow: 0, unit }; this.ticks = []; this.soft = []; this.time = 0; for (const o of this.extras()) { const [g, tick] = strands({ fine: 1.8, ...o, ...(look.duo && o.count > 1 && { duo: [look.glow[1], mix(look.glow[1], '#ffffff', 0.55)] }) }, this.ctx), b = this.bones[o.bone]; g.position.set(...o.at).sub(b.rest); if (o.turn) g.rotation.set(...o.turn); b.add(g); g.traverse(q => { if (q.isMesh) q.castShadow = !q.material.transparent; }); this.ticks.push(tick); for (const q of g.children) { const k = q.material; if (k.isMeshToonMaterial) { k.emissive.set(o.c[0]); this.soft.push(k); } else if (k.transparent) k.blending = THREE.NormalBlending; this.mats.push(k); } (this.hair ||= []).push(g); }
    this.move = new Mover(this);
  }
  // tails, tentacles and light, which bend by themselves
  extras() {
    const { step: t, colors: c, glow } = this.look, [fur, light, dark] = this.cols, T = this.info.tail;
    if (this.race === 'kitsora') { const n = Math.min(9, t); return [{ bone: 'hips', at: T, count: n, len: 1.65 + 0.05 * t, rad: 0.215 - 0.011 * n, kind: 'fluff', fan: Math.min(1.62, 0.27 * n), lift: 0.12 + 0.035 * n, curl: 0.80, wave: 0.42, speed: 1.6, spread: Math.min(0.13, 0.02 * n), c: [fur, light] }]; }
    if (this.race === 'volfen') return [{ bone: 'hips', at: T, count: 1 + (t > 5) + (t > 8), len: 1.35, rad: 0.20, kind: 'fluff', fan: 0.6, lift: 0.15, curl: 0.7, wave: 0.35, speed: 2, c: [fur, light] }, { bone: 'chest', at: [0, 1.34, 0.30], count: 3 + t, len: 0.55 + 0.05 * t, rad: 0.045, kind: 'bolt', fan: 1.5, lift: 0.95, curl: -0.1, wave: 0.3, speed: 6, c: [glow[0], mix(glow[0], '#ffffff', 0.45)] }];
    if (this.race === 'novan') return [{ bone: 'hips', at: T, count: 1, len: 1.5, rad: 0.055, kind: 'arm', fan: 0, lift: 0.1, curl: 1.3, wave: 0.5, speed: 1.7, c: [fur, glow[0]] }, { bone: 'neck', at: [0, 1.55, 0.60], count: 4 + (t >> 1), len: 0.9 + 0.09 * t, rad: 0.10, kind: 'light', fan: 1.3, lift: 0.8, curl: -0.2, wave: 0.5, speed: 3.4, c: [glow[0], mix(glow[0], '#ffffff', 0.45)] }];
    if (this.race === 'ryuuka') return [{ bone: 'hips', at: [0, 1.06, -0.72], count: 1, len: 2.5 + 0.09 * t, rad: 0.235, kind: 'scale', fan: 0, lift: -0.32, curl: 0.85, wave: 0.45, speed: 1.4, c: [fur, light] }];
    if (this.race === 'onikai') return t > 3 ? [{ bone: 'chest', at: [0, 1.45, -0.24], count: 2 * Math.min(4, 1 + (t >> 2)), len: 1.3 + 0.06 * t, rad: 0.06, kind: 'thorn', fan: 1.25, lift: 0.75, curl: -0.4, wave: 0.6, speed: 2, c: ['#5a0716', glow[0]] }] : [];
    if (this.race === 'abyssan') return [{ bone: 'chest', at: this.info.arms, count: 2 * Math.min(4, Math.ceil(t / 2.4)), len: 1.7 + 0.07 * t, rad: 0.12, kind: 'arm', fan: 1.45, lift: 0.35, curl: 1.15, wave: 0.7, speed: 1.3, spread: 0.12, c: [fur, light] }, { bone: 'hips', at: [0, 0.86, -0.20], count: 1, len: 1.5, rad: 0.17, kind: 'arm', fan: 0, lift: -0.55, curl: 0.9, wave: 0.5, speed: 1.4, c: [fur, light] }];
    if (this.race === 'yureth') return [{ bone: 'hips', at: [0, 0.62, -0.06], count: 7, len: 1.0, rad: 0.13, kind: 'wisp', fan: 1.1, lift: -0.95, curl: 0.25, wave: 0.6, speed: 1.7, spread: 0.2, c: [glow[0], mix(glow[0], '#ffffff', 0.45)] }, { bone: 'chest', at: this.info.back, count: 4 + Math.min(6, t), len: 1.2 + 0.05 * t, rad: 0.11, kind: 'wisp', fan: 1.35, lift: 0.95, curl: 0.35, wave: 0.7, speed: 1.6, c: [glow[0], mix(glow[0], '#ffffff', 0.45)] }];
    if (this.race === 'tengari') return [{ bone: 'chest', at: [0, 1.40, -0.10], count: 4 + t, len: 0.8 + 0.05 * t, rad: 0.09, kind: 'wisp', fan: 1.3, lift: 0.7, curl: 0.2, wave: 0.5, speed: 2.4, c: [glow[0], mix(glow[0], '#ffffff', 0.45)] }];
    if (this.race === 'kumora') return t > 2 ? [{ bone: 'hips', at: [0, 1.08, -1.6], count: 3 + (t >> 1), len: 1.3, rad: 0.022, kind: 'chain', fan: 1.1, lift: 0.1, curl: 0.3, wave: 0.6, speed: 1.5, c: ['#efe6ff', glow[0]] }] : [];
    return [];
  }
  play(name, more) { return this.move.play(name, more); }
  go(speed, turn = 0) { this.move.speed = speed; this.move.turn = turn; }
  at(part, out = V()) { const b = this.bones[part] || this.bones.chest; return b.getWorldPosition(out); }
  // a point given in the resting body, moved along with a bone
  spot(bone, p, out = V()) { const b = this.bones[bone]; return b.localToWorld(out.fromArray(p).sub(b.rest)); }
  update(dt) { this.time += dt; this.U.tb.value = this.time; for (const k of this.soft) k.emissiveIntensity = this.U.lit.value + this.U.white.value * 1.5; this.move.update(dt); this.object.updateWorldMatrix(true, true); this.ctx.unit = this.object.getWorldScale(V()).y; this.ctx.flow += ((this.move.run * 0.75) - this.ctx.flow) * (1 - Math.exp(-dt * 4)); for (const f of this.ticks) f(this.time, dt); }
  dispose() { this.object.removeFromParent(); for (const m of this.mats) m.dispose(); for (const g of this.hair || []) g.children[0].geometry.dispose(); this.skeleton.dispose(); }
}
