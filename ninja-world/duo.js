// The team ultimate: both ninjas cut through the enemy from all sides, throw them into the sky, and their two powers become one beam.
//   fight.duo = makeDuo(fight, fighter, partner, onEnd)     Fight.update() then only calls duo.step(dt)
//   duo.press(k, side)     the one it is aimed at can get out of the way: dodge or vanish while they come (duo.open), or guard for less damage
//   duo.view(camAt, look)  where the camera is;  duo.end() clears everything away at once
// It is named after the two elements, like a fusion. All blows but the last leave at least a little health, so the scene always plays to its end.
import * as THREE from 'three';
import { nameOf } from './fusion.js';
import { SIGNATURES } from './ninja-specials.js';
import { hue, burst, blend } from './ninja-techfx.js';
import { elementOf } from './techs.js';
import { makePlace } from './feast.js';
import { whip } from './race-arts.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, ease = t => 1 - (1 - clamp(t)) ** 3, span = (t, a, b) => clamp((t - a) / (b - a)), TAU = Math.PI * 2;
// when each part begins, in seconds
export const RUSH = 1.0, PASS = 0.21, UP = RUSH + 6 * PASS, LEAP = UP + 0.62, FIRE = LEAP + 0.88, BANG = FIRE + 0.74, END = BANG + 0.62;
const BLOWS = ['Kick', 'Cross', 'SpinKick', 'Hook', 'Roundhouse', 'Kick'];
// what an attack of the same element twice is called
export const duoName = (a, b) => a === b ? `Twin ${SIGNATURES[a]}` : nameOf([a, b]);

