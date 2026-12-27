// Loads the ninja and gives your game a few simple controls:
//   const ninja = await loadNinja('ninja.glb');  scene.add(ninja.object);
//   ninja.attack();            // call on every tap: jab, cross, hook, uppercut, roundhouse, spinning heel kick
//   ninja.combo();             // the whole chain from one call
//   ninja.play('Dash');        // or Backflip, Kick, Blast, Run, Fly, PowerUp, Idle
//   ninja.transform(42);       // power up into any of the 300 forms in FORMS; ninja.powerDown() returns to normal
//   ninja.onHit = ({ move, position }) => {};
//   ninja.special();           // the current form's signature attack animation; ninja-specials.js draws the effect
//   ninja.play('HurtA');       // reactions: HurtA HurtB HurtLow HurtUp Stagger KnockDown Launch GetUp KnockOut Guard GuardHit
//   ninja.update(deltaSeconds);   // every frame
// ninja-fight.js puts two fighters, health, energy and a computer opponent on top of this.
// Attacks, Dash and Backflip really travel: they move `ninja.object` along the way it is facing.
//   ninja.dress(wardrobe.build(outfit));   // clothes from the character creator, see ninja-wardrobe.js. dress(null) undoes it
// Set `ninja.travel = false` if your game moves the character itself. Turn with ninja.object.rotation.y.
// loadNinja(null, { from: ninja, moves: ninja }) makes another one from what is already loaded, for other players.
// The character faces +Z, stands on y = 0 and is about 2 units tall.
import * as THREE from 'three';
import { MOVERS } from './smear.js';
import { GU, rim, RIM_U } from './gleam.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/loaders/meshopt_decoder.module.js';
import { clone as copyRig } from 'three/addons/utils/SkeletonUtils.js';
import { FORMS, FormFX, calmAura } from './ninja-forms.js';
import { MARKS, markUniforms, Traits } from './race-gear.js';
import { regalia } from './regalia.js';
import { formWith, teachForm } from './soul.js';
import { suitMaterial, WEAR } from './ninja-wardrobe.js';
import { calm, Flex } from './flow.js';
import { Limbs } from './limbs.js';
import { gfx } from './gfx.js';
import { ACT, comb, GLINT, SKIN_LIGHT, STRANDS, Visage } from './flesh.js';
import { Lamp } from './lamps.js';
import { Physique } from './physique.js';
import { frameOf } from './strain.js';
import { Drape, FOLDS, LOOK, SHINE, TEXTILE, swung } from './cloth.js';
export { FORMS };
// The rival's own colours. Load him with loadNinja('rival.glb', { moves: ninja, ...RIVAL }).
export const RIVAL = { palette: { cloth: ['#242231', '#5b2488', '#c79a4b'], hair: ['#8d84a3', '#f6f1ff'], glow: '#ff3355' }, cape: true, size: 1.06, color: '#ff3355' };

