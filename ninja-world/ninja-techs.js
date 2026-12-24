// The learned powers in a fight: what they do, their moves, and what they leave on whoever they hit. Looks are in ninja-techfx.js, names and prices in techs.js.
//   teachTechs(ninja)           gives a fighter the moves, named T_<id>; they work with every weapon
//   fighter.techs               the ids on the three power buttons;  fighter.press('t:0')  uses the first one,  press('t:palm')  a certain one
//   fighter.press('t:swap')     changes to fighter.second, in the middle of a combo with a bonus blow
// ninja-fight.js calls the rest: techReset, techPress, techStrike, techTick, techStats, proc, bank, beamLock, lockTick, techThink, techFlags, techHear.
// Online the move's name is all that travels: each phone plays the other one's power out here and decides what it does to its own ninja.
import * as THREE from 'three';
import { Poser, REST } from './ninja-poses.js';
import { TECHS, elementOf } from './techs.js';
import { buildWeapon, WEAPONS } from './ninja-weapons.js';
import * as X from './ninja-techfx.js';
import * as B from './blade-lock.js';
import { puff, tornado } from './ninja-tricks.js';
import { ARTELS, artOf, mixId } from './art-names.js';
import { artCast, leave } from './arts.js';
export const hue = X.hue;
const { V, UP, ease } = X, a = V(), b = V(), R = Math.random, clamp = THREE.MathUtils.clamp;

// ---------- the moves
const S = { ...REST, hip: [0, -0.07, 0], fl: [0.15, 0.24, 14, 0, 0], fr: [-0.17, -0.24, -42, 0, 8], r: [-0.20, 1.10, 0.30], l: [0.20, 1.16, 0.32], w: [0, 0.8, 0.5] }, k = (t, ...p) => Object.assign({ ...S }, ...p, { t }), end = (t, ...p) => ({ ...k(t, ...p), hold: true });
const WIDE = { fl: [0.27, 0.10, 24, 0, 0], fr: [-0.27, -0.08, -28, 0, 0], yaw: 0, twist: 0 }, LUNGE = { yaw: 22, twist: 18, lean: 20, hip: [0, -0.22, 0.10], fl: [0.17, 0.46, 6, 0, 0], fr: [-0.17, -0.46, -30, 0, 40] };
const MOVES = {
  // one hand over the face, then it all breaks out
  cursed: { len: 1.05, hit: 0.56, cancel: 0.92, keys: () => { const c = { ...WIDE, hip: [0, -0.26, 0], lean: 30, nod: 34, r: [-0.03, 1.36, 0.36], l: [0.26, 0.90, 0.22], w: [0.5, 0.85, 0.1] }, o = { ...WIDE, hip: [0, -0.12, 0], lean: -20, nod: -30, r: [-0.62, 1.18, -0.08], l: [0.62, 1.18, -0.08], w: [-0.8, 0.5, 0.2] }; return [k(0), k(0.2, c), end(0.40, c, { hip: [0, -0.30, 0], lean: 33 }), k(0.56, o), end(0.74, o, { lean: -22 }), end(1.05)]; }, tricks: [[0.5, 'blur', { t: 0.3 }]] },
  // the free hand runs along the blade and lights it
  infuse: { len: 0.86, hit: 0.46, cancel: 0.66, keys: () => { const h = { yaw: -30, twist: -14, r: [-0.24, 1.26, 0.34], w: [0.93, 0.32, 0.14], e: [0, 0, 1], hip: [0, -0.12, 0], look: 14, nod: -4 }; return [k(0), k(0.14, h, { l: [-0.10, 1.32, 0.42] }), k(0.44, h, { l: [0.52, 1.56, 0.36], twist: 4 }), k(0.56, { yaw: 10, twist: 26, r: [-0.52, 1.42, 0.30], w: [-0.55, 0.80, 0.20], l: [0.40, 1.02, 0.05], hip: [0, -0.15, 0.03] }), end(0.86)]; } },
  // both hands turn the ball at the hip, then one drives it home
  palm: { len: 1.62, hits: [0.74, 0.84, 0.94, 1.04, 1.20], cancel: 1.42, keys: () => { const c = { yaw: -46, twist: -26, hip: [0, -0.20, -0.06], lean: 14, look: 44, fl: [0.18, 0.34, 10, 0, 0], fr: [-0.20, -0.30, -54, 0, 0], w: [0.1, 0.2, -1] }, go = { ...LUNGE, r: [-0.05, 1.28, 0.64], l: [0.34, 1.08, -0.34], w: [-0.1, 0.9, 0.3], look: -10 }; return [k(0), ...[0, 1, 2, 3].map(i => k(0.14 + i * 0.11, c, { r: [-0.36, 0.98 + 0.03 * (i % 2), 0.0], l: [-0.30 + 0.10 * Math.cos(i * 2.4), 1.10 + 0.07 * Math.sin(i * 2.4), 0.18] })), k(0.58, c, { hip: [0, -0.26, 0.02], lean: 30, r: [-0.40, 0.98, -0.20], l: [0.20, 1.2, 0.45] }), k(0.72, go), ...[0.84, 0.94, 1.04].map((t, i) => k(t, go, { r: [-0.05 + 0.02 * (i % 2), 1.28, 0.62 + 0.03 * (i % 2)] })), k(1.12, go, { twist: 6, r: [-0.10, 1.24, 0.50] }), k(1.20, go, { twist: 34, lean: 26, r: [0.0, 1.32, 0.70] }), end(1.36, go, { twist: 32, r: [0.0, 1.32, 0.68] }), end(1.62)]; }, tricks: [[0.52, 'blur', { t: 0.3, gap: 0.03 }]] },
  // breath in, hand at the hip, one drawing cut
  breath: { len: 1.75, hits: [0.80, 0.98, 1.18], cancel: 1.45, keys: () => { const c = { yaw: 38, twist: 30, look: -40, hip: [0, -0.26, 0], lean: 18, fl: [0.22, 0.38, 10, 0, 0], fr: [-0.20, -0.36, -40, 0, 10], r: [0.20, 0.98, 0.22], l: [0.28, 0.96, 0.08], w: [0.50, -0.25, -0.80], e: [0, -1, 0] }, o = { ...LUNGE, yaw: -40, twist: -46, look: 30, r: [-0.66, 1.36, 0.22], w: [-0.92, 0.30, -0.10], e: [0, 0.3, 1], l: [0.34, 1.0, -0.12] }; return [k(0), k(0.24, { yaw: 0, twist: 0, lean: -12, nod: -18, hip: [0, 0.0, 0], r: [-0.34, 1.12, 0.10], l: [0.34, 1.12, 0.10] }), k(0.46, c), end(0.70, c, { hip: [0, -0.30, 0], lean: 22 }), k(0.775, { ...LUNGE, r: [-0.02, 1.20, 0.60], w: [-0.1, 0.1, 1], e: [-1, 0, 0], l: [0.34, 1.0, 0] }), k(0.86, o), end(1.10, o), end(1.38, o, { hip: [0, -0.20, 0.08] }), end(1.75)]; }, edge: [[0.72, 0.88, 'r']], tricks: [[0.68, 'blur', { t: 0.32, gap: 0.03 }]] },
  // a hand up, and everything stops when it closes
  freeze: { len: 1.05, hit: 0.52, cancel: 0.84, keys: () => { const u = { ...WIDE, r: [-0.12, 1.96, 0.12], w: [0, 1, 0], l: [0.32, 0.98, 0.0], look: 0, nod: -14, hip: [0, 0.03, 0], lean: -6 }, o = { yaw: 24, twist: 22, lean: 10, hip: [0, -0.16, 0.05], r: [-0.05, 1.44, 0.66], w: [-0.2, 0.95, 0.15], l: [0.36, 1.0, -0.2], fl: [0.18, 0.34, 8, 0, 0], fr: [-0.2, -0.34, -40, 0, 14] }; return [k(0), k(0.24, u), end(0.42, u), k(0.52, o), end(0.76, o), end(1.05)]; } },
  // arms thrown wide, then crossed and pulled tight
  threads: { len: 1.55, hits: [0.40, 1.10], cancel: 1.34, keys: () => { const c = { ...WIDE, r: [0.12, 1.32, 0.34], l: [-0.12, 1.26, 0.40], w: [0.7, 0.7, 0.1], lean: 14, hip: [0, -0.14, 0] }, o = { ...WIDE, r: [-0.66, 1.44, 0.24], l: [0.66, 1.44, 0.24], w: [-0.9, 0.4, 0.2], lean: -8, hip: [0, -0.10, 0], nod: -6 }; return [k(0), k(0.22, c), k(0.40, o), end(0.72, o, { r: [-0.60, 1.50, 0.30], l: [0.60, 1.50, 0.30] }), k(0.92, o, { r: [-0.66, 1.62, 0.10], l: [0.66, 1.62, 0.10], lean: -14 }), k(1.10, c, { hip: [0, -0.26, 0.04], lean: 26, r: [0.26, 1.06, 0.40], l: [-0.26, 1.04, 0.46] }), end(1.30, c, { hip: [0, -0.24, 0.04], lean: 24, r: [0.26, 1.06, 0.40], l: [-0.26, 1.04, 0.46] }), end(1.55)]; } },
  // two fingers past the eye
  copy: { len: 0.95, hit: 0.72, cancel: 0.90, keys: () => { const h = { yaw: -16, twist: -8, look: 6, r: [-0.05, 1.60, 0.24], w: [0.6, 0.8, 0], l: [0.24, 1.02, 0.18], hip: [0, -0.10, 0], nod: 12 }; return [k(0), k(0.18, h), k(0.46, h, { r: [-0.20, 1.62, 0.20], nod: -6 }), end(0.72, h, { r: [-0.32, 1.50, 0.22], nod: -10 }), end(0.95)]; } },
  // a sign with both hands, and the world closes
  realm: { len: 1.5, hit: 0.80, cancel: 1.28, keys: () => { const c = { ...WIDE, r: [-0.05, 1.24, 0.36], l: [0.05, 1.27, 0.37], w: [0.1, 1, 0.1], nod: 12, hip: [0, -0.10, 0] }; return [k(0), k(0.24, c, { r: [-0.30, 1.30, 0.26], l: [0.30, 1.30, 0.26] }), k(0.38, c), end(0.64, c, { nod: 18 }), k(0.80, { ...WIDE, r: [-0.50, 1.06, 0.26], l: [0.50, 1.06, 0.26], w: [-0.6, -0.5, 0.6], hip: [0, -0.30, 0.02], lean: 12, nod: -16 }), end(1.12, { ...WIDE, r: [-0.52, 1.10, 0.24], l: [0.52, 1.10, 0.24], w: [-0.6, -0.5, 0.6], hip: [0, -0.26, 0], lean: 6, nod: -18 }), end(1.5)]; } },
  // one element in each hand, pressed together overhead and thrown
  fuse: { len: 2.05, hit: 1.34, cancel: 1.85, keys: () => { const o = { ...WIDE, r: [-0.62, 1.34, 0.16], l: [0.62, 1.34, 0.16], w: [-0.7, 0.7, 0.2], lean: -6, nod: -8 }, u = { ...WIDE, r: [-0.13, 1.98, 0.12], l: [0.13, 1.98, 0.12], w: [0, 1, 0], lean: -10, nod: -24, hip: [0, -0.02, 0] }, t = { ...LUNGE, yaw: 0, twist: 0, r: [-0.10, 1.26, 0.62], l: [0.10, 1.26, 0.62], w: [0, 0.8, 0.6] }; return [k(0), k(0.22, { ...WIDE, hip: [0, -0.22, 0], lean: 20, r: [-0.2, 0.95, 0.3], l: [0.2, 0.95, 0.3] }), k(0.42, o), end(0.66, o), k(0.92, u), end(1.14, u, { hip: [0, -0.10, 0] }), k(1.34, t), end(1.64, t, { r: [-0.10, 1.30, 0.58], l: [0.10, 1.30, 0.58] }), end(2.05)]; } },
  // down out of the air with the great shuriken
  land: { len: 1.0, hit: 0.30, cancel: 0.72, keys: () => { const u = { hip: [0, 0.8, 0], r: [-0.10, 2.4, 0.1], w: [0, 0.9, -0.5], l: [0.3, 2.0, 0.3], fl: [0.14, 0.12, 0, 0.95, 40], fr: [-0.14, -0.1, 0, 0.85, 50], flip: 0 }; return [k(0, u), k(0.16, u, { hip: [0, 0.6, 0.02], lean: 20 }), k(0.30, { ...LUNGE, hip: [0, -0.34, 0.05], lean: 34, r: [-0.05, 0.72, 0.50], w: [0, -0.15, 1] }), end(0.55, { ...LUNGE, hip: [0, -0.32, 0.05], lean: 32, r: [-0.05, 0.74, 0.50], w: [0, -0.12, 1] }), end(1.0)]; }, edge: [[0.10, 0.34, 'r']] },
  // leaning into the beam
  lock: { len: 0.8, loop: true, keys: () => { const p = { ...LUNGE, yaw: 0, twist: 0, lean: 24, r: [-0.09, 1.24, 0.62], l: [0.09, 1.24, 0.62], w: [0, 0.85, 0.5], nod: -10 }; return [0, 1, 2, 3, 4].map(i => k(i * 0.2, p, { hip: [0.008 * (i % 2 ? 1 : -1) * (i % 4 ? 1 : -1), -0.22 - 0.015 * (i % 2), 0.10], r: [-0.09, 1.24 + 0.016 * (i % 2), 0.62], l: [0.09, 1.24 + 0.016 * (i % 2), 0.62] })); } },
};
// the two ways a giant attack is called: up into the sky, or out of the ground
const CALLS = {
  sky: { len: 1.62, hit: 0.50, cancel: 1.34, keys: () => { const c = { ...WIDE, hip: [0, -0.24, 0], lean: 20, nod: 14, r: [-0.16, 0.92, 0.34], l: [0.16, 0.92, 0.34], w: [0, 0.6, 0.8] }, u = { ...WIDE, hip: [0, 0.03, 0], lean: -14, nod: -28, r: [-0.34, 2.02, 0.10], l: [0.34, 2.02, 0.10], w: [-0.3, 0.95, 0.1] }, d = { ...LUNGE, yaw: 0, twist: 0, lean: 26, r: [-0.24, 1.02, 0.58], l: [0.24, 1.02, 0.58], w: [0, 0.2, 1], nod: -12 }; return [k(0), k(0.18, c), k(0.42, u), end(0.86, u, { hip: [0, 0.0, 0], lean: -17 }), k(1.02, d), end(1.30, d), end(1.62)]; }, tricks: [[0.40, 'blur', { t: 0.3 }]] },
  floor: { len: 1.62, hit: 0.50, cancel: 1.34, keys: () => { const u = { ...WIDE, hip: [0, 0.02, 0], lean: -8, nod: -8, r: [-0.40, 1.80, 0.10], l: [0.40, 1.80, 0.10], w: [0, 1, 0] }, d = { ...WIDE, hip: [0, -0.40, 0.05], lean: 48, nod: -30, r: [-0.22, 0.42, 0.42], l: [0.22, 0.42, 0.42], w: [0, -0.4, 0.9] }, r = { ...WIDE, hip: [0, -0.10, 0], lean: -10, nod: -18, r: [-0.52, 1.56, 0.30], l: [0.52, 1.56, 0.30], w: [-0.5, 0.8, 0.2] }; return [k(0), k(0.24, u), k(0.44, d), end(0.70, d), k(0.92, r), end(1.30, r, { lean: -12 }), end(1.62)]; }, tricks: [[0.32, 'blur', { t: 0.25 }]] },
};
const DEEP = new Set(['fist', 'tree', 'clock', 'mirror']);
// a fighter learns the move of a giant attack the first time it is needed
function learnArt(n, art) { const id = `T_${art.id}`; if (n.moves[id]) return; const how = DEEP.has(art.key) ? 'floor' : 'sky', m = CALLS[how], clip = (made[how] ||= new Poser(n).clip(id, m.keys(), m.len)).clone(); clip.name = id; n.learn(id, clip, { hit: m.hit, cancel: m.cancel, loop: false, tricks: m.tricks, tech: art.id }); }
// the other phone's ninja is about to use one
export const heard = (n, move) => { const a = artOf(String(move).slice(2)); if (a && String(move).startsWith('T_')) learnArt(n, a); };
const made = {};
export function teachTechs(ninja) {
  let P = null; for (const [id, m] of Object.entries(MOVES)) { const clip = made[id] ||= (P ||= new Poser(ninja)).clip(`T_${id}`, m.keys(), m.len); ninja.learn(`T_${id}`, clip, { hit: m.hits ? m.hits.at(-1) : m.hit, hits: m.hits, cancel: m.cancel, loop: !!m.loop, edge: m.edge, tricks: m.tricks, tech: id }); if (m.loop) ninja.actions[`T_${id}`].setLoop(THREE.LoopRepeat); }
}