export function makeDuo(g, h, m, onEnd) {
  const foe = h.foe, fx = g.fx, sound = g.sound, E = [h, m].map(f => elementOf(f.level)), two = E.map(e => hue(e)[0]), C = [two[0], E[0] === E[1] ? hue(E[1])[1] : two[1]], up = g.sky.on, pair = [h, m], all = [h, m, foe], mix = blend(...C);
  const base = up ? foe.lift : 0, F = foe.pos.clone().setY(base), dir = h.pos.clone().sub(foe.pos).setY(0); if (dir.lengthSq() < 0.01) dir.set(0, 0, h.side ? 1 : -1); dir.normalize(); if (!up && F.length() > 5) F.setLength(5); const side = V(dir.z, 0, -dir.x), was = all.map(f => f.n.onHit), at = V(), p = V(), sky = V();
  let t = 0, shot = -1, since = 0, i = 0, missed = foe.away > 0 || foe.dead, guard = false, landed = 0, done = false, spark = 0, passes = -1, aim = 0; const place = makePlace(F, C); place.g.scale.setScalar(2.3); place.g.position.y = base - 0.02; g.fx.root.parent.add(place.g);
  const shake = k => g.shake(k), spot = (k, s, y = 0) => V().copy(F).addScaledVector(dir, k).addScaledVector(side, s).setY(base + y), look = (f, to) => { f.n.object.rotation.set(0, Math.atan2(to.x - f.pos.x, to.z - f.pos.z), 0); };
  const go = (f, q, to) => { f.pos.copy(q); look(f, to); }, play = (f, name, speed = 1) => { f.n.speed = speed; f.n.rest = 'Idle'; f.n.play(name); };
  // the player gets every way out; a computer opponent sees it coming now and then
  if (foe.side && Math.random() < [0, 0.07, 0.15][g.difficulty]) missed = true;
  all.forEach(f => { f.n.onHit = null; f.n.travel = false; f.want = f.casting = null; f.freeze = f.reel = f.dazed = 0; f.away = 0; f.gone = false; f.n.show(true); f.n.object.rotation.set(0, f.n.object.rotation.y, 0); f.charging = false; });
  const strike = (dmg, react = 'HurtLow') => { if (missed) return; const k = guard ? 0.4 : 1; h.combo++; h.comboT = 2; foe.safe = 0; foe.take(h, { dmg: dmg * k, react, freeze: 0, special: true, skill: 'special', pierce: true }); };
  // into the sky, and there it hangs
  const top = () => { const u = ease(span(t, UP + 0.14, LEAP + 0.1)); return sky.copy(F).addScaledVector(dir, -3.4 * u).setY(base + (up ? 1.6 : 4.4) * u); };
  const CUES = [
    [0, () => { pair.forEach((f, j) => { fx.vanish(f.pos.clone(), C[j]); go(f, spot(3.3, j ? -0.8 : 0.8), F); fx.vanish(f.pos.clone(), C[j]); fx.ring(f.pos.clone().setY(base + 0.05), C[j], { size: 2.4, life: 0.6 }); play(f, 'PowerUp'); }); if (!foe.down) play(foe, 'Idle'); go(foe, F, h.pos); sound?.play('appear'); sound?.play('gather', { level: 280 }); sound?.special(E[0], 'cast'); shake(0.6); }],
    [0.42, () => { sound?.special(E[1], 'cast'); sound?.play('roar', { level: 200, depth: h.side ? 0.9 : 0.35 }); pair.forEach((f, j) => { fx.boom(f.chest(V()), [C[j], '#ffffff'], 1.1); burst(fx, E[j], f.chest(V()), 1.5); }); shake(1.2); }],
    [RUSH - 0.05, () => { if (missed) { sound?.play('dodge'); foe.n.show(true); play(foe, foe.n.moves.SlipL ? 'SlipL' : 'HopBack'); g.emit('dodged', foe); } }],
    [UP, () => { if (missed) return; pair.forEach((f, j) => { go(f, spot(0.75, j ? -0.75 : 0.75), F); play(f, 'Uppercut', 1.4); }); sound?.play('bigswing'); }],
    [UP + 0.15, () => { if (missed) return; strike(34, 'HurtUp'); play(foe, 'Launch', 2); const q = foe.chest(V()); fx.boom(q, C, 1.6); fx.ring(F.clone().setY(base + 0.05), C[1], { size: 4, life: 0.5 }); burst(fx, E[0], q, 1.6); burst(fx, E[1], q, 1.6); sound?.play('heavy'); sound?.play('burst', { level: 160 }); shake(1.6); }],
    [LEAP, () => { if (missed) return; pair.forEach((f, j) => { fx.vanish(f.pos.clone(), C[j]); play(f, 'Blast', 1.05); }); sound?.play('gather', { level: 300 }); sound?.play('dash'); }],
    [FIRE, () => {
      if (missed) return; sound?.play('beam'); sound?.special(E[0], 'land'); sound?.special(E[1], 'land'); shake(1.6); const life = BANG - FIRE + 0.12;
      // each power winds round the other on its way
      pair.forEach((f, j) => [[0.30, C[j], 0.55], [0.13, '#ffffff', 1]].forEach(([w, c, o]) => whip(fx, life, (v, u, out) => { f.n.bone(j ? 'LeftHand' : 'RightHand', at); foe.chest(out).sub(at).multiplyScalar(v * ease(u * 7)).add(at); }, (v, u) => w * smooth((1 - u) * 7) * (0.75 + 0.5 * v) * (1 + 0.12 * Math.sin(u * 90 + v * 9)), [new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })], { n: 14, sides: 10 })));
      for (let q = 0; q < 6; q++) { const j = q % 2; whip(fx, life, (v, u, o) => { h.n.bone('RightHand', at); m.n.bone('LeftHand', p); at.lerp(p, 0.5); const s = v * ease(u * 5), w = q / 6 * TAU + v * 11 - u * 22, r = (0.16 + 0.42 * Math.sin(Math.PI * Math.min(1, v * 1.05))) * (0.7 + 0.3 * Math.sin(u * 30 + q)); foe.chest(o).sub(at).multiplyScalar(s).add(at).addScaledVector(side, Math.cos(w) * r); o.y += Math.sin(w) * r; }, (v, u) => (q < 2 ? 0.19 : 0.07) * smooth((1 - u) * 6) * (0.6 + 0.4 * v), [new THREE.MeshBasicMaterial({ color: q > 3 ? '#ffffff' : C[j], transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })], { n: 44, sides: 6 }); }
    }],
    ...[0.14, 0.28, 0.42, 0.56].map((d, k) => [FIRE + d, () => { if (missed) return; strike(32); foe.n.play('Launch'); burst(fx, E[k % 2], foe.chest(V()), 1.7); fx.ring(foe.chest(V()), C[k % 2], { size: 2.6, life: 0.35, flat: false, dir: h.chest(V()) }); sound?.play('hit'); shake(0.8); }]),
    [BANG, () => { if (missed) return; const q = foe.chest(V()); fx.boom(q, C, 4.2); fx.boom(q, [C[1], '#ffffff'], 2.6); for (let k = 0; k < 3; k++) fx.later(k * 0.07, () => fx.ring(q.clone(), [C[0], '#ffffff', C[1]][k], { size: 5 + 2 * k, life: 0.6, width: 0.1, flat: false, dir: h.chest(V()) })); fx.spray(q, [...C, '#ffffff'], { n: 70, speed: 11, size: 0.08, life: 1 }); sound?.play('ko'); sound?.play('burst', { level: 300 }); sound?.play('crash'); shake(2.6); }],
    [missed ? UP : END, () => finish()],
  ];
  // back to the fight: the last blow counts there, so it can also knock somebody out, or throw them through a mountain
  const finish = () => {
    if (done) return; done = true; const hit = !missed; clear(); foe.lift = h.lift = base; const q = foe.pos.clone(); foe.pos.y = h.pos.y = base; go(h, up ? spot(-3.4 + 2.4, 0) : spot(1.6, 0), foe.pos); h.lift = base; play(h, 'Idle'); fx.vanish(h.pos.clone(), C[0]); foe.n.object.rotation.set(0, 0, 0); foe.face(1); play(foe, 'Idle');
    if (missed) { foe.safe = 0.3; go(foe, spot(0, 0), h.pos); } onEnd(); if (!hit) return; h.landed = true; foe.safe = 0; const S = { dmg: 150 * (guard ? 0.4 : 1), react: 'KnockDown', freeze: 0.06, heavy: true, special: true, skill: 'special', pierce: true }; h.combo++; h.comboT = 1.4; foe.pos.copy(q).setY(base); g.wreck?.scar?.(foe.pos.clone(), { size: 5.5, kind: 'beam', element: E[0], from: h }); foe.take(h, S);
    if (!up) { const A = foe.n.actions[foe.n.current]; if (foe.down) { A.time = foe.n.current === 'KnockOut' ? 0.62 : 0.48; } g.wreck?.crater(foe.pos, 1.8); g.wreck?.blast(foe.pos, 2.4); fx.dust(foe.pos.clone().setY(0.05), 3); shake(2); sound?.play('thud'); }
  };
  const clear = () => { place.g.removeFromParent(); place.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); all.forEach((f, j) => { f.n.onHit = was[j]; f.n.travel = true; f.n.speed = 1; f.n.reach = 14; f.last = null; f.n.object.rotation.x = f.n.object.rotation.z = 0; }); };
  const api = {
    name: duoName(...E), by: h, mate: m, target: foe, get t() { return t; }, get missed() { return missed; }, get landed() { return landed; }, colors: C,
    // the moment in which the one it is aimed at can still get away
    get open() { return !missed && t < RUSH - 0.05 && t > 0.12; },
    press(k, s) { if (s !== foe.side || !api.open) return; if (k === 'dodge' || k === 'vanish') { missed = true; CUES[CUES.length - 1][0] = UP; foe.gain(0.1); } },
    step(dt, guarding = false) {
      t += dt; since += dt; if (foe.side === 0 && t < RUSH && guarding) { if (!guard) { guard = true; play(foe, 'Guard'); } } while (!done && i < CUES.length && (t >= CUES[i][0] || missed && i === CUES.length - 1 && t >= UP)) CUES[i++][1](); if (done) return;
      if ((spark -= dt) < 0) { spark = 0.08; if (t < RUSH) pair.forEach((f, j) => fx.charge(f.pos.clone(), C[j])); else if (t > LEAP && t < FIRE && !missed) pair.forEach((f, j) => fx.charge(f.pos.clone(), C[j])); }
      // six passes, straight through, one after the other
      if (t >= RUSH && t < UP) {
        const n = Math.floor((t - RUSH) / PASS), u = ((t - RUSH) / PASS) % 1; for (; passes < n;) { passes++; aim = Math.atan2(dir.x, dir.z) + passes * 2.25 + (passes % 2 ? 0.5 : 0); const f = pair[passes % 2]; play(f, BLOWS[passes], 1.7); sound?.play('dash'); landed = passes; api.hitAt = false; }
        const f = pair[passes % 2], w = V(Math.sin(aim), 0, Math.cos(aim)), k = 3.4 - 6.8 * smooth(u); f.pos.copy(F).addScaledVector(w, k).setY(base + 0.25 * Math.sin(u * Math.PI)); f.n.object.rotation.set(0, aim + Math.PI, 0); fx.spray(f.chest(V()), [C[passes % 2], '#ffffff'], { n: 3, speed: 1, life: 0.3, gravity: 0 });
        if (u > 0.42 && !api.hitAt) { api.hitAt = true; if (!missed) { strike(21, passes % 2 ? 'HurtA' : 'HurtB'); const q = foe.chest(V()); burst(fx, E[passes % 2], q, 1.2); slash(q, w, C[passes % 2]); sound?.play(passes % 2 ? 'cut' : 'heavy'); shake(0.7); } }
        const o = pair[1 - passes % 2]; if (o.pos.distanceTo(F) < 2) o.pos.addScaledVector(V().copy(o.pos).sub(F).setY(0).normalize(), dt * 9);
      }
      if (!missed && t >= UP + 0.14) { const q = top(); foe.pos.copy(q); foe.n.object.rotation.set(t < LEAP ? -2.2 * span(t, UP + 0.14, LEAP) : -0.35 + 0.1 * Math.sin(t * 30), foe.n.object.rotation.y, 0); if (t > BANG) { const u = span(t, BANG + 0.08, END) ** 2; foe.pos.y = q.y + (base - q.y) * (up ? 0 : u); if (u) foe.n.object.rotation.x = -0.35 - u * 5.9; } foe.n.speed = foe.n.current !== 'Launch' ? 1 : foe.n.time > 0.42 ? 1e-4 : 2.5; }
      if (!missed && t >= LEAP) pair.forEach((f, j) => { const u = ease(span(t, LEAP, LEAP + 0.45)); f.pos.copy(spot(0.75 + 4.2 * u, (j ? -1 : 1) * (0.75 + 0.1 * u), (up ? 0.2 : 1.5) * Math.sin(u * 1.57))); foe.chest(p).sub(f.chest(at)); const flat = Math.hypot(p.x, p.z); f.n.object.rotation.set(-Math.atan2(p.y, flat) * u, Math.atan2(p.x, p.z), 0); f.n.reach = 0.2; });
      for (const f of all) { const y = f.pos.y, q = f.pos.clone(); f.n.update(dt); f.pos.copy(q); f.pos.y = y; f.lift = f === foe ? base : y; if ((f.chip -= dt) <= 0) f.shown += (f.hp - f.shown) * (1 - Math.exp(-dt * 6)); }
      place.set(t, smooth(span(t, 0.02, 0.3)) * (1 - smooth(span(t, END - 0.3, END))) * (missed ? 1 - smooth(span(t, UP - 0.35, UP)) : 1), t < RUSH ? 0.35 : t < FIRE ? 0.55 : 1, api.turn || 0); fx.update(dt);
    },
    view(camAt, lookAt, calm) {
      const k = t < RUSH - 0.05 ? 0 : t < UP || missed ? 1 : t < LEAP + 0.12 ? 2 : t < FIRE ? 3 : t < FIRE + 0.34 || t > BANG - 0.02 ? 4 : 5; if (k !== shot) { shot = k; since = 0; } const s = calm ? 0 : since; h.chest(at).add(m.chest(p)).multiplyScalar(0.5); const c = foe.chest(p);
      if (k === 0) { camAt.copy(spot(0.45 + 0.3 * s, 0.9 - 0.9 * s, 0.65)); lookAt.copy(spot(3.3, 0, 1.25)); }                                      // over the enemy's shoulder, up at the two of them
      else if (k === 1) { const w = Math.atan2(side.x, side.z) + 0.5 - 0.55 * s; camAt.copy(F).add(V(Math.sin(w) * 5.4, 1.5 - 0.4 * s, Math.cos(w) * 5.4)); lookAt.copy(F).setY(base + 1.05); }      // round them while the two cut through
      else if (k === 2) { camAt.copy(spot(4.6, 2.6, 0.45)); lookAt.copy(c).lerp(at, 0.35); }                                                      // low, looking up after the body
      else if (k === 3) { camAt.copy(at).addScaledVector(dir, -2.7 - 0.2 * s).addScaledVector(side, 1.7 - 0.9 * s).setY(at.y - 0.35); lookAt.copy(at).setY(at.y + 0.15); }      // close in front of both as they gather
      else if (k === 5) { camAt.copy(c).addScaledVector(dir, -2.1 + 0.5 * s).addScaledVector(side, -1.9 + 1.2 * s).setY(c.y + 0.75); lookAt.copy(c).lerp(at, 0.2); }      // up there with the enemy, as both beams come in
      else { camAt.copy(at).addScaledVector(dir, 3.2 + 0.9 * s).addScaledVector(side, 2.9).setY(at.y + 0.5); lookAt.copy(c).lerp(at, 0.42); }      // behind them, along the beam
      if (!up) camAt.y = Math.max(0.3, camAt.y); api.turn = -Math.atan2(lookAt.z - camAt.z, camAt.x - lookAt.x);
    },
    end() { if (done) return; done = true; clear(); g.duo = null; },
  };
  // a long bright cut through the body
  const slash = (q, w, color) => fx.add(0.34, put => [[4.6, 0.20, color], [3.8, 0.07, '#ffffff']].map(([l, b, c]) => { const S = new THREE.Shape(); S.moveTo(-l / 2, 0); S.quadraticCurveTo(0, b * 1.6, l / 2, 0); S.quadraticCurveTo(0, -b * 0.4, -l / 2, 0); return put(new THREE.ShapeGeometry(S, 14), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 9); }), (P, u, tt, dt, G) => { G.rotation.set(0, Math.atan2(w.x, w.z) - Math.PI / 2, (passes % 2 ? 1 : -1) * 0.38); P.forEach(o => { o.scale.set(ease(u * 4), 1 - u, 1); o.material.opacity = 1 - u ** 2; }); }, q);
  return api;
}
