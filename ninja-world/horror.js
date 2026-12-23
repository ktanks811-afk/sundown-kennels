// Ten things a fight can do to a body: turning hybrid, losing an arm and growing it back, horns and wings that break, a blade out of the own arm, going berserk, blood rage, shedding the skin, a second heart, a pack of hybrids, and scars that stay.
//   G.horror = makeScars(G, saved)              what stays after a fight: scars, and how long until the second heart and the next skin have grown again. keep(), join(save), line (for other phones)
//   fight.horror = makeHorror(G, fight, say)    asked by ninja-fight.js in press, take, update, reset, knockout and stop, the same way as demon.js
//   horror.begin(foe)     a new fight: may it happen here;   horror.view(camAt, look, dt)   every frame, true while it moves the camera
//   fighter.hx            { power, speed, tough } and what is wrong with this body, for the fight it is in
// The body itself is in horror-body.js, its moves in horror-moves.js. Off in online duels, practice and stories; other players only see the scars.
import * as THREE from 'three';
import { loadNinja, RIVAL } from './ninja-fighter.js';
import { bodyOf, husk, loosen, readScars, scarred, SCARS } from './horror-body.js';
import { teachHorror, WHEN } from './horror-moves.js';
import { teachDemon } from './demon-moves.js';
import { raceOf } from './races.js';
import { inked } from './race-gear.js';
import { puff } from './ninja-tricks.js';
import { aloft } from './combo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils, R = Math.random, UP = V(0, 1, 0), a = V(), b = V(), $ = id => document.getElementById(id), ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3, RED = ['#d4102c', '#ff5a6a'];

// ---------- what stays
const REST = 3, LETTERS = SCARS.map((_, i) => String.fromCharCode(97 + i)).join(''), MOST = 24;      // fights won until a heart or a skin has grown again
export function makeScars(G, kept) {
  const S = { scars: '', heart: 0, skin: 0, bit: 0 }, num = (v, top) => clamp(Math.round(+v) || 0, 0, top), show = () => bodyOf(G.hero).scars(S.scars); const c = document.body.classList;
  const take = d => { if (!d || typeof d !== 'object') return; const s = readScars(d.scars); if (s.length > S.scars.length) S.scars = s; S.heart = num(d.heart, REST); S.skin = num(d.skin, REST); S.bit = Math.max(S.bit, num(d.bit, 1)); }; take(kept); bodyOf(G.hero).covered = () => c.contains('cameo') || c.contains('taling'); show();
  return {
    get line() { return S.scars; }, get count() { return S.scars.length; }, ready: k => !!G.grind?.all || !(S[k] > 0), spend(k) { S[k] = REST; G.save(); }, get bit() { return S.bit; }, bitten() { S.bit = 1; },
    // the next free place, and once all are taken old ones get deeper
    scar() { if (S.scars.length >= MOST) return false; S.scars += LETTERS[S.scars.length % LETTERS.length]; show(); G.save(); return true; }, won() { S.heart = Math.max(0, S.heart - 1); S.skin = Math.max(0, S.skin - 1); },
    keep: () => ({ horror: { ...S } }), join(s) { take(s?.horror); show(); },
  };
}

// ---------- buttons
const CSS = `#acts [data-k=bone]{right:306px;bottom:110px;background:#2a0b14e8;border-color:#efe4c8;overflow:visible}#acts [data-k=bone][hidden]{display:none}#acts [data-k=bone] svg{display:block;width:36px;height:36px;margin:auto;fill:#efe4c8;pointer-events:none}#acts [data-k=bone]:is(.held,:active) svg{fill:#2a0b14}
#turned{--k:.3;position:fixed;left:calc(50% - 72px);bottom:14px;translate:-50% 0;z-index:2;display:grid;grid-template-columns:64px 78px 64px;align-items:center;touch-action:none}#turned[hidden]{display:none}#turned button{width:64px;height:64px;min-height:0;padding:0;border-radius:50%;font-size:14px;line-height:1.05;touch-action:none;z-index:1}#turned .human{background:#d8f4ff;color:#10263a;border:4px solid #35b8ff}#turned .feed{background:#14060c;color:#ffb3bd;border:4px solid #ff2a3d}#turned button:active{transform:scale(1.12)}
#turned i{height:20px;margin:0 -8px;border:3px solid #14060c;background:linear-gradient(90deg,#ff2a3d calc(var(--k)*100%),#9fdcff 0);transform:skewX(-12deg)}#turned.near button.feed{animation:tnear .4s ease-out infinite alternate}@keyframes tnear{to{box-shadow:0 0 0 6px #ff2a3d80}}
#bloody{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse 66% 70% at 50% 50%,#0000 62%,#a3051ad0 125%)}#bloody.wild{animation:bwild .3s ease-in-out infinite alternate}@keyframes bwild{to{filter:brightness(1.8)}}
body.horrid :is(#pad,#turned,#swap,#swapt,#combo,#team,#auto,#danger){visibility:hidden!important}body.wildly #acts :is(.tech,[data-k=power],[data-k=ult],[data-k=shot],[data-k=special],[data-k=bone],[data-h=guard]),body.wildly :is(#swap,#swapt){visibility:hidden}body.wildly #acts :is(.hit,[data-k=heavy]){background:#7a0616;color:#fff;border-color:#ffb3bd}body:is(.minded,.raging,.seized,.feasting,.ultra,.duo,.won) :is(#turned,#bloody){visibility:hidden}
@media(prefers-reduced-motion:reduce){#turned.near button.feed,#bloody.wild{animation:none}}`;
const BLADE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 2c-7 1-12 5-14.500 11.500L4 16c-1.700-.3-2.800 1-2.200 2.500.4.900 1.200 1.200 2 1.200 0 .8.300 1.600 1.200 2C6.500 22.300 7.800 21.200 7.500 19.500l2.500-2.500C16.500 14.500 20.500 9 21 2Z"/></svg>';
const HEART = new THREE.SphereGeometry(1, 14, 10), MOB = 2, WILD = 11;

