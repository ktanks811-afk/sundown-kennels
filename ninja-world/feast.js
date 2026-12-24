// Eating the soul of a beaten ninja: it is torn out of the body, drawn in, winds itself into the winner's DNA, and a hybrid of the two breaks out.
// Or it does not: a soul that is too strong tears the DNA apart, bursts out of the chest as a giant, throws the winner down and leaves.
//   const feast = makeFeast({ fight, winner, stage, soul, calm, sound, motion, say, onTake, trial, held, onFail })   winner: the fighter who eats; onTake() is called when the two become one
//   onMutate(ninja, at)      called at the moment the old body bursts and the new one stands there, for whatever else changes with it
//   trial: the two bloodlines struggle first, and held says how that ends. When it is false onFail() is called instead of onTake()
//   fight.feast = feast        Fight.update() then only calls feast.step(dt), and any press calls feast.skip()
//   feast.view(camAt, look)    where the camera is; feast.over is true at the end; feast.end() clears everything away
import * as THREE from 'three';
import { clone as copyRig } from 'three/addons/utils/SkeletonUtils.js';
import { awakened, raceOf } from './races.js';
import { formWith, hybridName, tones, elementAt } from './soul.js';
import { teachRace } from './race-moves.js';
import { whip, seal, erupt } from './race-arts.js';
import { Poser, REST } from './ninja-poses.js';
import { Skin, shade } from './ninja-techfx.js';
import { bodyOf, husk } from './horror-body.js';
import { raceSign, slamName } from './name-slam.js';
import { frameOf } from './strain.js';
import { rareBy } from './rare.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, ease = t => 1 - (1 - clamp(t)) ** 3, span = (t, a, b) => clamp((t - a) / (b - a));
// when each part begins, in seconds
const RISE = 0.9, PULL = 2.15, GULP = 3.3, BURST = 5.15, END = 7.5, STRUGGLE = 1.15, FALL = 3.7, CRACK = 1.75, NAME = 0.62;
// what the body tries to be while it is still looking for its new shape
const TWIST = [{ tall: 0.02, broad: -0.10, thick: -0.22, arm: 0.30, hunch: 0.30, heavy: 0 }, { tall: 0.07, broad: 0.55, thick: 0.40, arm: 0.05, hunch: 0.10, heavy: 0.4 }, { tall: -0.05, broad: -0.10, thick: -0.25, arm: 0.42, hunch: 0.42, heavy: 0 }];
// how much of the DNA belongs to the soul during a struggle: it surges, is pushed back, surges again. Up to the last moment both endings look the same
const FIGHT = [[0, 0], [0.2, 0], [0.4, 0.68], [0.52, 0.26], [0.67, 0.86], [0.8, 0.4]], swing = (u, held) => { const L = [...FIGHT, [0.95, held ? 1 : 0.97], [1, held ? 1 : 0.97]]; for (let i = 1; i < L.length; i++) if (u <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * smooth(span(u, L[i - 1][0], L[i][0])); return L.at(-1)[1]; };

// ---------- the winner: one hand calls the soul out of the ground, then the whole body breathes it in
let devour = null;
const teach = n => {
  if (n.moves.Devour) return; devour ||= (() => {
    const W = { ...REST, yaw: 0, twist: 0, look: 0, fl: [0.30, 0.10, 24, 0, 0], fr: [-0.30, -0.06, -24, 0, 0] }, k = (t, ...p) => Object.assign({ ...W }, ...p, { t });
    const call = { hip: [0, -0.12, 0], lean: 18, nod: 12, r: [-0.16, 0.92, 0.66], l: [0.46, 0.92, -0.06], w: [0, -0.2, 1] }, lift = { hip: [0, -0.02, 0], lean: -4, nod: -8, r: [-0.24, 1.66, 0.52], l: [0.46, 0.96, -0.06], w: [0, 0.9, 0.4] };
    const open = { hip: [0, -0.16, 0.05], lean: 12, nod: -26, r: [-0.68, 1.30, -0.10], l: [0.68, 1.30, -0.10], w: [-0.8, 0.4, 0] }, gulp = { hip: [0, 0.02, 0], lean: -16, nod: -44, r: [-0.22, 1.36, 0.24], l: [0.22, 1.32, 0.24], w: [0, 0.9, 0.3] };
    const pull = Array.from({ length: 8 }, (_, i) => { const s = i % 2 ? 1 : -1; return k(1.36 + i * 0.125, open, { hip: [0.008 * s, -0.16 - 0.012 * i, 0.05], lean: 12 + 1.5 * s + i, r: [-0.68, 1.30 + 0.02 * s, -0.10 - 0.012 * i], l: [0.68, 1.30 - 0.02 * s, -0.10 - 0.012 * i] }); });
    return new Poser(n).clip('Devour', [k(0), k(0.28, call), k(0.42, call, { hip: [0, -0.16, 0] }), k(1.0, lift), k(1.14, lift, { r: [-0.22, 1.72, 0.48] }), ...pull, k(2.42, gulp), { ...k(2.62, gulp, { hip: [0, -0.04, 0] }), hold: true }], 2.62, 30);
  })();
  n.learn('Devour', devour, { hold: true });
};

// ---------- the soul: the beaten ninja again, made of light. It can be drawn out into a stream that ends in a mouth
export const soulSkin = (a, b) => {
  const u = { t: { value: 0 }, k: { value: 0 }, s: { value: 0 }, foot: { value: 0 }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, mouth: { value: V() } }, m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }); m.userData = {}; m.customProgramCacheKey = () => 'eaten-soul';
  m.onBeforeCompile = q => { Object.assign(q.uniforms, u);
    q.vertexShader = 'uniform float t,s,foot;uniform vec3 mouth;varying vec3 P,vE,vN;varying float vK;\n' + q.vertexShader.replace('#include <project_vertex>', `vec3 on=normal;
#ifdef USE_SKINNING
mat4 sm=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;on=vec4(sm*vec4(on,0.)).xyz;
#endif
vN=normalize(normalMatrix*on);vec4 w=modelMatrix*vec4(transformed,1.);float h=clamp((w.y-foot)/1.8,0.,1.),g=clamp(s*2.1-(1.-h)*1.05,0.,1.);g=g*g*(3.-2.*g);vK=g;
w.x+=.035*sin(w.y*9.+t*7.)*(1.-g);vec3 d=mouth-w.xyz;w.xyz=mix(w.xyz,mouth,g);vec3 side=normalize(vec3(-d.z,0.,d.x)+1e-4);float turn=g*9.+t*8.;w.xyz+=(side*cos(turn)+vec3(0.,1.,0.)*sin(turn))*sin(g*3.1416)*.20;
P=transformed;vec4 mvPosition=viewMatrix*w;vE=mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;`);
    q.fragmentShader = 'uniform float t,k;uniform vec3 a,b;varying vec3 P,vE,vN;varying float vK;\n' + q.fragmentShader.replace('#include <opaque_fragment>', `float rim=pow(1.-abs(dot(normalize(vN),normalize(vE))),2.),wave=.5+.5*sin(P.y*16.-t*9.+2.*sin(P.x*11.+t*3.));
outgoingLight=mix(mix(a,b,.35*wave),vec3(1.),.35*rim*rim);diffuseColor.a=k*mix(.10+.75*rim+.10*wave,.35,vK);
#include <opaque_fragment>`); };
  return { m, u };
};
export function makeSoul(n, colors) {
  teachRace(n, 'yureth'); const root = new THREE.Group(), model = copyRig(n.model), mixer = new THREE.AnimationMixer(model), { m, u } = soulSkin(...colors); model.visible = true; root.add(model); root.position.copy(n.object.position); root.quaternion.copy(n.object.quaternion); root.scale.copy(n.object.scale);
  model.traverse(o => { if (o.isMesh) { if (o.isSkinnedMesh && o.visible && !o.userData.layer && o.material.side !== THREE.BackSide) { o.material = m; o.frustumCulled = false; o.renderOrder = 6; o.castShadow = false; } else o.visible = false; } else if (o.isLight) o.visible = false; });
  // a scarf hangs by its own weight in the game, which a copy cannot do
  model.traverse(o => { if (o.isBone && /^Scarf/.test(o.name)) o.scale.setScalar(0.01); });
  const lying = mixer.clipAction(n.actions.KnockOut.getClip()), limp = mixer.clipAction(n.actions.Strain_yureth.getClip()); for (const c of [lying, limp]) { c.setLoop(THREE.LoopOnce); c.clampWhenFinished = true; } lying.play(); lying.time = lying.getClip().duration; mixer.update(0);
  // torn loose again: a giant that stands up roaring
  return { root, u, loose(size) { mixer.stopAllAction(); const roar = mixer.clipAction(n.actions.PowerUp.getClip()); roar.setLoop(THREE.LoopOnce); roar.clampWhenFinished = true; roar.reset().play(); roar.time = 0.12; roar.timeScale = 0.75; root.scale.multiplyScalar(size); mixer.update(0); }, rise() { limp.reset().play(); limp.timeScale = 0.62; lying.crossFadeTo(limp, 0.75, false); }, step(dt) { u.t.value += dt; mixer.update(dt); }, drop() { root.removeFromParent(); m.dispose(); } };
}

