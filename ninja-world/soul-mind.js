// Eating a soul, the two parts that are played. The bite: once in a fight, when the rival is nearly down, a button lets the player bite them. Then the fight for the soul inside the player's own mind (dna-mind.js):
// the rival stands there as a twisted giant. How strong it is comes from the odds in grind.js, so everybody can try and only the strong endure it. What the blood does with it afterwards is told by feast.js.
//   fight.soulmind = makeSoulMind(G, fight, { say, soulOf, onEnd })     soulOf(fighter): the soul that would be eaten, or null; onEnd(win, soul, early) early: the bite came before the knockout
//   begin(foe)     a new fight;     ready     the button can be pressed;     bite()     from the button;     enter(fighter, soul)     after a knockout
//   on             a bite or the mind has the fight;     view(camAt, look, dt)     every frame, true while it moves the camera
import * as THREE from 'three';
import { makeDnaMind } from './dna-mind.js';
import { teachDemon } from './demon-moves.js';
import { frameOf, strainOf } from './strain.js';
import { tones } from './soul.js';
import { raceOf } from './races.js';
import { Skin } from './ninja-techfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3;
// below which part of their health a rival can be bitten; how long the bite, the giant rising and the end take; how long the ring takes to close
export const WEAK = 0.38; const HIT = 0.36, BITE = 1.05, RISE = 1.9, FALL = 1.15, GONE = 2.1, LIMIT = 48, GIANT = 1.8;
// what the soul is like in the mind, by how likely the player is to endure it
export const giantOf = odds => ({ full: Math.round(340 + 460 * (1 - odds)), power: 0.85 + 1.25 * (1 - odds) + 0.4 * Math.max(0, 1 - odds / 0.3), speed: 0.92 + 0.16 * (1 - odds), tough: 1 });
const twisted = soul => { const f = { ...frameOf(strainOf(Array(5).fill(soul)), 1.5) }; f.tall = 0; f.arm += 0.26; f.hunch += 0.22; return f; };

