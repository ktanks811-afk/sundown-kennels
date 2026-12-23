// The fusion into the final form (final.js): two souls tear themselves out of the back, are swallowed again, break every bone from inside, and what stands up is not one of the three.
//   fight.ascend = makeAscend({ fight, who, stage, calm, sound, motion, say, full, onBurst, onEnd })      Fight.update() then only calls ascend.step(dt), any press calls ascend.skip()
//   ascend.view(camAt, look, dt)      where the camera is; ascend.over is true at the end; ascend.end() clears everything away
//   full: false plays only the last part, for somebody who has seen it all before
import * as THREE from 'three';
import { FINAL, last, trioOf, wayName } from './final.js';
import { elementAt } from './soul.js';
import { makeSoul, makePlace, scrap } from './feast.js';
import { idol } from './race-gear.js';
import { raceOf } from './races.js';
import { whip, seal, erupt, ground } from './race-arts.js';
import { Bones, heat } from './bones.js';
import { Poser, REST } from './ninja-poses.js';
import { Skin } from './ninja-techfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, ease = t => 1 - (1 - clamp(t)) ** 3, span = (t, a, b) => clamp((t - a) / (b - a)), R = Math.random;
// when each part begins, in seconds
const TEAR = 1.2, DIVE = 3.0, BREAK = 3.55, MEND = 5.2, HUSK = 5.6, BURST = 6.85, NAMED = 7.45, END = 9.3, CUTS = [['spine', 0.75, 1.15], ['ribsL', -0.35, 0.95], ['upperarmR', 0.2, 0.9], ['shinL', 0.6, 0.95], ['ribsR', 0.35, 0.9], ['skull', 0.15, 0.95]], CUT = (MEND - BREAK) / CUTS.length;