// ---------- the place: the world goes dark, with the two colours fighting over the sky
const SKY = 'float w=24.,x=u.x*w;float r=fb(vec2(x*1.5+24.,u.y*2.4-t*.9),36.);float half_=step(0.,sin(u.x*6.28318+turn+.35*sin(u.y*9.+t*2.)));vec3 c=mix(a,b,half_);float ray=smoothstep(.55,.72,r+.22*(.6-u.y));vec3 dark=mix(vec3(.035,.02,.075),c*.16,.55);float hot=mix(.16,.85,heat);gl_FragColor=vec4(mix(dark,c,ray*hot),k);';
const FLOOR = 'vec2 q=u*2.-1.;float r=length(q),g=atan(q.y,q.x);float arm=sin(g*2.+r*13.-t*4.);vec3 c=mix(a,b,step(0.,arm));float line=smoothstep(.18,.05,abs(arm))+smoothstep(.02,.0,abs(fract(r*5.-t*.7)-.5)-.02)*.6;vec3 dark=vec3(.03,.018,.06);gl_FragColor=vec4(mix(dark,c,clamp(line,0.,1.)*mix(.25,.8,heat)*smoothstep(1.,.25,r)),k*smoothstep(1.,.86,r));';
export function makePlace(at, [a, b]) {
  const g = new THREE.Group(), more = { a, b, heat: 0, turn: 0 }, sky = new THREE.Mesh(new THREE.SphereGeometry(8, 40, 24), shade(SKY, more, { add: false, side: THREE.BackSide })), floor = new THREE.Mesh(new THREE.CircleGeometry(7.9, 56).rotateX(-Math.PI / 2), shade(FLOOR, more, { add: false }));
  g.position.copy(at).setY(0); floor.position.y = 0.03; sky.renderOrder = -6; floor.renderOrder = -5; for (const m of [sky, floor]) m.frustumCulled = false; g.add(sky, floor);
  return { g, set(t, k, heat, turn) { for (const m of [sky, floor]) { const u = m.material.uniforms; u.t.value = t; u.k.value = k; u.heat.value = heat; u.turn.value = turn; m.visible = k > 0.01; } } };
}