// Hair tips lag behind the head. `sway` is an offset in the hair's own space.
function swayHair(shader, sway) {
  shader.uniforms.sway = sway;
  shader.vertexShader = 'uniform vec3 sway;\n' + shader.vertexShader.replace('#include <morphtarget_vertex>',
    '#include <morphtarget_vertex>\nfloat tip = 1.0 - uv.y; transformed += sway * tip * tip;');
}
// room for a whole fighter however far a jump or a throw takes the body from its feet
const ROOM = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 5);
function outline(mesh, width, color, sway, thin, drape, face) {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#include <morphnormal_vertex>')
      .replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${width.toFixed(5)}${sway ? ' * mix(.35, 1., smoothstep(0., .75, uv.y))' : ''};`);
    if (sway) swayHair(s, sway);
    if (face) { Object.assign(s.uniforms, face); s.vertexShader = ACT + s.vertexShader.replace('#include <morphtarget_vertex>', 'transformed=acted(transformed);\n#include <morphtarget_vertex>'); }
    if (drape) swung(s, drape);
    if (thin) s.vertexShader = 'attribute float thin;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z += thin * .0022 * gl_Position.w;');   // cloth sheets keep their line behind them
  };
  const o = new THREE.SkinnedMesh(mesh.geometry, mat);
  o.bind(mesh.skeleton, mesh.bindMatrix);
  o.morphTargetInfluences = mesh.morphTargetInfluences;   // stays in step with the hair
  o.morphTargetDictionary = mesh.morphTargetDictionary;
  o.boundingSphere = ROOM;
  mesh.parent.add(o); return o;
}

// Recolours the outfit by finding the navy, crimson and gold parts of the texture. `mixIn` fades between the old and new set.
function recolour(shader, u) {
  Object.assign(shader.uniforms, GU, u);
  shader.vertexShader = 'varying vec3 vAt,vAtN;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vAtN=normal;');
  shader.fragmentShader = LOOK + TEXTILE + WEAR + MARKS + 'uniform vec3 auraC;float skinK=0.;varying vec3 vAt,vAtN;uniform vec3 cloth0,cloth1,cloth2;uniform float mixIn;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 k = diffuseColor.rgb; float top = max(k.r, max(k.g, k.b)) + 1e-4; vec3 n = k / top;
      float navy = smoothstep(.0, .25, n.b - n.r) * (1. - smoothstep(.55, .8, n.g)), red = smoothstep(.70, .82, n.r - n.g) * smoothstep(.62, .72, n.r - n.b), gold = smoothstep(.72, .84, n.r - n.b) * smoothstep(.30, .42, n.g) * step(.15, top);
      vec3 sk = normalize(skinC + 1e-3); float isSkin = smoothstep(.985, .997, dot(sk, normalize(k + 1e-3))); gold *= (1. - red) * (1. - isSkin); vec3 o = mix(k, cloth0 * clamp(top / .14, .25, 1.6), navy); o = mix(o, cloth1 * clamp(top / .62, .2, 1.15), red); o = mix(o, cloth2 * clamp(top / .85, .3, 1.1), gold);
      vec3 worn = mix(k, o, mixIn); float soft = max(navy, red); worn = textile(worn, vAt, 0., 0., 1., gold, soft * .8); metalK = gold * .6; sheenK = .1 * soft;
      diffuseColor.rgb = battered(worn, vAt, vAtN, max(navy, red), 1.); float bare = isSkin * step(.2, top) * (1. - max(navy, max(red, gold)));
      skinK = bare; diffuseColor.rgb = mix(diffuseColor.rgb, tintC * clamp(top / .8, .4, 1.1), tintK * bare); diffuseColor.rgb = mix(diffuseColor.rgb, markC, marks(vAt, vAtN) * .85 * step(vAt.y, 1.62)); }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FOLDS).replace('#include <opaque_fragment>', SKIN_LIGHT + SHINE + rim('auraC') + '\n#include <opaque_fragment>')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += markC * marks(vAt, vAtN) * .55 * step(vAt.y, 1.62);');
}
function recolourHair(shader, u) {
  Object.assign(shader.uniforms, GU, u);
  shader.vertexShader = 'varying float vTip,vLock;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvTip = 1.0 - uv.y; vLock = uv.x;\n#ifdef USE_MAP\nvMapUv.x = .5;\n#endif');
  shader.fragmentShader = STRANDS + RIM_U + 'varying float vTip;uniform vec3 auraC,root,ends,evoA,evoB;uniform float mixIn,evoK;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, mix(root, ends, smoothstep(.15, .95, vTip)), mixIn);\ndiffuseColor.rgb = mix(diffuseColor.rgb, mix(evoA, evoB, smoothstep(.15, .85, vTip)), evoK < .01 ? 0. : smoothstep(1.02 - evoK * 1.4, 1.22 - evoK * 1.4, vTip));\ndiffuseColor.rgb = strands(diffuseColor.rgb, vTip);').replace('#include <opaque_fragment>', GLINT + rim('auraC', 0.5) + '\n#include <opaque_fragment>');
}

// ---------- cloth: each tail is a chain of points that swings, drags in the wind and slides off the body
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
const CAPE_REST = { CapeL: [[.115, .15, 1.47], [.13, .18, 1.3], [.145, .21, 1.1], [.16, .235, .9], [.17, .26, .7], [.185, .285, .52]], CapeR: [[-.115, .15, 1.47], [-.13, .18, 1.3], [-.145, .21, 1.1], [-.16, .235, .9], [-.17, .26, .7], [-.185, .285, .52]] };
// how low cloth may hang: the ground, or nothing at all for somebody in the air
let clothFloor = 0.02; export const setClothFloor = y => { clothFloor = y; };
class Cloth {
  constructor(model, names, { stiff, bend, drag, wind, gravity, back }) {
    this.bones = names.map(n => model.getObjectByName(n)); Object.assign(this, { stiff, bend, drag, wind, gravity, back });
    this.rest = this.bones.map(b => b.quaternion.clone());
    this.len = this.bones.map((b, i) => (this.bones[i + 1] || { position: this.bones[i].position }).position.length());
    this.p = names.map(() => new THREE.Vector3()); this.o = names.map(() => new THREE.Vector3()); this.fresh = true;
  }
  // The pose the tail would hold with no forces, following the parent bone.
  aim(i, parentQ, out) { return out.set(0, 1, 0).applyQuaternion(_q2.copy(parentQ).multiply(this.rest[i])); }
  step(h, time, root, parentQ, forward, body) {
    const q = _q.copy(parentQ); let prev = root;
    for (let i = 0; i < this.p.length; i++) {
      const p = this.p[i], o = this.o[i], goal = this.aim(i, q, _v).multiplyScalar(this.len[i]).add(prev);
      if (this.fresh) { p.copy(goal); o.copy(goal); }
      const gust = 0.75 + 0.35 * Math.sin(time * 2.3 + i * 0.7) + 0.25 * Math.sin(time * 5.1 - i * 1.1), k = i / this.p.length;
      _w.copy(p).sub(o).multiplyScalar(Math.exp(-this.drag * h)).clampLength(0, 0.09); o.copy(p); p.add(_w);
      p.y -= this.gravity * h * h; p.addScaledVector(forward, -this.wind * gust * h * h);
      p.x += Math.sin(time * 3.7 - i * 0.9) * this.wind * 0.6 * h * h; p.y += Math.sin(time * 6.1 - i * 1.3) * this.wind * 1.0 * k * h * h;
      p.lerp(goal, 1 - Math.exp(-this.stiff * (1 - 0.8 * k) * h));
      if (i) p.lerp(_u.copy(prev).sub(i > 1 ? this.p[i - 2] : root).setLength(this.len[i]).add(prev), 1 - Math.exp(-this.bend * h));   // resists folding
      for (const c of body) {                                   // capsules around the torso and thighs
        _u.copy(c.b).sub(c.a); const t = THREE.MathUtils.clamp(_w.copy(p).sub(c.a).dot(_u) / _u.lengthSq(), 0, 1);
        _w.copy(c.a).addScaledVector(_u, t).sub(p).negate(); const d = _w.length(); if (d < c.r && d > 1e-5) { p.addScaledVector(_w, Math.min(c.r - d, 0.012) / d); o.lerp(p, 0.6); }   // slide, don't bounce
      }
      if (this.back !== undefined) { const f = _w.copy(p).sub(root).dot(forward) + this.back + 0.10 * k; if (f > 0) { p.addScaledVector(forward, -f); o.addScaledVector(forward, -f); } }      // a cape never swings round to the front
      if (p.y < clothFloor) p.y = clothFloor;
      p.sub(prev).setLength(this.len[i]).add(prev);
      const dir = this.aim(i, q, _v); q.multiply(this.rest[i]); q.premultiply(_q2.setFromUnitVectors(dir, _w.copy(p).sub(prev).normalize())); prev = p;
    }
    this.fresh = false;
  }
  apply(root, parentQ) {
    const q = _q.copy(parentQ); let prev = root;
    this.bones.forEach((b, i) => {
      const dir = this.aim(i, q, _v), turn = new THREE.Quaternion().setFromUnitVectors(dir, _w.copy(this.p[i]).sub(prev).normalize());
      const world = turn.multiply(q).multiply(this.rest[i]); b.quaternion.copy(q).invert().multiply(world); q.copy(world); prev = this.p[i];
    });
  }
}

// ---------- strike trail: a ribbon swept out by the last few positions of a fist or foot
class Trail {
  constructor(color, n = 40) {
    this.n = n; this.pts = []; const g = this.geo = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n * 4), 2));
    for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { color: { value: new THREE.Color(color) }, gain: { value: 1 } },
      vertexShader: 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 color;uniform float gain;varying vec2 v;void main(){float e=smoothstep(0.,.25,v.y)*smoothstep(1.,.9,v.y);gl_FragColor=vec4(mix(color,vec3(1.),.35+.6*v.x),v.x*e*.9*gain);}' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  update(dt, on, inner, outer) {
    for (const p of this.pts) p.age += dt;
    if (on) {
      const last = this.pts[0];                               // fill in fast swings so the ribbon stays round
      if (last && last.live && this.pts[1]) { const b = this.pts[1]; for (const t of [0.33, 0.66]) this.pts.splice(t === 0.33 ? 0 : 0, 0, { i: last.i.clone().lerp(inner, t).addScaledVector(last.i.clone().multiplyScalar(2).sub(b.i).sub(inner), t * (1 - t) * 0.5), o: last.o.clone().lerp(outer, t).addScaledVector(last.o.clone().multiplyScalar(2).sub(b.o).sub(outer), t * (1 - t) * 0.5), age: dt * (1 - t), live: true }); }
      this.pts.unshift({ i: inner.clone(), o: outer.clone(), age: 0, live: true });
    } else if (this.pts[0]) this.pts[0].live = false;
    this.pts = this.pts.filter(p => p.age < 0.17).slice(0, this.n);
    const P = this.geo.attributes.position, A = this.geo.attributes.a;
    this.pts.forEach((p, k) => { P.setXYZ(k * 2, p.i.x, p.i.y, p.i.z); P.setXYZ(k * 2 + 1, p.o.x, p.o.y, p.o.z); const f = 1 - p.age / 0.17; A.setXY(k * 2, f, 0); A.setXY(k * 2 + 1, f, 1); });
    P.needsUpdate = A.needsUpdate = true; this.geo.setDrawRange(0, Math.max(0, this.pts.length - 1) * 6);
  }
}

const GAIT = /^(Walk|Strafe|Run)/, CHAIN = ['Jab', 'Cross', 'Hook', 'Uppercut', 'Roundhouse', 'SpinKick'];
const rotVec = (q, out) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, q.w) / s; return out.set(q.x * k, q.y * k, q.z * k); };
const fromRotVec = (v, out) => { const a = v.length(), k = a < 1e-6 ? 0.5 : Math.sin(a / 2) / a; return out.set(v.x * k, v.y * k, v.z * k, Math.cos(a / 2)); };

export async function loadNinja(url, { onProgress, toon = true, color = '#35e0e6', textureLoader, moves = null, palette = null, cape = false, size = 1, from = null } = {}) {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);      // the files are packed: tools/pack.mjs
  // Images load through <img>, which also works on pages with a strict security policy.
  loader.register(parser => { parser.textureLoader = textureLoader || new THREE.TextureLoader(); return { name: 'img-textures' }; });
  const gltf = from ? { scene: copyRig(from.rig) } : await loader.loadAsync(url, onProgress), rig = from ? from.rig : copyRig(gltf.scene); if (!from) gltf.scene.traverse(o => { const N = o.geometry?.attributes.normal; if (N?.isInterleavedBufferAttribute) o.geometry.setAttribute('normal', new THREE.BufferAttribute(N.data.array, N.data.stride, true)); });
  const object = new THREE.Group(), model = gltf.scene; object.add(model); object.scale.setScalar(size);

  const ramp = new THREE.DataTexture(new Uint8Array([105, 105, 190, 255, 255, 255]), 6, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const skins = [], lines = []; model.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
  let hair, suit; const col = () => ({ value: new THREE.Color() }), paint = { cloth0: col(), cloth1: col(), cloth2: col(), root: col(), ends: col(), mixIn: { value: 0 }, evoA: col(), evoB: col(), evoK: { value: 0 }, auraC: col(), ...markUniforms() }, battle = { torn: { value: 0 }, dusty: { value: 0 }, skinC: { value: new THREE.Color(palette ? '#aaa59a' : '#e2a070') } }, hurt = { torn: 0, dusty: 0 };
  const sway = { value: new THREE.Vector3() };
  for (const m of skins) {
    m.boundingSphere = ROOM; m.castShadow = true;      // outside the picture, or away from the shadow, nothing of them is drawn
    if (toon) {
      const s = m.material;
      if (s.map) s.map.anisotropy = 4;
      m.material = new THREE.MeshToonMaterial({ name: s.name, map: s.map, gradientMap: ramp, emissive: s.emissive, emissiveMap: s.emissiveMap });
    }
    const isHair = m.name.includes('Hair');
    if (isHair) { hair = m; comb(m.geometry); m.material.onBeforeCompile = sh => { swayHair(sh, sway); recolourHair(sh, paint); }; } else { suit = m; m.material.onBeforeCompile = sh => recolour(sh, { ...paint, ...battle }); }
    m.onBeforeRender = (r, s, cam) => MOVERS.see(api, cam, r);
    if (toon) lines.push(outline(m, isHair ? 0.0045 : 0.0034, '#0d0b1f', isHair ? sway : null));
  }
  const glow = new THREE.Color(color), baseGlow = glow.clone(), baseEye = new THREE.Color(palette ? color : '#ffffff');
  const light = new Lamp(glow); light.position.set(0, 1.5, -1.0); object.add(light);

  // energy ball and beam for Blast
  const add = o => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o });
  const ball = new THREE.Group(), beam = new THREE.Group();
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#f2ffff' })),
    new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 16), add({ color: glow, opacity: 0.55 })), new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 16), add({ color: glow, opacity: 0.22 })));
  const cyl = r => new THREE.CylinderGeometry(r, r * 0.8, 1, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  beam.add(new THREE.Mesh(cyl(0.6), new THREE.MeshBasicMaterial({ color: '#f2ffff', side: THREE.DoubleSide })), new THREE.Mesh(cyl(0.95), add({ color: glow, opacity: 0.5, side: THREE.DoubleSide })), new THREE.Mesh(cyl(1.4), add({ color: glow, opacity: 0.2, side: THREE.DoubleSide })));
  ball.visible = beam.visible = false; object.add(ball, beam);
  const hands = ['LeftFingers1', 'RightFingers1'].map(n => model.getObjectByName(n)), a = new THREE.Vector3(), b = new THREE.Vector3();

  // ---------- moves. Timing, travel and trail data are stored inside the GLB.
  let info = moves ? { ...(moves.bareMoves || moves.moves) } : {}; if (!moves) model.traverse(o => { if (o.userData.moves) info = JSON.parse(o.userData.moves); });
  model.updateWorldMatrix(true, true);
  const bindWorld = Object.fromEntries(skins[0].skeleton.bones.map(b => [b.name, b.matrixWorld.clone()])), modelBind = model.matrixWorld.clone();
  const mixer = new THREE.AnimationMixer(model), actions = {};
  const animations = moves ? moves.animations : gltf.animations, bare = {};
  for (const c of animations) {
    c.tracks = c.tracks.filter(t => !/^(Scarf|Sash)/.test(t.name) && !t.name.endsWith('.scale'));        // cloth is simulated live instead
    if (!moves && c.name !== 'Idle') calm(c); const act = actions[c.name] = mixer.clipAction(c); info[c.name] ||= { loop: true };
    if (!info[c.name].loop) { act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; }
  }
  const skeleton = skins[0].skeleton.bones, body = skeleton.filter(b => !/^(Scarf|Sash)/.test(b.name)), hips = model.getObjectByName('Hips');
  // Every change of move keeps each joint's current speed and lets the difference die away, so nothing snaps or fades.
  const J = body.map(b => ({ b, raw: b.quaternion.clone(), seen: b.quaternion.clone(), was: b.quaternion.clone(), x: new THREE.Vector3(), v: new THREE.Vector3() }));
  const H = { raw: hips.position.clone(), seen: hips.position.clone(), was: hips.position.clone(), x: new THREE.Vector3(), v: new THREE.Vector3() };
  const fx = new FormFX(object, Object.fromEntries(['Head', 'Chest', 'Hips', 'LeftUpperArm', 'RightUpperArm', 'LeftLowerArm', 'RightLowerArm', 'LeftHand', 'RightHand', 'LeftLowerLeg', 'RightLowerLeg'].map(n => { const bone = model.getObjectByName(n); return [n, { bone, bind: bone.getWorldQuaternion(new THREE.Quaternion()) }]; })));
  fx.skins = () => [suit, hair]; const traits = new Traits(fx.bones, object), regal = new Traits(fx.bones, object); let regalNow = 'null'; let evo = { k: 0, eye: 0, aura: 0, shape: {}, marks: null }; const evoGlow = new THREE.Color(), evoC = { value: evoGlow }, evoEye = { value: 0 }; let quiet = null; const evoB = paint.evoB.value;
  let blend = null, lastDt = 1 / 60, settle = 16; const flex = new Flex({ object, model }), build = new Physique(model); for (const k of new Set(skins.map(m => m.skeleton))) build.dress(k); const turned = { x: 0, v: 0, yaw: null, at: new THREE.Vector3() };
  const decay = (s, t, w, out) => out.copy(s.x).multiplyScalar(1 + w * t).addScaledVector(s.v, t).multiplyScalar(Math.exp(-w * t));
  const q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  function pose(dt) {
    for (const j of J) j.b.quaternion.copy(j.seen);
    // (a freshly started clip must see the untouched skeleton, so only restore between ordinary frames)
    if (blend !== 'start') { for (const j of J) j.b.quaternion.copy(j.raw); hips.position.copy(H.raw); }
    if (blend === 'start') {
      mixer.update(0); const offs = J.map(j => rotVec(q1.copy(j.seen).multiply(j.raw.copy(j.b.quaternion).invert()), new THREE.Vector3())), ho = H.seen.clone().sub(hips.position), n0 = J.map(j => j.b.quaternion.clone()), h0 = hips.position.clone();
      const h = Math.max(dt, 1e-3); mixer.update(dt);
      J.forEach((j, i) => {
        j.x.copy(offs[i]); const old = rotVec(q1.copy(j.seen).multiply(j.was.clone().invert()), v1).divideScalar(lastDt), now = rotVec(q1.copy(j.b.quaternion).multiply(n0[i].invert()), v2).divideScalar(h);
        j.v.copy(old).sub(now).clampLength(0, 14);
      });
      H.x.copy(ho); H.v.copy(H.seen).sub(H.was).divideScalar(lastDt).sub(v1.copy(hips.position).sub(h0).divideScalar(h)).clampLength(0, 3); blend = 0;
    } else mixer.update(dt);
    for (const j of J) j.raw.copy(j.b.quaternion); H.raw.copy(hips.position);
    if (blend !== null) {
      blend += dt; for (const j of J) j.b.quaternion.premultiply(fromRotVec(decay(j, blend, settle, v1), q1)); hips.position.add(decay(H, blend, settle, v1));
      if (blend * settle > 12) blend = null;
    }
    if (dt > 0) { for (const j of J) { j.was.copy(j.seen); j.seen.copy(j.b.quaternion); } H.was.copy(H.seen); H.seen.copy(hips.position); lastDt = dt; }
  }
  // Somebody who is turned round at once is still seen to turn: the body catches up within a few pictures, unless it is a jump to another place.
  function turn(dt) {
    const T = turned, yaw = object.rotation.y; if (T.yaw === null || dt <= 0) { T.yaw = yaw; T.at.copy(object.position); return; } let d = yaw - T.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const jump = T.at.distanceToSquared(object.position) > 0.36; T.yaw = yaw; T.at.copy(object.position);
    if (jump || !model.visible) T.x = T.v = 0; else if (Math.abs(d) > 7 * dt) T.x -= d - Math.sign(d) * 7 * dt; const w = 20, a = (T.v + w * T.x) * dt, e = Math.exp(-w * dt); T.v = (T.v - w * a) * e; T.x = (T.x + a) * e; if (Math.abs(T.x) < 1e-3 && Math.abs(T.v) < 1e-2) T.x = T.v = 0; model.rotation.y = T.x;
  }

  // ---------- cloth, hair and trail
  const scarf = cape ? { stiff: 1.6, bend: 12, drag: 5, wind: 3.2, gravity: 9, back: 0.03 } : { stiff: 1.2, bend: 9, drag: 5.5, wind: 9, gravity: 5.5 }, sash = { stiff: 5, bend: 9, drag: 4.5, wind: 0.8, gravity: 9 };
  const cloths = [new Cloth(model, [1, 2, 3, 4, 5].map(i => 'ScarfL' + i), scarf), new Cloth(model, [1, 2, 3, 4, 5].map(i => 'ScarfR' + i), scarf),
    new Cloth(model, [1, 2, 3].map(i => 'SashL' + i), sash), new Cloth(model, [1, 2, 3].map(i => 'SashR' + i), sash)];
  const caps = [['Hips', 'Chest', 0.150], ['Chest', 'Neck', 0.150], ['LeftUpperLeg', 'LeftLowerLeg', 0.112], ['RightUpperLeg', 'RightLowerLeg', 0.112], ['LeftLowerLeg', 'LeftFoot', 0.08], ['RightLowerLeg', 'RightFoot', 0.08]]
    .map(([a, b, r]) => ({ A: model.getObjectByName(a), B: model.getObjectByName(b), r, a: new THREE.Vector3(), b: new THREE.Vector3() }));
  const head = model.getObjectByName('Head'), headPos = new THREE.Vector3(), lag = new THREE.Vector3(), lagV = new THREE.Vector3(), bindQ = head.getWorldQuaternion(new THREE.Quaternion()), forward = new THREE.Vector3(), rootPos = new THREE.Vector3(), rootQ = new THREE.Quaternion();
  let outfit = null; const drape = new Drape(model), visage = new Visage();
  const trail = new Trail(color); trail.mesh.matrixWorldAutoUpdate = false; object.add(trail.mesh);
  const LIMB = { LeftHand: ['LeftLowerArm', 'LeftFingers1'], RightHand: ['RightLowerArm', 'RightFingers1'], LeftFoot: ['LeftLowerLeg', 'LeftToes'], RightFoot: ['RightLowerLeg', 'RightToes'] };
  const limbs = Object.fromEntries(Object.entries(LIMB).map(([k, v]) => [k, v.map(n => model.getObjectByName(n))])), pi = new THREE.Vector3(), po = new THREE.Vector3();
  let bank = 0;
  function secondary(dt) {
    object.updateWorldMatrix(true, true);
    forward.set(0, 0, 1).applyQuaternion(model.getWorldQuaternion(q1)); forward.y = 0; forward.normalize();
    for (const c of caps) { c.A.getWorldPosition(c.a); c.B.getWorldPosition(c.b); }
    head.getWorldPosition(headPos);
    if (cloths[0].fresh || headPos.distanceTo(lag) > 1.5) { lag.copy(headPos); lagV.set(0, 0, 0); cloths.forEach(c => { c.fresh = true; }); }
    bank = Math.min(bank + dt, 0.05); const h = 1 / 120, n = Math.floor(bank / h); bank -= n * h;
    const flow = current === 'Run' ? 2.4 : current === 'Fly' ? 2.8 : 1;
    // the two halves of a cape are one sheet: they may gather, but never cross or tear apart
    const sheet = (h, k) => { if (k !== 1 || !gfx.level || !(cape || cloths[0].drape && cloths[1].drape)) return; const [L, Q] = cloths, wide = 0.13 * object.scale.x; for (let i = 1; i < L.p.length; i++) { v2.copy(Q.p[i]).sub(L.p[i]); const d = v2.length() || 1e-4, want = Math.min(wide * (1.15 + 0.22 * i), Math.max(wide * (0.55 + 0.10 * i), d)); if (want !== d) { v2.multiplyScalar((d - want) / d * 0.5 * Math.min(1, h * 60)); L.p[i].add(v2); Q.p[i].sub(v2); } } };
    cloths.forEach((c, k) => {
      const drape = c.drape || (cape && k < 2), parent = c.bones[0].parent; parent.getWorldQuaternion(rootQ); c.bones[0].getWorldPosition(rootPos); const loose = k < 2 || c.drape; c.wind = (loose ? (drape ? 3.4 : 11) : 0.9) * flow * (1 + power * (drape ? 1.6 : 0.6)); c.gravity = loose ? (drape ? 9 - 4 * power : 5.5 - 3.5 * power) : 9;
      for (let i = 0; i < Math.max(n, c.fresh ? 1 : 0); i++) c.step(h, time + i * h + k * 1.7, rootPos, rootQ, forward, caps);
      if (n) sheet(n * h, k); c.apply(rootPos, rootQ);
    });
    for (let i = 0; i < n; i++) { v1.copy(headPos).sub(lag).multiplyScalar(420).addScaledVector(lagV, -19); lagV.addScaledVector(v1, h); lag.addScaledVector(lagV, h); }
    // world offset back into the hair's own space
    v1.copy(lag).sub(headPos).clampLength(0, 0.11); head.getWorldQuaternion(q1); sway.value.copy(v1.applyQuaternion(q1.invert()).applyQuaternion(bindQ)).multiplyScalar(0.9);
    if (outfit) drape.update(dt, power, flow, forward, caps);
    const m = info[current], t = actions[current].time, on = !!m.trail && t >= m.trail[0] && t <= m.trail[1];
    if (m.edge && api.arms) api.arms.edge(m.edge, pi, po);
    const limb = m.parts ? (m.parts.find(p => t <= p[1] + 0.012) || m.parts.at(-1))[2] : m.limb; if (limb) { limbs[limb][0].getWorldPosition(pi); limbs[limb][1].getWorldPosition(po); pi.lerp(po, limb.endsWith('Hand') ? 0.55 : 0.30); if (limb !== swinging) { if (trail.pts[0]) trail.pts[0].live = false; swinging = limb; } }
    trail.mesh.material.uniforms.gain.value = 0.75 + 0.25 * power; trail.update(dt, on && !m.edge, pi, po); api.arms?.update(dt, m, t);
  }

  let swinging = null; let current = null, starts = 0, time = 0, power = 0, target = 0, travelled = 0, slid = 0, queued = 0, hitDone = 0;
  const rootAt = (r, t) => { if (!r) return 0; const x = Math.min(t * 60, r.length - 1), i = Math.floor(x); return r[i] + ((r[i + 1] ?? r[i]) - r[i]) * (x - i); };
  const nextInChain = () => { const go = api.route?.(); if (go && actions[go]) return go; const i = CHAIN.indexOf(current); return i < 0 || i === CHAIN.length - 1 ? CHAIN[0] : CHAIN[i + 1]; };
  const api = { headBind: fx.bones.Head, limbs: null,
    object, model, rig, drape, visage, mixer, actions, animations, moves: info, clips: Object.keys(actions).filter(k => !info[k].phase), giant: 1, size(k) { grown = (form?.grow || 1) * k; object.scale.setScalar(size * tall * grown * build.tall); }, reach: 14, color: glow, aura: fx, rest: 'Idle', travel: true, onHit: null, onStage: null, speed: 1, route: null, flex,   // onStage(stage, form): gather, strain, burst, finish, done, down
   
    // counts every start of a move, so that the same move twice in a row can be told apart
    get starts() { return starts; }, get current() { return current; }, get powered() { return !!form; }, get form() { return form; }, get transforming() { return !!seq; }, forms: FORMS, get time() { return actions[current].time; },
    play(name) {
      if (!actions[name]) return;
      if (seq) land(); if (name === current && info[name].loop) return;
      queued = 0; start(name);
    },
    // One tap, one strike. Tapping early is remembered and lands as soon as the current strike has connected.
    attack() { if (seq) land(); if (info[current].cancel === undefined) start(CHAIN[0]); else queued = Math.min(queued + 1, 2); },
    // The signature attack of the current form. Its `hit` moment is reported through onHit like any strike.
    special(sig) { if (seq) land(); queued = 0; start(sig && info['Sig' + sig] ? 'Sig' + sig : form ? 'Sig' + (form.sig || form.element) : 'Blast'); return current; },
    // the origin moved: cloth, hair and trail come along without noticing
    shift(v) { drape.shift(v); for (const c of cloths) { for (const p of c.p) p.add(v); for (const p of c.o) p.add(v); } lag.add(v); for (const p of trail.pts) { p.i.add(v); p.o.add(v); } },
    get free() { const m = info[current]; return !seq && !m.hold && (!!m.loop || (m.cancel !== undefined && actions[current].time >= m.cancel)); },
    get length() { return actions[current].getClip().duration; },
    show(on) { model.visible = fx.root.visible = trail.mesh.visible = on; if (fx.idol) fx.idol.g.visible = on; api.arms?.show(on); },
    bone(name, out) { return model.getObjectByName(name).getWorldPosition(out); },
    // Weapons (ninja-arms.js): `clips` replace moves of the same name until arm(null). `joints` are the bones that hold the weapon.
    arm(clips) {
      if (seq) land(); const name = current; for (const k in actions) actions[k].stop();
      for (const k in bare) { if (bare[k]) { actions[k] = bare[k].action; info[k] = bare[k].info; } else { delete actions[k]; delete info[k]; } delete bare[k]; }
      for (const k in clips) { bare[k] = actions[k] ? { action: actions[k], info: info[k] } : null; const act = actions[k] = mixer.clipAction(clips[k].clip); info[k] = clips[k].info; if (info[k].loop) act.setLoop(THREE.LoopRepeat); else { act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; } }
      queued = 0; start(actions[name] && info[name].loop ? name : 'Idle');
    },
    // how much a fight has done to the clothes, 0 to 1 each; now = true shows it at once, otherwise it fades in or mends
    batter(torn, dusty, now = false) { hurt.torn = torn; hurt.dusty = dusty; if (now) { battle.torn.value = torn; battle.dusty.value = dusty; } }, get battered() { return [battle.torn.value, battle.dusty.value]; },
    // an extra move, such as a victory pose
    learn(name, clip, moveInfo) { const act = mixer.clipAction(clip); if (name in bare) bare[name] = { action: act, info: moveInfo }; else { actions[name] = act; info[name] = moveInfo; } act.setLoop(moveInfo.again ? THREE.LoopRepeat : THREE.LoopOnce); act.clampWhenFinished = true; },
    joint(node) { J.push({ b: node, raw: node.quaternion.clone(), seen: node.quaternion.clone(), was: node.quaternion.clone(), x: new THREE.Vector3(), v: new THREE.Vector3() }); },
    get bareMoves() { return { ...info, ...Object.fromEntries(Object.entries(bare).filter(([, v]) => v).map(([k, v]) => [k, v.info])) }; },
    combo() { if (seq) land(); if (CHAIN.includes(current)) queued = CHAIN.length - 1 - CHAIN.indexOf(current); else { start(CHAIN[0]); queued = CHAIN.length - 1; } },
// Plays the form's own transformation, then holds the form until powerDown() or the next transform().
    // Pass instant = true to appear in the form with no animation.
    transform(level, { instant = false } = {}) {
      const f = formWith(level, api.soul, api.dna); queued = 0; if (f.sig) teachForm(api, f); fx.load(f); fromHair = hair.morphTargetInfluences.slice(); flicker = 0; seq = { form: f, i: 0 };
      if (instant) { land(); if (info[current].phase) start(api.rest); return f; }
      power = Math.min(power, 0.35); target = 0.2; api.rest = 'Idle'; fx.stage(0); start(f.phases[0]); if (api.onStage) api.onStage('gather', f); return f;
    },
    powerDown() { seq = null; form = null; target = 0; shaped = 0; fromHair = hair.morphTargetInfluences.slice(); tint(baseGlow); fx.stage(-1); if (info[current].phase) start(api.rest); if (api.onStage) api.onStage('down', null); },
    // What a race and body evolution leave on the ninja outside any form: { gear, colors, hair: [root, tips], k, shape, eye, glow, aura, marks: { kind, k } }. null takes it all off
    worn: { paint: palette, src: null, look: '' },      // what was put on last, in a form that fits through a wire: show.js tells other phones
    get into() { return seq?.form.level || 0; },       // the form it is changing into right now
    dna: null,       // its final form, see final.js
    layer: null,
    emote: null,     // props and light of an emote, see emotes.js
    soul: null,      // what the eaten souls have made of this ninja's blood, see strain.js: every form is then of that blood
    build,           // and what they made of the body, see physique.js
    evolve(look) { api.worn.look = look?.src || ''; api.soul = look?.soul || null; api.dna = look?.dna || null; build.to(look?.frame || (api.soul ? frameOf(api.soul) : null), !!look?.now || !model.visible); evo = { k: 0, eye: 0, aura: 0, shape: {}, marks: null, ...look }; if (evo.hair) { paint.evoA.value.set(evo.hair[0]); paint.evoB.value.set(evo.hair[1]); } evoGlow.set(evo.glow || '#ffffff'); if (quiet) { quiet.removeFromParent(); quiet.geometry.dispose(); quiet.material.dispose(); quiet = null; } if (evo.aura) { quiet = calmAura([evo.glow, evo.tip || '#ffffff'], evo.aura); object.add(quiet); } traits.set(evo.gear, evo.colors); if (!form) { fromHair = hair.morphTargetInfluences.slice(); shaped = 0; } }, traits,
    setPowered(on) { if (on) api.transform(1); else api.powerDown(); },
    update(dt) {
      dt = Math.min(dt, 0.1); time += dt; const step = dt * api.speed * (seq ? seq.form.pace : 1); let m = info[current];
      if (seq && actions[current].time >= (seq.i === 3 ? actions[current].getClip().duration - 1e-3 : m.cancel)) {
        if (seq.i === 3) { seq = null; start(api.rest); if (api.onStage) api.onStage('done', form); }
        else { seq.i++; if (seq.i === 2) wear(); fx.stage(seq.i); if (seq.i === 1) target = 0.6; if (api.onStage) api.onStage(['', 'strain', 'burst', 'finish'][seq.i], seq.form); start(seq.form.phases[seq.i]); }
        m = info[current];
      } else if (queued && m.cancel !== undefined && actions[current].time >= m.cancel) { queued--; start(CHAIN.includes(current) || current.startsWith('W_') ? nextInChain() : CHAIN[0]); m = info[current]; }
      else if (!m.loop && !m.hold && actions[current].time >= actions[current].getClip().duration - 1e-3) { start(api.rest); m = info[current]; }
      pose(step); turn(dt);
      const at = rootAt(m.root, actions[current].time), sx = rootAt(m.side, actions[current].time);
      if (api.travel && m.root) object.translateZ((at - travelled) * object.scale.z);
      if (api.travel && m.side) object.translateX((sx - slid) * object.scale.x);
      travelled = at; slid = sx; object.updateWorldMatrix(true, true); if (build.step(dt)) object.scale.setScalar(size * tall * grown * build.tall); build.shape(!!m.loop && !/^(Fly|KnockOut)/.test(current), current === 'Run'); flex.apply(dt, !!m.loop || m.cancel !== undefined && !m.phase && !/^(Knock|Launch|Juggle|GetUp|Slip|Hop|Backflip)/.test(current)); if (gfx.level) api.limbs?.apply(dt); secondary(dt);
      for (const H = m.hits || (m.hit === undefined ? [] : [m.hit]), was = current; was === current && hitDone < H.length && actions[current].time >= H[hitDone];) { hitDone++; api.beat = hitDone; api.beats = H.length; if (api.onHit) api.onHit({ move: current, position: (m.limb || m.edge ? po : object.getWorldPosition(v2)).clone() }); }
      for (const k of ['torn', 'dusty']) battle[k].value += (hurt[k] - battle[k].value) * (1 - Math.exp(-dt * (hurt[k] > battle[k].value ? 9 : 1.6)));
      power += (target - power) * (1 - Math.exp(-dt * 5));
      const flick = power * (0.94 + 0.06 * Math.sin(time * 23));
      // body colours, hair shape and light follow the form
      worn += ((form ? 1 : 0) - worn) * (1 - Math.exp(-dt * (form ? 14 : 3))); paint.mixIn.value = palette || outfit ? 1 : worn; if (palette || outfit) blendPalette(); wornBy.value = worn; glowC.value.copy(glow);
      const D = hair.morphTargetDictionary, M = hair.morphTargetInfluences; shaped = Math.min(1, shaped + dt * 3.2);
      if (seq && seq.i < 2) flicker += dt; const tease = seq && seq.i < 2 ? (seq.i ? 0.32 : 0.08) * (0.5 + 0.5 * Math.sin(flicker * 13)) : 0, e = 1 - Math.exp(-6 * shaped) * Math.cos(9 * shaped);
      for (const k in D) { const i = D[k], to = form ? form.hairShape[k] || 0 : evo.shape[k] || 0, next = seq && seq.i < 2 ? seq.form.hairShape[k] || 0 : to; M[i] = (fromHair[i] + (to - fromHair[i]) * e) * (1 - tease) + next * tease + (to ? 0.03 * Math.sin(time * 9 + i) * power : 0); }
      evoEye.value = evo.eye; if (quiet) { const u = quiet.material.uniforms; u.time.value = time * 0.7; u.power.value += ((form || seq ? 0 : 1) - u.power.value) * (1 - Math.exp(-dt * 3)); quiet.visible = model.visible && u.power.value > 0.02; } paint.evoK.value = evo.k * (1 - worn) * (hair ? 1 : 0); traits.ctx.flow = fx.flow = current === 'Fly' ? 1 : current === 'Run' || current === 'Dash' ? 0.55 : 0; traits.update(dt, !form?.race && !(seq && seq.form.race && seq.i > 1)); regal.update(dt, true);
      const mk = form ? form.gear?.marks : seq?.form.gear?.marks && seq.i === 1 ? { ...seq.form.gear.marks, k: seq.form.gear.marks.k * 0.8 } : evo.marks; if (mk) { paint.markKind.value = mk.kind; paint.markC.value.set(mk.c || (form || (seq && seq.i === 1 && seq.form))?.glow?.[0] || evo.glow || '#ffffff'); } paint.markT.value = time; paint.markK.value += ((mk ? mk.k : 0) - paint.markK.value) * (1 - Math.exp(-dt * (seq ? 5 : 2.2)));
      const big = (form?.grow || 1) * api.giant; if (grown !== big) { grown += (big - grown) * (1 - Math.exp(-dt * 5)); if (Math.abs(grown - big) < 1e-3) grown = big; object.scale.setScalar(size * tall * grown * build.tall); }      // a final form stands taller
      const tn = form ? form.gear?.skin : evo.gear?.skin; if (tn) paint.tintC.value.set(tn.c); paint.tintK.value += ((tn ? tn.k : 0) - paint.tintK.value) * (1 - Math.exp(-dt * 4));
      const own = paint.evoK.value; hair.material.emissive.copy(paint.ends.value).lerp(evoB, own * (1 - worn)); hair.material.emissiveIntensity = Math.max(0, flick * 0.30 * (palette || outfit ? worn : 1)) + own * 0.22;
      if (suit && !outfit) suit.material.emissive.copy(baseEye).lerp(glow, worn * 0.8);
      light.intensity = flick * 6; paint.auraC.value.copy(glow).multiplyScalar(Math.min(1, Math.max(0, flick)) * 0.8); if (Math.abs(power) < 0.01 && !form && !seq) { if (fx.form && fx.level.aura < 0.02) { fx.clear(); fx.form = null; } } fx.update(dt, seq ? seq.form.pace : 1);
      if (outfit) visage.update(dt, current, actions[current].time, info[current], seq ? seq.i : -1);
      api.emote?.step(dt);
      api.layer?.step(dt);      // blood, scars and worse, see horror-body.js
      const t = current === 'Blast' ? actions.Blast.time : -1, on = t > 0.25 && t < 1.66;
      ball.visible = on; beam.visible = t > 0.88 && t < 1.62;
      if (on) {
        object.updateWorldMatrix(true, true);
        hands[0].getWorldPosition(a); hands[1].getWorldPosition(b); a.add(b).multiplyScalar(0.5); object.worldToLocal(a);
        const shot = THREE.MathUtils.smoothstep(t, 0.78, 0.9); a.z += 0.14 * shot;
        const grow = THREE.MathUtils.smoothstep(t, 0.25, 0.75) * (1 - THREE.MathUtils.smoothstep(t, 1.5, 1.66));
        ball.position.copy(a); ball.scale.setScalar((0.065 + 0.075 * shot + 0.006 * Math.sin(time * 40)) * grow * (1 + power * 0.35) + 1e-4);
        const w = (0.13 + 0.012 * Math.sin(time * 47)) * (1 - THREE.MathUtils.smoothstep(t, 1.45, 1.62)) * (1 + power * 0.5) + 1e-4;
        beam.position.copy(a); beam.scale.set(w, w, 0.1 + api.reach * THREE.MathUtils.smoothstep(t, 0.88, 1.08));
      }
    },
  };
  const wornBy = { value: 0 }, glowC = { value: new THREE.Color() }, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const COLS = ['cloth0', 'cloth1', 'cloth2', 'root', 'ends'], ownCols = (palette ? [...palette.cloth, ...palette.hair] : ['#000', '#000', '#000', '#000', '#000']).map(c => new THREE.Color(c)), wornCols = ownCols.map(c => c.clone());
  let form = null, seq = null, worn = 0, shaped = 1, flicker = 0, fromHair = hair.morphTargetInfluences.slice();
  function blendPalette() { COLS.forEach((k, i) => { if (outfit && i < 3) paint[k].value.copy(wornCols[i]); else paint[k].value.lerpColors(ownCols[i], wornCols[i], worn); }); }
  // Clothes from the character creator replace the built-in body and hair. Two extra cloth chains carry a cape when the outfit has one.
  let capeBones = null, capeCloth = [];
  function growCape(rest) {
    const all = []; for (const side of ['CapeL', 'CapeR']) { let parent = model.getObjectByName('Chest'), pw = bindWorld.Chest; const P = rest[side].map(([x, y, z]) => new THREE.Vector3(x, z, -y).applyMatrix4(modelBind));
      for (let i = 0; i < 5; i++) { const b = new THREE.Bone(), w = new THREE.Matrix4().compose(P[i], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), P[i + 1].clone().sub(P[i]).normalize()), new THREE.Vector3(1, 1, 1)); b.name = side + (i + 1); pw.clone().invert().multiply(w).decompose(b.position, b.quaternion, b.scale); bindWorld[b.name] = w; parent.add(b); parent = b; pw = w; all.push(b); } }
    capeBones = all; capeCloth = ['CapeL', 'CapeR'].map(s => { const c = new Cloth(model, [1, 2, 3, 4, 5].map(i => s + i), { stiff: 1.6, bend: 12, drag: 5, wind: 3.2, gravity: 9, back: 0.02 }); c.drape = true; return c; });
  }
  let bones53 = null, dressed = null, tall = 1, grown = 1;
  // New everyday colours for a fighter loaded with a palette: { cloth: [3 colours], hair: [root, tips], glow }.
  api.repaint = p => { api.worn.paint = p; [...p.cloth, ...p.hair].forEach((c, i) => ownCols[i].set(c)); baseGlow.set(p.glow); baseEye.set(p.eye || p.glow); if (!form) { tint(baseGlow); if (suit && !outfit) suit.material.emissive.copy(baseEye); } };
  api.dress = look => {
    api.topped = !!look?.topped; if (api.crownBox) api.crownBox.visible = !api.topped;      // one crown at a time
    api.worn.src = look?.src || null; tall = look ? look.height : 1;
    const living = JSON.stringify(look?.regal || null); if (living !== regalNow) { regalNow = living; regal.set(null); if (look?.regal) regalia(look.regal, (...a) => regal.attach(...a)); }      // the living piece of an exclusive outfit
    if (dressed) { for (const m of dressed) { m.parent.remove(m); if (m.geometry) m.geometry.dispose(); m.material.dispose(); } dressed = null; }
    for (const m of [...skins, ...lines]) m.visible = !look; outfit = look; drape.fresh = true; cloths.length = 4; object.scale.setScalar(size * tall * grown * build.tall); model.position.y = look ? look.lift : 0;
    queueMicrotask(() => { if (fx.shells.length) fx.reskin(); });
    if (!look) { battle.skinC.value.set(palette ? '#aaa59a' : '#e2a070'); hair = skins.find(m => m.name.includes('Hair')); suit = skins.find(m => m !== hair); if (form) COLS.forEach((k, i) => paint[k].value.copy(wornCols[i])); return; }
    visage.masked = !!look.masked; battle.skinC.value.set(look.skin || '#e2a070'); if (!capeBones) growCape(look.capes || CAPE_REST); if (look.capes) { cloths.push(...capeCloth); capeCloth.forEach(c => { c.fresh = true; }); }
    if (!bones53) { const b = look.bones.map(n => model.getObjectByName(n)); bones53 = new THREE.Skeleton(b, look.bones.map(n => bindWorld[n].clone().invert().multiply(modelBind))); build.dress(bones53); }
    const S = new THREE.SkinnedMesh(look.suit, suitMaterial(ramp, { cloth0: paint.cloth0, cloth1: paint.cloth1, cloth2: paint.cloth2, wornBy, glowC, evoC, evoEye, markK: paint.markK, markT: paint.markT, markKind: paint.markKind, markC: paint.markC, tintK: paint.tintK, tintC: paint.tintC, auraC: paint.auraC, ...battle, ...drape.u, ...visage.u })), hm = new THREE.MeshToonMaterial({ name: 'Hair', color: '#ffffff', gradientMap: ramp, map: white }), H = new THREE.SkinnedMesh(look.hair, hm);
    hm.onBeforeCompile = sh => { swayHair(sh, sway); recolourHair(sh, paint); };
    look.hairColors.forEach((c, i) => ownCols[3 + i].set(c)); const I = new THREE.Matrix4(); dressed = [];
    for (const m of [S, H]) { m.onBeforeRender = (r, s, cam) => MOVERS.see(api, cam, r); m.bind(bones53, I); m.boundingSphere = ROOM; m.castShadow = true; model.add(m); dressed.push(m); }
    const was = hair.morphTargetInfluences.slice(); hair = H; suit = S; H.updateMorphTargets(); was.forEach((v, i) => { H.morphTargetInfluences[i] = v; });
    dressed.push(outline(S, 0.0030, '#0d0b1f', null, true, drape.u, visage.u), outline(H, 0.0045, '#0d0b1f', sway));
  };
  // Put the new form on: colours, hair and gear all change at the moment of the burst.
  function wear() {
    form = seq.form; target = 1; power = 1.15; shaped = 0; fromHair = hair.morphTargetInfluences.slice();
    COLS.forEach((k, i) => wornCols[i].set([...form.cloth, ...form.hair][i])); if (!palette && !outfit) COLS.forEach((k, i) => paint[k].value.copy(wornCols[i]));
    tint(new THREE.Color(form.glow[0]));
  }
  function tint(c) {
    glow.copy(c); light.color.copy(glow); for (const m of [...ball.children.slice(1), ...beam.children.slice(1)]) m.material.color.copy(glow); trail.mesh.material.uniforms.color.value.copy(glow);
  }
  function land() { if (!seq) return; if (seq.i < 2) wear(); fx.stage(3); seq = null; if (api.onStage) api.onStage('done', form); }        // cut a transformation short
  function start(name) {
    const first = current === null, was = !first && GAIT.test(current) && GAIT.test(name) ? actions[current].time / actions[current].getClip().duration : 0; for (const k in actions) if (k !== name) actions[k].stop();
    actions[name].reset().setEffectiveWeight(1).play(); actions[name].time = was * actions[name].getClip().duration; current = name; if (info[name].ends) queued = 0; starts++; travelled = was ? rootAt(info[name].root, actions[name].time) : 0; slid = 0; hitDone = 0;
    settle = info[name].phase ? (info[name].phase === 'Burst' ? 20 : 12) : info[name].loop ? 10 : /^(Hurt|Stagger|Knock|Launch|Juggle|Guard)/.test(name) ? 26 : 19;                       // ease into stances, react fast to attacks
    if (!first) blend = 'start';
  }
  api.limbs = new Limbs(api);
  start('Idle'); api.update(0);
  return api;
}
