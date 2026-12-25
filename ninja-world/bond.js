// What makes each weapon its own, and the bond between a ninja and one weapon.
//   GIFTS.katana                 what a weapon can do that no other can, for anybody who holds it: its name, a few words, how it works is below
//   STAGES[2]                    what each of the five stages of a bond gives
//   G.bond.bind('katana')        ties the ninja to a weapon they own; false when it cannot be paid. The first bond is free, a change costs AGAIN coins
//   G.bond.stage, .id, .part     the bond now: 0 to 5, which weapon, how far to the next stage (0 to 1)
//   G.bond.feed(120)             damage dealt with that weapon. Returns the new stage when one is reached, or 0
//   G.bond.line                  'katana3fd4', weapon, stage, mood and how grown the demon in it is (demon-blade.js), what other players get to know; readBond() reads it
// Only one weapon is bound at a time. The others sleep and keep what they had. Saved in ninja-game-v1 as bond.
// Every stage makes its blows stronger too (POWER); awake it hits 30% harder and its ninja takes a fifth less.
// It eats every soul with its ninja: what grows on it is in graft.js.
//   G.bond.mood, .moods          MOODS: fed (f) hits harder, restless (h) hums until its first blood and that blow hits hardest, stubborn (s) holds back until it has bitten a few times, content ('')
//   G.bond.fought(used, won)     after every fight: winning with it feeds it, fighting with another weapon leaves it on the shelf. Time alone does nothing to it
//   G.bond.ate()                 a soul was eaten: it is full, and grows a little
// tie(f) is 0 while a weapon is quiet, which happens to the loser of a weapon clash (blade-lock.js). oneBody(f): at the last stage, in a form, weapon and arm are one: it hits harder, stays awake longer and cannot be made quiet.
// In a fight (ninja-fight.js calls these): bondReset, sharpen (a blow about to land), through (what a guard lets by), struck (after it landed), bondLive.
// Online both phones work these out for themselves; only `awake` travels, as flag 256, because the count of hits can differ.
import * as THREE from 'three';
import { WEAPONS } from './ninja-weapons.js';
import { hue } from './ninja-techfx.js';
import { aloft } from './combo.js';
export const AGAIN = 300, NEED = [0, 4000, 14000, 40000, 100000], AWAKE = 256, WAKE = 10, POWER = [1, 1.04, 1.10, 1.14, 1.18, 1.25];
export const GIFTS = {
  katana: { name: 'Answer', text: 'Hits hard after a dodge' }, twin: { name: 'Bleeding', text: 'Every cut keeps bleeding' }, great: { name: 'Shield splitter', text: 'Cuts through a guard' }, naginata: { name: 'Long blade', text: 'Stronger from a distance' },
  staff: { name: 'Flow', text: 'Hits fill your energy' }, club: { name: 'Bone crack', text: 'Heavy hits leave them weak' }, sickle: { name: 'Energy thief', text: 'Every hit steals energy' }, chucks: { name: 'Rhythm', text: 'Stronger with every hit in a row' },
  ki: { name: 'Overcharge', text: 'Stronger with full energy' }, living: { name: 'Hunger', text: 'Drinks health from every cut' }, shuriken: { name: 'Falling star', text: 'Stronger against somebody in the air' },
};
export const STAGES = [null, { name: 'Bound', text: 'Its gift is half again as strong' }, { name: 'Blood mark', text: 'It glows and hits 10% harder' }, { name: 'Awakening', text: 'Enough hits wake it in a fight' }, { name: 'True name', text: 'Its special costs a third less' }, { name: 'One body', text: 'Awake, heavy hits strike twice. In a form it grows into your arm' }];
export const TRUE = { katana: 'Last moon', twin: 'Two hungers', great: 'Mountain oath', naginata: 'Sky thread', staff: 'Old friend', club: 'Grave bell', sickle: 'Red leash', chucks: 'Quick prayer', ki: 'First dawn', living: 'Own blood', shuriken: 'Fallen star' };
const ripe = xp => NEED.filter(n => xp >= n).length, V = () => new THREE.Vector3();
export const readBond = v => { const m = /^([a-z]{2,8})([1-5])([fhs]?)(?:d([1-5]))?$/.exec(v || ''); return m && m[1] in GIFTS ? { id: m[1], stage: +m[2], mood: m[3], demon: +m[4] || 0 } : null; };
export const MOODS = { f: { name: 'Fed', text: 'Hits harder', at: 0.8 }, '': { name: 'Content', text: 'Calm in your hand', at: 0.45 }, h: { name: 'Restless', text: 'Wants blood: its first cut bites hard', at: 0.22 }, s: { name: 'Stubborn', text: 'You left it on the shelf', at: 0 } };
const moodAt = v => v >= MOODS.f.at ? 'f' : v >= MOODS[''].at ? '' : v >= MOODS.h.at ? 'h' : 's', SULK = 8;