// ---------- what a ninja has to show for it: marks, fire and an element on the weapon
const looks = f => { const n = f.n, scene = f.game.fx.root.parent; return n.techLook ||= { skin: new X.Skin(n), sheath: new X.Sheath(n), fire: new X.CurseFire(scene) }; };
export const element = f => elementOf(f.level), els = f => f.fuse ? f.fuse.els : [element(f)];
const tone = f => f.form ? f.colors : hue(element(f)), hands = (f, out) => { f.n.bone('LeftFingers1', a); f.n.bone('RightFingers1', b); return out.copy(a).add(b).multiplyScalar(0.5); }, ahead = f => V(0, 0, 1).applyQuaternion(f.n.object.quaternion).setY(0).normalize();
const rank = (f, id) => f.rank(`t:${id}`), open = foe => !foe.away && !foe.dead && !(foe.safe > 0) && !foe.gone;

export function techReset(f) {
  Object.assign(f, { cd: {}, cursed: false, infused: 0, frozen: 0, frozenBy: null, banked: 0, bound: 0, slow: 0, burn: null, saw: null, copies: 0, copying: false, hue: null, switched: false, latch: false, shots: 0, released: -9, hits: 0, star: null, swapped: 0, tapped: 0, drainT: 0 });
  f.techs ||= []; if (f.n.techLook) { f.n.techLook.skin.clear(); f.n.techLook.sheath.clear(); f.n.techLook.fire.k = 0; f.n.techLook.fire.g.visible = false; } if (f.n.arms) f.n.arms.away = false;
}
export const techStop = g => { g.lock = g.realm = g.view = null; for (const f of g.all) techReset(f); };
// frozen, tied up, or leaning into a beam: no button does anything else
export const held = f => f.frozen > 0 || f.bound > 0;