let clips = null;
const teach = n => {
  if (n.moves.Ascend) return; clips ||= (() => {
    const W = { ...REST, yaw: 0, twist: 0, look: 0, lean: 0 }, k = (t, ...p) => Object.assign({ ...W }, ...p, { t }), WIDE = { fl: [0.32, 0.05, 28, 0, 0], fr: [-0.32, 0, -28, 0, 0] };
    const bow = { ...WIDE, hip: [0, -0.10, 0], lean: 16, nod: 30, r: [0.05, 1.30, 0.25], l: [0.38, 0.86, 0.10], w: [0.6, 0.7, 0] }, clutch = { ...WIDE, hip: [0, -0.24, 0], lean: 30, nod: 26, r: [-0.04, 1.36, 0.26], l: [0.06, 1.30, 0.28], w: [0.5, 0.8, 0] };
    const torn = { ...WIDE, hip: [0, 0.02, 0.10], lean: -30, nod: -44, r: [-0.74, 1.46, -0.18], l: [0.74, 1.46, -0.18], w: [-0.9, 0.4, 0] }, gut = { ...WIDE, hip: [0, -0.34, -0.10], lean: 58, nod: -10, r: [-0.20, 0.78, 0.36], l: [0.20, 0.78, 0.36], w: [0, -0.3, 0.9] };
    const kneel = { hip: [0, -0.44, 0], lean: 34, nod: 22, fl: [0.22, 0.32, 14, 0, 0], fr: [-0.20, -0.30, -14, 0, 64], r: [-0.30, 0.52, 0.42], l: [0.34, 0.86, 0.40], w: [0, -0.5, 0.8] }, curl = { hip: [0, -0.10, 0], lean: 44, nod: 46, fl: [0.10, 0.24, 4, 0.50, 34], fr: [-0.10, 0.18, -4, 0.46, 38], r: [0.15, 0.86, 0.40], l: [-0.15, 0.82, 0.42], w: [0.8, 0.2, 0.2] };
    const pulled = Array.from({ length: 9 }, (_, i) => { const s = i % 2 ? 1 : -1, u = i / 8; return k(TEAR + 0.16 + i * 0.18, torn, { hip: [0.07 * s, 0.02 - 0.03 * u, 0.10], roll: 13 * s, twist: 16 * s, lean: -30 - 8 * u, r: [-0.74 - (s < 0 ? 0.10 : 0), 1.46 + 0.16 * s, -0.18], l: [0.74 + (s > 0 ? 0.10 : 0), 1.46 - 0.16 * s, -0.18] }); });
    const bent = [[14, 24, -34, 0.10], [-22, -18, 10, -0.04], [26, 10, 34, 0.02], [-10, -28, 24, -0.12], [18, 22, -14, 0.06], [-26, 6, -44, 0]].map(([roll, twist, nod, x], i) => k(BREAK + 0.07 + i * CUT, kneel, { roll, twist, nod, lean: 34 - 12 * (i % 3), hip: [x, -0.44 + 0.05 * (i % 2), 0], r: [-0.42 - 0.12 * (i % 2), 0.70 + 0.12 * (i % 3), 0.30], l: [0.44 + 0.1 * (i % 3), 0.96 - 0.16 * (i % 2), 0.24] }));
    const jerks = bent.flatMap((b, i) => [b, { ...b, t: BREAK + 0.05 + (i + 0.62) * CUT }]), open = { hip: [0, 0.02, 0], lean: -20, nod: -36, fl: [0.22, 0.10, 14, 0.10, 44], fr: [-0.22, -0.06, -14, 0.04, 50], r: [-0.72, 1.24, -0.06], l: [0.72, 1.24, -0.06], w: [-0.8, -0.3, 0.3] }, stand = { ...WIDE, hip: [0, -0.10, 0], lean: 8, nod: 10, r: [-0.46, 0.96, 0.18], l: [0.46, 0.96, 0.18], w: [-0.4, -0.7, 0.5] };
    const P = new Poser(n); return { up: P.clip('Ascend', [k(0), k(0.35, bow), k(0.62, clutch), k(0.95, clutch, { hip: [0, -0.28, 0], lean: 36 }), k(TEAR, clutch, { hip: [0, -0.34, 0] }), ...pulled, k(DIVE - 0.08, torn, { hip: [0, 0.08, 0.12] }), k(DIVE + 0.14, gut), k(DIVE + 0.42, kneel), ...jerks, k(MEND + 0.12, kneel, { nod: 40 }), k(HUSK, curl), { ...k(BURST, curl, { hip: [0, -0.16, 0], nod: 52 }), hold: true }], BURST, 30),
      out: P.clip('Ascended', [k(0, curl), k(0.10, open, { nod: -48 }), k(0.34, open), { ...k(1.15, open, { nod: -42, lean: -24 }), hold: true }, k(1.42, stand, { hip: [0, -0.30, 0], lean: 22 }), { ...k(1.75, stand), hold: true }, { ...k(END - BURST, stand, { nod: 4 }), hold: true }], END - BURST, 30) };
  })();
  n.learn('Ascend', clips.up, { hold: true }); n.learn('Ascended', clips.out, { hold: true });
};

