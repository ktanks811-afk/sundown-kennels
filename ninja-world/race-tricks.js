// How each race form fights: what it adds to the moves everybody has, so that every step of a race opens a new way to string them together.
//   trick(fighter, 'chain' | 'heavy' | 'dodge' | 'vanish')      called from ninja-fight.js at those moments; does nothing outside a race form
//     chain: every third blow in a row that lands   heavy: a heavy blow lands   dodge: a blow was cleanly avoided   vanish: arriving out of a teleport
//   tricksOf(race, rank)      [{ on, name, text, open }] for the Race screen
// A race knows its first trick from its first form, the second from step 4, the third from step 7 and the last from step 10. In between every step makes them
// bigger (one tail strikes once, nine tails nine times), a raging form strikes harder and a true form recovers energy with every trick.
// Everything here starts from moments both phones play, so online both sides see it. Damage goes through take(), like any blow.
import * as THREE from 'three';
import { TOOLS } from './ninja-specials.js';
import { whip, ground } from './race-arts.js';
const { V, UP, clamp, ease, smooth, solid, light, toon, crescent, spike } = TOOLS, TAU = Math.PI * 2;
export const OPENS = [1, 4, 7, 10];

// ---------- the tools. f: who does it, C: { k 0 to 1, t step 1 to 10, m 0 to 2, col, dmg }
const ok = (f, foe, reach) => f.game.state === 'fight' && !f.dead && !foe.dead && !foe.away && !(foe.safe > 0) && f.pos.distanceTo(foe.pos) < reach;
const blow = (f, C, dmg, react = 'HurtA', more = {}, reach = 5) => { const foe = f.foe; if (!ok(f, foe, reach)) return false; if (foe.down && react !== 'Launch') { react = 'KnockDown'; dmg *= 0.6; } foe.take(f, { dmg: dmg * C.dmg, react, freeze: 0.03, trick: true, skill: 'power', ...more }); f.combo++; f.comboT = 1.3; return true; };
const back = (f, out = V()) => out.set(0, 0, -1).applyQuaternion(f.n.object.quaternion), right = (f, out = V()) => out.set(1, 0, 0).applyQuaternion(f.n.object.quaternion);
const lash = (f, C, { n = 1, from = 0.95, life = 0.34, thick = 0.09, color = C.col, gap = 0.055, curl = 1.1, dmg = 9, last = 'HurtLow', reach = 4.6 } = {}) => {
  const g = f.game, fx = g.fx; for (let i = 0; i < n; i++) fx.later(i * gap, () => {
    if (g.state !== 'fight' || f.dead) return; const s = n === 1 ? 1 : i % 2 ? -1 : 1, a = f.pos.clone().setY(from).add(back(f).multiplyScalar(0.15)), b = f.foe.chest(V()), side = right(f).multiplyScalar(s * curl * (0.7 + 0.3 * (i % 3))), up = 0.5 + 0.35 * (i % 4), mid = a.clone().lerp(b, 0.45).add(side).setY(from + up);
    whip(fx, life, (v, u, o) => { const k = v * Math.min(1, ease(Math.min(1, u * 2.4))), w = 1 - k; o.set(0, 0, 0).addScaledVector(a, w * w).addScaledVector(mid, 2 * w * k).addScaledVector(b, k * k); return o; }, (v, u) => thick * (1 - v * 0.75) * (0.4 + Math.sin(Math.PI * Math.min(1, v + 0.2))) * smooth((1 - u) * 4), [toon(color[0]), light(color[1], 0.35)]);
    fx.later(life * 0.42, () => { if (blow(f, C, dmg, i === n - 1 ? last : i % 2 ? 'HurtA' : 'HurtB', { heavy: i === n - 1 && n > 3 }, reach)) { fx.flash(f.foe.chest(V()), color[1], 0.32); g.sound?.play(i % 3 ? 'swing' : 'hit'); } });
  });
};
// through the other one and out behind them, leaving afterimages
const through = (f, C, { dmg = 26, react = 'Stagger', far = 1.25 } = {}) => {
  const g = f.game, foe = f.foe, fx = g.fx; if (foe.away || foe.dead || f.pos.distanceTo(foe.pos) > 6) return; if (f.dashed > 0) return void fx.later(0.16, () => blow(f, C, dmg, react)); f.dashed = 0.4; f.safe = Math.max(f.safe, 0.4);
  const a = f.pos.clone(), d = foe.pos.clone().sub(a).setY(0); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize(); const b = foe.pos.clone().addScaledVector(d, far); g.sound?.play('dash');
  for (let i = 0; i < 5; i++) { const p = a.clone().lerp(b, i / 5); fx.later(i * 0.022, () => { fx.flash(p.clone().setY(1), C.col[0], 0.26, 0.22); fx.spray(p.clone().setY(0.8), C.col, { n: 5, speed: 2, life: 0.4 }); }); }
  if (!f.puppet) { f.pos.copy(b); g.bound(f); f.face(1); f.n.play('Dash'); } f.struck = true; f.gain(0.03);
  fx.add(0.3, put => put(crescent(0.18).scale(1.5, 1.5, 1), light(C.col[0], 0.95)), (m, u) => { m.lookAt(a.x, 1.1, a.z); m.rotateZ(0.6 - u * 2.2); m.scale.setScalar(0.7 + u); }, foe.pos.clone().setY(1.1)); fx.later(0.07, () => blow(f, C, dmg, react, { heavy: true }));
};
// something comes out of the ground below them
const rise = (f, C, { n = 6, dmg = 30, react = 'Launch', color = C.col, r = 0.75, tall = 1.5, geo = null, reach = 4.5 } = {}) => {
  const g = f.game, fx = g.fx, p = f.foe.pos.clone().setY(0.02); if (f.foe.away || f.pos.distanceTo(p) > reach) return; ground(fx, 'cracks', p.clone(), 1.5 + C.k, 0.8, color[0], color[1], 2);
  fx.later(0.12, () => { for (let i = 0; i < n; i++) { const w = i / n * TAU + 0.3, q = p.clone().add(V(Math.cos(w) * r * (0.4 + 0.6 * (i % 2)), 0, Math.sin(w) * r * (0.4 + 0.6 * (i % 2)))), h = tall * (0.7 + 0.3 * ((i * 7) % 3) / 2); fx.add(0.75, put => put(geo ? geo(i) : new THREE.ConeGeometry(0.13 + 0.05 * C.k, 1, 6).translate(0, 0.5, 0), toon(i % 2 ? color[0] : color[1])), (m, u) => { const k = ease(Math.min(1, u * 5)) * (1 - smooth((u - 0.65) / 0.35)); m.scale.set(1, Math.max(0.01, h * k), 1); m.rotation.set(Math.sin(w) * 0.32, 0, -Math.cos(w) * 0.32); }, q); } g.shake(0.6); g.sound?.play('heavy'); fx.dust(p.clone(), 0.9); if (f.foe.pos.distanceTo(p) < 1.3) blow(f, C, dmg, react, { heavy: true }, reach + 1); });
};
// thrown things that find their way
const throwing = (f, C, { n = 3, dmg = 11, size = 0.1, speed = 13, gap = 0.06, react = 'HurtA', spread = 0.9, high = 1.5 } = {}) => {
  const g = f.game, fx = g.fx; for (let i = 0; i < n; i++) fx.later(i * gap, () => { if (g.state !== 'fight' || f.dead) return; const w = (i / Math.max(1, n - 1) - 0.5) * 2, p = f.pos.clone().setY(high + 0.35 * (1 - w * w)).add(right(f).multiplyScalar(w * spread)); fx.flash(p, C.col[1], 0.3); g.sound?.play('shot'); fx.shot(p, () => f.foe.chest(V()), C.col[i % 2], size, speed, (q, d) => { if (d > 0.55 || f.foe.away || f.foe.dead || f.foe.safe > 0) return false; fx.spray(q.clone(), C.col, { n: 8, speed: 3 }); blow(f, C, dmg, react, {}, 99); return true; }); });
};
// a ring of force around the fighter
const blast = (f, C, { dmg = 26, r = 2.4, react = 'KnockDown' } = {}) => { const g = f.game, p = f.pos.clone(); g.fx.ring(p.clone().setY(0.08), C.col[0], { size: r * 1.3, life: 0.45, width: 0.16 }); g.fx.ring(p.clone().setY(0.9), C.col[1], { size: r, life: 0.35, width: 0.07 }); g.fx.boom(p.clone().setY(0.9), C.col, 0.7 + 0.4 * C.k); g.sound?.play('burst', { level: 60 + 90 * C.k }); g.shake(0.8); blow(f, C, dmg, react, { heavy: true }, r); };
// pulled in close, helpless for a moment
const pull = (f, C, { dmg = 14, reach = 7, count = 4, thin = 0.03, web = false } = {}) => {
  const g = f.game, fx = g.fx, foe = f.foe; if (!ok(f, foe, reach)) return; for (let i = 0; i < count; i++) { const o = V((i % 2 - 0.5) * 0.4, (i / count - 0.5) * 0.9, 0); whip(fx, 0.42, (v, u, q) => q.copy(f.chest(V())).lerp(foe.chest(V()).add(o), v * Math.min(1, u * 4)).addScaledVector(UP, Math.sin(v * Math.PI) * (0.25 - 0.1 * i) * (1 - u)), () => thin, [solid(C.col[1])]); }
  if (web) ground(fx, 'web', foe.pos.clone().setY(0.03), 1.5 + C.k, 1.1, C.col[0], C.col[1], 2); fx.later(0.12, () => { if (blow(f, C, dmg, 'Stagger', {}, reach + 1)) f.reel = Math.max(f.reel, 0.32); });
};
const mend = (f, n) => { if (f.puppet || f.dead) return; f.hp = Math.min(f.full || 1000, f.hp + n); f.shown = Math.max(f.shown, f.hp); f.game.fx.spray(f.chest(V()), ['#8dffb0', '#ffffff'], { n: 10, speed: 1.6, gravity: -3, life: 0.7 }); };
const later = (f, t, act) => f.game.fx.later(t, () => { if (f.game.state === 'fight' && !f.dead) act(); });