// ---------- pressing a power button
// the two colours of a giant attack; a fused one takes one from each half
const tones = art => art.mix ? [hue(art.mix[0].el)[0], hue(art.mix[1].el)[0]] : hue(art.el);
const deny = f => { if (!f.side) { f.game.sound?.play('empty'); f.game.emit('empty', f, 'tech'); } return false; };
export const techCost = (f, id) => id === 'copy' && rank(f, id) >= 3 ? 0 : (TECHS[id].cost - (id === 'fuse' && rank(f, id) >= 3 ? 8 : 0)) / 100;
// can it be used right now? (for the button, and for a computer opponent)
export const techReady = (f, id) => !!id && !(f.cd[id] > 0) && f.energy >= techCost(f, id) && (id !== 'copy' || !!f.saw) && (id !== 'fuse' || !!f.fuse);
export function techPress(f, key) {
  const n = f.n, g = f.game, w = key.slice(2), id = /^\d$/.test(w) ? f.techs[+w] : w; if (id === 'swap') return swap(f); if (!id || !TECHS[id]) return;
  if (id === 'cursed' && f.cursed) return calm(f); const busy = !f.free && !(f.landed && f.attackMove);
  if (busy) { f.want = { k: key, t: 0.35 }; return; } if (!techReady(f, id)) return deny(f); f.energy -= techCost(f, id); f.cd[id] = TECHS[id].cool; if (g.mixshow?.begin(f, id, () => cast(f, id))) return; cast(f, id);
}
function cast(f, id) { const g = f.game; f.want = null; f.latch = false; if (artOf(id)) learnArt(f.n, artOf(id)); f.face(1); f.n.rest = 'Idle'; f.n.play(`T_${id}`); begin(f, id); if (!f.side && id !== 'cursed') f.practise(`t:${id}`, 2); if (!f.copying) g.emit('tech', f, id); }
const view = (g, who, kind, dur) => { if (!who.grunt && (!who.side || /realm|fuse/.test(kind) || kind === 'face')) g.view = { who, kind, t: 0, dur }; };

// what is seen and heard from the first moment of the move, on both phones
export function begin(f, id) {
  const g = f.game, fx = g.fx, s = g.sound, n = f.n, m = n.moves[`T_${id}`], sp = () => n.speed || 1, C = tone(f), mv = `T_${id}`, on = () => n.current === mv && g.state !== 'idle'; f.latch = false;
  const art = artOf(id); if (art) { const c = tones(art); s?.play('gather', { level: 120 + art.way * 18 }); s?.special(art.el, 'cast'); if (art.mix) fx.later(0.22, () => { s?.special(art.mix[1].el, 'cast'); fx.ring(f.pos.clone().setY(0.05), c[1], { size: 3.2, life: 0.6 }); }); fx.windup(o => hands(f, o), c, m.hit / sp()); fx.ring(f.pos.clone().setY(0.05), c[0], { size: 2.2, life: 0.6 }); looks(f).skin.set('glow', 0.7, ...c); fx.later(0.9, () => looks(f).skin.set('glow', 0)); if (art.way >= 6) view(g, f, 'realm', 0.6); return; }
  if (id === 'cursed') { s?.play('gather', { level: 200 }); view(g, f, 'face', 0.75); fx.later(0.3, () => on() && (s?.play('roar', { depth: 0.9, level: 160 }), s?.play('curse'))); }
  if (id === 'infuse') { s?.play('kiswing'); looks(f).sheath.set(els(f), 0.6); s?.special(els(f)[0], 'cast'); }
  if (id === 'palm') { s?.special('Gale', 'cast'); X.palmBall(fx, o => n.bone('RightFingers1', o).addScaledVector(ahead(f), 0.10), C, t => 0.05 + 0.20 * ease(t * 1.9) + (f.latch ? 0.22 : 0), () => !on() || n.time > 1.2); }
  if (id === 'breath') { s?.play('gather', { level: 90 }); X.inhale(fx, o => n.bone('Head', o).addScaledVector(ahead(f), 0.15), els(f)[0], 0.66); looks(f).skin.set('glow', 0.9, ...C); }
  if (id === 'freeze') { s?.play('gather', { level: 260 }); view(g, f, 'face', 0.5); fx.add(0.52, put => X.facing(put(new THREE.RingGeometry(0.9, 1, 48), X.light(C[1], 0.9))), (r, u, t, dt, G) => { n.bone('RightHand', G.position); r.scale.setScalar(1.6 * (1 - ease(u)) + 0.05); }); }
  if (id === 'threads') s?.play('chain');
  if (id === 'copy') { s?.play('eye'); view(g, f, 'face', 0.62); const stolen = f.saw?.el ? hue(f.saw.el)[0] : f.saw?.color; X.copyEye(fx, o => n.bone('Head', o).add(V(0, 0.75, 0)).addScaledVector(ahead(f), -0.35), ['#ff2742', '#ffd0c0'], 0.85, stolen || C[0]); }
  if (id === 'realm') { s?.play('gather', { level: 300 }); view(g, f, 'realm', 1.5); fx.windup(o => hands(f, o), C, 0.8 / sp()); fx.ring(f.pos.clone().setY(0.05), C[0], { size: 2.4, life: 0.8 }); }
  if (id === 'fuse') fuseBuild(f);
}

// ---------- the moment a power takes hold
const strikeAt = (f, foe, S) => { if (!open(foe)) return false; f.combo++; f.comboT = 1.6; foe.take(f, { freeze: 0.04, special: true, ...S }); return true; };
const missed = (f, foe) => f.game.emit('dodged', foe);
export function techStrike(f, h) {
  const id = h.move.slice(2), g = f.game, foe = f.foe, n = f.n, fx = g.fx, s = g.sound, beat = n.beat, last = beat === n.beats, r = rank(f, id), C = tone(f), G = f.side ? null : g.gang, sk = `t:${id}`; if (g.state !== 'fight' && g.state !== 'over') return;
  if (artOf(id)) return artStrike(f, artOf(id));
  if (id === 'cursed') { if (!f.puppet) f.cursed = true; f.curseAt = g.time; s?.play('burst', { level: 260 }); g.shake(1.3); fx.boom(f.chest(V()), ['#ff1f34', '#2a0008'], 1.5); X.burst(fx, 'Crimson', f.chest(V()), 2); g.wreck?.crater(f.pos, 0.8); if (f.pos.distanceTo(foe.pos) < 2 && !foe.down) strikeAt(f, foe, { dmg: 25, react: 'Stagger', skill: sk }); return; }
  if (id === 'infuse') { if (!f.puppet) f.infused = 12 + r - 1; f.hits = 0; const E = els(f), at = n.bone('RightHand', V()); looks(f).sheath.set(E, 1); for (const el of E) X.burst(fx, el, at, 1.3); fx.ring(f.pos.clone().setY(0.05), hue(E[0])[0], { size: 1.8, life: 0.4 }); s?.special(E[0], 'land'); g.shake(0.4); return; }
  if (id === 'palm') {
    const d = f.pos.distanceTo(foe.pos); if (beat === 1) f.latch = d < 2.1 && open(foe); if (!f.latch) { if (beat === 1) missed(f, foe); return; }
    const at = foe.chest(V()), dir = ahead(f); if (!last) { X.burst(fx, 'Gale', at, 0.8); fx.spray(at, C, { n: 8, speed: 6 }); s?.play('hit'); g.shake(0.35); foe.take(f, { dmg: 15, react: 'HurtLow', freeze: 0.05, special: true, skill: sk }); f.combo++; f.comboT = 1.5; return; }
    X.drill(fx, o => foe.chest(o), dir, C); fx.boom(at, C, 1.5); s?.special('Gale', 'land'); s?.play('burst', { level: 120 }); g.shake(1.3); g.slowmo(0.22); strikeAt(f, foe, { dmg: 105, react: 'Launch', freeze: 0.13, heavy: true, skill: sk }); G?.splash(f, foe.pos, 2, { dmg: 90, react: 'KnockDown', heavy: true, special: true, skill: sk }, foe);
    if (r >= 5) fx.later(0.5, () => { if (foe.dead || g.state !== 'fight') return; tornado(fx, foe, C[0], { life: 0.7, size: 0.8 }); if (!foe.puppet) { foe.pull = { t: 0.45, to: f }; } foe.take(f, { dmg: 25, react: 'HurtLow', special: true, freeze: 0.02, skill: sk }); }); return;
  }
  if (id === 'breath') {
    const E = els(f); if (beat === 1) { looks(f).skin.set('glow', 0); f.latch = open(foe) && f.pos.distanceTo(foe.pos) < 6.2; const p0 = f.chest(V()), p1 = foe.pos.clone().setY(1.05), d = p1.clone().sub(p0).setY(0), L = d.length() || 1; d.normalize(); const side = V(d.z, 0, -d.x);
      const path = sg => u => { if (u < 0.30) { const w = u / 0.30 * 5.4 * sg + Math.PI; return p0.clone().addScaledVector(d, -Math.cos(w) * -0.9 + 0.2).addScaledVector(side, Math.sin(w) * 1.1).add(V(0, -0.45 + 1.2 * (u / 0.3), 0)); } if (u < 0.58) { const q = (u - 0.30) / 0.28; return path(sg)(0.2999).lerp(p1.clone().addScaledVector(side, 0.9 * sg).add(V(0, 0.1, 0)), q * q * (3 - 2 * q)).add(V(0, Math.sin(q * Math.PI) * 0.7, 0)); } const q = (u - 0.58) / 0.42, w = q * 8.6; return p1.clone().addScaledVector(side, Math.cos(w) * (0.9 + 0.35 * q) * sg).addScaledVector(d, Math.sin(w) * (0.9 + 0.35 * q)).add(V(0, 0.1 + 2.5 * q * q, 0)); };
      X.beast(fx, E[0], path(1), 1.25, { size: 1.15 }); if (r >= 3 || E[1]) X.beast(fx, E[1] || E[0], path(-1), 1.3, { size: 0.9 }); s?.special(E[0], 'cast'); s?.play('slash'); s?.play('roar', { depth: 0.8, level: 60 }); g.shake(0.8); if (!f.puppet && f.latch) f.n.arms?.tricks?.goto?.(f.n.arms.tricks.round(25, 1.45), false); else n.arms?.tricks?.ghost(0.4, 0.7); f.chosen = L; }
    if (!f.latch) { if (last) missed(f, foe); return; } const at = foe.chest(V()); X.burst(fx, E[(beat - 1) % E.length], at, last ? 2 : 1.1); s?.play('cut'); if (last) { s?.special(E[0], 'land'); X.cutNet(fx, at, hue(E[0]), 0.8); g.shake(1.2); g.slowmo(0.2); }
    strikeAt(f, foe, { dmg: last ? 100 : 36, react: last ? 'KnockDown' : 'HurtLow', heavy: last, freeze: last ? 0.13 : 0.05, cut: true, skill: sk }); G?.splash(f, foe.pos, 2.2, { dmg: last ? 90 : 30, react: last ? 'KnockDown' : 'HurtLow', heavy: last, special: true, skill: sk }, foe); if (last && r >= 5) fx.later(0.4, () => { if (!foe.dead && g.state === 'fight') { X.cutNet(fx, foe.chest(V()), hue(E[0]), 0.7); foe.take(f, { dmg: 40, react: 'KnockDown', heavy: true, special: true, freeze: 0.05, skill: sk }); } }); return;
  }
  if (id === 'freeze') {
    const T = 2 + 0.15 * (r - 1); s?.play('freeze'); g.shake(0.9); X.freezeTime(fx, f.pos.clone(), T, C); g.emit('frozen', f, T); let any = false; for (const o of G ? G.living : [foe]) if (open(o)) { any = true; stop(o, f, T); } if (!any) missed(f, foe); return;
  }
  if (id === 'threads') {
    const c = ['#ff1f3d', '#ff9aa6']; if (beat === 1) { f.latch = open(foe); const T = 0.72 + (r >= 3 ? 0.15 : 0), all = G ? G.living.filter(o => open(o) && o.pos.distanceTo(foe.pos) < 2.6) : [foe]; for (const o of f.latch ? all : [foe]) X.threads(fx, ['LeftHand', 'RightHand', 'Chest', 'LeftFoot', 'RightFoot', 'Head', 'Hips'].map(k => f.latch ? q => o.n.bone(k, q) : q => q.copy(foe.pos).setY(1)), 0.86, c); if (f.latch) for (const o of all) { o.want = null; o.casting = null; o.bound = T / (n.speed || 1); if (!o.down) { o.n.play('Stagger'); } } s?.play('throw'); s?.play('chain'); g.shake(0.4); return; }
    s?.play('slash'); if (!f.latch) return missed(f, foe); const cutUp = (o, d) => { X.cutNet(fx, o.chest(V()), c, 1); if (o.dead) return; o.bound = 0; o.take(f, { dmg: d, react: 'KnockDown', heavy: true, special: true, cut: true, freeze: 0.13, skill: sk }); }; f.combo++; f.comboT = 1.6; cutUp(foe, 155); for (const o of G ? G.living : []) if (o !== foe && o.bound > 0) cutUp(o, 110); g.shake(1.2); g.slowmo(0.22); s?.play('burst', { level: 60 }); if (r >= 5) fx.later(0.3, () => { if (!foe.dead && g.state === 'fight') cutUp(foe, 45); }); return;
  }
  if (id === 'copy') return replay(f);
  if (id === 'realm') { const T = 7 + 0.5 * (r - 1); if (g.realm) g.realm.e.life = g.realm.e.t; const el = els(f)[0]; g.realm = { by: f, t: T, next: 1.1, e: X.realm(fx, V(0, 0, 0), el, T, hue(el)) }; s?.play('burst', { level: 300 }); s?.play('curse'); g.shake(1.6); g.emit('realm', f, el); return; }
  if (id === 'fuse') return fuseThrow(f);
  if (id === 'land') { const at = f.pos.clone().addScaledVector(ahead(f), 0.5), c = f.colors; fx.boom(at.clone().setY(0.4), [f.weapon.color, '#ffffff'], 1.5); fx.ring(at.clone().setY(0.06), c[0], { size: 3, life: 0.4 }); fx.spray(at, ['#b5502f', '#8c3c24', '#d9784c'], { n: 20, speed: 6, size: 0.11, shape: 'chip', gravity: 13, up: 1.4, life: 0.9 }); fx.dust(at, 1.6); g.wreck?.crater(at, 1); s?.play('burst', { level: 60 }); s?.play('clang'); g.shake(1.3); if (at.distanceTo(foe.pos) < 2.5) strikeAt(f, foe, { dmg: 120, react: 'Launch', heavy: true, metal: true, cut: true, freeze: 0.13 }); G?.splash(f, at, 2.5, { dmg: 100, react: 'KnockDown', heavy: true, special: true, metal: true }, foe); }
}