// ---------- the DNA: two strands and their rungs. The second strand is rewritten in the colour of the soul, from the ground up
export function makeHelix([a, b]) {
  const H = 2.35, TURNS = 1.8, N = 110, R = 0.86, RUNGS = 19, g = new THREE.Group(), at = (u, side, out = V()) => { const w = u * TURNS * TAU + side * Math.PI; return out.set(Math.cos(w) * R, u * H, Math.sin(w) * R); };
  class Strand extends THREE.Curve { constructor(s) { super(); this.s = s; } getPoint(u, out = V()) { return at(u, this.s, out); } }
  const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }), white = '#ffffff', per = 8 * 6, tubes = [];
  for (const [s, c, kind] of [[0, a, 'all'], [1, a, 'old'], [1, b, 'new']]) for (const [r, o] of [[0.052, 1], [0.12, 0.28]]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new Strand(s), N, r, 8), flat(c, o)); m.frustumCulled = false; m.renderOrder = o < 1 ? 7 : 5; m.userData.kind = kind; tubes.push(m); g.add(m); }
  const bar = new THREE.CylinderGeometry(0.026, 0.026, 1, 6).translate(0, 0.5, 0), ball = new THREE.SphereGeometry(0.085, 12, 9), p = V(), q = V(), rungs = Array.from({ length: RUNGS }, (_, i) => { const u = (i + 0.5) / RUNGS, h = new THREE.Group(); h.position.set(0, u * H, 0); const parts = [0, 1].map(s => { at(u, s, p).setY(0); const stick = new THREE.Mesh(bar, flat(a)), knob = new THREE.Mesh(ball, flat(white)); stick.quaternion.setFromUnitVectors(V(0, 1, 0), q.copy(p).normalize()); stick.position.copy(q).multiplyScalar(0.42); stick.scale.y = R - 0.42; knob.position.copy(p); h.add(stick, knob); return { stick, knob }; }); g.add(h); return { h, u, parts }; });
  const B = new THREE.Color(b), A = new THREE.Color(a), W = new THREE.Color(white), draw = (m, from, to) => { const f = Math.round(clamp(from) * N), n = Math.max(0, Math.round(clamp(to) * N) - f); m.geometry.setDrawRange(f * per, n * per); m.visible = n > 0; };
  return { g,
    // up: how much of it has grown, turned: how much has been rewritten, tight: 0 wide to 1 inside the body
    set(t, up, turned, tight) { g.visible = up > 0.01; g.rotation.y = t * (2.6 + 3 * turned + 5 * tight); const w = (1 - 0.86 * smooth(tight) - Math.min(0, tight)) * (1 + 0.03 * Math.sin(t * 21)); g.scale.set(w, 1, w); for (const m of tubes) { const k = m.userData.kind; k === 'all' ? draw(m, 0, up) : k === 'old' ? draw(m, turned, up) : draw(m, 0, Math.min(up, turned)); }
      for (const r of rungs) { const on = smooth((up - r.u) * 9), hot = clamp(1 - Math.abs(turned - r.u) * 7); r.h.visible = on > 0.01; r.h.scale.setScalar(Math.max(on, 1e-3)); r.parts.forEach(({ stick, knob }, s) => { stick.material.color.copy(s && turned > r.u ? B : A).lerp(W, hot); knob.scale.setScalar(1 + 1.3 * hot); knob.material.color.copy(s && turned > r.u ? B : A).lerp(W, 0.55 + 0.45 * hot); }); } },
  };
}
export const scrap = o => { o.removeFromParent(); o.traverse(m => { m.geometry?.dispose(); m.material?.dispose?.(); }); };

