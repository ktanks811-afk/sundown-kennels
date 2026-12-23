// How a final form (final.js) fights: no race form, hybrid or beast does any of this.
//   const finals = fight.finals = makeFinals(fight);
//   finals.ready(f)        this fighter can fuse right now: once per fight, out of its race form; finals.press(f, k) does it and returns true when it took the button
//   finals.landed(f)       a blow of its own landed: the four other arms follow     finals.blocked(f, from), dodged(f), arrive(f), last(f, at), shot(f)
//   finals.step(f, dt)     every moment; finals.reset(f) at the start
// Everybody in the form has the arms and the tricks of all three bloods (race-tricks.js). On top comes one instinct out of eight, dna.way, drawn from the move this player used most:
//   0 attack: all four arms follow   1 heavy: the ground breaks   2 shot: five suns   3 special: it goes off twice   4 guard: a block hits back   5 dodge: time slows and they pay   6 teleport: half price, hits from every side   7 charge: heals
// Fighter code only asks way(f), which is -1 for everybody else.
import * as THREE from 'three';
import { FINAL } from './final.js';
export const FUSE = 0.6, wayOf = f => f.n?.form?.final ? f.n.form.final.way : -1;
const V = () => new THREE.Vector3();

export function makeFinals(fight) {
  const g = fight, limbs = f => f.n.aura.ctx?.limbs, tones = f => f.n.form.gear.trio.T, own = f => g.state === 'fight' && !f.dead && f.n.form?.final;
  const can = (f, reach) => own(f) && !f.foe.dead && !f.foe.away && !(f.foe.safe > 0) && f.pos.distanceTo(f.foe.pos) < reach;
  const hit = (f, dmg, react = 'HurtA', { reach = 3.2, ...more } = {}) => { if (!can(f, reach)) return false; f.foe.take(f, { dmg, react, freeze: 0.02, trick: true, skill: 'power', ...more }); f.combo++; f.comboT = 1.3; return true; };
  const soon = (f, t, act) => g.fx.later(t, () => { if (own(f)) act(); });
  // the other arms strike, one after the other
  const arms = (f, n, dmg, { gap = 0.055, react, end, reach = 3.4 } = {}) => { for (let i = 0; i < n; i++) soon(f, 0.05 + i * gap, () => { limbs(f)?.hit(); soon(f, 0.10, () => { if (!hit(f, dmg, i === n - 1 && end || react || (i % 2 ? 'HurtA' : 'HurtB'), { reach, heavy: i === n - 1 && !!end })) return; const c = f.foe.chest(V()).add(V().set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(0.5)), T = tones(f); g.fx.flash(c, T[1 + i % 2], 0.34, 0.1); g.fx.spray(c, [T[1 + i % 2], '#ffffff'], { n: 5, speed: 4 }); if (i % 2 === 0) g.sound?.play(end ? 'heavy' : 'hit'); }); }); };
  const suns = (f, n, dmg) => { const T = tones(f); for (let i = 0; i < n; i++) soon(f, 0.04 + i * 0.06, () => { const w = (i / (n - 1) - 0.5) * 2.4, p = f.pos.clone().add(V().set(Math.sin(w) * 1.3, 0, 0).applyQuaternion(f.n.object.quaternion)); p.y += 1.5 + Math.cos(w) * 0.9; g.fx.flash(p, T[i % 3], 0.5); g.sound?.play('shot'); g.fx.shot(p, () => f.foe.chest(V()), T[i % 3], 0.16, 14, (q, d) => { if (d > 0.6 || f.foe.away || f.foe.dead || f.foe.safe > 0) return false; g.fx.boom(q.clone(), [T[i % 3], '#ffffff'], 0.4); hit(f, dmg, 'HurtLow', { reach: 99 }); return true; }); }); };
  const quake = f => { const T = tones(f), p = f.pos.clone(); T.forEach((c, i) => soon(f, i * 0.07, () => g.fx.ring(p.clone().setY(p.y + 0.06), c, { size: 3 + 1.3 * i, life: 0.5, width: 0.18 }))); g.fx.boom(p.clone().setY(p.y + 0.6), T, 1.2); g.fx.dust(p.clone(), 1.8); g.shake(1.5); g.sound?.play('impact', { level: 200 }); if (!g.sky.on) g.wreck?.crater(p, 1.2); hit(f, 60, 'KnockDown', { reach: 3.8, heavy: true, pierce: true }); };
  const api = {
    reset(f) { f.ascended = false; f.n.dna = f.kin?.dna || null; f.sunk = 0; },
    ready: f => !!(f.kin?.dna && (!f.ascended || g.practice) && !f.side && f === g.player && !f.asleep && g.state === 'fight' && f.form?.race && !f.form.final && f.energy >= FUSE && f.free && !f.demon && !f.wild && !f.frozen && !g.lock && !g.scene && !g.realm && !g.demon?.out && !g.soulmind?.on && !g.sky.busy(f)),
    press(f, k) {
      if (g.ascend) return true; if (k !== 'power' || !api.ready(f)) return false; f.ascended = true; f.want = null; f.face(1); f.into = FINAL; f.n.dna = f.kin.dna;
      if (g.net) { f.energy = 1; f.n.transform(FINAL); g.emit('ascend', f, false); } else g.emit('ascend', f, true); return true;
    },
    landed(f, skill, S) {
      const w = wayOf(f); if (w < 0 || f.game.sky.on && f.game.sky.busy(f)) return; const down = f.foe.down;
      if (w === 0) { const all = f.combo > 0 && f.combo % 5 === 0; if (!down) arms(f, all ? 8 : 4, all ? 7 : 5, { gap: all ? 0.04 : 0.05, end: all ? 'Stagger' : null }); if (all) { g.shake(0.8); limbs(f)?.all(); } } else if (!down) arms(f, 2, skill === 'heavy' ? 9 : 6);
      if (w === 1 && skill === 'heavy' && g.time >= (f.sunk || 0)) { f.sunk = g.time + 1; soon(f, 0.12, () => quake(f)); }
    },
    shot(f) { if (wayOf(f) === 2) { limbs(f)?.all(); suns(f, 5, 11); } else if (wayOf(f) >= 0) limbs(f)?.hit(); },
    // the end of a special
    last(f, at) { if (wayOf(f) !== 3) return; const T = tones(f), p = at.clone(); T.forEach((c, i) => g.fx.later(0.35 + i * 0.1, () => { if (g.state === 'idle') return; g.fx.boom(p.clone().setY(p.y + 0.8), [c, '#ffffff'], 1.4 + 0.7 * i); g.fx.ring(p.clone().setY(p.y + 0.06), c, { size: 3 + 1.6 * i, life: 0.6, width: 0.2 }); g.shake(1.4); g.sound?.play(i === 2 ? 'impact' : 'burst', { level: 240 }); })); soon(f, 0.55, () => { if (f.foe.pos.distanceTo(p) < 5) hit(f, 80, 'KnockDown', { reach: 99, heavy: true }); }); },
    blocked(f, from) { if (wayOf(f) !== 4 || from !== f.foe || g.time < (f.sunk || 0)) return; f.sunk = g.time + 0.5; limbs(f)?.all(); g.fx.ring(f.chest(V()), tones(f)[0], { size: 1.8, life: 0.3, flat: false, dir: from.chest(V()) }); g.sound?.play('clang'); g.shake(0.6); soon(f, 0.08, () => hit(f, 30, 'Stagger', { reach: 2.8, heavy: true })); },
    dodged(f) { if (wayOf(f) !== 5 || g.time < (f.sunk || 0)) return; f.sunk = g.time + 0.9; g.slowmo(0.7); g.fx.flash(f.chest(V()), tones(f)[0], 1, 0.2); arms(f, 4, 14, { gap: 0.07, end: 'Launch', reach: 4.6 }); limbs(f)?.all(); },
    arrive(f) { if (wayOf(f) !== 6) return; const T = tones(f), c = f.foe.pos.clone(); for (let i = 0; i < 4; i++) soon(f, i * 0.07, () => { const a = i * Math.PI / 2 + 0.6, p = c.clone().add(V().set(Math.cos(a) * 1.5, 1, Math.sin(a) * 1.5)); g.fx.vanish(p.clone().setY(p.y - 1), T[i % 3]); g.fx.flash(p, T[i % 3], 0.7, 0.15); g.sound?.play('appear'); hit(f, 16, i === 3 ? 'KnockDown' : i % 2 ? 'HurtA' : 'HurtB', { reach: 4, heavy: i === 3 }); }); },
    // how much of a blow is left
    meet: (to, dmg) => wayOf(to) === 4 ? dmg * 0.75 : dmg,
    cheaper: (f, k) => { const w = wayOf(f); return w === 6 && k === 'vanish' ? 6 : w === 3 && k === 'special' ? 15 : 0; },
    step(f, dt) {
      const L = limbs(f); if (!L || !own(f)) return; const cur = f.n.current, guard = cur === 'Guard' || cur === 'GuardHit' ? 1 : 0, wide = f.charging || /^Sig|^Blast$|^T_/.test(cur) ? 1 : 0, k = 1 - Math.exp(-dt * 12); L.guard += (guard - L.guard) * k; L.wide += (wide - L.wide) * k;
      if (wayOf(f) === 7 && f.charging) { f.gain(dt * 0.3); const n = Math.min(dt * 45, (f.full || 1000) - f.hp); if (!f.puppet && n > 0) { f.hp += n; f.shown = Math.max(f.shown, f.hp); } if ((f.sunk = (f.sunk || 0) + dt) > 0.7) { f.sunk = 0; const T = tones(f), p = f.pos.clone(); g.fx.ring(p.setY(p.y + 0.1), T[Math.floor(Math.random() * 3)], { size: 3.2, life: 0.5, width: 0.14 }); g.sound?.play('fall'); hit(f, 14, 'HurtLow', { reach: 2.8 }); } }
    },
    // what the power button says
    word: f => api.ready(f) ? 'Final form' : '',
  };
  return api;
}