// a giant attack: it lands where the other one stood when it was called, so a good dodge or vanish still escapes it
function artStrike(f, art) {
  const g = f.game, foe = f.foe, fx = g.fx, s = g.sound, c = tones(art), pair = art.mix?.map(m => hue(m.el)), to = foe.chest(V()), floor = foe.pos.clone().setY(0), sk = `t:${art.id}`, G = f.side ? null : g.gang; let caught = null; if (foe.down) to.y = Math.max(to.y, 0.4); g.shake(0.5);
  artCast(fx, art, { from: hands(f, V()), to, floor, colors: c, pair, hit: (k, last, end) => {
    if (g.state !== 'fight' && g.state !== 'over') return; if (caught === null || last && caught) caught = open(foe) && foe.pos.distanceTo(floor) < 2.1; if (last) { s?.special(art.el, 'land'); s?.play('burst', { level: 120 + art.way * 16 }); g.shake(1.6); X.burst(fx, art.el, to, 2.6); g.wreck?.crater(floor, 1.2); g.wreck?.scar?.(floor, { size: 4, kind: 'beam', element: art.el, from: f }); g.wreck?.blast?.(floor, 1.6); } else { s?.play('hit'); g.shake(0.4); }
    const S = { dmg: art.dmg * k, react: last ? 'KnockDown' : 'HurtLow', heavy: last, special: true, freeze: last ? 0.14 : 0.03, skill: sk }; G?.splash(f, floor, 2.6, { ...S, dmg: S.dmg * 0.85 }, foe); if (!caught) { if (last) missed(f, foe); return; }
    if (last) g.slowmo(0.24); strikeAt(f, foe, S); if (last) leave(foe, f, art);
    // whoever is caught by the first half is held until the second one lands
    else if (pair && !foe.dead && !foe.down) foe.bound = Math.max(foe.bound || 0, Math.min(1.2, end));
  } });
}

// ---------- frozen
function stop(o, by, T) { o.want = null; o.casting = null; o.frozen = T; o.frozenAt = o.game.time; o.frozenBy = by; o.banked = 0; o.bound = 0; if (!o.down && !o.n.transforming) o.n.play('Stagger'); looks(o).skin.set('ice', 0.9); }
// blows on somebody frozen wait until time moves again
export function bank(o, from, S, at, dmg) { if (!o.puppet) o.banked += dmg * (from.infused > 0 ? 1.12 : 1); const g = o.game; X.heldBlow(g.fx, at.clone().add(V(R() - 0.5, R() * 0.6 - 0.3, R() - 0.5).multiplyScalar(0.35)), from.colors[0], o.frozen); g.sound?.play(S.cut ? 'cut' : 'hit'); g.shake(0.2); g.emit('damage', o, 0); }
function thaw(o, loud = true) {
  const g = o.game, by = o.frozenBy; o.frozen = 0; looks(o).skin.set('ice', 0); if (!loud) return; const dmg = o.banked, at = o.chest(V()), many = dmg > 0 || o.puppet; o.banked = 0; X.shatter(g.fx, at, by ? tone(by) : hue('Frost'), many ? 1.2 : 0.7); g.sound?.play('shatter', { level: many ? 300 : 40 }); g.shake(many ? 1.4 : 0.5); if (!by) return;
  if (rank(by, 'freeze') >= 5) g.fx.boom(at, tone(by), 1.8); if (dmg > 0 && !o.dead && !o.puppet) { g.slowmo(0.2); o.take(by, { raw: dmg * (rank(by, 'freeze') >= 5 ? 1.1 : 1), react: 'KnockDown', heavy: true, special: true, freeze: 0.12, skill: 't:freeze' }); }
}

// ---------- cursed mode
function calm(f) { f.cursed = false; f.cd.cursed = TECHS.cursed.cool; f.game.sound?.play('down'); f.game.fx.vanish(f.pos.clone(), '#ff1f34'); }
const curse = {}; export function techStats(f, s) {
  if (!f.cursed && !(f.slow > 0)) return s; const r = rank(f, 'cursed'), key = `${s.power},${s.speed},${s.tough},${f.cursed ? r : 0},${f.slow > 0}`; return curse[key] ||= { ...s, power: s.power * (f.cursed ? 1.38 + 0.03 * (r - 1) : 1), speed: s.speed * (f.cursed ? 1.15 : 1) * (f.slow > 0 ? 0.68 : 1) };
}