// ---------- the ten races
const L = (on, name, text, act) => ({ on, name, text, act });
export const TRICKS = {
  kitsora: [
    L('chain', 'Tail Lash', 'Every tail strikes', (f, C) => lash(f, C, { n: Math.min(9, C.t), dmg: 15 - 0.95 * C.t, thick: 0.10, last: C.t > 4 ? 'Stagger' : 'HurtLow' })),
    L('dodge', 'Foxfire Step', 'Slip behind them in flames', (f, C) => { through(f, C, { dmg: 22 }); rise(f, C, { n: 5, dmg: 10, react: 'HurtLow', tall: 1 }); }),
    L('heavy', 'Tail Launcher', 'The tails throw them into the air', (f, C) => { lash(f, C, { n: 3, gap: 0.02, dmg: 6, from: 0.5, thick: 0.13 }); rise(f, C, { n: 4, dmg: 20, tall: 1.2 }); }),
    L('vanish', 'Nine Lanterns', 'Foxfire follows you out', (f, C) => throwing(f, C, { n: 9, dmg: 7, high: 1.9, spread: 1.3 })),
  ],
  onikai: [
    L('heavy', 'Thorn Garden', 'Thorns throw them up', (f, C) => rise(f, C, { n: 5 + C.t, dmg: 22 + 1.5 * C.t, tall: 1.3 + 0.05 * C.t })),
    L('chain', 'Feast', 'Drink back health', (f, C) => { lash(f, C, { n: 2, thick: 0.045, dmg: 9 }); mend(f, 12 + 2 * C.t); }),
    L('dodge', 'Counter Claw', 'Tear through them', (f, C) => through(f, C, { dmg: 34 })),
    L('vanish', 'Hell Gate', 'The ground opens around you', (f, C) => { blast(f, C, { dmg: 26, r: 2.8 }); later(f, 0.35, () => rise(f, C, { n: 12, dmg: 26, tall: 2 })); }),
  ],
  ryuuka: [
    L('chain', 'Dragon Breath', 'Breathe fire', (f, C) => throwing(f, C, { n: 2 + (C.t >> 1), dmg: 12, size: 0.13, gap: 0.045, spread: 0.12, speed: 11, react: 'HurtLow' })),
    L('heavy', 'Tail Sweep', 'The tail knocks their feet away', (f, C) => lash(f, C, { from: 0.35, thick: 0.15, curl: 1.9, dmg: 26, last: 'KnockDown', life: 0.45 })),
    L('dodge', 'Sky Dive', 'Crash down where they stand', (f, C) => { f.game.fx.ring(f.pos.clone().setY(0.1), C.col[0], { size: 1.6, life: 0.3 }); later(f, 0.18, () => { through(f, C, { dmg: 18, far: 0.95 }); blast(f, C, { dmg: 24, r: 2.6 }); }); }),
    L('vanish', 'Serpent Coil', 'A dragon coils round them', (f, C) => { const p = f.foe.pos; whip(f.game.fx, 0.9, (v, u, o) => { const w = v * 9 + u * 7; return o.set(p.x + Math.cos(w) * 0.8, 0.15 + 2.1 * v * Math.min(1, u * 3), p.z + Math.sin(w) * 0.8); }, v => 0.11 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2)), [toon(C.col[0]), light(C.col[1], 0.4)]); for (let i = 0; i < 4; i++) later(f, 0.15 + i * 0.14, () => blow(f, C, 12, i === 3 ? 'KnockDown' : 'HurtLow', { heavy: i === 3 }, 6)); }),
  ],
  tengari: [
    L('dodge', 'Feather Storm', 'Loose a fan of feathers', (f, C) => throwing(f, C, { n: 3 + (C.t >> 1), dmg: 10, size: 0.075, speed: 17, gap: 0.03, spread: 1.2 })),
    L('vanish', 'Crow Ambush', 'Strike as you land', (f, C) => { through(f, C, { dmg: 24, far: 1.1 }); }),
    L('heavy', 'Wing Gust', 'Wings blow them away', (f, C) => { f.game.fx.ring(f.foe.chest(V()), C.col[1], { size: 1.8, life: 0.35, flat: false, dir: f.chest(V()) }); lash(f, C, { n: 2, curl: 1.8, thick: 0.13, dmg: 11, gap: 0.01, last: 'KnockDown' }); }),
    L('chain', 'Six Wing Dance', 'Cut them from three sides', (f, C) => { for (let i = 0; i < 3; i++) later(f, i * 0.17, () => { f.dashed = 0; through(f, C, { dmg: 13, react: i === 2 ? 'Launch' : 'HurtB' }); }); }),
  ],
  volfen: [
    L('dodge', 'Lightning Dash', 'Run straight through them', (f, C) => { through(f, C, { dmg: 26 + C.t }); later(f, 0.12, () => throwing(f, C, { n: C.t > 5 ? 2 : 1, dmg: 8, speed: 20 })); }),
    L('chain', 'Pack Bite', 'The pack bites too', (f, C) => { const p = f.foe.pos.clone(); for (let i = 0; i < 1 + (C.t >> 1); i++) later(f, i * 0.08, () => { const w = i * 2.2; f.game.fx.flash(p.clone().add(V(Math.cos(w), 0.7, Math.sin(w))), C.col[1], 0.45); lash(f, C, { thick: 0.05, dmg: 12, curl: 1.6, life: 0.2 }); }); }),
    L('heavy', 'Thunder Howl', 'Thunder answers and stuns', (f, C) => { bolt(f, C, 26, 'Stagger'); }),
    L('vanish', 'Storm Hunt', 'Hunt them down three times', (f, C) => { for (let i = 0; i < 3; i++) later(f, 0.05 + i * 0.18, () => { f.dashed = 0; through(f, C, { dmg: 15, react: i === 2 ? 'KnockDown' : 'HurtA' }); }); }),
  ],
  gorum: [
    L('heavy', 'Quake', 'The ground breaks and they fall', (f, C) => { blast(f, C, { dmg: 18 + 2 * C.t, r: 2.4 + 0.1 * C.t }); ground(f.game.fx, 'cracks', f.pos.clone().setY(0.03), 2.4 + 0.15 * C.t, 1.2, C.col[0], C.col[1], 2); }),
    L('chain', 'Boulder Fist', 'A fist of stone', (f, C) => { stone(f, C, 28, 'Stagger'); }),
    L('dodge', 'Stone Skin', 'Nothing moves you for a moment', (f, C) => { f.stone = 2.4; f.game.fx.ring(f.pos.clone().setY(1), C.col[0], { size: 1.3, life: 0.5 }); f.game.sound?.play('guard'); for (let i = 0; i < 6; i++) f.game.fx.spray(f.pos.clone().setY(0.3 * i), ['#8a7566', C.col[0]], { n: 3, speed: 1.4, life: 0.6 }); }),
    L('vanish', 'Mountain Drop', 'Arrive with a mountain', (f, C) => { stone(f, C, 34, 'KnockDown', 0.85); later(f, 0.2, () => blast(f, C, { dmg: 20, r: 3 })); }),
  ],
  abyssan: [
    L('chain', 'Many Arms', 'The arms join in', (f, C) => lash(f, C, { n: 2 * Math.min(4, Math.ceil(C.t / 2.4)), thick: 0.075, dmg: 9, gap: 0.07, curl: 1.5, last: 'Stagger' })),
    L('heavy', 'Undertow', 'Drag them back for more', (f, C) => { later(f, 0.25, () => pull(f, C, { count: 3, thin: 0.07, dmg: 16 })); }),
    L('dodge', 'Ink Cloud', 'Vanish in ink and heal', (f, C) => { f.safe = Math.max(f.safe, 0.7); mend(f, 26); const p = f.pos.clone(); for (let i = 0; i < 12; i++) { const w = i * 2.4, s = 0.28 + 0.06 * (i % 4); f.game.fx.add(1.1, put => put(new THREE.IcosahedronGeometry(s, 1), toon(i % 3 ? '#141b3c' : '#2a3f7a')), (m, u) => { m.position.set(Math.cos(w) * (0.3 + u), 0.25 + 0.15 * i + 0.5 * u, Math.sin(w) * (0.3 + u)); m.scale.setScalar(smooth(u * 7) * (1 - smooth((u - 0.45) / 0.55)) + 0.01); }, p.clone()); } }),
    L('vanish', 'Maelstrom', 'A whirlpool holds them', (f, C) => { const p = f.foe.pos.clone().setY(0.03); ground(f.game.fx, 'whirl', p, 2.2, 1.2, C.col[0], C.col[1], 2); for (let i = 0; i < 4; i++) later(f, 0.1 + i * 0.16, () => blow(f, C, 12, i === 3 ? 'Launch' : 'HurtLow', { heavy: i === 3 }, 6)); }),
  ],
  kumora: [
    L('heavy', 'Web Pull', 'Silk snaps them back to you', (f, C) => later(f, 0.22, () => pull(f, C, { web: C.t > 2, dmg: 10 + C.t, count: 2 + (C.t >> 1) }))),
    L('chain', 'Leg Flurry', 'Spider legs stab', (f, C) => lash(f, C, { n: 2 * Math.min(4, Math.ceil(C.t / 2)), thick: 0.04, dmg: 9, gap: 0.045, from: 1.35, curl: 1.3, last: 'HurtUp' })),
    L('dodge', 'Snare', 'They step into your web', (f, C) => { ground(f.game.fx, 'web', f.foe.pos.clone().setY(0.03), 2.2, 1.6, C.col[0], C.col[1], 2); later(f, 0.05, () => { if (blow(f, C, 8, 'Stagger')) f.foe.dazed = Math.max(f.foe.dazed, 0.9); }); }),
    L('vanish', 'Silk Slam', 'Hoist them up and slam them', (f, C) => { pull(f, C, { dmg: 8, count: 6 }); later(f, 0.3, () => blow(f, C, 16, 'Launch', { heavy: true }, 6)); later(f, 0.75, () => blast(f, C, { dmg: 22, r: 3 })); }),
  ],
  novan: [
    L('chain', 'Star Burst', 'A star goes off', (f, C) => { const p = f.foe.chest(V()); f.game.fx.boom(p, C.col, 0.6 + 0.05 * C.t); f.game.sound?.play('burst', { level: 40 }); blow(f, C, (16 + 2 * C.t) * (1.5 - f.hp / (f.full || 1000) * 0.5), C.t > 6 ? 'Launch' : 'Stagger', { heavy: true }); }),
    L('vanish', 'Comet Arrival', 'Land like a comet', (f, C) => blast(f, C, { dmg: 28, r: 2.6 })),
    L('dodge', 'Gold Counter', 'Answer with a burst of light', (f, C) => { through(f, C, { dmg: 20 }); later(f, 0.15, () => throwing(f, C, { n: 4, dmg: 8, speed: 18, gap: 0.03 })); }),
    L('heavy', 'Falling Stars', 'Stars fall where they stand', (f, C) => { for (let i = 0; i < 4; i++) later(f, 0.15 + i * 0.1, () => bolt(f, C, 13, i === 3 ? 'KnockDown' : 'HurtLow')); }),
  ],
  yureth: [
    L('vanish', 'Grave Hands', 'Hands hold them in place', (f, C) => { rise(f, C, { n: 4 + (C.t >> 1), dmg: 12 + C.t, react: 'Stagger', r: 0.55, tall: 0.9, color: [C.col[1], C.col[0]], reach: 6 }); later(f, 0.15, () => { f.foe.dazed = Math.max(f.foe.dazed, C.t > 6 ? 0.8 : 0.4); }); }),
    L('dodge', 'Pass Through', 'Walk through them', (f, C) => through(f, C, { dmg: 24, react: 'HurtLow' })),
    L('chain', 'Soul Chain', 'Steal their energy', (f, C) => { pull(f, C, { count: 3, thin: 0.035, dmg: 16 }); if (!f.foe.puppet) f.foe.energy = Math.max(0, f.foe.energy - 0.10); f.gain(0.08); }),
    L('heavy', 'Reaper', 'The scythe comes down', (f, C) => { const g = f.game, p = f.foe.pos.clone().setY(1.2); g.fx.add(0.42, put => { put(crescent(0.16).scale(2.1, 2.1, 1), light(C.col[1], 0.95)); put(crescent(0.07).scale(2.1, 2.1, 1), solid('#ffffff')); }, (_, u, t, dt, m) => { m.lookAt(f.pos.x, 1.2, f.pos.z); m.rotateZ(1.7 - 3.6 * ease(u)); }, p); later(f, 0.14, () => blow(f, C, 40, 'KnockDown', { heavy: true, cut: true })); }),
  ],
};
function bolt(f, C, dmg, react) { const g = f.game, p = f.foe.pos.clone(), w = Math.random() * 6; whip(g.fx, 0.28, (v, u, o) => o.set(p.x + Math.sin(v * 17 + w) * 0.28 * (1 - v) + (1 - v) * 0.8 * Math.cos(w), 6.5 * (1 - v), p.z + Math.cos(v * 13 + w) * 0.28 * (1 - v)), (v, u) => 0.075 * (1 - u), [solid('#ffffff'), light(C.col[0], 0.8)]); g.fx.ring(p.clone().setY(0.05), C.col[0], { size: 1.5, life: 0.35 }); g.fx.flash(p.clone().setY(0.5), C.col[1], 0.9); g.sound?.play('heavy'); g.shake(0.5); if (f.foe.pos.distanceTo(p) < 1.2) blow(f, C, dmg, react, { heavy: true }, 7); }
function stone(f, C, dmg, react, size = 0.42) { const g = f.game, to = f.foe.chest(V()), from = f.pos.clone().setY(size > 0.6 ? 4.5 : 0.2).add(right(f).multiplyScalar(0.7)); g.fx.add(0.4, put => { put(new THREE.DodecahedronGeometry(size), toon('#7c6656')); put(new THREE.DodecahedronGeometry(size * 1.05), light(C.col[0], 0.35)); }, (_, u, t, dt, m) => { m.position.copy(from).lerp(to, ease(Math.min(1, u * 2))); m.rotation.set(u * 5, u * 3, 0); m.scale.setScalar(smooth((1 - u) * 5) + 0.01); }, from.clone()); later(f, 0.12, () => { if (blow(f, C, dmg, react, { heavy: true })) { g.shake(0.8); g.fx.spray(to, ['#7c6656', '#97806c', C.col[0]], { n: 16, speed: 5 }); } }); }