export function makeFeast({ fight, winner: w, stage, soul, calm, sound, motion, say, onTake, trial = false, held = true, after = false, onFail, onMutate }) {
  const SINK = BURST + (trial ? STRUGGLE : 0), BREAK = SINK + (held ? CRACK : 0), LAST = BREAK + (held ? END - BURST + 0.75 : FALL), out = V(), thrown = V();
  const l = w.foe, n = w.n, fx = fight.fx, race = w.kin?.race || null, own = raceOf(race)?.glow[0] || n.form?.glow[0] || w.colors[0], T = tones(own, soul, true), root = new THREE.Group(), W = w.pos, L = l.pos, dir = V().copy(W).sub(L).setY(0), side = V(), from = V(), mouth = V();
  if (dir.lengthSq() < 0.01) dir.set(0, 0, -1); dir.normalize(); side.set(-dir.z, 0, dir.x);
  let slam = null, twist = -1, t = after ? held ? GULP + 0.3 : BREAK : calm ? RISE + 0.3 : 0, clock = 0, shot = -1, since = 0, stage_ = 0, beat = 0, turn = 0, wave = 0, taken = false, broken = false, done = false; const place = makePlace(L.clone().addScaledVector(dir, 0.8), T), helix = makeHelix(T), skin = new Skin(n);
  root.add(place.g, helix.g); stage.scene.add(root); teach(n); if (race) teachRace(n, race); for (const f of [w, l]) { f.want = null; f.freeze = 0; f.hue = null; f.n.speed = 1; f.n.show(true); f.pos.y = 0; f.n.travel = false; } if (n.form) n.powerDown(); if (l.n.form) l.n.powerDown(); n.rest = 'Idle'; fight.slow = 1; sound?.charge(false);
  let ghost = null; const face = () => { n.object.rotation.y = Math.atan2(-dir.x, -dir.z); }, stand = () => { W.copy(L).addScaledVector(dir, 1.75).setY(0); face(); };
  const head = out => { n.bone('Head', out); return out.addScaledVector(dir, -0.13).setY(out.y + 0.03); };
  const shake = k => { if (!calm) fight.shake(k); };
  // one thing after another. Each runs once, also when the scene is skipped past it
  const CUES = [
    [0, () => { sound?.play('vanish'); fx.vanish(W.clone(), T[0]); n.show(false); }], [0.3, () => { stand(); n.show(true); n.arms?.show(false); n.play('Idle'); fx.vanish(W.clone(), T[0]); fx.ring(W.clone().setY(0.05), T[0], { size: 1.6, life: 0.4 }); sound?.play('appear'); sound?.play('curse'); }],
    [RISE - 0.1, () => { stand(); n.play('Devour'); }],
    [RISE + 0.25, () => { ghost = makeSoul(l.n, [T[1], '#ffffff']); root.add(ghost.root); ghost.u.foot.value = 0.35; ghost.rise(); sound?.special('Spirit', 'cast'); sound?.play('gather', { level: 120 }); const g = L.clone().setY(0.05); fx.ring(g, T[1], { size: 2.4, life: 0.7 }); fx.spray(g.setY(0.3), [T[1], '#ffffff'], { n: 26, speed: 2.4, gravity: -3, life: 1.1, shape: 'dot' }); }],
    [PULL, () => { sound?.play('beam'); sound?.play('roar', { level: 80, depth: w.side ? 0.9 : 0.4 }); motion?.burst(T[1], 0.9); shake(1); for (let i = 0; i < 7; i++) whip(fx, GULP - PULL + 0.1, (v, u, o) => { const s = ease(u * 3) * (1 - v) + smooth((u - 0.55) / 0.42) * v, a = i / 7 * TAU + v * 8 - u * 15, r = Math.sin(Math.PI * v) * (0.18 + 0.05 * (i % 3)) * (1 - s * 0.6); from.copy(L).setY(1.45 - 0.5 * u); o.copy(from).lerp(mouth, s); o.addScaledVector(side, Math.cos(a) * r); o.y += Math.sin(a) * r; }, (v, u) => (0.012 + 0.030 * Math.sin(Math.PI * Math.min(1, v + 0.1))) * smooth((1 - u) * 5), [new THREE.MeshBasicMaterial({ color: T[i % 2], transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })], { n: 30, sides: 5 }); }],
    [GULP, () => { ghost?.drop(); ghost = null; head(mouth); fx.flash(mouth.clone(), '#ffffff', 0.32, 0.25); fx.flash(mouth.clone(), T[1], 0.5, 0.3); fx.spray(mouth.clone(), T, { n: 30, speed: 5, size: 0.04 }); sound?.play('heavy'); sound?.play('eat'); shake(1.6); motion?.burst(T[1], 1); }],
    [GULP + 0.3, () => { n.object.rotation.y = Math.atan2(side.x, side.z); if (race) n.play(`Strain_${race}`); else n.play('Devour'); n.speed = race ? 0.72 * (BURST - GULP - 0.3) / (SINK - GULP - 0.3) : 1; skin.set('glow', 1, T[0], T[1]); sound?.play('gather', { level: 280 }); sound?.special(elementAt(soul.el), 'cast'); if (!calm) { seal(fx, race || soul.race, W.clone().add(V(0, 1.9, 0)).addScaledVector(dir, 1.75), 0.95, [T[0], '#ffffff'], 1.4); seal(fx, soul.race, W.clone().add(V(0, 1.9, 0)).addScaledVector(dir, -1.75), 0.95, [T[1], '#ffffff'], 1.4); } }],
    // the blood is in. The old body does not fit it any more: it swells here, shrinks there, and cracks
    ...held ? [[SINK, () => { teachRace(n, soul.race); stand(); n.object.rotation.y = Math.atan2(side.x, side.z); n.play(`Strain_${soul.race}`); n.speed = 0.7; bodyOf(n).glow(T[1]); skin.set('glow', 0.55, T[1], '#ffffff'); crack(0); }], [SINK + 0.52, () => crack(1)], [SINK + 1.0, () => crack(2)], [SINK + 1.4, () => { fight.slow = 1; sound?.play('slowin'); n.speed = 0.12; }]] : [],
    [BREAK, () => { ghost?.drop(); ghost = null; stand(); n.object.rotation.y = Math.atan2(side.x, side.z); n.show(true); n.speed = 1; if (held) take(); else burst(); }],
    // it hangs over the one who tried, then it is gone, up into the sky
    ...held ? [] : [[BREAK + 0.85, () => { n.speed = 0.01; fx.dust(W.clone(), 1.2); shake(0.8); sound?.play('heavy'); }], [BREAK + 1.75, () => { sound?.play('beam'); sound?.play('vanish'); fx.ring(ghost.root.position.clone().setY(0.06), T[1], { size: 4, life: 0.6 }); shake(1); }], [BREAK + 2.25, () => { ghost?.drop(); ghost = null; }], [LAST - 0.85, () => { n.speed = 1; n.play('GetUp'); }]],
    [LAST, () => { done = true; }],
  ];
  // the soul has been fought for already (soul-mind.js): only what the blood does with it is left
  if (after) { while (CUES[stage_][0] < t) stage_++; stand(); n.show(true); n.arms?.show(false); n.play('Idle'); }
  const crack = i => {
    twist = i; const B = bodyOf(n), at = W.clone().setY(0); B.want.crack = [0.45, 0.75, 1][i]; n.build.to(TWIST[i]); shake(0.8 + 0.5 * i); sound?.play('bone'); sound?.play(i === 2 ? 'roar' : 'heavy', { level: 120, depth: 0.7 }); motion?.burst(T[i % 2], 0.5 + 0.2 * i);
    const p = n.bone(['LeftUpperArm', 'Chest', 'Head'][i], V()); fx.flash(p, T[1], 0.4 + 0.1 * i, 0.16); fx.spray(p, ['#a39a94', T[1]], { n: 14 + 8 * i, speed: 3.6 + i, shape: 'chip', size: 0.05, life: 0.9, gravity: 7 }); fx.ring(at.setY(0.05), T[1], { size: 2 + i, life: 0.4 });
    // light finds its way out
    fx.add(BREAK - t + 0.1, put => Array.from({ length: 4 + 3 * i }, (_, k) => { const geo = new THREE.ConeGeometry(0.16 + 0.05 * (k % 3), 2.6, 8, 4, true).translate(0, -1.3, 0).rotateX(Math.PI), y = geo.attributes.position; geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: y.count }, (_, j) => (1 - clamp(y.getY(j) / 2.6)) ** 1.3).flatMap(c => [c, c, c]), 3));
      const m = put(geo, new THREE.MeshBasicMaterial({ color: T[k % 3 ? 1 : 0], vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 7); m.quaternion.setFromUnitVectors(UP, V(Math.sin(k * 2.4 + i), 0.35 + 0.9 * Math.sin(k * 1.7 + i * 2), Math.cos(k * 2.4 + i)).normalize()); return m; }), (P, u, time, _, g) => { n.bone('Chest', g.position); P.forEach((m, k) => { const z = ease(time * 5 - k * 0.12); m.scale.set(z * (0.5 + 0.5 * u), Math.max(0.01, z), z * (0.5 + 0.5 * u)); m.material.opacity = 0.26 * z * (0.75 + 0.25 * Math.sin(time * 40 + k)); }); });
  };
  const healed = () => { const B = n.layer; if (B && twist >= 0) { B.want.crack = B.now.crack = 0; } };
  // the old body, in two halves, thrown off to both sides
  const peel = () => { if (twist < 0) return; const q = new THREE.Quaternion(), out_ = V(Math.cos(n.object.rotation.y), 0, -Math.sin(n.object.rotation.y)), fwd = V(Math.sin(n.object.rotation.y), 0, Math.cos(n.object.rotation.y)), L = husk(n); fx.add(1.5, put => L.map(h => { const m = put(h.geo, h.mat, 0); m.userData.s = h.s; return m; }), (P, u, time, _, g) => { for (const m of P) { const s = m.userData.s, k = ease(time * 1.6); m.position.copy(out_).multiplyScalar(s * (0.15 + 1.7 * k)).setY(0.9 * Math.sin(Math.min(1, time * 1.5) * Math.PI) - 1.1 * smooth(span(time, 0.8, 1.5))); m.quaternion.copy(q.setFromAxisAngle(fwd, -s * 1.9 * k)); } }, L[0].at.clone()); };
  const take = () => {
    if (taken) return; peel(); healed(); taken = true; skin.clear(); fight.slow = 1; onTake(); if (twist < 0) n.build.to(TWIST[1], true); n.build.to(frameOf(n.soul)); const id = w.kin ? awakened({ ...w.kin, level: w.level }) : w.level, f = n.transform(id, { instant: true }), at = W.clone().setY(0); w.energy = 1; w.into = id;
    n.play(f.race ? `Finish_${soul.race}` : 'PowerUp'); erupt(fx, at, { race: race || soul.race, rank: Math.max(18, f.rank), glow: f.glow }, true); if (!calm) { seal(fx, race || soul.race, at.clone().add(V(0, 2.1, 0)).addScaledVector(dir, 1.95), 1.1, [f.glow[0], '#ffffff'], 1.3); seal(fx, soul.race, at.clone().add(V(0, 2.1, 0)).addScaledVector(dir, -1.95), 1.1, [f.glow[1], '#ffffff'], 1.3); }
    fx.boom(at.clone().setY(1.1), f.glow, 3); [0, 0.12, 0.26].forEach((d, i) => fx.later(d, () => fx.ring(at.clone().setY(0.06 + 0.3 * i), f.glow[i % 2], { size: 4.5 + i, life: 0.7, width: 0.12 }))); fx.spray(at.clone().setY(1), [f.glow[0], f.glow[1], '#ffffff'], { n: 60, speed: 9, up: 0.8, size: 0.06, life: 0.9 });
    sound?.play('fuse'); sound?.play('burst', { level: 300 }); sound?.play('roar', { level: 260, depth: w.side ? 0.95 : 0.5 }); fx.later(0.25, () => sound?.special(elementAt(soul.el), 'land')); motion?.burst(f.glow[1], 1); shake(2.2); onMutate?.(n, at); stage.tone?.set(f.glow[0]);
    // what stands there now has a name
    const r = rareBy(f.rare), blood = race ? hybridName(race, w.kin.soul || soul, w.kin.line) : ''; slam = slamName({ mark: r?.mark || '', name: r ? r.name : blood || f.name, under: r ? blood : f.name.replace(blood, '').trim(), colors: f.glow, rare: !!r, calm, wait: NAME, onHit(i, end) { sound?.play(end ? 'ko' : 'heavy'); shake(end ? 1.4 : 0.4); if (end) { motion?.burst(f.glow[0], 1); fx.ring(W.clone().setY(0.06), f.glow[1], { size: 5, life: 0.6, width: 0.12 }); } } });
  };
  // the soul wins: the DNA flies apart, it breaks out of the chest, and the blow of that throws the body across the ring
  const burst = () => {
    if (broken) return; broken = true; skin.clear(); onFail?.(); const at = W.clone().setY(0), chest = W.clone().setY(1.15); thrown.copy(W); n.play('KnockDown'); n.rest = 'Idle';
    ghost = makeSoul(l.n, [T[1], '#ffffff']); ghost.root.position.copy(at).addScaledVector(side, 0.35); ghost.root.rotation.set(0, Math.atan2(-side.x, -side.z), 0); ghost.loose(2.1); ghost.u.foot.value = 0; ghost.u.mouth.value.copy(at).addScaledVector(side, 1.5).setY(9); root.add(ghost.root);
    erupt(fx, at, { race: soul.race, rank: 12, glow: [T[0], T[1]] }, true); fx.boom(chest, [T[1], T[0]], 2.4); fx.flash(chest, '#ffffff', 0.5, 0.16); fx.dust(at, 2.4); [0, 0.1, 0.22].forEach((d, i) => fx.later(d, () => fx.ring(at.clone().setY(0.06 + 0.35 * i), i === 1 ? T[0] : T[1], { size: 4.5 + i, life: 0.6, width: 0.12 })));
    // the two strands, torn into pieces
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, up = 0.3 + (i % 5) * 0.42, far = 2.2 + (i % 3) * 0.8, to = V(Math.cos(a), 0, Math.sin(a)); whip(fx, 0.75, (v, u, o) => { const r = 0.25 + far * ease(v * 1.15) - u * 0.95; return o.copy(at).addScaledVector(to, Math.max(0.1, r)).setY(up + 0.7 * Math.sin(v * 3) - 1.1 * v * v + 0.16 * Math.sin(u * 9 + i)); }, (v, u) => 0.05 * Math.sin(Math.PI * u) * (1 - v) + 0.002, [new THREE.MeshBasicMaterial({ color: T[i % 2], transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })], { n: 18, sides: 5 }); }
    fx.spray(chest, [T[0], T[1], '#ffffff'], { n: 70, speed: 8, up: 0.6, size: 0.06, life: 0.9 }); sound?.play('burst', { level: 300 }); sound?.play('ko'); sound?.play('roar', { level: 40, depth: 1 }); fx.later(0.2, () => sound?.special(elementAt(soul.el), 'land')); motion?.burst(T[1], 1); shake(2.6); say('Rejected!', 1);
  };
  const api = {
    get broken() { return broken; },
    winner: w, get over() { return done; }, get time() { return t; }, get taken() { return taken; },
    step(dt) {
      clock += dt; t += dt; while (stage_ < CUES.length && t >= CUES[stage_][0]) CUES[stage_++][1](); if (done) return;
      head(mouth); if (ghost && !broken) { const up = smooth(span(t, RISE + 0.25, PULL)); ghost.root.position.set(L.x, 0.16 * up + 0.05 * Math.sin(clock * 4), L.z); ghost.u.foot.value = ghost.root.position.y; ghost.u.mouth.value.copy(mouth); ghost.u.s.value = span(t, PULL + 0.05, GULP - 0.03); ghost.u.k.value = smooth(span(t, RISE + 0.25, RISE + 0.7)); ghost.step(dt); if ((beat -= dt) < 0) { beat = 0.09; fx.charge(L.clone(), T[1]); } }
      const dna = t > GULP + 0.3 && t < SINK + (held ? 0.1 : 0), u = span(t, GULP + 0.3, SINK), mix = trial ? swing(u, held) : smooth(span(u, 0.3, 0.82)), was = wave; if (trial && dna && !broken) { wave = Math.sign(mix - (api.mix ?? 0)) || wave; api.mix = mix; if (wave !== was && u > 0.2) { const c = T[wave > 0 ? 1 : 0]; fx.ring(W.clone().setY(1.1), c, { size: 2.6, life: 0.35 }); fx.flash(W.clone().setY(1.2), c, 0.45, 0.18); motion?.burst(c, 0.7); sound?.play('heavy'); shake(1.1); skin.set('glow', 1, c, c); } } helix.g.position.copy(W).setY(-0.05); helix.set(clock, dna ? ease(u * 3.2) : 0, mix, held ? span(u, trial ? 0.95 : 0.86, 1) : -0.5 * smooth(span(u, 0.86, 1))); if (broken) { const q = t - BREAK; W.copy(thrown).addScaledVector(side, -2.5 * ease(q / 0.75)); if (ghost) { ghost.u.k.value = smooth(q * 6) * 0.9; ghost.u.s.value = smooth(span(q, 1.75, 2.25)); ghost.step(dt); if (q < 1.7 && (beat -= dt) < 0) { beat = 0.12; fx.charge(ghost.root.position.clone(), T[1]); shake(0.35); } } }
      if (dna && !taken) { if ((beat -= dt) < 0) { beat = 0.13 - 0.07 * u; const i = Math.random() < 0.5 ? 0 : 1; fx.charge(W.clone(), T[i]); shake(0.25 + 0.5 * u); if (u > 0.3) fx.bolt(W.clone().add(V((Math.random() - 0.5) * 1.6, 0.1, (Math.random() - 0.5) * 1.6)), W.clone().setY(1 + Math.random() * 0.7), T[i], { width: 0.04, life: 0.16 }); } }
      slam?.step(dt); if (twist >= 0 && !taken) { shake(0.25 + 0.3 * span(t, SINK, BREAK)); if ((beat -= dt) < 0) { beat = 0.10; fx.bolt(W.clone().add(V((Math.random() - 0.5) * 1.8, 0.1, (Math.random() - 0.5) * 1.8)), W.clone().setY(0.7 + Math.random()), T[Math.random() < 0.5 ? 0 : 1], { width: 0.03, life: 0.12 }); } } place.set(clock, smooth(span(t, 0.05, 0.5)) * (1 - smooth(span(t, LAST - 0.55, LAST - 0.05))), Math.max(smooth(span(t, PULL, PULL + 0.3)) * 0.55, smooth(span(t, GULP + 0.3, BREAK))) * (taken ? 0.75 : 1) * (broken ? 1 - 0.8 * smooth(span(t, BREAK + 1.8, BREAK + 2.6)) : 1), turn); skin.step(dt); n.update(dt); l.n.update(dt); W.y = L.y = 0; fx.update(dt);
    },
    // any press goes on to the moment the two become one, and after that to the end
    skip() { if (clock < 0.35 || done) return; if (!taken && !broken) { t = BREAK; clock = 0; while (stage_ < CUES.length && CUES[stage_][0] < BREAK) stage_++; } else if (clock > 0.6) t = LAST; },
    view(camAt, look, dt) {
      const k = t < RISE ? 0 : t < PULL ? 1 : t < GULP + 0.3 ? 2 : t < SINK ? 3 : t < BREAK ? 8 + twist : held ? 4 : t < BREAK + 0.95 ? 5 : t < BREAK + 2.25 ? 6 : 7; if (k !== shot) { shot = k; since = 0; } since += dt; const s = calm ? 0 : since;
      if (k === 0) { camAt.copy(L).addScaledVector(dir, -1.7 + 0.25 * s).addScaledVector(side, 0.95).setY(0.42); look.copy(L).addScaledVector(dir, 1.7).setY(1.15); }                                    // over the fallen body, up at the winner
      else if (k === 1) { camAt.copy(L).addScaledVector(dir, 0.75).addScaledVector(side, 4.2 - 0.35 * s).setY(0.95 + 0.12 * s); look.copy(L).addScaledVector(dir, 0.8).setY(1.2); }                      // both from the side as the soul comes out
      else if (k === 2) { camAt.copy(W).addScaledVector(dir, -1.25 + 0.2 * s).addScaledVector(side, 1.75 - 0.2 * s).setY(1.42); look.copy(W).addScaledVector(dir, -0.42).setY(1.5); }                      // close on the mouth
      else if (k === 3) { const a = 0.45 - 0.42 * s, r = trial ? 4.3 - 0.55 * Math.min(s, 1.6) : 4.3 - 0.4 * s; camAt.copy(W).addScaledVector(side, Math.cos(a) * r).addScaledVector(dir, Math.sin(a) * r).setY(0.75 + 0.25 * s); look.copy(W).setY(1.28); }      // round the turning DNA
      else if (k > 7) { const i = k - 8, q = t > SINK + 1.4 ? ease((t - SINK - 1.4) / 0.3) * 0.35 : 0, a = [0.35, -0.75, 0.05][i] + 0.12 * s, r = [2.3, 2.6, 1.9][i] - 0.35 * s - q; camAt.copy(W).addScaledVector(side, Math.cos(a) * r).addScaledVector(dir, Math.sin(a) * r).setY([1.75, 0.55, 1.25][i]); look.copy(W).setY([1.15, 1.25, 1.3][i]); }      // cut by cut around the body that breaks
      else if (k === 5) { camAt.copy(thrown).addScaledVector(dir, 5.6 + 0.5 * s).addScaledVector(side, -0.4).setY(0.7); look.copy(thrown).addScaledVector(side, -0.7).setY(1.7); }                               // both from the side: the giant tears loose, the body flies
      else if (k === 6) { camAt.copy(W).addScaledVector(side, -1.9 - 0.15 * s).addScaledVector(dir, 0.75).setY(0.42); look.copy(thrown).addScaledVector(side, 0.2).setY(1.95 + 0.9 * ease((s - 0.8) / 0.7)); }     // from behind the fallen one, up at what they tried to eat
      else if (k === 7) { camAt.copy(W).addScaledVector(side, 2.5 - 0.2 * s).addScaledVector(dir, 1.5).setY(0.75); look.copy(W).setY(0.75); }                                                                 // and back on their feet
      else { const a = -0.42 + 0.10 * s, r = 3.5 + 1.2 * ease(s / 0.7); camAt.copy(W).addScaledVector(side, Math.cos(a) * r).addScaledVector(dir, Math.sin(a) * r).setY(0.55 + 0.1 * s); look.copy(W).setY(1.45); }
      turn = -Math.atan2(look.z - camAt.z, camAt.x - look.x);      // the sky splits right behind whatever is looked at
    },
    // clears everything away; whatever had not happened yet happens now, so a scene that is cut short still counts
    end() { done = true; ghost?.drop(); ghost = null; skin.clear(); skin.bare(); slam?.end(); healed(); if (twist >= 0) n.build.to(frameOf(n.soul)); scrap(root); n.speed = 1; n.travel = true; l.n.travel = true; n.show(true); if (fight.feast === api) fight.feast = null; if (!held) { if (!broken) { broken = true; onFail?.(); } } else if (!taken) { taken = true; onTake(); } },
  };
  return api;
}