// ---------- the copy eye: remembers the last great move used against its owner
export function witness(type, who, data) {
  const o = who?.foe; if (!o || who.copying) return; if (type === 'special') o.saw = { kind: 'sig', el: String(data).split('+')[0] }; else if (type === 'art') o.saw = { kind: 'art', id: data.id, color: data.color }; else if (type === 'tech' && !/cursed|copy|fuse/.test(data)) o.saw = { kind: 'tech', id: data, color: tone(who)[0] }; else if (type === 'tech' && data === 'fuse') o.saw = { kind: 'sig', el: who.fuse?.els[0] || element(who) }; else return;
  o.copies = rank(o, 'copy') >= 5 ? 2 : 1;
}
function replay(f) {
  const g = f.game, n = f.n; g.fx.flash(n.bone('Head', V()), '#ff2742', 0.7); if (f.puppet) return; const w = f.saw; if (!w) return; if (--f.copies <= 0) f.saw = null; f.copying = true; f.practise('t:copy', 1); f.face(1); f.n.rest = 'Idle';
  if (w.kind === 'sig') { n.play(n.moves[`Sig${w.el}`] ? `Sig${w.el}` : 'Blast'); f.windup(); f.copied = n.current; }
  if (w.kind === 'art') { f.lent = n.arms.id; if (f.lent !== w.id) n.arms.equip(w.id, { quiet: true }); n.play('Art'); f.artHit = null; f.copied = 'Art'; g.sound?.play('gather', { level: 60 }); g.emit('art', f, f.weapon); g.fx.flash(n.bone('RightHand', V()), f.weapon.color, 0.8); }
  if (w.kind === 'tech') { cast(f, w.id); f.copied = `T_${w.id}`; }
}
function endCopy(f) { f.copying = false; f.hue = null; if (f.lent !== undefined && f.lent !== f.n.arms.id && f.weapon) f.n.arms.equip(f.lent, { quiet: true }); f.lent = undefined; }

// ---------- what an infused blow adds. o is hit by `from`; returns extra damage
export function proc(o, from, S, at, dmg) {
  const g = o.game, fx = g.fx; let more = 0; const blow = /^(attack|heavy)$/.test(S.skill || ''); if (!blow) return 0;
  if (from.switched) { from.switched = false; more += dmg * 0.6 + 22; fx.flash(at, '#ffffff', 0.9); fx.ring(at.clone(), from.colors[0], { size: 1.8, life: 0.35, flat: false, dir: from.chest(V()) }); g.shake(0.9); g.slowmo(0.16); g.sound?.play('clang'); }
  if (from.cursed) { X.burst(fx, 'Crimson', at, 0.7); if (rank(from, 'cursed') >= 5 && !from.puppet) from.hp = Math.min(from.full || 1000, from.hp + dmg * 0.12); }
  if (!(from.infused > 0)) return more; const E = els(from), el = E[from.hits % E.length], r = rank(from, 'infuse'); from.hits++; const big = r >= 3 && from.hits % 3 === 0; X.burst(fx, el, at, big ? 1.9 : S.heavy ? 1.3 : 0.85, ahead(from)); g.sound?.play('hit'); if (from.hits % 3 === 0) g.sound?.special(el, 'land');
  const third = from.hits % 3 === 0, mine = !from.puppet, theirs = !o.puppet; more += dmg * 0.10; if (big) { more += 16; if (r >= 5 && !from.side) g.gang?.splash(from, o.pos, 2.4, { dmg: 40, react: 'HurtLow', special: true, skill: 't:infuse' }, o); }
  const burn = (dps, t) => { if (theirs || true) o.burn = { dps, t, el, next: 0 }; };
  if (el === 'Ember' || el === 'Dragon') burn(9, 2.2); if (el === 'Venom') burn(6, 4.5); if (el === 'Solar') { more += dmg * 0.08; burn(5, 2); } if (el === 'Storm' && third) { more += 14; if (theirs && !o.down) o.bound = Math.max(o.bound, S.heavy ? 0 : 0.28); }
  if (el === 'Frost') o.slow = 2.2; if (el === 'Tide') { if (theirs) o.push = { t: 0.16, d: ahead(from) }; if (mine) from.gain(0.012); } if (el === 'Gale' && mine) from.rest = Math.min(from.rest, 0.2); if (el === 'Gale' && third) more += 12; if (el === 'Stone') more += dmg * 0.12; if (el === 'Blossom' && mine) from.hp = Math.min(from.full || 1000, from.hp + 5);
  if (el === 'Lunar' && third) more += dmg * 0.5; if (el === 'Void') { if (theirs) o.energy = Math.max(0, o.energy - 0.025); if (mine) from.gain(0.01); } if (el === 'Crystal' && third) more += 15; if (el === 'Crimson' && mine) from.hp = Math.min(from.full || 1000, from.hp + dmg * 0.10); if (el === 'Spirit') fx.later(0.3, () => { if (o.dead || g.state !== 'fight') return; X.burst(fx, 'Spirit', o.chest(V()), 0.6); o.take(from, { dmg: 7, react: 'HurtA', freeze: 0.01, special: true, skill: 't:infuse' }); }); return more;
}

// ---------- changing weapons, in the middle of a combo with a bonus blow
function swap(f) {
  const g = f.game, n = f.n, A = n.arms, id = f.second; if (!A || !id || id === A.id || f.star || f.copying || f.swapped > 0 && !f.side) return; const combo = f.attackMove; if (!combo && !f.free) { f.want = { k: 't:swap', t: 0.35 }; return; }
  f.swapped = combo ? 1.6 : 0.4; toss(f, A.id); const was = A.id; A.equip(id, { quiet: true }); f.second = was; f.onSwap?.(id, was); g.fx.flash(n.bone('RightHand', V()), A.color, 0.7); g.fx.ring(f.chest(V()), A.color, { size: 1.1, life: 0.28, flat: false, dir: f.foe.chest(V()) }); g.sound?.play(A.info.energy ? 'kiswing' : A.id === 'sickle' ? 'chain' : A.id === 'fists' ? 'dash' : 'draw');
  if (combo) { f.switched = true; f.want = null; f.swing(() => n.play('Roundhouse')); A.tricks?.ghost(0.4, 0.8); g.emit('switch', f, A.info); } else if (A.id !== 'fists') n.play('Flourish');
}
// the old weapon spins away and is gone
function toss(f, id) { if (id === 'fists') return; const W = buildWeapon(id, f.n.arms.stage); if (!W) return; const fx = f.game.fx, from = f.n.bone('RightHand', V()), d = ahead(f).multiplyScalar(-1), side = V(d.z, 0, -d.x); fx.add(0.55, (put, G) => { G.add(W.right); return W.right; }, (m, u, t, dt, G) => { G.position.copy(from).addScaledVector(side, 1.8 * t).addScaledVector(d, 1.2 * t).add(V(0, 3.6 * t - 6 * t * t, 0)); m.rotation.set(t * 16, 0, t * 5); m.scale.setScalar(1 - ease((u - 0.6) * 2.5) + 1e-3); }, from); }

// ---------- the great shuriken in the air, lying in wait, and coming home
export function starArt(f, foe, g, by = null) {
  const fx = g.fx, n = f.n, A = n.arms, from = f.chest(V()).setY(1.05), to = foe.chest(V()), d = to.clone().sub(from).setY(0); if (d.length() < 0.3) d.copy(ahead(f)); const far = Math.min(7.5, d.length() + 1.8); d.normalize(); const spot = from.clone().addScaledVector(d, far).setY(0); { const r = Math.hypot(spot.x, spot.z); if (r > 7.6 && !f.show) spot.multiplyScalar(7.6 / r); } const L = from.distanceTo(spot), W = buildWeapon('shuriken'), c = f.form ? f.form.glow : [f.weapon.color, '#ffffff'], T = L / 15 + 0.06; A.away = true;
  const star = f.star = { t: 0, pos: from.clone(), phase: 0, spot, left: 2.3, hit: [0, 0], home: false }; g.sound?.play('throw'); g.sound?.play('bigswing');
  const e = fx.add(9, (put, G) => { G.add(W.right); const disc = [0, 1].map(i => put(new THREE.RingGeometry(0.42 + i * 0.12, 0.72 + i * 0.05, 40, 1, i * 2, 4.4), X.light(i ? '#ffffff' : c[0], 0.8), 6)); return { m: W.right, disc }; }, ({ m, disc }, u, t, dt, G) => {
    const flying = star.phase !== 1; star.t += dt; if (star.phase === 0) { const q = Math.min(1, star.t / T); star.pos.lerpVectors(from, spot, q).setY(1.05 - 0.55 * q ** 4); if (q >= 1) { star.phase = 1; star.t = 0; fx.dust(spot, 1); fx.spray(spot.clone().setY(0.2), ['#ffe9a8', '#b5502f'], { n: 16, speed: 4, up: 1.2 }); g.sound?.play('clang'); g.shake(0.5); } } else if (star.phase === 1) { star.left -= dt; star.pos.copy(spot).setY(0.52); if (star.left <= 0 || star.home) { star.phase = 2; star.t = 0; star.back = star.pos.clone(); g.sound?.play('throw'); } } else { const q = Math.min(1, star.t / (star.back.distanceTo(f.pos) / 13 + 0.08)); star.pos.lerpVectors(star.back, n.bone('RightHand', a), q); star.pos.y += Math.sin(q * Math.PI) * 0.4; if (q >= 1) { e.life = e.t; f.star = null; A.away = false; A.pop = 0.3; g.sound?.play('draw'); fx.flash(n.bone('RightHand', V()), c[0], 0.5); } }
    if (star.gone) { e.life = e.t; f.star = null; A.away = false; return; } G.position.copy(star.pos); if (flying) { m.rotation.set(0, 0, Math.PI / 2); G.rotation.set(0.25, -t * 24, 0.12); } else { G.rotation.set(0, 0.6, 0); m.rotation.set(0.55 + 0.05 * Math.sin(t * 40) * Math.exp(-star.t * 6), 0, 0.12); } disc.forEach((o, i) => { o.visible = flying; o.rotation.set(-Math.PI / 2, 0, t * (9 + i * 5)); o.scale.setScalar(1.15); }); if (flying && dt && R() < 0.5) fx.spray(star.pos.clone(), c, { n: 2, speed: 1.4, size: 0.035, life: 0.3 });
    const leg = star.phase === 2 ? 1 : 0; if (flying && dt && !star.hit[leg] && !foe.away && !foe.dead && foe.safe <= 0 && a.copy(star.pos).setY(0).distanceTo(b.copy(foe.pos).setY(0)) < 1.0) { star.hit[leg] = 1; const at = foe.chest(V()); fx.spray(at, ['#ffffff', c[0]], { n: 16, speed: 6 }); fx.flash(at, c[0], 0.8); g.shake(0.8); f.combo++; f.comboT = 1.6; foe.take(f, { dmg: leg ? 55 : 95, react: 'Stagger', heavy: true, special: true, metal: true, cut: true, freeze: 0.09 }); if (!f.side) g.gang?.splash?.(f, star.pos, 1.4, { dmg: 70, react: 'Stagger', heavy: true, special: true, metal: true }, foe); }
  }, from);
}
// Special again while it is out: be where it is
export function starJump(f) {
  const st = f.star, g = f.game, n = f.n; if (!st || st.phase === 2 || !f.free && n.current !== 'Art' || f.dead) return false; const T = n.arms.tricks; T.act ||= { f, foe: f.foe, g }; puff(g.fx, f.pos, 0.9); const to = st.pos.clone().setY(0); T.goto(to, true); f.pos.set(to.x, 0, to.z); st.gone = true; n.arms.away = false; g.bound(f); f.face(1); f.safe = Math.max(f.safe, 0.22); n.rest = 'Idle'; n.play('T_land'); g.sound?.play('vanish'); g.fx.flash(f.chest(V()), f.weapon.color, 1); g.slowmo(0.12); return true;
}