export function makeHorror(G, g, say) {
  const { sound, motion, calm, stage, fx } = G, me = g.player, K = G.horror, el = (t, p) => Object.assign(document.createElement(t), p), body = (...x) => document.body.classList.toggle(...x), boneBtn = el('button', { innerHTML: BLADE, hidden: true }), box = el('div', { id: 'turned', hidden: true }), human = el('button', { className: 'human', textContent: 'Stay human' }), feed = el('button', { className: 'feed', textContent: 'Feed it' }), red = el('div', { id: 'bloody' });
  document.head.append(el('style', { textContent: CSS })); boneBtn.dataset.k = 'bone'; boneBtn.setAttribute('aria-label', 'Bone blade'); $('acts').append(boneBtn); box.append(human, el('i'), feed); $('hud').before(red); $('banner').before(box); for (const [q, k] of [[human, 'human'], [feed, 'feed']]) { q.onpointerdown = e => { e.preventDefault(); g.press(k); }; q.onclick = e => { if (e.detail === 0) g.press(k); }; }
  let drawT = 0, allowed = false, S = null, queue = [], shot = null, mob = [], making = null, biteAt = 0, armT = 0, once = false, clock = 0, spent = false, brutal = false, touched = new Set();
  const bloody = () => G.gore?.on !== false, H = f => f.hx, B = f => bodyOf(f.n), shake = k => { if (!calm) g.shake(k); }, chest = f => f.n.bone('Chest', V()), gush = (at, dir, k = 1) => G.gore?.burst(at.clone(), dir.clone(), k, true), full = f => f.full || 1000, facing = f => V(0, 0, 1).applyQuaternion(f.n.object.quaternion).setY(0).normalize();
  const hue = f => raceOf(f.kin?.race)?.glow || f.colors;

  // ---------- two hybrids, made when they are first needed. The first one is also the one that bites
  const prepare = () => making ||= (async () => {
    for (let i = 0; i < MOB; i++) { const n = await loadNinja(null, { ...RIVAL, from: G.rival, moves: { animations: G.hero.animations, moves: G.hero.bareMoves } }); n.show(false); n.travel = false; await G.breathe(); teachDemon(n); teachHorror(n); n.repaint({ cloth: i ? ['#3b2f3a', '#6a2a2a', '#8a7a60'] : ['#2f3a34', '#5a4a34', '#8a7a60'], hair: i ? ['#1a1414', '#5a3030'] : ['#0f0f14', '#4a4a55'], glow: '#ff2a3d' }); stage.scene.add(n.object); n.aura.dim = 0; const L = bodyOf(n); L.want.turn = 1; L.want.blood = 0.45; L.jump(); mob.push({ n, on: false, side: i ? 1 : -1, wait: 1, life: 2 }); await G.breathe(); }
  })().catch(e => { console.error(e); making = null; });
  const hideMob = () => { for (const m of mob) { m.on = false; m.n.show(false); m.n.onHit = null; } };

  // ---------- pieces that fly off and stay lying there for a while
  const toss = (list, vel, { life = 5, spin = 9, gush: wet = 0 } = {}) => { const w = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), v = vel.clone(), { at } = list; let next = 0, still = false; fx.add(life, put => (list.o ? [...list.o.children].map(q => put(q.geometry, q.material, 0)) : [put(list.geo, list.mat, 0)]).map(m => { m.castShadow = true; return m; }), (P, u, t, dt, h) => {
    if (!still) { v.y -= 9.5 * dt; h.position.addScaledVector(v, dt); h.rotateOnWorldAxis(w, spin * dt); if (wet && (next -= dt) < 0) { next = 0.05; if (t < 1.2) G.gore?.burst(h.getWorldPosition(V()), UP, 0.05, true); } if (h.position.y < 0.09 && v.y < 0) { h.position.y = 0.09; if (Math.abs(v.y) > 1.6) { v.y *= -0.32; v.x *= 0.5; v.z *= 0.5; spin *= 0.4; } else still = true; } } const k = clamp((life - t) * 2.5, 0.001, 1); h.scale.setScalar(k); }, at); };

  // ---------- what a body can lose
  const loseArm = (f, from, at) => {
    const X = H(f), L = B(f); if (f.n.arms?.id === 'bone') { /* the blade stays in the other hand */ } const p = L.lose(), d = f.pos.clone().sub(from.pos).setY(0).normalize(), sd = V(-d.z, 0, d.x).multiplyScalar(R() < 0.5 ? 1 : -1); toss(p, d.clone().multiplyScalar(2.2).add(sd).add(V(0, 4.4, 0)), { life: 7, gush: 1 }); gush(p.at, sd.clone().setY(0.6), 0.4); G.gore?.drip(f, 5, p.at); X.arm = 1; X.armT = 0; armT = g.time; brutal ||= f === me;
    sound.play('bone'); sound.play('gush'); shake(1.8); motion.burst('#d4102c', 0.8); g.slowmo(0.75); shot = calm ? null : { t: 0, f, at: p.at.clone(), d }; if (f === me) say('Arm lost', 1.1); g.emit('limb', f, 'arm');
  };
  const growArm = f => {
    const X = H(f), L = B(f), A = L.regrow(f.kin?.race || (f.side ? 'onikai' : G.kin.race || 'onikai')), at = f.n.bone('LeftLowerArm', V()); X.arm = 2; fx.boom(at.clone(), A.c, 1.2); [0, 0.12].forEach((t, i) => fx.later(t, () => fx.ring(f.pos.clone().setY(0.06 + 0.4 * i), A.c[1], { size: 2.6 + i, life: 0.5, width: 0.12 }))); fx.spray(at.clone(), A.c, { n: 34, speed: 5, life: 0.8 }); if (bloody()) gush(at, facing(f).setY(0.8), 0.5); sound.play('bone'); sound.play('burst', { level: 200 }); sound.play('roar', { depth: 0.9, level: 120 }); shake(1.6); motion.burst(A.c[1], 0.8); if (f === me) say(A.name, 1.3);
  };
  const breakOff = (f, kind) => {
    const X = H(f), L = B(f).snap(kind), d = f.pos.clone().sub(f.foe.pos).setY(0).normalize(); if (!L.length) return; L.forEach((p, i) => { toss(p, d.clone().multiplyScalar(1.6 + R()).add(V((R() - 0.5) * 3, 3.6 + R(), (R() - 0.5) * 3)), { life: 5 }); if (i < 2) fx.spray(p.at.clone(), [kind === 'wing' ? f.colors[0] : '#efe4c8', '#ffffff'], { n: 16, speed: 4, shape: 'chip', life: 0.7 }); }); X.horn = 0.0001; X.hornKind = kind; sound.play('bone'); sound.play('clang'); shake(1.2); g.slowmo(0.4); say(kind === 'wing' ? 'Wings broken' : 'Horns broken', 1); g.emit('limb', f, kind);
  };

  // ---------- scenes: the fight waits while they play. Every cue happens once, also when the scene is skipped
  const able = () => allowed && g.state === 'fight' && !S && g.hero === me && !g.net && !g.lock && !g.scene && !g.ultra && !g.duo && !g.feast && !g.ascend && !g.view && !g.xray?.on && !g.demon?.out && !g.soulmind?.on && !me.dead && !me.n.transforming && !me.wild && !me.star && !me.copying && !me.casting && !me.tagIn && !me.away && !me.down && !(me.frozen > 0) && !(me.bound > 0) && !(me.foe.frozen > 0) && !g.auto?.flurry;
  const play = (id, end, cues, cam) => {
    if (g.sky.on) g.sky.grounding(); for (const f of [me, me.foe]) { f.want = null; f.casting = null; f.charging = false; f.glide.set(0, 0, 0); f.freeze = 0; f.pos.y = 0; f.lift = 0; f.n.speed = 1; f.n.travel = false; } me.combo = 0; me.away = 0; me.n.show(true); sound.charge(false); G.cutin.clear(); teachHorror(me.n); teachDemon(me.n); S = { id, end, cues, cam, t: 0, i: 0, foe: me.foe, dir: V() }; S.dir.copy(me.foe.pos).sub(me.pos).setY(0); if (S.dir.lengthSq() < 0.01) S.dir.copy(facing(me)); S.dir.normalize(); S.side = V(-S.dir.z, 0, S.dir.x); body('horrid', true); shot = null; g.emit('horror', me, id); };
  const over = () => { const s = S; if (!s) return; s.hid?.forEach(o => { o.visible = true; }); while (s.i < s.cues.length) s.cues[s.i++][1](); S = null; body('horrid', false); for (const f of [me, s.foe]) { f.n.travel = true; if (!f.dead && !f.down) { f.n.rest = 'Idle'; f.n.play('Idle'); } } me.safe = Math.max(me.safe, 0.6); };
  const frame = dt => { const s = S; s.t += dt; while (s.i < s.cues.length && s.t >= s.cues[s.i][0]) s.cues[s.i++][1](); for (const o of g.all) if (!o.gone) o.n.update(dt * (o === me || o === s.foe ? 1 : 0.3)); for (const m of mob) if (m.on) m.n.update(dt); { const X = H(me), L = me.n.layer; if (L && X) { L.want.turn = X.turn; L.want.blood = X.blood; } } s.tick?.(dt); fx.update(dt); if (s.t >= s.end) over(); };
  const apart = d => { const f = S.foe; a.copy(me.pos).addScaledVector(S.dir, d); if (Math.hypot(a.x, a.z) > 7.8) { me.pos.addScaledVector(S.dir, -d * 0.6); a.copy(me.pos).addScaledVector(S.dir, d); } f.pos.x = a.x; f.pos.z = a.z; f.n.show(true); f.away = 0; f.n.object.rotation.y = Math.atan2(-S.dir.x, -S.dir.z); me.n.object.rotation.y = Math.atan2(S.dir.x, S.dir.z); };

  const bite = () => {
    const m = mob[0], X = H(me); play('bite', 2.6, [
      [0, () => { apart(3.4); S.foe.n.play('Idle'); me.n.play('Idle'); m.n.object.position.copy(me.pos).addScaledVector(S.dir, -2.55).addScaledVector(S.side, 0.10); m.n.object.rotation.y = Math.atan2(S.dir.x, S.dir.z); m.n.show(true); m.on = true; m.n.play('D_Pounce'); sound.play('slowin'); sound.play('roar', { depth: 1, level: 60 }); puff(fx, m.n.object.position, 1); S.tick = dt => { const p = m.n.object.position; if (S.t < 0.46) p.addScaledVector(S.dir, dt * 4.55); else if (S.t > 1.62 && S.t < 2.1) p.addScaledVector(S.dir, -dt * 5); }; }],
      [0.46, () => { m.n.object.position.copy(me.pos).addScaledVector(S.dir, -0.40).addScaledVector(S.side, 0.06); m.n.play('H_Bite'); me.n.play('H_Bitten'); sound.play('bone'); sound.play('gush'); gush(me.n.bone('Neck', V()), S.side.clone().setY(0.7), 0.8); shake(1.6); motion.burst('#ff2a3d', 0.8); X.turn = 0.02; }],
      [0.80, () => { sound.play('gush'); sound.play('heartbeat'); gush(me.n.bone('Neck', V()), S.dir.clone().setY(0.5), 0.45); X.turn = 0.16; }], [1.20, () => { sound.play('heartbeat'); X.turn = 0.24; }],
      [1.62, () => { m.n.play('KnockDown'); m.n.rest = 'KnockDown'; sound.play('heavy'); shake(1.3); fx.boom(chest(me), ['#ff2a3d', '#ffe9a0'], 1.4); sound.yell(me.n, 'burst', me.form, true); X.turn = 0.36; }],
      [2.05, () => { puff(fx, m.n.object.position, 1.2); m.n.show(false); m.on = false; m.n.rest = 'Idle'; sound.play('bone'); say('Bitten', 1.4); X.bit = true; K.bitten(); }],
    ], t => t < 0.46 ? [2.3, 1.7, 1.0, 1.15] : t < 1.62 ? [1.15 - 0.15 * t, -1.35, 1.62, 1.52] : [1.75, -0.75, 1.42, 1.50]);
  };
  const turnFull = () => {
    const X = H(me); play('hybrid', 1.75, [
      [0, () => { apart(5.4); me.n.play('D_Howl'); X.turn = 1; X.full = true; sound.play('heartbeat'); sound.play('curse'); shake(0.8); }], [0.55, () => { sound.play('roar', { depth: 1, level: 300 }); sound.play('burst', { level: 300 }); shake(2.4); motion.burst('#ff2a3d', 1); const at = me.pos.clone(); fx.boom(at.clone().setY(1.1), ['#ff2a3d', '#14060c'], 2.4); [0, 0.1, 0.2].forEach((t, i) => fx.later(t, () => fx.ring(at.clone().setY(0.06 + 0.3 * i), i % 2 ? '#ffe9a0' : '#ff2a3d', { size: 4.6 + i, life: 0.6, width: 0.14 }))); if (!S.foe.dead && !S.foe.down && S.foe.pos.distanceTo(me.pos) < 4) S.foe.n.play('Stagger'); }],
      [1.0, () => { say('Hybrid', 1.4); if (g.team) return; mob.forEach((m, i) => { m.on = true; m.life = 2; m.bad = false; m.wait = 0.8 + i * 0.9; m.n.rest = 'Idle'; m.n.object.position.copy(me.pos).addScaledVector(S.side, m.side * 1.5).addScaledVector(S.dir, -0.9); m.n.object.rotation.y = Math.atan2(S.dir.x, S.dir.z); m.n.show(true); m.n.play('Idle'); m.n.onHit = () => land(m); puff(fx, m.n.object.position, 1.2); }); sound.play('appear'); sound.play('roar', { depth: 0.9, level: 40 }); }],
    ], t => t < 0.55 ? [1.5, -0.75, 0.95, 1.25] : [3.0 + 0.8 * ease((t - 0.55) * 1.4), 1.0, 0.55, 1.2]);
  };
  const cure = () => { const X = H(me), at = chest(me), c = ['#9fe8ff', '#ffffff']; X.turn = 0; X.bit = false; X.cured = true; brutal = true; me.hp = Math.min(full(me), me.hp + 0.2 * full(me)); me.shown = Math.max(me.shown, me.hp); me.energy = 1; fx.boom(at, c, 2); fx.ring(me.pos.clone().setY(0.06), c[0], { size: 4, life: 0.6, width: 0.14 }); fx.spray(at.clone(), c, { n: 40, speed: 4, gravity: -2, life: 1.1 }); sound.play('fuse'); motion.burst(c[0], 0.9); say('Still human', 1.5); };
  const draw = () => {
    if (B(me).arm === 'gone' || me.n.arms?.id === 'bone' || me.hp < 0.16 * full(me)) return sound.play('empty'); if (!able() || !me.free) { drawT = 2; return; } drawT = 0; const old = me.n.arms.id;
    play('blade', 1.15, [
      [0, () => { me.n.arms.equip('fists', { quiet: true }); H(me).weapon ??= old; apart(Math.max(2.2, S.foe.pos.distanceTo(me.pos))); me.n.play('H_Draw'); sound.play('slowin'); }], [0.22, () => { sound.play('gush'); gush(me.n.bone('LeftHand', V()), UP, 0.25); }], [0.44, () => { sound.play('bone'); shake(0.6); }],
      [WHEN.draw, () => { const at = me.n.bone('LeftHand', V()), t = me.n.time; me.n.arms.equip('bone', { quiet: true }); me.n.play('H_Draw'); me.n.actions.H_Draw.time = t; me.hp = Math.max(1, me.hp - 0.12 * full(me)); g.emit('damage', me, 0.12 * full(me)); gush(at, S.side.clone().setY(0.5), 0.4); G.gore?.drip(me, 3, null); sound.play('bone'); sound.play('slash'); shake(1.4); motion.burst('#efe4c8', 0.8); say('Bone blade', 1.2); H(me).blood = Math.min(1, H(me).blood + 0.2); }],
    ], t => t < WHEN.draw ? [1.35, 0.30, 1.30, 1.28] : [2.3, 0.9, 0.95, 1.30]);
  };
  const regrow = () => play('arm', 1.45, [[0, () => { apart(Math.max(2.4, S.foe.pos.distanceTo(me.pos))); me.n.play('H_Grow'); sound.play('heartbeat'); }], [0.3, () => { sound.play('bone'); shake(0.6); gush(me.n.bone('LeftLowerArm', V()), UP, 0.25); }], [WHEN.grow, () => { growArm(me); sound.yell(me.n, 'burst', me.form, true); }]], t => t < WHEN.grow ? [1.6, 1.0, 1.05, 1.15] : [2.5, 1.15, 0.85, 1.30]);
  const berserk = () => {
    const X = H(me); play('berserk', 1.15, [
      [0, () => { X.berserk = true; me.n.play('D_Snap'); sound.play('heartbeat'); sound.play('slowin'); B(me).want.wild = 1; }], [0.18, () => { const M = me.n.arms?.model?.right; X.weapon ??= me.n.arms.id; if (M && X.weapon !== 'fists') { toss(loosen(M), S.side.clone().multiplyScalar(1.4).setY(1.6), { life: 4, spin: 7 }); sound.play('clang'); } const t = me.n.time; me.n.arms.equip('fists', { quiet: true }); me.n.play('D_Snap'); me.n.actions.D_Snap.time = t; }],
      [0.46, () => { X.wild = WILD; body('wildly', true); sound.play('roar', { depth: 0.8, level: 280 }); sound.yell(me.n, 'burst', me.form, true); shake(2); motion.burst('#ff1f2f', 1); say('Berserk', 1.3); fx.ring(me.pos.clone().setY(0.06), '#ff1f2f', { size: 4, life: 0.5, width: 0.14 }); me.energy = Math.max(me.energy, 0.5); }],
    ], t => t < 0.46 ? [1.45, 0.35, 0.95, 1.22] : [2.6 + t, 0.8, 0.5, 1.25]);
  };
  // back from the dead, one way or the other
  const rise = (hp, k) => { me.dead = false; me.hp = me.shown = Math.round(hp * full(me)); K.spend(k); brutal = true; };
  const shed = () => {
    let halves = null; const c = hue(me); B(me).glow(c[0]); play('skin', 2.95, [
      [0, () => { apart(3.0); S.foe.n.play('Idle'); me.n.play('H_Curl'); sound.play('slowin'); B(me).want.crack = 0.45; }], [0.42, () => { sound.play('bone'); shake(0.7); }], [0.78, () => { sound.play('bone'); shake(0.9); B(me).want.crack = 1; }],
      [1.25, () => {
        const h = husk(me.n), L = B(me), X = H(me); L.want.crack = L.now.crack = 0; X.blood = 0; L.now.blood = 0; X.fresh = true; if (X.arm === 1) growArm(me); if (!X.full) X.turn = 0; X.bit = X.bit && X.full; me.dirt = 0; me.shown = me.hp; me.n.batter(0, 0, true); me.n.play('H_Rise'); const q = new THREE.Quaternion(), fwd = S.dir.clone(), at = h[0].at;
        halves = fx.add(3.6, put => h.map(s => { const m = put(s.geo, s.mat, 0); m.userData.s = s.s; m.castShadow = true; return m; }), (P, u, t, dt, w) => { const f = clamp((t - 0.22) / 0.75, 0, 1), k = f * f * 1.5 + 0.05 * Math.sin(Math.min(1, t * 5) * 3.14); for (const m of P) { q.setFromAxisAngle(fwd, -m.userData.s * k); m.quaternion.copy(q); m.position.copy(a.set(fwd.z, 0, -fwd.x)).multiplyScalar(m.userData.s * 0.12 * clamp(t * 4, 0, 1)); } w.scale.y = clamp((3.6 - t) * 2, 0.001, 1); }, at.clone());
        sound.play('gush'); sound.play('bone'); shake(1.8); motion.burst(c[0], 1); fx.boom(chest(me), [c[0], '#ffffff'], 2); fx.spray(chest(me), ['#a39a94', c[0]], { n: 40, speed: 5, shape: 'chip', life: 1 }); }],
      [2.15, () => { say('New skin', 1.4); sound.play('fuse'); sound.yell(me.n, 'burst', me.form, true); fx.ring(me.pos.clone().setY(0.06), c[0], { size: 4.4, life: 0.6, width: 0.14 }); me.energy = Math.max(me.energy, 0.6); }],
    ], t => t < 1.25 ? [1.9 - 0.4 * t, 0.7, 0.75, 0.80] : [2.9, 1.1 - 0.4 * (t - 1.25), 0.85, 1.05]); };
  const heart = () => {
    let h = null; const f = me.foe; teachHorror(f.n); play('heart', 4.7, [
      [0, () => { apart(0.98); for (const M of [f.n.arms?.model, me.n.arms?.model]) for (const k of ['right', 'left']) if (M?.[k]?.visible) { M[k].visible = false; S.hid = [...(S.hid || []), M[k]]; } f.n.play('H_Rip'); me.n.play('H_Pierced'); sound.play('slowin'); S.tick = () => { if (!h) return; f.n.object.updateWorldMatrix(true, true); f.n.bone('RightFingers1', a); h.position.copy(a); const k = 0.058 * (1 + 0.14 * Math.max(0, Math.sin(S.t * 9))); h.scale.set(k, k * 1.25, k * 0.95); }; }],
      [WHEN.pierce, () => { B(me).want.hole = 1; sound.play('gush'); sound.play('bone'); shake(2); motion.burst('#d4102c', 1); gush(chest(me), S.dir.clone().negate().setY(0.3), 1); gush(chest(me), S.dir.clone().setY(0.4), 0.5); }],
      [WHEN.out, () => { h = inked(HEART.clone(), '#c01030', 0.08); f.n.object.parent.add(h); S.heart = h; sound.play('gush'); shake(1.2); gush(chest(me), S.dir.clone().setY(0.5), 0.9); G.gore?.drip(me, 1.6, chest(me)); }],
      [1.36, () => { me.n.play('KnockOut'); sound.play('heartbeat'); }], [1.72, () => { sound.play('ko'); say('K.O.', 1.3); }], [WHEN.crush, () => { if (h) { gush(h.position, UP, 0.7); h.removeFromParent(); h = null; } sound.play('gush'); }],
      [2.72, () => { sound.play('heartbeat'); shake(0.3); fx.flash(chest(me), '#ff2a3d', 0.5, 0.3); }], [3.14, () => { sound.play('heartbeat'); shake(0.6); fx.flash(chest(me), '#ff2a3d', 0.8, 0.3); }], [3.46, () => { sound.play('heartbeat'); B(me).want.hole = 0; me.shown = me.hp; me.n.rest = 'Idle'; me.n.play('GetUp'); fx.boom(chest(me), ['#ff2a3d', '#ffffff'], 1.8); motion.burst('#ff2a3d', 1); shake(1.6); f.n.play('Stagger'); S.tick = dt => { if (S.t < 3.9) f.pos.addScaledVector(S.dir, dt * 5); }; }],
      [3.95, () => { say('Second heart', 1.5); sound.yell(me.n, 'burst', me.form, true); fx.ring(me.pos.clone().setY(0.06), '#ff2a3d', { size: 4.6, life: 0.6, width: 0.14 }); me.energy = Math.max(me.energy, 0.6); }],
    ], t => t < WHEN.out ? [0.52, 1.75, 1.30, 1.28] : t < 2.6 ? [-1.0 + 0.10 * t, 2.35, 0.85, 1.35] : t < 3.46 ? [-0.9, 1.7, 1.25, 0.2] : [1.5, 2.3, 0.8, 1.05]); };

  // ---------- blows of somebody who has gone berserk: claws and teeth, no weapon, no guard
  const CHAIN = ['D_Rake', 'D_RakeL', 'D_Twin'], claw = k => {
    const f = me, n = f.n, foe = f.foe; if (f.dead || f.away || n.transforming || f.frozen > 0 || f.bound > 0) return true; if (/^(power|special|shot|t:.*|ult|fly)$/.test(k)) return true; if (!/^(attack|heavy)$/.test(k) || f.down) return false; if (!f.free) { f.want = { k, t: 0.4 }; return true; }
    const d = f.pos.distanceTo(foe.pos), go = m => { f.swing(() => n.play(m)); return true; }; if (foe.down) { if (!aloft(foe) && !foe.away && foe.n.current !== 'GetUp' && d < 2.4 && !foe.stomped) { foe.stomped = true; return go('D_Maul'); } return go('D_Rake'); } if (d > 2.3 && d < 4.8) return go('D_Pounce'); if (k === 'heavy') { go('D_Bite'); sound.play('roar', { depth: 0.7, level: 10 }); return true; }
    const X = H(f); if (g.time - (X.clawT || -9) > 1.1) X.clawI = 0; X.clawT = g.time; return go(CHAIN[X.clawI++ % 3]);
  };
  const calmDown = () => { const X = H(me); X.wild = 0; body('wildly', false); B(me).want.wild = 0; rearm(); say('Awake again', 1); };
  const rearm = () => { const X = H(me); if (X?.weapon && me.n.arms && X.weapon !== me.n.arms.id && me.n.arms.id === 'fists') me.n.arms.equip(X.weapon, { quiet: true }); if (X) X.weapon = null; };

  // ---------- the pack: runs with the player, jumps at the rival in turns, and turns on the player who gets weak
  const land = m => { const to = m.bad ? me : g.rival, from = m.bad ? me.foe : me; if (g.state !== 'fight' || S || to.dead || to.away || to.down || to.safe > 0 || to.pos.distanceTo(m.n.object.position) > 2.2) return; const keep = from.combo; to.take(from, { dmg: m.bad ? 30 : 36, react: m.bad ? 'HurtA' : R() < 0.3 ? 'Stagger' : 'HurtB', freeze: 0.03, cut: true, heavy: true, trick: true, skill: 'pack' }); from.combo = keep; };
  const pack = dt => {
    const L = mob.filter(m => m.on); if (!L.length || S) return; const low = me.hp / full(me), was = L.some(m => m.bad); if (!was && low < 0.25 && !H(me).wild) { L.forEach(m => { m.bad = true; m.wait = 0.7 + R(); }); say('The pack turns', 1.4); sound.play('roar', { depth: 1, level: 60 }); motion.burst('#ff2a3d', 0.7); } else if (was && low > 0.45) L.forEach(m => { m.bad = false; });
    for (const m of L) {
      const n = m.n, p = n.object.position, foe = m.bad ? me : g.rival, fight = g.state === 'fight'; n.speed = 1; if (m.life <= 0) { if ((m.gone += dt) > 0.8) { puff(fx, p, 1); m.on = false; n.show(false); n.rest = 'Idle'; } n.update(dt); continue; }
      const loop = n.moves[n.current].loop; a.copy(foe.pos).sub(p).setY(0); const d = a.length(); if (loop) { const yaw = Math.atan2(a.x, a.z); let w = yaw - n.object.rotation.y; w = Math.atan2(Math.sin(w), Math.cos(w)); n.object.rotation.y += w * (1 - Math.exp(-dt * 9)); }
      const eager = fight && loop && (m.wait -= dt) < 0 && !foe.down && !foe.away; if (eager && d < 4.4 && !foe.down && !foe.away) { m.wait = 2.6 + R() * 1.8; m.hop = clamp(d - 1.1, 0, 3.4); n.play(d > 1.9 ? 'D_Pounce' : R() < 0.5 ? 'D_Rake' : 'D_RakeL'); sound.play('bigswing'); }
      if (n.current === 'D_Pounce') { if (n.time > 0.14 && n.time < 0.5) p.addScaledVector(b.set(0, 0, 1).applyQuaternion(n.object.quaternion), dt * m.hop / 0.36); }
      else if (loop) { if (eager && d >= 4.4) b.copy(foe.pos); else if (m.bad) b.copy(me.pos).addScaledVector(a.normalize(), -2.4); else { b.copy(foe.pos).sub(me.pos).setY(0).normalize(); b.set(-b.z, 0, b.x).multiplyScalar(m.side * 1.7).addScaledVector(a.normalize(), -0.4).add(me.pos); } b.setY(0).sub(p); const far = b.length(); if (far > 0.45) { p.addScaledVector(b.normalize(), Math.min(far, dt * (eager ? 6.5 : far > 1.4 ? 4.6 : 1.8))); if (n.current !== 'Run') n.play('Run'); } else if (n.current !== 'Idle') n.play('Idle'); }
      p.y = 0; n.update(dt);
    }
  };

  const api = {
    off: false,      // for tests of something else
    get still() { return !!S; }, get scene() { return S?.id || ''; }, get mob() { return mob; }, prepare, get allowed() { return allowed; }, able, force(k) { ({ bite, turnFull, draw, regrow, berserk, shed, heart })[k](); }, loseArm: f => loseArm(f, f.foe), breakOff,
    begin(foe) {
      allowed = !api.off && !foe.net && !foe.trial && !foe.me && !foe.task && !foe.tale && !foe.trying && !G.online?.joined; queue = []; drawT = 0; spent = brutal = false; armT = -99; scarred(G.rival, foe.net?.scars); biteAt = allowed && (G.grind.all || !K.bit || R() < 0.4) ? 9 + R() * 12 : 0; if (allowed) prepare(); teachDemon(me.n);
    },
    reset(f) { if (f === me) { if (S) { S.i = 1e9; S.hid?.forEach(o => { o.visible = true; }); S.heart?.removeFromParent(); S = null; body('horrid', false); } rearm(); body('wildly', false); hideMob(); shot = null; } f.hx = { power: 1, speed: 1, tough: 1, turn: 0, blood: 0, arm: 0, armT: 0, horn: 0, wild: 0, weapon: null }; if (f.n.layer) f.n.layer.reset(); touched.add(f); },
    clear() { for (const f of touched) { api.reset(f); f.hx = null; } touched.clear(); allowed = false; for (const q of [boneBtn, box]) q.hidden = true; red.style.opacity = 0; },
    // buttons, before the fight sees them. True: used up
    tap(k) {
      if (S) { if (S.t > 0.4) { const s = S; over(); s.heart?.removeFromParent(); } return true; } if (!/^(bone|feed|human)$/.test(k)) return false; if (g.state !== 'fight' || !allowed) return true; const X = H(me);
      if (k === 'bone') { draw(); return true; } if (!X.bit || X.full || g.demon?.out) return true;
      if (k === 'feed') { X.turn = Math.min(1, X.turn + 0.085); me.hp = Math.max(1, me.hp - 0.018 * full(me)); sound.play('heartbeat'); shake(0.4); fx.spray(me.n.bone('Head', V()), ['#ff2a3d', '#14060c'], { n: 8, speed: 2.4, life: 0.5 }); motion.pop(feed, 1.2); } else { const e = me.energy >= 0.05; me.energy = Math.max(0, me.energy - 0.05); X.turn = Math.max(0, X.turn - (e ? 0.062 : 0.022)); sound.play('guard'); fx.spray(me.n.bone('Head', V()), ['#9fe8ff', '#ffffff'], { n: 8, speed: 2, gravity: -2, life: 0.6 }); motion.pop(human, 1.2); if (X.turn <= 0) cure(); } return true;
    },
    press: (f, k) => f === me && !!f.hx?.wild && claw(k),
    // a blow reached somebody
    hurt(f, from, dmg, S0, at) {
      const X = f.hx, Y = from.hx; if (!allowed || !X || S || g.practice) return; X.blood = Math.min(1, X.blood + dmg / 1500); if (Y && S0.skill !== 'pack') { Y.blood = Math.min(1, Y.blood + dmg / (S0.cut ? 780 : 1150)); if (from === me && me.n.arms?.id === 'bone' && S0.cut) { me.hp = Math.max(1, me.hp - 5); me.shown = Math.max(me.hp, me.shown); } if (from === me && Y.wild && S0.by === 'D_Bite') { me.hp = Math.min(full(me), me.hp + 70); me.shown = Math.max(me.shown, me.hp); } }
      if (f.hp <= 0 || f.grunt || f.wild || f.star || f.gone) return; const hard = S0.heavy && dmg > 34, big = S0.final || S0.special && S0.heavy;
      if (bloody() && !X.arm && !f.demon && !g.soulmind?.on && g.time - armT > 9 && f.hp < 0.62 * full(f) && (S0.cut || big) && dmg > (big ? 30 : 46) && R() < (f === me ? 0.45 : 0.55)) { X.cutBy = from; return; }
      if (hard && !X.horn && R() < 0.6) { const L = B(f), kind = ['tusk', 'horn', 'wing'].find(k => L.has(k)); if (kind) breakOff(f, kind); }
    },
    // the blow that would have ended it. A heart or a skin, never both in one fight, and each has to grow again
    get saves() { return allowed && !spent && !me.risen && !g.demon?.inside && !g.soulmind?.on && !!mob.length && g.hero === me && !me.wild && (K.ready('heart') && bloody() || K.ready('skin')); },
    refuse(f, from) { if (f !== me || !api.saves || g.state !== 'fight' || g.lock || g.ultra || g.duo) return false; spent = true; g.xray?.end(); if (g.demon?.out) g.demon.end(); const near = from.pos.distanceTo(me.pos) < 3.2 && from === me.foe && !from.wild, h = K.ready('heart') && bloody() && (near || !K.ready('skin')); g.bullet = 0; if (me.n.form && me.n.transforming) me.n.powerDown(); rise(h ? 0.25 : 0.30, h ? 'heart' : 'skin'); if (h) heart(); else shed(); return true; },
    spent() { spent = true; },
    // a swing of the player that goes past one of the pack that has turned
    swipe(f) { if (f !== me) return; for (const m of mob) if (m.on && m.bad && m.life > 0 && m.n.object.position.distanceTo(me.pos) < 2.4) { const at = m.n.bone('Chest', V()); m.life--; fx.flash(at, '#fff6d0', 0.4, 0.12); gush(at, facing(me).setY(0.3), 0.4); sound.play('hit'); if (m.life <= 0) { m.gone = 0; m.n.rest = 'KnockOut'; m.n.play('KnockOut'); } else m.n.play('HurtA'); m.wait = 1.6; } },
    note(type, who) { if (!allowed) return; if (type === 'risen' || type === 'demon' && who === me) spent = spent || type === 'risen'; if (type === 'ko') { if (S) over(); hush(); if (who !== me && who.side) { K.won(); if (brutal || me.hp < 0.28 * full(me)) g.fx.later(1.3, () => { if (K.scar()) { say('New scar', 1.4); sound.play('slash'); } }); } } },
    // the time of the fight. True while a scene has it for itself
    frame(dt) {
      if (g.state === 'idle') return false; clock += dt; if (S) { if (g.state !== 'fight') { over(); return false; } g.time += dt; frame(dt); return true; } const t = dt * (g.slow || 1); if (!allowed) return false;
      for (const f of g.all) { const X = f.hx; if (!X || f.gone) continue; const L = f.n.layer || (X.blood > 0.15 || X.arm || X.turn ? B(f) : null);
        if (X.cutBy && !f.dead && !g.xray?.on) { const from = X.cutBy; X.cutBy = null; loseArm(f, from); }
        if (g.state === 'fight') {
          X.blood = Math.max(0, X.blood - t * 0.012); if (X.blood > 0.98 && !X.rage) { X.rage = true; if (f === me) { say('Blood rage', 1.3); sound.play('roar', { depth: 0.6, level: 160 }); motion.burst('#d4102c', 0.8); } } else if (X.blood < 0.6) X.rage = false;
          if (X.arm === 1 && !f.dead) { X.armT += t * (f.charging ? 3.2 : 1); if (X.armT > (f === me ? 13 : 15)) { if (f === me) { if (!queue.includes(regrow)) queue.push(regrow); } else if (f.free && !f.down) { teachHorror(f.n); f.n.play('H_Grow'); X.arm = 1.5; g.fx.later(WHEN.grow, () => { if (X.arm === 1.5 && !f.dead && f.n.current === 'H_Grow') growArm(f); else if (X.arm === 1.5) X.arm = 1; }); } } }
          if (X.horn) { X.horn += t / 11; if (X.horn >= 1) { B(f).mend(1); X.horn = 0; } else if (X.horn > 0.8) B(f).mend((X.horn - 0.8) * 4.9); }
        }
        if (f === me && X.bit && !X.full && g.state === 'fight') { X.turn = Math.min(1, X.turn + t * 0.011); if (X.turn >= 1 && !queue.includes(turnFull)) queue.push(turnFull); } if (f === me && X.full && g.state === 'fight' && me.hp > 0.12 * full(me)) { me.hp -= full(me) * t * 0.005; me.shown = Math.max(me.shown, me.hp); }
        if (X.wild && (X.wild -= t) <= 0) { X.wild = 0.0001; if (me.free || g.state !== 'fight') calmDown(); }
        const gone = X.arm === 1 || X.arm === 1.5, r = X.blood * (f === me ? 1 : 0.4); X.power = (1 + 0.32 * X.turn + (X.full ? 0.2 : 0)) * (1 + 0.24 * r) * (gone ? 0.85 : X.arm === 2 ? 1.1 : 1) * (X.horn ? 0.85 : 1) * (X.wild ? 1.3 : 1); X.speed = (1 + 0.12 * X.turn) * (1 + 0.10 * r) * (X.wild ? 1.2 : 1) * (X.fresh ? 1.22 : 1); X.tough = X.wild ? 1.25 : 1;
        if (L) { L.want.turn = X.turn; L.want.blood = X.blood; }
      }
      { const c = bloody() ? '#a30a1e' : me.colors[0]; if (me.n.layer) me.n.layer.tint({ blood: c }); if (g.rival.n.layer) g.rival.n.layer.tint({ blood: bloody() ? '#a30a1e' : g.rival.colors[0] }); }
      if (g.state === 'fight') {
        const X = H(me); if (!X) return false; if (biteAt && mob.length && !g.team?.out && (biteAt -= t) <= 0 && me.hp < 0.9 * full(me)) { biteAt = 0; queue.push(bite); } if (!X.berserk && me.hp < 0.17 * full(me) && !me.dead && !queue.includes(berserk)) { X.berserk = true; queue.push(berserk); }
        if (g.auto?.on) { if (X.bit && !X.full && (X.fed = (X.fed || 0) - dt) < 0) { X.fed = 0.7; api.tap('feed'); } if (!X.drawn && clock > 0 && g.time - (X.t0 ??= g.time) > 14 && me.hp > 0.55 * full(me) && able() && me.free) { X.drawn = true; draw(); } }
        if (queue.length && able()) queue.shift()(); else if (drawT > 0 && (drawT -= dt, able() && me.free)) draw();      // pressed in the middle of something: as soon as it can
      } pack(t); return !!S;
    },
    view(camAt, look, dt) {
      const X = me.hx, show = allowed && g.state === 'fight' && g.hero === me && !g.demon?.out && !g.soulmind?.on && !!X; boneBtn.hidden = !show || me.n.arms?.id === 'bone' || !!X.wild; if (!boneBtn.hidden) boneBtn.classList.toggle('no', X.arm === 1 || me.hp < 0.16 * full(me)); box.hidden = !show || !X.bit || !!X.full; if (!box.hidden) { box.style.setProperty('--k', X.turn.toFixed(3)); box.classList.toggle('near', X.turn > 0.75); } red.style.opacity = X && allowed ? clamp(X.wild ? 1 : (X.blood - 0.45) * 1.3, 0, 1).toFixed(2) : 0; red.classList.toggle('wild', !!X?.wild);
      if (S) { if (calm) { const s = S.calm ||= S.cam(S.end); return place(s, camAt, look); } return place(S.cam(S.t), camAt, look); }
      if (shot) { if ((shot.t += dt) > 0.95 || g.state !== 'fight' || g.xray?.on || g.auto?.directing) { shot = null; return false; } const { f, d, at } = shot; b.set(-d.z, 0, d.x); camAt.copy(f.pos).addScaledVector(d, -1.5).addScaledVector(b, 2.0 - 0.3 * shot.t); camAt.y = f.pos.y + 1.0; look.copy(at).lerp(a.copy(f.pos).setY(f.pos.y + 1.35), 0.5); return true; } return false;
    },
  };
  // a camera place: how far in front of the player, how far to the side, how high, and the height it looks at
  const place = ([front, sd, y, at], camAt, look) => { camAt.copy(me.pos).addScaledVector(S.dir, front).addScaledVector(S.side, sd); camAt.y = y; look.copy(me.pos); look.y = at; if (S.id === 'heart' && S.t < 2.6) look.addScaledVector(S.dir, S.t < WHEN.out ? 0.48 : 0.9); return true; };
  const hush = () => { queue = []; biteAt = 0; if (H(me)?.wild) { H(me).wild = 0; body('wildly', false); B(me).want.wild = 0; } };
  $('game').addEventListener('pointerdown', e => { if (S && !e.target.closest('dialog,button')) api.tap('any'); }, true);
  return api;
}