// ---------- in a fight
const bound = f => !!f.bond && f.weapon?.id === f.bond.id;
export const tie = f => bound(f) && !(f.quiet > 0) ? f.bond.stage : 0;
export const oneBody = f => bound(f) && f.bond.stage >= 5 && !!f.form && !f.n.transforming;
// how it feels in this fight: restless until it has drawn blood, stubborn until it has bitten often enough
export const mood = f => { const m = bound(f) ? f.bond.mood || '' : ''; return m === 'h' && f.bites > 0 || m === 's' && f.bites >= SULK ? '' : m; };
// it goes quiet: no gift beyond the plain one, no glow, no waking
export function hush(f, t = 10) { if (!bound(f) || oneBody(f)) return false; f.quiet = t; f.wake = f.woken = 0; const g = f.game, p = f.n.arms.tip(V()); g.sound?.play('down'); g.fx.spray(p, ['#5a5570', '#2a2638'], { n: 22, speed: 2, gravity: 3, life: 0.8, size: 0.05 }); g.emit('quiet', f, f.n.arms); return true; }
// the other half of a fused weapon brings its gift along, see fuse.js
const bound2 = f => f.weapon && f.n?.arms?.id === f.weapon.id ? f.n.arms.fused : null;
const might = f => (tie(f) ? 1.5 : 1) * (f.woken > 0 ? 1.3 : 1), second = f => bound2(f)?.base, holds = (f, id) => f.weapon?.id === id || second(f) === id;
export const bondReset = f => { Object.assign(f, { keen: 0, gash: 0, gashT: 0, gashK: 1, crack: 0, crackK: 0, wake: 0, woken: 0, quiet: 0, bites: 0, fang: 0, thrum: 0.4, merged: false }); if (f.n.arms) f.n.arms.awake = f.n.arms.quiet = f.n.arms.restless = false; };
export const reachOf = f => f.woken > 0 && tie(f) ? 1.25 : 1;
export const ready = f => { if (holds(f, 'katana')) f.keen = 2.5; };      // it got out of the way: the next cut answers
export function sharpen(from, to, dmg, S, cut) {
  if (to.crack > 0) dmg *= 1 + to.crackK; if (to.woken > 0) dmg *= 0.8; if (!cut) return dmg; const k = might(from);
  if (holds(from, 'katana') && from.keen > 0) { from.keen = 0; dmg *= 1 + 0.5 * k; from.game.fx.flash(to.chest(V()), '#ffffff', 0.9); }
  if (holds(from, 'naginata') && Math.hypot(from.pos.x - to.pos.x, from.pos.z - to.pos.z) > 1.6) dmg *= 1 + 0.2 * k;
  if (holds(from, 'chucks')) dmg *= 1 + Math.min(0.3, 0.03 * from.combo) * k; if (holds(from, 'ki')) dmg *= 1 + 0.22 * k * from.energy; if (holds(from, 'shuriken') && aloft(to)) dmg *= 1 + 0.25 * k;
  dmg *= POWER[tie(from)]; if (from.fang > 0) dmg *= 1.35; if (tie(from) && from.bond.demon && !from.game.net) dmg *= 1 + 0.02 * from.bond.demon; if (tie(from)) { const m = mood(from); dmg *= m === 'f' ? 1.08 : m === 'h' ? 1.35 : m === 's' ? 0.9 : 1; } if (oneBody(from)) dmg *= 1.08; if (from.woken > 0) dmg *= 1.3; return dmg;
}
export const through = (from, cut, k) => cut && holds(from, 'great') ? Math.max(k, Math.min(0.75, 0.35 * might(from))) : k;
export function struck(from, to, dmg, S, cut, guard) {
  if (!cut || S.echo || !(dmg > 0)) return; const g = from.game, k = might(from), t = tie(from);
  if (holds(from, 'living') && !from.puppet && !from.dead) { from.hp = Math.min(from.full || 1000, from.hp + Math.min(dmg, to.hp) * 0.07 * k); from.shown = Math.max(from.shown, from.hp); } if (guard) return;
  if (t) { const m = mood(from); from.bites++; if (m === 'h') { const at = to.chest(V()); g.sound?.play('gush'); g.fx.spray(at, ['#d4102c', '#ff4a5e'], { n: 30, speed: 4, size: 0.045, gravity: 8, life: 0.7 }); g.fx.flash(at, from.n.arms.hue || '#ff4a5e', 1); g.shake(0.6); } if (m && !mood(from)) g.emit('eased', from, m); }
  if (holds(from, 'twin')) { to.gash = Math.min(6, (to.gash || 0) + 1); to.gashT = 4; to.gashK = k; }
  if (holds(from, 'staff')) from.gain(0.022 * k); if (holds(from, 'sickle')) { const e = Math.min(to.energy, 0.02 * k); if (!to.puppet) to.energy -= e; from.gain(e); }
  if (holds(from, 'club') && S.heavy) { if (!(to.crack > 0)) g.fx.ring(to.chest(V()), '#ffffff', { size: 1.2, life: 0.3, flat: false, dir: from.chest(V()) }); to.crack = 4; to.crackK = 0.1 * k; }
  if (t < 3) return; if (from.woken > 0) {
    if (t >= 5 && S.heavy) g.fx.later(0.16, () => { if (to.dead || to.away || from.dead || g.state !== 'fight') return; const at = to.chest(V()); g.fx.flash(at, from.n.arms.color, 0.8); g.fx.ring(at, from.n.arms.color, { size: 1.6, life: 0.25, flat: false, dir: from.chest(V()) }); g.sound?.play('slash'); to.take(from, { dmg: 26, react: 'HurtLow', freeze: 0.02, metal: true, special: true, cut: from.weapon.edge, echo: true }); });
  } else if (!from.puppet && (from.wake = Math.min(1, from.wake + (S.heavy ? 0.14 : 0.09) * (mood(from) === 's' ? 0.5 : 1))) >= 1) rouse(from);
}
// the weapon wakes: bigger, longer and burning for a while
export function rouse(f) {
  f.wake = 0; f.woken = WAKE; const g = f.game, A = f.n.arms, c = A.hue || A.color; A.awake = true; A.sheen = 0; g.sound?.play('burst', { level: 120 }); g.sound?.play('heartbeat'); g.fx.boom(A.tip(V()), [c, '#ffffff'], 1.3); g.fx.ring(f.pos.clone().setY(f.pos.y + 0.05), c, { size: 3.4, life: 0.6, width: 0.16 }); g.shake(1); if (!f.side) g.slowmo(0.45); g.emit('woke', f, A);
}
export function bondLive(f, dt) {
  if (f.keen > 0) f.keen -= dt; if (f.crack > 0) f.crack -= dt;
  if (f.gash > 0) { if ((f.gashT -= dt) <= 0) f.gash = 0; else if (!f.puppet && !f.dead && f.game.state === 'fight' && f.hp > 1) { f.hp = Math.max(1, f.hp - 1.5 * f.gash * f.gashK * dt); if ((f.drip = (f.drip || 0) - dt) < 0) { f.drip = 0.35; f.game.fx.spray(f.chest(V()), ['#d4102c', '#8a0a1c'], { n: 2 + f.gash, speed: 1.6, size: 0.03, gravity: 9, life: 0.5 }); } } }
  const one = oneBody(f), A = f.n.arms; if (f.quiet > 0) f.quiet -= dt; if (!f.puppet && f.woken > 0 && ((f.woken -= dt * (one ? 0.6 : 1)) <= 0 || !tie(f) || f.dead)) f.woken = 0;
  if (one !== f.merged) { f.merged = one; if (one && !f.dead) { const g = f.game, p = f.n.bone('RightHand', V()), c = A.hue || A.color; g.sound?.play('gush'); g.sound?.play('heartbeat'); g.fx.spray(p, ['#d4102c', c, '#2a0b14'], { n: 34, speed: 3.4, size: 0.05, gravity: 6, life: 0.8 }); g.fx.boom(p, [c, '#ffffff'], 0.9); if (!f.side) g.emit('onebody', f, A); } }
  if (!A) return; A.awake = f.woken > 0; A.quiet = f.quiet > 0; const hungry = f.game.state === 'fight' && !f.dead && !A.quiet && mood(f) === 'h'; A.restless = hungry; if (hungry && (f.thrum -= dt) < 0) { f.thrum = 1.15; if (!f.side) f.game.sound?.play('thrum'); f.game.fx.ring(A.tip(V()), A.hue || A.color, { size: 0.7, life: 0.4, flat: false, dir: f.foe.chest(V()) }); }
}
// what the other phone says about its weapon
export const bondHear = (f, on) => { if (on && !(f.woken > 0) && tie(f) >= 3) rouse(f); else if (!on) f.woken = 0; };