// ---------- fusion: an element in each hand, pressed into one
function fuseBuild(f) {
  const g = f.game, fx = g.fx, n = f.n, E = els(f).length > 1 ? els(f) : [element(f), 'None'], st = f.fuse?.stage || 1, on = () => n.current === 'T_fuse' && n.time < 1.34, L = V(), P = V(); g.sound?.special(E[0], 'cast'); fx.later(0.3, () => g.sound?.special(E[1], 'cast')); view(g, f, 'fuse', 1.26);
  let orbs = null, one = null; const e = fx.add(4, (put, G) => { orbs = E.slice(0, 2).map(el => X.elementOrb(Object.assign(() => {}, { g: G }), el, 0.55)); return null; }, (_, u, t, dt, G) => { if (!on()) { if (t > 0.05) e.life = e.t; if (t > 0.05) return; } n.bone('LeftFingers1', L); n.bone('RightFingers1', P); const q = ease((n.time - 0.72) / 0.24), mid = a.copy(L).lerp(P, 0.5).add(b.set(0, 0.28 * q, 0)), v = n.time - 0.94;
    if (v < 0) orbs.forEach((o, i) => { const w = n.time * 13 + i * Math.PI; o.g.position.copy(i ? P : L).lerp(mid, q * 0.8).add(b.set(Math.cos(w), Math.sin(w * 0.7) * 0.5, Math.sin(w)).multiplyScalar(0.16 * q)); o.step(t + i, ease(t * 3.5)); if (dt && q > 0.1 && R() < 0.7) fx.bolt(orbs[0].g.position.clone(), orbs[1].g.position.clone(), hue(E[R() < 0.5 ? 0 : 1])[1], { width: 0.03, life: 0.1, n: 6, jag: 1.1 }); });
    else { if (!one) { for (const o of orbs) o.drop(); one = X.fusedOrb(Object.assign(() => {}, { g: G }), E, st, 0.65 + 0.08 * st); fx.flash(mid.clone(), '#ffffff', 0.7, 0.18); fx.ring(mid.clone(), hue(E[0])[0], { size: 2.6, life: 0.4, flat: false, dir: mid.clone().add(ahead(f)) }); fx.ring(mid.clone(), hue(E[1])[0], { size: 3.4, life: 0.5, flat: false, dir: mid.clone().add(ahead(f)) }); E.forEach(el => X.burst(fx, el, mid.clone(), 1.4)); g.sound?.play('fuse'); g.shake(1); } one.g.position.copy(mid); one.step(t, 1 + 0.8 * Math.exp(-v * 7) * Math.cos(v * 24)); } });
}
function fuseThrow(f) {
  const g = f.game, fx = g.fx, foe = f.foe, n = f.n, E = els(f).length > 1 ? els(f) : [element(f), 'None'], st = f.fuse?.stage || 1, C = [hue(E[0])[0], hue(E[1])[0]], from = hands(f, V()).addScaledVector(ahead(f), 0.35), to = foe.chest(V()), floor = foe.pos.clone().setY(0), r = rank(f, 'fuse'), sk = 't:fuse', total = 215 + 22 * (st - 1); if (foe.down) to.y = Math.max(0.5, to.y); let caught = null, orb = null; const no = ++f.shots; g.sound?.play('beam'); g.shake(0.9);
  const hit = (dmg, last, el) => { if (g.state !== 'fight' && g.state !== 'over' || f.shots !== no) return; if (caught === null) caught = open(foe) && foe.pos.distanceTo(floor) < 1.7; g.sound?.special(el, 'land'); g.shake(last ? 1.6 : 0.5); if (!caught) { if (last) missed(f, foe); return; } if (foe.dead) return; f.combo++; f.comboT = 1.6; const S = { dmg, react: last ? 'KnockDown' : 'HurtLow', heavy: last, special: true, freeze: last ? 0.14 : 0.02, skill: sk }; foe.take(f, S); if (!f.side) g.gang?.splash(f, foe.pos, 2.8, S, foe); };
  fx.fly(0.34, (put, G) => { orb = X.fusedOrb(Object.assign(() => {}, { g: G }), E, st, 0.95 + 0.15 * st); return orb; }, u => from.clone().lerp(to, u * u).add(V(0, Math.sin(u * Math.PI) * 0.25, 0)), () => {
    E.slice(0, 2).forEach((el, i) => { const c = hue(el); fx.flash(to.clone(), c[1], 1.4, 0.25); fx.special(el, { from: from.clone().lerp(to, 0.15).add(V(0, 0.2, 0)), to: to.clone(), floor: floor.clone(), colors: c, hit: k => hit(total * 0.32 * k, false, el) }); });
    if (st >= 2) for (let i = 0; i < 6; i++) fx.later(0.1 + i * 0.09, () => { const w = i / 6 * 6.283; X.burst(fx, E[i % 2], floor.clone().add(V(Math.cos(w) * 1.6, 0.4, Math.sin(w) * 1.6)), 1.5); }); if (st >= 3) E.slice(0, 2).forEach((el, i) => X.beast(fx, el, u => { const w = u * 9 + i * Math.PI, q = 2.4 - 1.5 * u; return floor.clone().add(V(Math.cos(w) * q, 0.2 + 3.2 * u, Math.sin(w) * q)); }, 1.25, { size: 0.95 })); if (st >= 4) fx.later(0.75, () => X.bladeFall(fx, floor.clone(), C, () => {}, 1.7));
    fx.later(1.05, () => { X.shatter(fx, to.clone(), C, 1.3); fx.boom(to.clone(), C, 2.6 + 0.3 * st); for (const el of E.slice(0, 2)) X.burst(fx, el, to.clone(), 2.6); fx.add(0.75, put => C.map((c, i) => put(new THREE.CylinderGeometry(0.95 - 0.35 * i, 1.15 - 0.4 * i, 9, 26, 1, true).translate(0, 4.5, 0), X.light(c, 0.6))), (P, u, t) => P.forEach((m, i) => { const w = Math.sin(Math.PI * Math.min(1, u + 0.15)); m.scale.set(w, 1, w); m.rotation.y = t * 9; m.material.opacity = 0.65 * (1 - u); }), floor.clone()); g.slowmo(0.26); hit(total * 0.36, true, E[0]); g.wreck?.blast(floor, 2.2); if (r >= 5) fx.later(0.45, () => { fx.boom(to.clone(), [C[1], C[0]], 2.2); if (caught && !foe.dead && g.state === 'fight') foe.take(f, { dmg: 45, react: 'KnockDown', heavy: true, special: true, freeze: 0.05, skill: sk }); }); });
  }, (o, u, t) => o.step(t + 2, 1)); g.emit('fused', f, f.fuse);
}

