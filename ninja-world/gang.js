// A fight against several at once: who the player is aiming at, whose turn it is to attack, and who jumps in when somebody falls.
//   fight.start({ gang: { list: [{ n, name, hp, level, weapon, boss }], reserve: [{ name, hp }], pair: true } })
// The first in the list is the camp's captain and uses the usual rival; the others are copies without signature attacks.
// Only one bandit attacks at a time (two in the strong camps), the others keep their distance and circle, so it stays fair.
import * as THREE from 'three';
import { puff } from './ninja-tricks.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, a = V(), b = V();
const START = [[0, 2.6], [-2.9, 3.4], [2.9, 3.4], [-4.6, 1.4], [4.6, 1.4]];

export class Gang {
  constructor(fight, { list, reserve = [], pair = false }, fighter) {
    this.g = fight; this.pair = pair; this.reserve = [...reserve]; this.total = list.length + reserve.length; this.beaten = 0; this.t = 0; this.turns = [];
    this.mob = list.map((m, i) => { const f = i ? fighter(m.n) : fight.rival; f.foe = fight.hero; f.ranks = fight.rival.ranks; f.victory = fight.rival.victory; f.own = null; this.enlist(f, m, i ? 0 : 1); f.pos.set(START[i][0], 0, START[i][1]); f.goal = null; f.face(1); return f; });
  }
  enlist(f, m, boss) { f.full = m.hp; f.reset(2, m.level || 1); f.name = m.name; f.grunt = !boss; f.tool = null; f.fallen = 0; f.gone = false; if (f.grunt) f.kin = null; f.ai = { t: 0.5 + R(), plan: 'circle', move: V(), guard: false, charge: false, hits: 0, side: R() < 0.5 ? 1 : -1 }; if (f.grunt) f.energy = 0.3; }
  // somebody else is hit by the player: they leave the protected one alone for a while
  anger(f) { if (this.g.ward && f.side) { f.mad = 4.5; f.prey = false; f.foe = this.g.hero; } }
  get left() { return this.total - this.beaten; } get living() { return this.mob.filter(f => !f.dead && !f.gone); }
  // whoever a blow of the player can reach
  get targets() { return this.living; }
  // the player's ninja turns to this one
  aim(f) { const g = this.g; if (!f || f === g.rival) return; g.rival = g.hero.foe = f; const T = g.hero.n.arms?.tricks; if (T?.act) T.act.foe = f; }
  near(from = this.g.hero.pos, stick = null) { let best = null, low = 1e9; for (const f of this.targets) { a.copy(f.pos).sub(from).setY(0); const d = a.length(); let s = d + (f.game !== this.g ? 1.2 : 0) + (f.down ? 2.5 : 0) + (f.away ? 3 : 0); if (stick && stick.lengthSq() > 0.1) s -= 3 * a.dot(stick) / (d || 1) / stick.length(); if (s < low) { low = s; best = f; } } return best; }
  // the one in front of a blow that would miss the one aimed at
  within(f, reach) { b.set(0, 0, 1).applyQuaternion(f.n.object.quaternion); return this.targets.find(o => { a.copy(o.pos).sub(f.pos).setY(0); const d = a.length(); return d < reach && a.dot(b) > 0.35 * d && !o.away && !o.down; }); }
  // everybody else close to where a blow lands is hit too, a little less
  splash(from, at, r, S, except, front = false) { b.set(0, 0, 1).applyQuaternion(from.n.object.quaternion); let n = 0; for (const o of this.targets) { if (o === except || o.away || o.down || o.safe > 0) continue; a.copy(o.pos).sub(at).setY(0); const d = a.length(); if (d > r || front && a.dot(b) < 0.3 * d) continue; o.take(from, { ...S, dmg: S.dmg * 0.65, freeze: 0 }); n++; } return n; }
  // true when the fight goes on
  fell(f) { if (!f.side) { this.aim(this.near()); return false; } this.beaten++; f.fallen = 0.0001; this.turns = this.turns.filter(o => o !== f); if (!this.left) return false; this.g.emit('down', f, this.left); this.g.sound?.play('ko'); this.g.slowmo(0.18); return true; }
  step(dt) {
    const g = this.g, h = g.hero, fight = g.state === 'fight';
    for (const f of this.mob) if (f.fallen && !f.gone && (f.fallen += dt) > 1.7 && fight) {                      // the beaten one is gone in a puff; the next one jumps in from the edge
      puff(g.fx, f.pos, 1); f.n.show(false); f.gone = true; if (!f.grunt || !this.reserve.length) continue; const m = this.reserve.shift(); this.enlist(f, m, 0); f.n.batter(0, 0); a.copy(h.pos).setY(0); const w = a.lengthSq() > 1 ? Math.atan2(-a.x, -a.z) + R() - 0.5 : R() * 6.28; f.pos.set(Math.sin(w) * 7, 0, Math.cos(w) * 7); f.face(1); puff(g.fx, f.pos, 1.2); g.sound?.play('appear'); f.safe = 0.5;
    }
    if (!fight) return; const L = this.living;
    // aim: whoever is attacking, else keep the one in front until another is clearly closer
    const now = g.rival, ready = !h.attacking && !(h.n.current === 'Art') && !h.casting; if (now.dead || now.gone) this.aim(this.near(h.pos, h.move)); else if (ready && !h.away) { const danger = L.find(f => f !== now && f.attacking && f.pos.distanceTo(h.pos) < 2.6); if (danger && !now.attacking) this.aim(danger); else { const c = this.near(); if (c && c !== now && c.pos.distanceTo(h.pos) + 1.1 < now.pos.distanceTo(h.pos) + (now.down ? 2.5 : 0)) this.aim(c); } }
    if (g.ward) for (const f of L) { if (f.mad > 0) f.mad -= dt; f.prey = !(f.mad > 0); f.foe = f.prey ? g.ward : h; }
    // whose turn it is
    this.turns = this.turns.filter(f => !f.dead && !f.gone && !f.down && !f.prey); const max = this.pair && L.length > 2 ? 2 : 1;
    if ((this.t -= dt) <= 0) { this.t = 1.8 + R() * 1.6; if (this.turns.length && L.length > 1) this.turns.shift(); }
    while (this.turns.length < max) { const c = L.filter(f => !this.turns.includes(f) && !f.down && !f.prey); if (!c.length) break; const f = c[Math.floor(R() * c.length)]; f.ai.t = 0; f.ai.plan = 'close'; this.turns.push(f); }
  }
  // somebody is being protected (fight.ward): everybody goes for them until the player hits back, which turns that one on the player for a while
  hunt(f, dt) {
    const A = f.ai, w = this.g.ward, to = a.copy(w.pos).sub(f.pos).setY(0), d = to.length() || 1; to.divideScalar(d); A.move.set(0, 0, 0); A.guard = A.charge = false; if (this.g.state !== 'fight' || w.dead) return A; A.t -= dt;
    if (d > 1.35 + (f.armed ? f.weapon.reach * 0.6 : 0)) A.move.copy(to).multiplyScalar(d > 3 ? 0.7 : 1); else if (A.t <= 0 && f.free && !w.down) { f.press('attack'); A.t = 1.5 + R() * 1.1; } for (const o of this.living) if (o !== f) { b.copy(f.pos).sub(o.pos).setY(0); const q = b.length(); if (q < 1.4) A.move.addScaledVector(b, (1.4 - q) / (q || 1)); } if (A.move.length() > 1) A.move.normalize(); return A;
  }
  // the protected one keeps away from whoever is close, but not far from their place
  shy(w) { const f = this.near(w.pos), m = b.set(0, 0, 0).clone(); if (f) { w.foe = f; a.copy(w.pos).sub(f.pos).setY(0); const d = a.length(); if (d < 2) m.addScaledVector(a, 0.5 / (d || 1)); } a.copy(w.home).sub(w.pos).setY(0); if (a.length() > 1.6) m.addScaledVector(a, 0.35); return m.clampLength(0, 0.6); }
  // the ones whose turn it is not: a loose circle round the player
  wait(f, dt) {
    const A = f.ai, h = this.g.hero, want = 3.4 + 0.5 * (this.mob.indexOf(f) % 2), to = a.copy(h.pos).sub(f.pos).setY(0), d = to.length() || 1; to.divideScalar(d); A.move.set(0, 0, 0); A.charge = false; if (f.dead || this.g.state !== 'fight') { A.guard = false; return A; }
    if ((A.t -= dt) < 0) { A.t = 0.8 + R() * 1.6; A.side = R() < 0.5 ? 1 : -1; A.stroll = R() < 0.65; A.guarding = R() < 0.25 + 0.15 * this.g.difficulty; }
    A.guard = d < 2.3 && h.attacking && A.guarding; if (d > want + 0.5) A.move.copy(to).multiplyScalar(Math.min(1, d - want)); else if (d < want - 0.8) A.move.copy(to).multiplyScalar(-0.75); else if (A.stroll) A.move.set(to.z, 0, -to.x).multiplyScalar(0.5 * A.side);
    for (const o of this.living) if (o !== f) { b.copy(f.pos).sub(o.pos).setY(0); const q = b.length(); if (q < 2) A.move.addScaledVector(b, (2 - q) / (q || 1) * 0.6); } if (A.move.length() > 1) A.move.normalize(); return A;
  }
}