// A blended blood fights with the tricks of what is in it: the first of its own, then those of the biggest strands, one for each moment.
const mixed = new Map(), DUO_OPENS = [1, 1, 4, 7];
const listOf = (race, soul) => {
  const L = (soul?.list || (soul ? [soul] : [])).map(q => q.race).filter(r => r !== race).slice(0, 3); if (!L.length) return TRICKS[race].map((q, i) => ({ ...q, race, step: OPENS[i] })); const who = L.length > 2 ? [race, ...L] : [race, L[0], race, L[1] || L[0]], key = who.join(); if (mixed.has(key)) return mixed.get(key);
  const out = [], next = r => TRICKS[r].find(q => !out.some(o => o.on === q.on)); for (let i = 0; i < 4; i++) { const r = who[i]; out.push({ ...next(r), race: r, step: DUO_OPENS[i] }); } mixed.set(key, out); return out;
};
// A final form has the tricks of three bloods: its own when a heavy blow lands or it slips away, one soul's in every chain, the other's out of a teleport
const trio = new Map(), listOfThree = d => {
  const key = [d.race, d.a.race, d.b.race, d.seed % 2].join(); if (!trio.has(key)) trio.set(key, [['chain', d.a.race], ['heavy', d.race], ['vanish', d.b.race], ['dodge', d.seed % 2 ? d.a.race : d.b.race]].map(([on, race]) => ({ ...TRICKS[race].find(q => q.on === on), race, step: 1 }))); return trio.get(key);
};
export const tricksOf = (race, rank, soul = null) => listOf(race, soul).map(q => ({ ...q, open: Math.floor((rank - 1) / 3) + 1 >= q.step, from: (q.step - 1) * 3 + 1 }));
export function trick(f, on) {
  const form = f.n.form; if (!form?.race || f.game.state !== 'fight' || f.dead || f.grunt || f.game.practice && f.side) return; const d = form.final, q = (d ? listOfThree(d) : listOf(form.race, form.soul)).find(q => q.on === on); if (!q || form.step < q.step) return;
  f.waits ||= {}; const now = f.game.time; if (now < (f.waits[on] || 0)) return; f.waits[on] = now + (on === 'chain' ? 1.1 : 1.6);
  const C = { t: form.step, m: form.mood, k: (form.rank - 1) / 29, col: d ? [form.gear.trio.T[q.race === d.race ? 0 : q.race === d.a.race ? 1 : 2], '#ffffff'] : q.race === form.race ? form.glow : [form.glow[1], form.glow[0]], dmg: [1, 1.22, 1.08][form.mood] }; if (form.mood === 2) f.gain(0.05); f.game.emit('racetrick', f, q); q.act(f, C);
}