// ---------- every frame, for both fighters and on both phones. Returns true while the fighter cannot do anything of its own
export function techTick(f, dt) {
  const n = f.n, g = f.game, mine = !f.puppet, cur = n.current, foe = f.foe, L = n.techLook, fight = g.state === 'fight'; for (const id in f.cd) if (f.cd[id] > 0) f.cd[id] -= dt; f.swapped -= dt; f.slow -= dt; f.attackMove = /^(Jab|Cross|Hook|Uppercut|Roundhouse|SpinKick|Kick|W_\w+)$/.test(cur);
  if (f.copying && mine && cur !== f.copied && cur !== 'T_copy') endCopy(f); else if (f.hue && !f.copying && !/^Sig/.test(cur)) f.hue = null; if (!fight && (f.cursed || f.infused > 0) && g.state === 'over') { f.cursed = false; f.infused = 0; }
  if (f.switched && !f.attackMove) f.switched = false; if (f.infused > 0) f.infused -= dt;
  if (f.cursed && mine && fight) { const soft = (f.cursedDrain ?? 1) * (rank(f, 'cursed') >= 3 ? 0.75 : 1), full = f.full || 1000; f.hp -= dt * full * 0.024 * soft; f.shown = Math.max(f.shown, f.hp); if ((f.drainT += dt) > 1) { f.drainT = 0; f.practise('t:cursed'); } if (f.hp < full * 0.05) { f.hp = Math.max(1, f.hp); calm(f); g.emit('spent', f); } }
  if (f.burn) { const B = f.burn; B.t -= dt; if ((B.next -= dt) < 0) { B.next = 0.24; const at = f.chest(V()).add(V(R() - 0.5, R() - 0.6, R() - 0.5).multiplyScalar(0.5)); g.fx.spray(at, hue(B.el), { n: 3, speed: 0.8, gravity: -3, life: 0.5, size: 0.05, shape: 'dot' }); } if (mine && fight && !f.dead) { f.hp = Math.max(1, f.hp - B.dps * dt); f.chip = Math.max(f.chip, 0.1); } if (B.t <= 0 || f.dead) f.burn = null; }
  if (g.realm?.by === f) realmTick(f, dt); if (f.push && mine) { f.push.t -= dt; f.pos.addScaledVector(f.push.d, dt * 4.2); if (f.push.t <= 0) f.push = null; } if (f.pull && mine) { f.pull.t -= dt; a.copy(f.pull.to.pos).sub(f.pos).setY(0); if (a.length() > 1.3) f.pos.addScaledVector(a.normalize(), dt * 7); if (f.pull.t <= 0) f.pull = null; }
  // the looks
  if (L || f.cursed || f.infused > 0 || f.frozen > 0) { const K = looks(f), out = f.away || f.gone; if (!(f.frozen > 0)) { if (f.cursed && !out) K.skin.set('cursed', 1); else if (K.skin.kind === 'cursed') K.skin.set('cursed', 0); else if (K.skin.kind === 'glow' && cur !== 'T_breath') K.skin.set('glow', 0); } if (f.infused > 0) K.sheath.set(els(f), f.infused < 1.5 ? 0.4 + 0.4 * Math.sin(f.infused * 20) : 1); else if (cur !== 'T_infuse') K.sheath.set([], 0); if (out) K.sheath.k = 0; K.skin.step(dt); K.sheath.step(dt); K.fire.step(dt, f.cursed && !out && !f.dead, f.pos); }
  // cyclone palm runs in with the ball
  if (cur === 'T_palm' && mine && !foe.away && n.time > 0.50 && n.time < 0.76) { a.copy(foe.pos).sub(f.pos).setY(0); const d = a.length(), gap = d - 1.05; f.face(1 - Math.exp(-dt * 14)); f.dashed = n.time < 0.52 ? 0 : f.dashed || 0; const step = Math.min(gap, dt * (rank(f, 'palm') >= 3 ? 26 : 15)); if (gap > 0) f.pos.addScaledVector(a.normalize(), step); }
  if (cur === 'T_palm' && f.latch && mine && !foe.away && n.time > 0.76) { a.copy(foe.pos).sub(f.pos).setY(0); if (a.length() > 1.25) f.pos.addScaledVector(a.normalize(), dt * 5); }
  if (g.lock && (g.lock.a === f || g.lock.b === f)) { f.want = null; f.safe = Math.max(f.safe, 0.1); const pose = g.lock.kind ? 'B_lock' : 'T_lock', gap = g.lock.kind ? B.BLADE.gap : 5; if (cur !== pose) { n.rest = 'Idle'; n.play(pose); } f.freeze = 0; n.speed = 1.3; n.travel = false; f.face(1 - Math.exp(-dt * 12)); a.copy(f.pos).sub(foe.pos).setY(0); const d = a.length(); if ((d < gap || g.lock.kind) && mine) f.pos.addScaledVector(d > 0.01 ? a.normalize() : a.set(0, 0, f.side ? 1 : -1), dt * (gap - d) * (g.lock.kind ? 9 : 2.2)); g.bound(f); n.update(dt); f.pos.y = 0; f.chip -= dt; return true; }
  if (f.frozen > 0) { f.frozen -= dt; const by = f.frozenBy; if (by && !by.puppet && rank(by, 'freeze') >= 3) by.gain(dt * 0.12); f.want = null; f.away = 0; n.speed = n.time < 0.10 ? 1 : 0.0001; n.travel = false; n.update(dt); f.pos.y = 0; f.chip = 0.3; if (f.puppet && !f.toldIce && g.time - f.frozenAt > 0.7) thaw(f, false); else if (f.frozen <= 0) thaw(f); return true; }
  if (f.bound > 0) { f.bound -= dt; f.want = null; n.speed = n.time < 0.14 ? 1 : 0.10; n.travel = false; f.pos.y = 0; n.update(dt); if (f.bound <= 0) n.speed = 1; return true; }
  return false;
}
function realmTick(f, dt) {
  const g = f.game, r = g.realm, o = f.foe; r.t -= dt; if (g.state !== 'fight' || r.t <= 0) { if (g.state === 'fight' && rank(f, 'realm') >= 5) { const c = tone(f); X.bladeFall(g.fx, o.pos.clone(), c, () => { g.fx.boom(o.chest(V()), c, 2); g.shake(1.4); if (!o.dead && !o.away) o.take(f, { dmg: 85, react: 'KnockDown', heavy: true, special: true, freeze: 0.1, skill: 't:realm' }); }, 1.7); } if (r.t > 0) { r.e.life = Math.min(r.e.life, r.e.t + 0.6); } g.realm = null; return; }
  if (!f.puppet) f.gain(dt * 0.10); if (!(o.n.current === 'GetUp')) o.safe = 0;                           // nothing slips past inside
  if ((r.next -= dt) < 0) { r.next = rank(f, 'realm') >= 3 ? 1.0 : 1.4; const spot = o.pos.clone(), c = tone(f); g.fx.ring(spot.clone().setY(0.07), c[0], { size: 1.1, life: 0.3 }); X.bladeFall(g.fx, spot, c, () => { g.sound?.play('cut'); if (!o.dead && !o.away && !o.down && o.pos.distanceTo(spot) < 1.15) { f.combo++; f.comboT = 1.5; o.take(f, { dmg: 26, react: 'HurtLow', special: true, freeze: 0.04, skill: 't:realm' }); g.shake(0.4); } }); }
}

// ---------- beam clash: two great attacks let go at the same moment lock in the middle
const beaming = f => /^(Sig|Blast)/.test(f.n.current) && !!f.casting, BEAM = 17;
export function beamLock(f) {
  const g = f.game, o = f.foe; f.shots++; if (g.net?.show || o.game !== g) return false; if (g.lock) return true; f.released = g.time; if (g.state !== 'fight' || o.dead || o.grunt || f.grunt || o.away || held(o)) return false; const m = o.n.moves[o.n.current], left = beaming(o) && o.n.time < m.hit ? (m.hit - o.n.time) / (o.n.speed || 1) : 9, both = left < 0.6 || beaming(o) && g.time - o.released < 0.45; if (!both) return false; startLock(g); g.net?.send('clash', [1]); return true;
}
export function startLock(g, kind = '') {
  if (g.lock) return; const a1 = g.hero, b1 = g.rival, C = [a1.colors, b1.colors]; for (const f of [a1, b1]) { f.shots++; f.casting = null; f.want = null; f.combo = 0; f.tapped = 0; f.away = 0; f.n.show(true); f.n.rest = 'Idle'; f.n.play(kind ? 'B_lock' : 'T_lock'); }
  const L = g.lock = { a: a1, b: b1, kind, t: 0, push: 0, mash: 0, shown: 0, sent: false }; if (kind) { B.begin(g, L); g.emit('lock', a1, kind); return; } X.lockBeams(g.fx, () => ({ from: hands(a1, V()).addScaledVector(ahead(a1), 0.25), to: hands(b1, V()).addScaledVector(ahead(b1), 0.25), k: 0.5 + 0.42 * L.shown, power: Math.min(1, L.t / 4) }), C[0], C[1], () => g.lock !== L); L.shown = 0; g.sound?.play('beam'); g.sound?.play('burst', { level: 200 }); g.shake(1.4); g.emit('lock', a1);
}
export function lockTap(f) { const L = f.game.lock; if (!L || L.over) return; f.tapped++; L.kick = 1; const g = f.game; if (L.kind) return B.tap(f); g.sound?.play('shot'); if (!f.side) g.shake(0.25); g.fx.spray(hands(f, V()), f.colors, { n: 6, speed: 5 }); }
export function lockTick(g, dt) {
  const L = g.lock; if (!L) return; L.t += dt; const { a: h, b: r } = L, PULL = L.kind ? B.BLADE.pull : BEAM, LONG = L.kind ? B.BLADE.long : 6.5, worth = L.kind ? B.push : f => 1 + 0.04 * (f.rank('special') - 1); if (g.state !== 'fight') { g.lock = null; return; }
  if (!r.puppet && !g.practice) { L.mash += dt * [3.6, 5.4, 7.2][g.difficulty] * (0.75 + 0.5 * Math.sin(L.t * 2.1 + 1) ** 2) * (r.hp < 300 ? 1.12 : 1); while (L.mash > 1) { L.mash--; lockTap(r); } }
  const gap = h.tapped * worth(h) - r.tapped * worth(r); L.push = clamp(gap / PULL, -1, 1); L.shown += (L.push - L.shown) * (1 - Math.exp(-dt * 9)); L.beat = (L.beat || 0) - dt; if (L.kind) B.grind(g, L, dt); else if (L.beat < 0) { L.beat = 0.7; g.sound?.play('beam'); g.fx.dust(h.pos.clone().setY(0.05), 1.2); g.fx.dust(r.pos.clone().setY(0.05), 1.2); g.shake(0.4); }
  if (g.net?.show || L.t < (L.kind ? 0.6 : 0.8)) return; const late = L.t > LONG, lose = gap <= -PULL || late && gap < -1.5, win = gap >= PULL || late && gap > 1.5;
  if (g.net) { if (lose) { g.net.send('clash', [2]); return settle(g, r); } if (late && !win) { g.net.send('clash', [3]); return settle(g, null); } if (win && late && L.t > LONG + 1.5) return settle(g, h); return; }      // online the loser says so
  if (win) settle(g, h); else if (lose) settle(g, r); else if (late) settle(g, null);
}
export function lockTold(g, what) { if ((what === 1 || what === 4 && B.ready(g)) && !g.lock && g.state === 'fight' && !g.hero.dead && !g.hero.down && !held(g.hero)) startLock(g, what === 4 ? 'blade' : ''); if (!g.lock) return; if (what === 2) settle(g, g.lock.a); if (what === 3) settle(g, null); }
export function settle(g, winner) {
  const L = g.lock; if (!L) return; g.lock = null; const { a: h, b: r } = L, fx = g.fx, end = f => { f.n.rest = 'Idle'; f.n.play('Idle'); f.safe = 0; f.casting = null; }; end(h); end(r); g.slowmo(0.35); g.shake(2); if (L.kind) { B.blow(g, winner, L); g.emit('locked', winner, L.kind); return; } g.sound?.play('ko');
  const blast = (f, C) => { const at = f.chest(V()); fx.boom(at, C, 3); X.shatter(fx, at, C, 1.2); fx.flash(at, '#ffffff', 2.6, 0.3); for (let i = 0; i < 3; i++) fx.ring(f.pos.clone().setY(0.06 + i * 0.3), C[i % 2], { size: 3 + i * 1.4, life: 0.5 + 0.1 * i }); g.wreck?.blast(f.pos, 2); };
  if (!winner) { const mid = h.pos.clone().lerp(r.pos, 0.5).setY(1.2); fx.boom(mid, [h.colors[0], r.colors[0]], 3.4); X.shatter(fx, mid, [h.colors[0], r.colors[0]], 1.4); for (const f of [h, r]) f.take(f.foe, { dmg: 70, react: 'KnockDown', heavy: true, special: true, freeze: 0.1, skill: 'special' }); g.emit('locked', null); return; }
  const o = winner.foe; blast(o, winner.colors); winner.gain(0.12); if (!winner.side) winner.practise('special', 6); o.take(winner, { dmg: 245, react: 'KnockDown', heavy: true, special: true, freeze: 0.16, skill: 'special' }); g.emit('locked', winner);
}