// ---------- the player's own
export function makeBond(G, kept) {
  const A = G.armory, xp = {}, feel = {}, CALM = 0.6; let on = '', free = true;
  const read = s => { if (!s || typeof s !== 'object') return; for (const id in GIFTS) { const n = Math.round(+s.xp?.[id]) || 0; if (n > 0) xp[id] = Math.max(xp[id] || 0, n); const m = s.feel?.[id]; if (Number.isFinite(m) && !(id in feel)) feel[id] = Math.min(1, Math.max(0, m)); } if (s.free === false) free = false; if (!on && s.on in GIFTS && A.owned.has(s.on)) on = s.on; };
  const api = {
    get id() { return on; }, get stage() { return on ? ripe(xp[on] || 0) : 0; }, get price() { return free ? 0 : AGAIN; }, get line() { return on ? on + api.stage + api.mood + (G.demon?.inBlade ? `d${G.demon.stage}` : '') : ''; }, get mood() { return on ? moodAt(feel[on] ?? CALM) : ''; }, get color() { return hue(G.power)[0]; },
    of: id => id === on || xp[id] > 0 ? ripe(xp[id] || 0) : 0, get part() { return api.partOf(on); }, partOf(id) { const n = xp[id] || 0, s = ripe(n); return s >= 5 ? 1 : (n - NEED[s - 1]) / (NEED[s] - NEED[s - 1]); },
    can: id => id in GIFTS && id !== on && A.owned.has(id) && A.coins >= api.price,
    bind(id) { if (!api.can(id) || !free && !A.pay(AGAIN)) return false; free = false; on = id; feel[id] = Math.max(feel[id] ?? 0, CALM); A.use(id); G.save(); A.refresh(); return true; },
    feed(n) { if (!on || !(n > 0)) return 0; const was = api.stage; xp[on] = (xp[on] || 0) + n; const now = api.stage; if (now === was) return 0; G.save(); A.refresh(); return now; },
    // winning with it is food, any fight makes it a little hungrier, and another weapon in your hand makes it sulk
    fought(used, won) { if (!on) return; feel[on] = Math.min(1, Math.max(0, (feel[on] ?? CALM) + (used ? won ? 0.12 : -0.08 : -0.16))); G.save(); },
    ate() { if (!on) return 0; feel[on] = 1; return api.feed(600); },
    // blood on the blade: the bond is made where the ninja stands
    ritual(id, { shake = () => {} } = {}) {
      if (!api.bind(id)) return false; const { hero, fx, sound, motion } = G, hand = () => hero.bone('RightHand', V()), c = api.color; hero.rest = 'Idle'; if (hero.free) hero.play('Guard'); sound.play('slash'); sound.play('heartbeat');
      fx.later(0.12, () => { fx.spray(hand(), ['#d4102c', '#ff4a5e'], { n: 26, speed: 2.6, size: 0.04, gravity: 7, life: 0.7 }); shake(0.5); }); fx.later(0.6, () => sound.play('heartbeat'));
      fx.later(1.0, () => { const p = hero.object.position.clone(); p.y += 0.05; A.arms.sheen = 0; fx.boom(A.arms.tip(V()), [c, '#ffffff'], 1.5); fx.ring(p, c, { size: 3.6, life: 0.7, width: 0.16 }); fx.ring(p.clone(), '#d4102c', { size: 2.2, life: 0.5 }); sound.play('burst', { level: 100 }); motion.burst(c, 1); shake(1.6); hero.play('Flourish'); }); return true;
    },
    keep: () => ({ bond: { on, free, xp: Object.fromEntries(Object.entries(xp).map(([k, v]) => [k, Math.round(v)])), feel: Object.fromEntries(Object.keys(GIFTS).filter(k => k in feel).map(k => [k, Math.round(feel[k] * 100) / 100])) } }), join: s => { read(s?.bond); A.refresh(); },
  };
  // a soul went into its ninja: the weapon bites too, and changes shape the moment the body does
  const bite = (n, strain) => { const { fx, sound } = G, W = n.arms; if (!on || !W?.tie || !W.model) return; W.graft.gulp(strain); const p = W.tip(V()).lerp(n.bone('RightHand', V()), 0.45), c = W.hue; sound.play('gush'); sound.play('heartbeat'); fx.boom(p, [c, '#ffffff'], 1.2); fx.spray(p, ['#d4102c', c, '#2a0b14'], { n: 30, speed: 3.4, size: 0.05, gravity: 6, life: 0.8 }); };
  G.onMutate = (n, strain) => { if (n === G.hero) bite(n, strain); }; G.onEaten = () => { api.ate(); const f = G.duel?.fight?.player; if (f?.bond && G.duel.on) f.bond = A.arms.bond(); };
  read(kept); A.arms.bond = () => on ? { id: on, stage: api.stage, hue: api.color, mood: api.mood, demon: G.demon?.inBlade ? G.demon.stage : 0 } : null; return api;
}