export function makeSoulMind(G, g, { say, soulOf, onEnd }) {
  const { stage, fx, sound, motion, calm } = G, place = makeDnaMind(stage.scene, calm), dir = V(0, 0, 1), side = V(1, 0, 0), a = V(), b = V(), shake = k => { if (!calm) g.shake(k); }, skins = new Map();
  let Q = null, allowed = false, tried = false, shot = -1, since = 0;
  const skinOf = n => skins.get(n) || skins.set(n, new Skin(n)).get(n), colors = soul => tones(raceOf(G.kin.race)?.glow[0] || G.glow[0], soul);
  const able = () => { const h = g.hero, r = g.rival; return allowed && !tried && !Q && g.state === 'fight' && h === g.player && !g.net && !g.gang && !g.team && !g.lock && !g.scene && !g.ultra && !g.duo && !g.feast && !g.ascend && !g.auto?.flurry && !g.demon?.out && !g.horror?.still && !g.xray?.on && !h.dead && !r.dead && !h.wild && !r.wild && !h.star && !h.copying && !h.n.transforming && !(h.frozen > 0) && !(h.bound > 0) && !h.away && !r.away; };
  const facing = () => { dir.copy(Q.s.pos).sub(Q.me.pos).setY(0); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize(); side.set(-dir.z, 0, dir.x); };

  // ---------- the bite
  const bite = () => {
    if (!api.ready) return false; const me = g.hero, s = g.rival, soul = soulOf(s); if (!soul) return false; tried = true; g.auto?.on && g.auto.set(false); if (g.sky.on) g.sky.grounding(); g.xray?.end(); teachDemon(me.n); Q = { me, s, soul, early: true, phase: 'bite', t: 0, hit: false, sky: g.sky.allowed }; g.sky.allowed = false; g.slow = 1; g.bullet = 0; me.want = s.want = null; me.casting = s.casting = null; me.charging = s.charging = false; sound.charge(false); fx.clear(); G.cutin.clear(); facing();
    fx.vanish(me.pos.clone(), me.colors[0]); s.pos.y = 0; me.pos.copy(s.pos).addScaledVector(dir, -1.5).setY(0); fx.vanish(me.pos.clone(), me.colors[0]); me.n.show(true); s.n.show(true); me.n.object.rotation.y = Math.atan2(dir.x, dir.z); s.n.object.rotation.y = Math.atan2(-dir.x, -dir.z); for (const f of [me, s]) { f.n.speed = 1; f.n.travel = false; f.n.rest = 'Idle'; f.freeze = 0; } Q.hits = me.n.onHit; me.n.onHit = null; s.n.play('Stagger'); me.n.play('D_Bite'); sound.play('appear'); sound.play('roar', { depth: 0.7, level: 40 }); document.body.classList.add('minding'); return true;
  };
  const biting = dt => {
    Q.t += dt; const { me, s } = Q, hold = Q.hit && Q.t < HIT + 0.3 ? 0.06 : 1; me.n.update(dt * hold); s.n.update(dt * hold * 0.6); me.pos.y = s.pos.y = 0; if (!Q.hit) { a.copy(s.pos).addScaledVector(dir, -1.5 + 0.72 * ease(Q.t / HIT)); me.pos.set(a.x, 0, a.z); }
    if (!Q.hit && Q.t >= HIT) { Q.hit = true; const at = s.n.bone('Neck', V()), T = colors(Q.soul); G.gore?.burst?.(at.clone(), side.clone().setY(0.5), 1, true); fx.flash(at.clone(), '#ffffff', 0.7, 0.14); fx.flash(at.clone(), T[1], 1.1, 0.3); fx.spray(at.clone(), [T[1], '#ffffff'], { n: 34, speed: 5, life: 0.8 }); sound.play('gush'); sound.play('bone'); sound.play('heavy'); sound.play('eat'); shake(1.8); motion.burst(T[1], 1); skinOf(s.n).set('glow', 1, T[1], '#ffffff'); }
    if (Q.hit) { skinOf(s.n).step(dt); if (Math.random() < dt * 26) { s.n.bone('Chest', a); fx.charge(a.clone().setY(0), colors(Q.soul)[1]); } } fx.update(dt); if (Q.t >= BITE) into();
  };

  // ---------- inside
  const into = () => {
    if (Q.hits) { Q.me.n.onHit = Q.hits; Q.hits = null; } const { me, s, soul } = Q, T = Q.tones = colors(soul), M = giantOf(G.grind.odds(soul)), keep = f => ({ hp: f.hp, shown: f.shown, full: f.full, energy: f.energy, pos: f.pos.clone(), yaw: f.n.object.rotation.y, dead: f.dead, risen: f.risen, ult: f.ult, big: f.big, name: f.name, grunt: f.grunt, foe: f.foe, form: f.n.form ? f.into || f.level : 0 });
    Object.assign(Q, { phase: 'rise', t: 0, over: null, left: 0, kept: [keep(me), keep(s)], was: { state: g.state, winner: g.winner, clock: g.clock, posed: g.posed, told: g.told, rival: g.rival, gang: g.gang, team: g.team, ward: g.ward, mind: g.mind, wreck: g.wreck, ai: g.ai }, others: g.all.filter(f => f !== me && f !== s && !f.gone), frame: s.n.build?.want });
    fx.clear(); sound.play('fall', { level: 0 }); sound.play('timebreak', { level: 100 }); sound.play('slowin'); motion.burst('#ffffff', 1); shake(1.6); document.body.classList.add('minding'); document.body.classList.remove('won');
    for (const f of Q.others) { f.n.show(false); f.want = null; } Q.hidden = [stage.ground, G.explore?.land, ...stage.rocks.map(q => q.o)].filter(q => q?.visible); for (const q of Q.hidden) q.visible = false; Object.assign(g, { rival: s, gang: null, team: null, ward: null, mind: null, wreck: null, state: 'fight', slow: 1, bullet: 0, told: false });
    me.foe = s; s.foe = me; const level = s.level, mark = s.n.arms?.id; s.full = M.full; s.reset(2.7, level); s.name = soul.who ? `Soul of ${soul.who}` : 'The soul'; s.grunt = false; s.big = GIANT; s.inMind = M; s.energy = 0.5; if (mark) s.n.arms.equip(mark, { quiet: true }); s.n.build?.to(twisted(soul), true); s.n.giant = GIANT; s.n.object.rotation.y = Math.PI; s.n.play('PowerUp'); s.n.travel = false;
    me.full = 720; Object.assign(me, { hp: 720, shown: 720, energy: Math.max(0.6, me.energy), dead: false, want: null, casting: null, combo: 0, freeze: 0, away: 0, dazed: 0, rest: 0, doom: 0, bound: 0, frozen: 0, safe: 0.3 }); me.n.show(true); me.pos.set(0, 0, -2.3); me.n.object.rotation.y = 0; me.n.object.rotation.x = me.n.object.rotation.z = 0; me.n.speed = 1; me.n.travel = false; me.n.rest = 'Idle'; me.n.play('Idle');
    dir.set(0, 0, 1); side.set(-1, 0, 0); place.dress(T); place.g.position.set(0, 0, 0); skinOf(s.n).set('soul', 1, T[1], '#ffffff'); shot = -1; sound.play('roar', { depth: 1, level: 280 }); sound.play('gather', { level: 200 }); g.ai = { t: 0.5, plan: 'wait', move: V(), guard: false, charge: false, hits: 0, side: 1 }; say(s.name, 1.6);
  };
  const rising = dt => { Q.t += dt; const { me, s } = Q; me.n.update(dt); s.n.update(dt); me.pos.set(0, 0, -2.3); s.pos.set(0, 0, 2.7); skinOf(s.n).step(dt); if (Q.t > 0.5 && Q.t < 1.4) shake(0.22); fx.update(dt); if (Q.t >= RISE) { Q.phase = 'mind'; Q.t = 0; document.body.classList.add('inmind'); for (const f of [me, s]) { f.n.travel = true; f.n.rest = 'Idle'; f.n.play('Idle'); } s.safe = 0; motion.burst(Q.tones[1], 0.7); } };
  // somebody is down in the mind, or the ring has closed
  const decide = win => {
    if (Q.over) return; const { me, s } = Q, l = win ? s : me; Q.over = { win }; Q.phase = 'end'; Q.t = 0; document.body.classList.remove('inmind'); g.slowmo(0.6); g.xray?.end(); sound.play('ko'); sound.play(win ? 'shatter' : 'roar', { depth: 1, level: 220 }); shake(1.9); motion.burst(Q.tones[win ? 0 : 1], 1); me.want = s.want = null; if (!l.dead) { l.dead = true; l.hp = 0; } l.n.speed = 1; l.n.play('KnockOut'); say(win ? 'Mine!' : 'Too strong!', 1.3);
  };
  // the beaten giant shrinks into light and goes into the player; or the player sinks and the colour of the soul takes the place
  const ending = dt => {
    Q.t += dt; const { me, s, over } = Q; if (Q.t < FALL) return false; if (!over.far) { over.far = s.pos.clone(); fx.clear(); if (over.win) { skinOf(s.n).set('glow', 1, Q.tones[1], '#ffffff'); me.n.speed = 1; me.n.rest = 'Idle'; me.n.play('PowerUp'); sound.play('beam'); sound.play('gather', { level: 260 }); } }
    const u = clamp((Q.t - FALL) / (GONE - FALL), 0, 1); if (over.win) { me.n.bone('Chest', a); b.copy(over.far).lerp(a, u * u * u); s.pos.copy(b); s.n.size?.(GIANT * (1 - 0.94 * smooth(u))); s.n.object.rotation.y += dt * 14 * u; if (Math.random() < dt * 40) { a.copy(b); a.y += 0.3; fx.spray(a.clone(), [Q.tones[1], '#ffffff'], { n: 5, speed: 2, life: 0.5, gravity: 0 }); } }
    me.n.update(dt); s.n.update(dt * 0.4); if (!over.win) me.pos.y = 0; skinOf(s.n).step(dt); fx.update(dt); if (Q.t >= GONE) out(); return true;
  };
  const giveBack = () => {
    const { me, s, kept, was } = Q; skinOf(s.n).clear(); skinOf(s.n).bare(); s.inMind = null; s.n.giant = 1; s.n.size?.(1); s.n.build?.to(Q.frame, true); s.n.size?.(1); fx.clear();
    if (!kept) return; for (const q of Q.hidden) q.visible = true; Object.assign(g, was); for (const [i, f] of [me, s].entries()) { const k = kept[i]; Object.assign(f, { hp: k.hp, shown: k.shown, full: k.full, energy: k.energy, dead: k.dead, risen: k.risen, ult: k.ult, big: k.big, name: k.name, grunt: k.grunt, foe: k.foe, want: null, combo: 0, away: 0, freeze: 0, doom: 0, casting: null, dazed: 0, safe: 0.4 }); f.pos.copy(k.pos).setY(0); f.n.object.rotation.set(0, k.yaw, 0); f.n.show(true); f.n.speed = 1; f.n.travel = true; f.n.rest = 'Idle'; f.n.play(k.dead ? 'KnockOut' : 'Idle'); if (k.dead) f.n.actions.KnockOut.time = f.n.moves.KnockOut.length || f.n.actions.KnockOut.getClip().duration; }
    for (const f of Q.others) { f.n.show(true); f.away = 0; }
  };
  const close = () => { const q = Q; if (!q) return null; if (q.hits) q.me.n.onHit = q.hits; giveBack(); g.sky.allowed = q.sky ?? g.sky.allowed; Q = null; place.set({ k: 0 }, 0); document.body.classList.remove('minding', 'inmind'); return q; };
  const out = () => { const { win } = Q.over, q = close(); sound.play('timebreak', { level: 100 }); motion.burst('#ffffff', 1); if (q.early && !win) { const n = q.kept[1].form; if (n) q.s.n.transform(n, { instant: true }); } onEnd(win, q.soul, q.early); };

  const api = {
    place, get on() { return !!Q; }, get inside() { return !!Q?.kept; }, get state() { return Q; }, get tried() { return tried; },
    get ready() { const r = g.rival; return able() && r.hp > 0 && r.hp <= WEAK * (r.full || 1000) && !!soulOf(r); },
    begin(foe) { close(); tried = false; allowed = !foe.net && !foe.trial && !foe.me && !foe.task && !foe.tale && !foe.gang; }, bite,
    enter(s, soul) { if (Q) return false; tried = true; g.auto?.on && g.auto.set(false); if (g.sky.on) g.sky.grounding(); Q = { me: g.hero, s, soul, early: false, phase: 'bite', t: 0, sky: g.sky.allowed }; g.sky.allowed = false; into(); return true; },
    decide, end() { close(); },
    // what the player presses, before the fight sees it. True: used up
    tap(k) { if (!Q) return false; if (Q.phase === 'rise' && Q.t > 0.5) { Q.t = RISE; if (/^(attack|heavy)$/.test(k)) Q.me.want = { k, t: 0.5 }; } return Q.phase !== 'mind' || /^(auto|ult|tag|team|fly|up|down|demon|bone|feed|human)$/.test(k); },
    press(f, k) { return !!Q?.kept && f === Q.s && /^(power|fly|ult)$/.test(k); },
    fell(who) { if (!Q?.kept) return false; if (Q.phase === 'mind') decide(who !== Q.me); return true; },
    // true while it has the time of the fight for itself
    frame(dt) {
      if (!Q) return false; if (Q.phase === 'bite') { g.time += dt; biting(dt); return true; } if (Q.phase === 'rise') { g.time += dt; rising(dt); return true; }
      if (Q.phase === 'end') { g.time += dt; if (ending(dt)) return true; } else { Q.t += dt; Q.left = clamp(Q.t / LIMIT, 0, 1); if (Q.left >= 1) decide(Q.s.hp / Q.s.full < Q.me.hp / Q.me.full); }
      const r = place.radius; for (const f of [Q.me, Q.s]) { const d = Math.hypot(f.pos.x, f.pos.z); if (d > r) { f.pos.x *= r / d; f.pos.z *= r / d; } } return false;
    },
    view(camAt, look, dt) {
      if (!Q) return false; const { me, s, over } = Q; if (Q.kept) { skinOf(s.n); if (Q.phase === 'mind' || Q.phase === 'end' && Q.t < FALL) skinOf(s.n).step(dt); const share = over ? over.win ? 1 : 0 : clamp(0.5 + 0.5 * (me.shown / me.full - s.shown / s.full), 0.04, 0.96), o = place.now.own; place.set({ k: Math.min(1, place.now.k + dt * 2.4), own: o + (share - o) * (1 - Math.exp(-dt * (over ? 3.4 : 2.2))), close: Q.left }, dt, [me.pos, s.pos]); }
      const k = Q.phase === 'bite' ? Q.hit ? 1 : 0 : Q.phase === 'rise' ? Q.t < 0.95 ? 2 : 3 : Q.phase === 'end' && Q.t >= FALL ? 4 : -1; if (k !== shot) { shot = k; since = 0; } since += dt; if (k < 0) return false; const u = calm ? 0 : since;
      if (k === 0) { camAt.copy(me.pos).addScaledVector(side, 2.4 - 0.5 * u).addScaledVector(dir, 0.4).setY(1.25); look.copy(me.pos).addScaledVector(dir, 0.6).setY(1.3); }                               // from the side as the jaws open
      else if (k === 1) { s.n.bone('Neck', a); camAt.copy(a).addScaledVector(side, 1.25 - 0.3 * u).addScaledVector(dir, 0.55).setY(a.y + 0.12); look.copy(a).addScaledVector(dir, -0.12); }                       // close on the bite
      else if (k === 2) { camAt.copy(s.pos).addScaledVector(dir, -2.5 + 0.35 * u).addScaledVector(side, 0.95).setY(0.32); s.n.bone('Head', a); look.copy(a).setY(a.y - 0.35); }                                      // on the water, up at the giant
      else if (k === 3) { camAt.copy(me.pos).addScaledVector(dir, -2.1 - 0.5 * u).addScaledVector(side, -1.15).setY(0.85 + 0.2 * u); look.copy(s.pos).setY(1.75); }                                             // over the shoulder: how small the player is
      else { camAt.copy(me.pos).addScaledVector(side, 2.9).addScaledVector(dir, 1.6 - 0.5 * u).setY(0.8); look.copy(me.pos).setY(over.win ? 1.25 : 0.7); } return true;
    },
  };
  return api;
}