// ---------- the camera: a close look at whoever starts something great, and beam clashes from the side
export function shot(g, camAt, look, dt, still = false) {
  if (still) return; const L = g.lock; if (L) { a.copy(L.b.pos).sub(L.a.pos).setY(0); const d = a.length(); a.normalize(); if (L.side === undefined) L.side = b.set(a.z, 0, -a.x).dot(V().copy(camAt).sub(L.a.pos)) > 0 ? 1 : -1; b.set(a.z, 0, -a.x).multiplyScalar(L.side * (3.1 + d * 0.62)); const mid = V().copy(L.a.pos).lerp(L.b.pos, 0.5 + 0.12 * L.shown); b.applyAxisAngle(UP, -L.side * (0.35 - 0.05 * L.t)).add(mid).setY(1.15 + 0.12 * L.t); camAt.lerp(b, 1 - Math.exp(-dt * 7)); look.lerp(mid.setY(1.15), 1 - Math.exp(-dt * 9)); return; }
  const w = g.view; if (!w) return; if ((w.t += dt) > w.dur || g.state !== 'fight') { g.view = null; return; } const f = w.who, d = ahead(f), s = V(d.z, 0, -d.x), u = w.t / w.dur, head = f.n.bone('Head', V());
  if (w.kind === 'face') { w.head ||= f.pos.clone().setY(1.5); w.head.lerp(head, 1 - Math.exp(-dt * 6)); a.copy(f.pos).addScaledVector(d, 2.75 - 0.35 * u).addScaledVector(s, 0.7).setY(1.4); b.copy(w.head).lerp(f.pos.clone().setY(1.65), 0.55); } else if (w.kind === 'realm') { a.copy(f.pos).addScaledVector(d, 2.2 + 0.3 * u).addScaledVector(s, 3.0 - 0.5 * u).setY(0.7 + 0.9 * u); b.copy(f.pos).setY(1.6); } else { a.copy(f.pos).addScaledVector(d, 2.6 - 0.3 * u).addScaledVector(s, 3.2 - 0.6 * u).setY(0.9 + 0.3 * u); b.copy(f.pos).setY(1.75); }
  if (w.kind !== 'face') { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, x = (b.x - a.x) / l, z = (b.z - a.z) / l; b.x += -z * 0.85; b.z += x * 0.85; }      // the buttons cover the right side, so the fighter stands on the left
  const cut = w.t <= dt * 1.5; camAt.lerp(a, cut ? 1 : 1 - Math.exp(-dt * 12)); look.lerp(b, cut ? 1 : 1 - Math.exp(-dt * 14));
}

// ---------- the computer opponent
const LEAN = { Ember: 'infuse', Storm: 'freeze', Tide: 'breath', Frost: 'freeze', Gale: 'palm', Stone: 'palm', Venom: 'threads', Blossom: 'breath', Lunar: 'copy', Solar: 'breath', Void: 'realm', Crystal: 'freeze', Crimson: 'cursed', Spirit: 'threads', Dragon: 'realm' };
// what a rival of this level knows: its element's own favourite first
// from its fourth rank on, a giant attack of its own element is one of its three; the strongest have fused two
export function rivalTechs(level) { const L = plainTechs(level), rk = ((level - 1) % 20) + 1; if (rk >= 4) L[Math.min(2, L.length)] = `j${ARTELS.indexOf(elementOf(level)) * 10 + Math.min(9, Math.floor((rk - 1) / 2) - level % 2)}`; if (rk >= 17) { const i = Math.min(2, L.length - 1), a = artOf(L[i]); L[i] = mixId(a.id, `j${ARTELS.indexOf(a.el) * 10 + (a.way + 3 + level) % 9}`) || a.id; } return L; }
function plainTechs(level) { const rk = ((level - 1) % 20) + 1, know = Object.keys(TECHS).filter(id => id !== 'fuse' && TECHS[id].at * 2.2 - 1 <= rk), own = LEAN[elementOf(level)], rest = know.filter(id => id !== own); return [...(know.includes(own) ? [own] : []), ...[level * 7, level * 7 + 1 + level % Math.max(1, rest.length - 1)].map(i => rest[i % rest.length])].filter((id, i, A) => id && A.indexOf(id) === i).slice(0, 3); }
export function techThink(g, me, A, d) {
  if (me.grunt || g.practice) return false; const D = g.difficulty, foe = g.hero, go = (key, t = 0.9) => { me.press(key); A.plan = 'wait'; A.t = t; return true; };
  if (foe.casting && /^(Sig|Blast)/.test(foe.n.current) && !A.answered && foe.n.time < foe.n.moves[foe.n.current].hit * 0.6) { A.answered = true; if (me.free && d > 1.4 && me.energy > 0.45 && R() < [0.2, 0.4, 0.55][D]) { me.energy -= 0.45; me.face(1); me.n.special(); me.windup(); A.plan = 'wait'; A.t = 1.6; return true; } } if (!foe.casting) A.answered = false;
  if (A.t > 0 || !me.free) return false; if (me.star?.phase === 1 && me.star.pos.distanceTo(foe.pos) < 2.4 && R() < 0.5) { return go('special', 0.8); }
  if (R() > [0.05, 0.12, 0.20][D]) return false; const L = me.techs.filter(id => techReady(me, id) && !(id === 'cursed' && (me.cursed || me.hp < 380)) && !(id === 'infuse' && me.infused > 0) && !(id === 'palm' && (d > 4 || foe.down)) && !(/threads|freeze|breath/.test(id) && (foe.down || foe.safe > 0)) && !(id === 'realm' && g.realm)); if (!L.length) return false; const id = L[Math.floor(R() * L.length)]; go(`t:${id}`, id === 'freeze' ? 0.55 : 1.1); if (id === 'freeze') { A.plan = 'combo'; A.hits = 4; A.start = true; } return true;
}

// ---------- online: what travels besides the move's name. flags 16 bonus blow, 32 cursed, 64 infused, 128 frozen; and the taps in a beam clash
export const techFlags = f => (f.switched ? 16 : 0) | (f.cursed ? 32 : 0) | (f.infused > 0 ? 64 : 0) | (f.frozen > 0 ? 128 : 0);
export function techHear(f, s) { const w = s[9]; f.switched = !!(w & 16); f.cursed = !!(w & 32); f.infused = w & 64 ? Math.max(f.infused, 0.6) : 0; f.toldIce = !!(w & 128); if (Number.isFinite(s[12]) && f.game.lock) { while (f.tapped < s[12]) lockTap(f); } }
// everything is drawn once, very small and out of sight, so that the first use does not stutter
export function warm(fx, n) { const at = V(0, -30, 0), c = hue('Tide'); X.realm(fx, at, 'Tide', 0.01, c).g.scale.setScalar(1e-4); X.palmBall(fx, o => o.copy(at), c, () => 0.01, () => false).life = 0.1; X.beast(fx, 'Tide', u => V(u, -30, 0), 0.1, { bits: false }); X.copyEye(fx, o => o.copy(at), c, 0.1); fx.add(0.1, put => X.fusedOrb(Object.assign(() => {}, { g: put(new THREE.PlaneGeometry(0.01, 0.01), X.solid('#ffffff')) }), ['Tide', 'Ember'], 3, 0.1), (o, u, t) => o.step(t, 1), at); X.lockBeams(fx, () => ({ from: at, to: V(1, -30, 0), k: 0.5, power: 0 }), c, c, () => false).life = 0.1; }
export { WEAPONS };