export function makeAscend({ fight, who: f, stage, calm, sound, motion, say, full = true, onBurst, onEnd }) {
  const n = f.n, foe = f.foe, fx = fight.fx, d = f.kin.dna, T = trioOf(d), souls = [[d.a, T[1]], [d.b, T[2]]], W = f.pos, at = W.clone().setY(0), front = V(0, 0, 1).applyQuaternion(n.object.quaternion).setY(0).normalize(), side = V(front.z, 0, -front.x), root = new THREE.Group(), chest = V(), eye = V(), mid = V(), dark = Math.PI, flat = V();
  let t = full && !calm ? 0 : HUSK - 0.12, clock = 0, cue = 0, shot = -1, since = 0, beat = 0, burst = false, done = false, ended = false, ghosts = [], shorn = [], bones = null, broke = [], turn = 0, flash = 0; const place = makePlace(at, [T[1], T[2]]), gloom = [new THREE.SphereGeometry(7.6, 32, 20), new THREE.CircleGeometry(7.8, 40).rotateX(-Math.PI / 2).translate(0, 0.04, 0)].map((g, i) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#05020a', transparent: true, opacity: 0, side: i ? THREE.FrontSide : THREE.BackSide, depthWrite: false, fog: false })); m.position.copy(at); m.renderOrder = -4; m.frustumCulled = false; return m; }), skin = new Skin(n);
  root.add(place.g, ...gloom); stage.scene.add(root); teach(n); for (const q of [f, foe]) { q.want = null; q.freeze = 0; q.hue = null; q.n.speed = 1; q.n.travel = false; } n.show(true); n.arms?.show(false); if (n.form) n.powerDown(); n.rest = 'Idle'; fight.slow = 1; sound?.charge(false); foe.n.play('Idle'); n.play('Ascend'); const crowd = fight.all.filter(o => o !== f && o.n.object.visible), hideFoe = on => { for (const o of crowd) { o.n.object.visible = !on; if (o.n.arms?.chain) o.n.arms.chain.root.visible = !on; } };
  const shake = k => { if (!calm) fight.shake(k); }, line = (color, r = 0.03) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ghost = ([soul, color], s) => {
    const g = makeSoul(n, [color, '#ffffff']), H = n.aura.bones.Head, head = g.root.getObjectByName('Head'), face = idol({ glow: [color, '#ffffff'], gear: last(soul).gear, race: soul.race }), hold = new THREE.Group(); hold.quaternion.copy(H.bind).invert(); hold.add(face); head.add(hold); g.root.position.copy(at); g.root.rotation.set(0, n.object.rotation.y, 0); g.loose(2.15); g.size = g.root.scale.x; root.add(g.root); g.face = face; g.s = s; return g;
  };
  const shards = () => { const M = new THREE.Object3D(), Q = Array.from({ length: 54 }, (_, i) => ({ a: R() * TAU, y: 0.2 + R() * 1.6, v: 3 + R() * 6, up: R() * 4 - 0.5, r: R() * 9, s: 0.05 + R() * 0.10, i }));
    for (const edge of [0, 1]) fx.add(1.5, (put, g) => { const m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1).scale(1, 1.5, 0.35), new THREE.MeshBasicMaterial({ color: '#ffffff', side: edge ? THREE.BackSide : THREE.DoubleSide, fog: false }), Q.length); m.frustumCulled = false; const c = new THREE.Color(); Q.forEach((q, i) => m.setColorAt(i, c.set(edge ? T[i % 3] : '#0b070e'))); g.add(m); return m; }, (m, u) => { const w = u * 1.5; Q.forEach((q, i) => { const e = (1 - Math.exp(-w * 2.6)) / 2.6; M.position.set(at.x + Math.cos(q.a) * (0.2 + q.v * e), Math.max(0.04, lift + q.y + q.up * w - 3.4 * w * w), at.z + Math.sin(q.a) * (0.2 + q.v * e)); M.rotation.set(q.r * (1 + w * 2), q.r * w * 1.6, w * 4); M.scale.setScalar(q.s * (edge ? 1.28 : 1) * smooth((1 - u) * 4) + 1e-4); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.instanceMatrix.needsUpdate = true; }); };
  let lift = 0;
  const thump = k => { sound?.play('fall'); sound?.play('heavy'); flash = 1; motion?.burst(T[k % 3], 0.6); shake(0.8); fx.ring(n.bone('Chest', chest).clone(), T[k % 3], { size: 1.2, life: 0.35, flat: false, dir: chest.clone().add(front) }); };
  const CUES = [
    [0, () => { sound?.play('curse'); hideFoe(false); }], [0.30, () => thump(0)], [0.56, () => thump(1)], [0.92, () => thump(2)], [1.08, () => thump(0)],
    // both souls want out, each to its own side
    [TEAR, () => { ghosts = souls.map((q, i) => ghost(q, i ? -1 : 1)); hideFoe(true); sound?.play('roar', { depth: 1, level: 300 }); sound?.yell(n, 'strain', null, f === fight.player); souls.forEach(([q]) => sound?.special(elementAt(q.el), 'cast')); motion?.burst('#fff', 1); shake(2); fx.boom(n.bone('Chest', V()), [T[1], T[2]], 1.6); erupt(fx, at.clone(), { race: d.a.race, rank: 14, glow: [T[1], T[2]] }, true);
      for (const [i, s] of [[1, 1], [2, -1]]) for (let j = 0; j < 5; j++) whip(fx, DIVE - TEAR - 0.05, (v, u, o) => { n.bone('Chest', chest); const w = ghosts[i - 1]?.root.position || chest; o.copy(chest).lerp(flat.copy(w).setY(1.1 + 0.55 * j), v); const a = v * 9 + j * 1.3 - u * 20; o.addScaledVector(front, Math.cos(a) * 0.14 * Math.sin(Math.PI * v)); o.y += Math.sin(a) * 0.16 * Math.sin(Math.PI * v); return o; }, (v, u) => (0.012 + 0.03 * (1 - v)) * smooth((1 - u) * 6), [line(T[i])], { n: 24, sides: 5 }); }],
    [TEAR + 0.62, () => { shake(1.2); sound?.play('heavy'); sound?.play('thunder', { level: 60 }); motion?.burst(T[1], 0.6); }], [TEAR + 1.15, () => { shake(1.4); sound?.play('heavy'); motion?.burst(T[2], 0.6); }],
    [DIVE - 0.12, () => { sound?.play('beam'); }],
    [DIVE + 0.34, () => { for (const g of ghosts) g.drop(); ghosts = []; sound?.play('eat'); sound?.play('impact', { level: 240 }); sound?.play('ko'); motion?.burst('#fff', 1); shake(2.4); const c = n.bone('Chest', V()); fx.boom(c, T, 1.5); fx.flash(c, '#ffffff', 0.9, 0.2); fx.dust(at.clone(), 2); fx.spray(c, [...T, '#ffffff'], { n: 40, speed: 6 }); }],
    [BREAK, () => { bones = new Bones(n); bones.show(true); heat.k.value = 1; heat.scan.value = -9; heat.reach.value = 0.42; sound?.play('xray'); }],
    ...CUTS.map(([key], i) => [BREAK + 0.05 + (i + 0.30) * CUT, () => { if (!bones) return; bones.middle(key, mid); bones.crack(key, mid, V(R() - 0.5, 0.3 * (R() - 0.5), R() - 0.5).normalize(), false); broke.push({ key, k: 0 }); heat.hit.value.copy(mid); heat.heat.value = 1; sound?.play('bone'); sound?.play('heavy'); shake(1.5); motion?.burst(i % 2 ? '#ffffff' : T[1 + (i >> 1) % 2], 0.7); }]),
    [MEND, () => { sound?.play('gather', { level: 300 }); heat.heat.value = 0; shake(0.6); }],
    [HUSK - 0.1, () => { unbone(); n.play('Ascend'); n.actions.Ascend.time = HUSK - 0.1; skin.set('husk', 1, T[1], T[2]); shorn = []; n.model.traverse(o => { if (o.isSkinnedMesh && o.visible && !o.userData.layer && o.morphTargetInfluences?.length && o.material.side !== THREE.BackSide) { o.visible = false; shorn.push(o); } }); hideFoe(true); sound?.quiet?.(n, 0.3); sound?.play('slowin');
      // three threads wind themselves round it, tighter and tighter
      for (let i = 0; i < 6; i++) whip(fx, BURST - HUSK + 0.1, (v, w, o) => { const a = i / 6 * TAU + v * 5 * (i % 2 ? -1 : 1) + w * (4 + 9 * w), r_ = (1.5 - 1.15 * smooth(w * 1.1)) * (0.75 + 0.35 * Math.sin(v * Math.PI)); return o.set(at.x + Math.cos(a) * r_, lift - 0.1 + 2.0 * v * ease(w * 3), at.z + Math.sin(a) * r_); }, (v, w) => (0.012 + 0.010 * w) * Math.sin(Math.PI * Math.min(1, v + 0.05)) * smooth((1 - w) * 12), [line(T[i % 3])], { n: 44, sides: 5 }); }],
    [HUSK + 0.55, () => { sound?.play('gather', { level: 300 }); sound?.play('ready'); }],
    [BURST, () => open()],
    [NAMED, () => { say(n.form?.name || '', 2.0); motion?.burst(T[2], 1); shake(1.2); sound?.play('impact', { level: 260 }); souls.forEach(([q]) => sound?.special(elementAt(q.el), 'land')); if (!calm) [[d.race, 0, 5.0, 1.1], [d.a.race, 1.5, 3.7, 0.85], [d.b.race, -1.5, 3.7, 0.85]].forEach(([race, s, y, z], i) => fx.later(0.07 * i, () => seal(fx, race, at.clone().addScaledVector(side, s * 1.75).addScaledVector(front, -1.6).setY(y), z, [T[i], '#ffffff'], 1.5))); }],
    [BURST + 1.32, () => { fx.dust(at.clone(), 2.2); shake(1.6); sound?.play('heavy'); sound?.play('crash'); ground(fx, 'cracks', at.clone().setY(0.03), 3.4, 1.8, T[0], T[1], 2); }],
    [BURST + 1.55, () => { if (n.aura.ctx?.limbs) n.aura.ctx.limbs.all(); say(wayName(d), 1.1); }],
    [END - 0.06, () => hideFoe(false)], [END, () => { done = true; }],
  ];
  const unbone = () => { if (!bones) return; bones.show(false); bones.dispose(); bones = null; broke = []; heat.heat.value = 0; };
  const open = () => {
    if (burst) return; burst = true; unbone(); for (const o of shorn) o.visible = true; shorn = []; for (const g of ghosts) g.drop(); ghosts = []; skin.clear(); n.dna = d; n.show(true); n.arms?.show(false); const form = n.transform(FINAL, { instant: true }); f.into = FINAL; f.energy = 1; onBurst?.(); n.play('Ascended'); n.aura.stage(2); const c = at.clone().setY(lift + 1.1);
    shards(); erupt(fx, at.clone(), { race: d.race, rank: 30, glow: [T[0], T[1]], stones: 0 }, true); fx.boom(c, T, 3.4); fx.boom(c, [T[2], T[1]], 2.2); [0, 1, 2, 0].forEach((k, i) => fx.later(i * 0.09, () => { fx.ring(at.clone().setY(0.06 + 0.35 * i), T[k], { size: 5.5 + 1.6 * i, life: 0.8, width: 0.16 }); if (i < 3) fx.ring(c.clone(), T[k], { size: 3.5 + i, life: 0.55, flat: false, dir: c.clone().add(front) }); }));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; whip(fx, 0.95, (v, u, o) => { const r = 0.3 + 3.4 * v * ease(u * 2.4), w = a + v * 2.4 + u * 1.6; return o.set(at.x + Math.cos(w) * r, lift + 0.7 + (1.2 + (i % 3)) * v * ease(u * 2), at.z + Math.sin(w) * r); }, (v, u) => 0.07 * Math.sin(Math.PI * Math.min(1, v + 0.1)) * (1 - u), [line(T[i % 3])], { n: 22, sides: 5 }); }
    fx.spray(c, [...T, '#ffffff'], { n: 70, speed: 10, up: 0.7, size: 0.06, life: 1 }); sound?.play('burst', { level: 300 }); sound?.play('fuse'); sound?.play('roar', { depth: 1, level: 300 }); sound?.play('thunder', { level: 100 }); sound?.yell(n, 'burst', form, f === fight.player); motion?.burst('#fff', 1); shake(3); stage.tone?.set(T[0]); 
  };
  const api = {
    who: f, get over() { return done; }, get time() { return t; }, get burst() { return burst; },
    step(dt) {
      clock += dt; t += dt; while (cue < CUES.length && t >= CUES[cue][0]) { const c = CUES[cue++]; if (full && !calm || c[0] >= HUSK - 0.2) c[1](); } if (done) return;
      // up in the air as a black shell, then down on both feet
      lift = 0.75 * smooth(span(t, HUSK - 0.05, BURST - 0.2)) + 0.55 * smooth(span(t, BURST - 0.05, BURST + 0.25)); if (t > BURST + 0.9) lift *= 1 - span(t, BURST + 1.1, BURST + 1.32) ** 2; W.set(at.x, lift, at.z); foe.pos.copy(at).addScaledVector(front, 3.4).setY(0);
      n.bone('Chest', chest); const out = ease(span(t, TEAR, TEAR + 0.6)), dive = span(t, DIVE - 0.12, DIVE + 0.32);
      for (const g of ghosts) { const s = g.s, jerk = 0.18 * Math.sin((t - TEAR) * 17.5 + (s > 0 ? 0 : Math.PI)) * out; g.root.position.copy(at).addScaledVector(side, s * (0.15 + 1.45 * out + jerk)).addScaledVector(front, -0.75 * out).setY(-0.35 * (1 - out)); g.root.rotation.set(0, n.object.rotation.y + s * (0.18 + 0.30 * out), -s * 0.16 * out); g.root.scale.setScalar(g.size * (0.42 + 0.58 * out)); g.u.k.value = smooth(span(t, TEAR, TEAR + 0.25)); g.u.s.value = dive; g.u.foot.value = 0; g.u.mouth.value.copy(chest); g.face.visible = dive < 0.25; g.face.scale.setScalar(1 - dive * 3 > 0.01 ? 1 - dive * 3 : 0.01); g.step(dt); }
      for (const b of broke) { b.k = Math.min(1, b.k + dt * 14); bones?.bend(b.key, ease(b.k) * (1 - smooth(span(t, MEND + 0.02, HUSK - 0.16))) * (1 + 0.1 * Math.sin(clock * 30))); } if (bones) heat.heat.value = Math.max(t < MEND ? 0.35 : 0, heat.heat.value - dt * 2.4);
      const u = span(t, HUSK, BURST); const black = (t < TEAR ? 0.55 * smooth(span(t, 0.1, 0.4)) : t < BREAK ? 0 : t < HUSK ? 0.45 : t < BURST ? 0.45 + 0.5 * smooth(u * 3) : 0) * (1 - 0.5 * flash); for (const m of gloom) { m.material.opacity = black; m.visible = black > 0.01; }
      if (!burst && t > TEAR && (beat -= dt) < 0) { beat = 0.11 - 0.05 * u; const c = T[Math.floor(R() * 3)]; if (t < DIVE || t > HUSK) { fx.charge(at.clone().setY(lift), c); shake(0.3 + 0.6 * u); } if (u > 0.25) fx.bolt(at.clone().addScaledVector(side, (R() - 0.5) * 3).addScaledVector(front, (R() - 0.5) * 3).setY(0.05), chest.clone(), c, { width: 0.05, life: 0.16 }); }
      if (burst && n.aura.ctx?.limbs) { const L = n.aura.ctx.limbs; L.wide = Math.max(0, smooth(span(t, BURST, BURST + 0.12)) - smooth(span(t, BURST + 1.25, BURST + 1.5))); if (t > END - 0.2) L.wide = 0; }
      flash = Math.max(0, flash - dt * 3.2); const night = t < TEAR ? 0.75 * smooth(span(t, 0.05, 0.3)) + 0.25 * flash : 1, hot = t < TEAR ? 0.05 + 0.4 * flash : t < DIVE ? 0.95 : t < BREAK ? 0.6 : t < HUSK ? 0.04 : t < BURST ? 0.05 + 0.6 * u ** 3 : 1 - 0.4 * span(t, NAMED, END); place.set(clock, night * (1 - smooth(span(t, END - 0.5, END - 0.05))), hot, turn); skin.step(dt); n.update(dt); W.y = lift; foe.n.update(dt); fx.update(dt);
    },
    // any press goes on to the burst, and after that to the end
    skip() { if (clock < 0.35 || done) return; if (!burst) { t = BURST; clock = 0; while (cue < CUES.length && CUES[cue][0] < BURST) cue++; } else if (clock > 0.6) t = END; },
    view(camAt, look, dt) {
      const cut = Math.min(CUTS.length - 1, Math.floor((t - BREAK) / CUT)), k = t < TEAR ? 0 : t < TEAR + 0.95 ? 1 : t < DIVE - 0.1 ? 2 : t < BREAK ? 3 : t < MEND ? 10 + cut : t < HUSK - 0.1 ? 4 : t < BURST - 0.22 ? 5 : t < BURST + 0.55 ? 6 : t < BURST + 1.28 ? 7 : 8; if (k !== shot) { shot = k; since = 0; } since += dt; const s = calm ? 0 : since, put = (f_, s_, y) => camAt.copy(at).addScaledVector(front, f_).addScaledVector(side, s_).setY(y), aim = (y, s_ = 0, f_ = 0) => look.copy(at).addScaledVector(side, s_).addScaledVector(front, f_).setY(y);
      if (k === 0) { n.bone('Head', eye); put(1.75 - 0.35 * s, 0.32, 1.05); look.copy(eye).setY(eye.y - 0.06); }                                       // close on a face that knows
      else if (k === 1) { put(5.1 + 0.9 * ease(s / 0.6), 0.5, 0.42); aim(1.95); }                                                                    // two giants tear loose
      else if (k === 2) { put(1.9 - 0.2 * s, -1.0, 0.55); n.bone('Head', eye); look.copy(eye).setY(eye.y + 0.10); }                                   // the scream between them
      else if (k === 3) { put(3.3, 1.7, 1.2); aim(1.1); }                                                                                             // swallowed again
      else if (k >= 10) { const [key, a, far] = CUTS[k - 10]; if (bones) bones.middle(key, mid); else n.bone('Chest', mid); if (since <= dt * 1.5) eye.copy(mid); eye.lerp(mid, 1 - Math.exp(-dt * 7)); const w = a * dark, r = far * (1 - 0.35 * s); camAt.copy(eye).addScaledVector(front, Math.cos(w) * r).addScaledVector(side, Math.sin(w) * r); camAt.y = Math.max(0.12, eye.y + 0.18 - 0.1 * (k % 3)); look.copy(eye); }      // from the inside
      else if (k === 4) { put(2.5, -0.9 - 0.4 * s, 0.7); aim(0.95); }
      else if (k === 5) { const a = 0.6 - 0.75 * s, r = 4.3 - 0.75 * s; put(Math.cos(a) * r, Math.sin(a) * r, 0.55 + 0.35 * s); aim(1.05 + lift * 0.9); }      // the shell turns in the dark
      else if (k === 6) { put(3.4 + 2.3 * ease(s / 0.5), 0.9, 0.34); aim(1.35 + lift * 0.8); }                                                        // it opens
      else if (k === 7) { const a = 0.18 + 0.25 * s; put(Math.cos(a) * (5.3 + 0.4 * s), Math.sin(a) * 5.3, 0.5); aim(1.95); }                        // all of it, with the spirit behind
      else { const a = -0.55 + 0.32 * s; put(Math.cos(a) * 3.7, Math.sin(a) * 3.7, 0.95); aim(1.35); }
      turn = -Math.atan2(look.z - camAt.z, camAt.x - look.x);
    },
    end() { if (ended) return; ended = done = true; if (!burst) open(); for (const g of ghosts) g.drop(); ghosts = []; unbone(); skin.clear(); skin.bare(); scrap(root); hideFoe(false); if (n.aura.ctx?.limbs) n.aura.ctx.limbs.wide = 0; W.copy(at); n.speed = 1; n.travel = true; n.show(true); n.rest = 'Idle'; n.play('Idle'); hideFoe(false); foe.n.travel = true; foe.n.speed = 1; foe.pos.y = 0; fight.bound(foe); if (fight.ascend === api) fight.ascend = null; onEnd?.(); },
  };
  return api;
}
