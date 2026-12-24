// Auto fight: both fighters go all out on their own while the player watches. The camera work is in cinema.js.
//   const auto = makeAuto({ G, fight, calm, onChange })    fight.auto; the button on the fight screen turns it on, "Take over" or any fight button turns it off
//   auto.on                 true while it runs;  auto.set(true or false)
//   auto.allowed            not against another player and not in trials
//   auto.drive(fighter, dt) what this fighter does now: { move, guard, charge }, like the input Fight.update takes. In a group fight only the player's ninja is driven
//   auto.flurry             both trade blows too fast to follow, and one of them breaks through. Fight.update only calls flurry.step(dt) meanwhile
//   fight.byHand            how much of the fight the player fought: 1 all of it, 0 none. For what a win is worth
// Both sides use the same head, so strength decides. They only use what the fighter really has: forms, powers, ultimate, beast and partner.
import * as THREE from 'three';
import { nextForm } from './race-fight.js';
import { techReady, held, lockTap } from './ninja-techs.js';
import { puff } from './ninja-tricks.js';
import { makeCinema } from './cinema.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, clamp = THREE.MathUtils.clamp, a = V(), $ = id => document.getElementById(id);
const CAST = /^(Sig|Blast|Art|T_|K_)/, HURT = /^(Hurt|Stagger)/, STRIKE = /^(Jab|Cross|Hook|Uppercut|Roundhouse|SpinKick|Kick|W_\w+)$/;
// how often each side answers in time: the player's ninja always well, a rival by difficulty
const WITS = [0.45, 0.7, 1.05], MINE = 1.3;
// energy both get for nothing, per second: nobody holds back
const SPIRIT = 0.035;

const CSS = `#auto{display:none;position:fixed;left:150px;top:64px;width:62px;height:54px;min-height:0;padding:0;font-size:16px;line-height:1;background:#7a2ad0;border-color:#d9b8ff;touch-action:none}body.fighting #auto:not([hidden]){display:block}#auto:is(.held,:active){background:#fff;color:#0d0b14}
body.tagteam #auto{top:84px;height:44px}body:is(.won,.feasting,.duo,.ultra,.souled) #auto{visibility:hidden}
#manual{display:none;position:fixed;right:14px;bottom:12px;min-height:50px;padding:0 22px;font-size:18px;background:#0d0b14d0;border-color:#ffffffa0;touch-action:none;z-index:3}body.cinema #manual:not([hidden]){display:block}#manual:is(.held,:active){background:#fff;color:#0d0b14}body.cinema:is(.feasting,.souled,.won) #manual{display:none}
#film{position:fixed;inset:0;pointer-events:none}#film i{position:absolute;left:calc(-1*var(--l) - 4px);right:calc(-1*var(--r) - 4px);height:36px;background:#0b0718;transition:transform .3s cubic-bezier(.3,.8,.4,1)}#film i:first-child{top:-1px;transform:translateY(-101%)}#film i:last-child{bottom:-1px;transform:translateY(101%)}body.cinema #film i{transform:none}
body.cinema :is(#pad,#air,#swap,#swapt,#team,#auto,#quit,#grow,#danger){visibility:hidden!important}body.cinema #pad *{visibility:hidden!important}
body.cinema #hud{top:7px;right:16px}body.cinema .who{grid-template-columns:auto 1fr;align-items:center;gap:10px}body.cinema .who:last-child{grid-template-columns:1fr auto}body.cinema .who:last-child b{order:2}body.cinema .who b{max-width:11em;font-size:15px}body.cinema .who .hp{height:11px}body.cinema .who :is(.en,.mate){display:none}body.cinema .mate{display:none!important}
body.cinema #combo{top:auto;bottom:52px;left:20px}body.cinema #banner{top:auto;bottom:15%}body.cinema #banner b{font-size:clamp(30px,10cqh,64px)}`;

export function makeAuto({ G, fight: g, calm, onChange }) {
  const el = (t, p, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
  document.head.append(el('style', { textContent: CSS })); const on = el('button', { id: 'auto', textContent: 'Auto fight', hidden: true }), off = el('button', { id: 'manual', textContent: 'Take over' }), film = el('div', { id: 'film' }, el('i'), el('i')); $('hud').before(film); $('quit').after(on, off);
  const press = (b, go) => { b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); go(); }; b.onclick = e => { if (e.detail === 0) go(); }; };
  let live = 0, watched = 0, minds = new Map(), next = {}, flurry = null;

  const api = {
    on: false, get flurry() { return flurry; },
    get allowed() { return (!g.net || g.sentIn) && !g.practice && !g.spar && !g.byHandOnly && g.state !== 'idle'; },
    get byHand() { return live > 0 ? clamp(1 - watched / live, 0, 1) : 1; },
    // a new fight begins with the player in charge
    reset() { off.hidden = false; flurry?.drop(); flurry = null; live = watched = 0; api.set(false, true); on.hidden = !api.allowed || !!g.net; },
    // a pupil sent against another player's (sentIn) stays on their own to the end
    set(want, quiet = false) {
      want = !!want && api.allowed && g.state !== 'over'; if (want === api.on || !want && !quiet && g.net && g.sentIn) return; api.on = want; document.body.classList.toggle('cinema', want); minds = new Map(); next = { flurry: 4 + R() * 3, fly: 9 + R() * 6, land: 0 }; flurry?.end(); if (g.mind) g.mind.plan = null;
      for (const f of [g.hero, g.rival]) if (f) { f.want = null; f.charging = false; } Object.assign(g.ai || {}, { plan: 'wait', t: 0.2, guard: false, charge: false }); g.sky.input.rise = 0; cinema.cut(); if (!quiet) { g.sound?.play(want ? 'read' : 'appear'); onChange?.(want); }
    },
    toggle() { api.set(!api.on); },
    // in an ultimate the ring is struck, or braced against, about half the time. Its name stands where the button is
    beat(U) { off.hidden = true; if (U.asked === undefined && U.time > U.times.BLOW - 0.17) { U.asked = R() < 0.5; if (U.asked) U.press(); } },
    // every frame of the fight, before anybody moves
    step(dt) {
      if (g.state !== 'fight') return; off.hidden = !!g.net; live += dt; if (!api.on) return; watched += dt; g.view = g.view && g.view.kind === 'face' ? null : g.view; if (g.scene) return; const h = g.hero, r = g.rival, S = g.sky, F = S.flight;
      for (const k in next) next[k] -= dt;
      // a throw across the land: nearly always chased, now and then caught in time
      if (F && F !== api.seen) { api.seen = F; F.aiChase = R() < 0.85 ? 0.3 + R() * 0.25 : 99; F.aiSave = R() < 0.12 ? 0.3 + R() * 0.2 : 99; }
      if (g.lock) { next.tap = (next.tap || 0) + dt; const L = g.lock; L.auto = (L.auto || 0) + dt * [3.6, 5.4, 7.2][g.difficulty] * (0.7 + 0.6 * Math.sin(L.t * 2.4) ** 2); while (L.auto > 1) { L.auto--; lockTap(h); } return; }
      if (F || S.glide || S.up || g.gang || g.net) return;
      // into the sky once both have shown something, and down again after a while
      if (S.allowed && !g.demon?.out && next.fly < 0 && !S.on && (h.form || r.form || next.fly < -8) && !h.wild && !r.wild) { const f = R() < 0.5 ? h : r; if (f.free && f.foe.free) { S.press(f, 'fly'); next.fly = 1; } }
      else if (S.on && next.land < 0 && h.free && r.free) { S.press(h, 'fly'); next.land = 1; }
      if (next.flurry < 0 && !g.demon?.out && ready(h) && ready(r) && Math.abs(h.lift - r.lift) < 1.5 && h.pos.distanceTo(r.pos) < 3.2) { next.flurry = 13 + R() * 9; flurry = makeFlurry(g, h, r, () => { flurry = null; }); g.emit('flurry', h); }
    },
    drive, note(type, who, d) { if (!api.on) return; if (type === 'pose' || type === 'devour' || type === 'result') return api.set(false, true); if (type === 'caught') { const P = mind(who); Object.assign(P, { plan: 'combo', hits: 4, start: true, t: 1.2 }); } if (type === 'takeoff') next.land = 15 + R() * 10; if (type === 'touchdown') next.fly = 14 + R() * 10; cinema.note(type, who, d); },
    get directing() { return api.on && !g.scene && !g.feast && !g.duo && !g.ultra && !g.lock && !g.view && !(g.state === 'over' && g.posed) && g.state !== 'idle' && !(g.sky.free && !g.sky.free.stood && !g.sky.flight && g.sky.free.gap > 12); },
    // both rushed at each other in a free fight: every tap of the player counts
    clash(h, r) { if (flurry) return; flurry = makeFlurry(g, h, r, () => { flurry = null; }); g.emit('flurry', h); },
    view: (...p) => cinema.view(...p), cut: () => cinema.cut(), get fov() { return cinema.fov; }, get roll() { return cinema.roll; }, get shot() { return cinema.shot; },
  };
  const cinema = makeCinema(g, calm, api); press(on, () => api.set(true)); press(off, () => api.set(false));
  const mind = f => { let P = minds.get(f); if (!P) minds.set(f, P = { t: 0.2 + R() * 0.3, plan: 'wait', hits: 0, side: R() < 0.5 ? 1 : -1, wave: R() * 6, out: { move: V(), guard: false, charge: false } }); return P; };
  const ready = f => f.free && !f.dead && !f.wild && !f.star && !f.tagIn && !f.grounded && !f.climb && !(f.float > 0) && !held(f) && !f.casting && !f.copying && !f.n.transforming;

  // ---------- what a fighter does when nothing is held back
  function drive(me, dt) {
    const P = mind(me), O = P.out, foe = me.foe, S = g.sky, sound = (...k) => me.press(...k); O.guard = O.charge = false; O.move.set(0, 0, 0); if (!me.side) S.input.rise = 0; if (g.state !== 'fight' || me.dead || dt <= 0) return O;
    me.gain(dt * SPIRIT); P.t -= dt; P.wave += dt; P.cast = (P.cast || 0) - dt; P.duo = (P.duo || 0) - dt;
    if (!me.side && S.on) S.input.rise = clamp((foe.lift + 1.8 * Math.sin(P.wave * 0.9) - me.lift) * 0.5, -0.45, 1);
    if (S.on && S.busy(me) || S.flight || S.glide || S.up || me.climb || me.dazed > 0 || held(me) || me.away) return O;
    a.copy(foe.pos).sub(me.pos).setY(0); const d = a.length(), to = a.lengthSq() > 1e-6 ? a.normalize().clone() : V(0, 0, 1), side = V(to.z, 0, -to.x).multiplyScalar(P.side), n = me.n, cur = n.current;
    if (me.wild) { if (me.side) return O; const near = 0.5 * me.wild.H + me.wild.reach; if (d > near * 0.8) O.move.copy(to); if (P.t < 0) { const r = R(); P.t = 0.4 + 0.5 * R(); me.press(d < near ? r < 0.6 ? 'attack' : r < 0.85 ? 'heavy' : 'special' : r < 0.4 ? 'dodge' : r < 0.6 && me.energy > 0.45 ? 'special' : 'attack'); } return O; }
    // with a partner
    const T = g.team, side0 = T?.sides[me.side]; if (T && !me.side && P.duo < 0 && T.mate(0)) { P.duo = 0.3; if (side0.gauge >= 1 && !foe.down && R() < 0.4) T.press(0, 'team'); else if (HURT.test(cur) ? foe.combo >= 4 && R() < 0.12 : me.landed && me.combo >= 3 && R() < 0.16 || me.hp < 0.35 * me.full && R() < 0.2) T.press(0, 'tag'); }
    // answers to what the other one does
    const wits = me.side ? WITS[g.difficulty] : MINE, threat = foe.attacking && d < 2.6; if (threat && !P.seen) { P.seen = true; const r = R() / wits; if (me.free && !P.start) { if (r < 0.16) { P.plan = 'guard'; P.t = 0.3 + R() * 0.3; } else if (r < 0.34) { me.move = O.move.copy(R() < 0.6 ? side : to).multiplyScalar(R() < 0.5 ? 1 : -1); me.press('dodge'); P.t = 0.25; return O; } else if (r < 0.44 && me.energy > 0.35) { me.press('vanish'); P.plan = 'combo'; P.hits = 3; P.start = true; P.t = 0.9; return O; } } else if (HURT.test(cur) && me.energy > 0.25 && r < 0.10 + 0.03 * foe.combo) { me.press('vanish'); P.plan = 'combo'; P.hits = 3; P.start = true; P.t = 0.9; return O; } } if (!foe.attacking) P.seen = false;
    // the big attacks are met head on: a beam against a beam, or gone at the last moment
    if (foe.casting && !P.met && !me.grunt) { P.met = true; const r = R() / Math.min(1, wits); P.reply = r < 0.5 ? 'special' : r < 0.72 ? 'vanish' : r < 0.86 ? 'guard' : ''; } if (!foe.casting) { P.met = false; P.reply = ''; }
    if (P.reply && me.free) { const M = foe.n.moves[foe.n.current], hit = M?.hits?.[0] ?? M?.hit ?? 1; if (P.reply === 'special') { if (d > 1.4 && me.energy >= me.cost('special') && foe.n.time < hit * 0.6) { P.reply = ''; me.press('special'); P.t = 1.4; return O; } if (foe.n.time > hit * 0.6) P.reply = 'guard'; } else if (foe.n.time > hit - 0.1) { if (P.reply === 'vanish' && me.energy > 0.2) { me.press('vanish'); P.plan = 'combo'; P.hits = 4; P.start = true; P.t = 1; } else { P.plan = 'guard'; P.t = 0.9; } P.reply = ''; } }
    if (me.cue && R() < dt * 5) { const k = me.cue.k; if (k === 'guard') { P.plan = 'guard'; P.t = 0.3; } else if (k === 'charge') { P.plan = 'charge'; P.t = 0.8; } else me.press(k); }
    // the combo goes on for as long as it lands
    if (P.plan === 'combo' && P.hits > 0 && me.landed && n.time > 0.12 && STRIKE.test(cur)) { me.landed = false; P.hits--; me.press(P.hits === 0 && cur !== 'Uppercut' && R() < 0.5 ? 'heavy' : 'attack'); P.t = Math.max(P.t, 0.5); }
    if (P.t <= 0 && me.free) choose(me, P, d, to);
    if (P.start && me.free && d < 2.4) { P.start = false; me.press('attack'); P.t = 0.9; }
    O.guard = P.plan === 'guard'; O.charge = P.plan === 'charge' && d > 1.8 && !threat; if (P.plan === 'close') { if (d > 1.35 + (me.armed ? me.weapon.reach * 0.4 : 0)) O.move.copy(to); else P.t = 0; } if (P.plan === 'circle') O.move.copy(side).multiplyScalar(0.7); if (P.plan === 'back') O.move.copy(to).multiplyScalar(-1);
    return O;
  }
  function choose(me, P, d, to) {
    const foe = me.foe, W = g.wild, C = [], add = (w, go) => { if (w > 0) C.push([w, go]); }, go = (k, t = 0.5, plan = 'wait') => () => { me.press(k); P.plan = plan; P.t = t; }, plan = (p, t) => () => { P.plan = p; P.t = t; }, next1 = nextForm(me), open = foe.n.current === 'Stagger' || foe.charging || foe.n.transforming, T = me.game.time; P.side = R() < 0.5 ? 1 : -1;
    // the great moments come first
    if (g.ults?.has(me) && me.ult >= 1 && !foe.down) { g.ults.press(me); P.t = 0.6; P.plan = 'wait'; return; }
    if (g.finals.ready(me)) { if (d > 1.7 || R() < 0.5) return go('power')(); return plan('back', 0.35)(); }
    if (W && W.word(me) === 'Beast') { me.press('power'); P.t = 1; return; }
    const saving = !!W && !!me.form?.race && !me.tamed && !me.tame && !g.net;       // almost enough for the beast
    if (!me.form && me.energy >= me.cost('power') && watched > 2.5) { if (d > 1.7) return go('power')(); if (R() < 0.5) return plan('back', 0.35)(); }
    if (me.form && next1 && me.energy >= me.cost('power') && watched > 8) { if (d > 1.7) return go('power')(); if (R() < 0.5) return plan('back', 0.35)(); }
    const wild = me.style === 'wild', sly = me.style === 'sly', rich = me.energy >= me.cost('special'), wait = me.form ? saving ? 0.3 : 1 : 0.25;
    if (P.cast < 0 && d > 1.3 && !foe.down) add(rich ? wait * (open ? 5 : 2.6) : 0, () => { P.cast = 3; go('special', 1.1)(); });
    if (P.cast < 0 && !me.grunt) for (const id of me.techs || []) if (techReady(me, id) && !(id === 'cursed' && (me.cursed || me.hp < 380)) && !(id === 'infuse' && me.infused > 0) && !(id === 'palm' && (d > 4 || foe.down)) && !(/threads|freeze|breath/.test(id) && (foe.down || foe.safe > 0)) && !(id === 'realm' && g.realm) && id !== 'shuriken') add(0.9 * wait, () => { P.cast = 2; go(`t:${id}`, 0.9)(); if (id === 'freeze') Object.assign(P, { plan: 'combo', hits: 5, start: true, t: 1.2 }); });
    if (foe.down && !(foe.float > 0)) { add(1.2, plan('charge', 0.5 + R() * 0.4)); add(0.8, plan('circle', 0.4)); }
    else if (d > 3.4) { add(3, plan('close', 0.6)); add(1.5, () => { me.move = P.out.move.copy(to); me.press('dodge'); P.plan = 'close'; P.t = 0.4; }); add(me.energy > 0.3 ? 1.4 : 0, go('shot', 0.35)); add(me.energy < 0.35 ? 2 : 0, plan('charge', 0.6 + R() * 0.5)); }
    else if (d > 1.9) { add(wild ? 5 : 3, plan('close', 0.5)); add(me.energy > 0.35 ? sly ? 3 : 1.2 : 0, () => { me.press('vanish'); Object.assign(P, { plan: 'combo', hits: 4, start: true, t: 0.9 }); }); add(0.6, plan('circle', 0.3 + R() * 0.4)); add(sly ? 1.6 : 0.6, go('shot', 0.3)); add(wild ? 1.6 : 0.8, go('heavy', 0.5)); }
    else { add(sly ? 3.6 : wild ? 6.5 : 5, () => { P.plan = 'combo'; P.hits = 4 + Math.floor(R() * 9); me.press('attack'); P.t = 0.6; }); add(1.3, go('heavy', 0.55)); add(me.style === 'steady' ? 0.9 : wild ? 0.1 : 0.4, plan('guard', 0.3)); add(sly ? 1.2 : 0.4, plan('back', 0.3)); }
    let s = R() * C.reduce((q, c) => q + c[0], 0); for (const [w, f] of C) if ((s -= w) <= 0) return f(); P.t = 0.2;
  }
  return api;
}

// ---------- blows too fast to follow. They meet, vanish, meet again somewhere else, and in the end one of them breaks through
const BEAT = 0.15, PLACES = 3, PER = 6, BLOWS = ['Jab', 'Cross', 'Hook', 'Kick', 'Uppercut', 'Roundhouse'];
function makeFlurry(g, h, r, done) {
  const fx = g.fx, s = g.sound, both = [h, r], was = both.map(f => f.n.onHit), base = g.sky.on ? (h.lift + r.lift) / 2 : 0, C = h.pos.clone().lerp(r.pos, 0.5).setY(base), first = C.clone(), at = V(); let w = Math.atan2(r.pos.x - h.pos.x, r.pos.z - h.pos.z), t = 0, beat = -1, place = 0, gone = 0, over = false, lunge = 0, end = 0;
  const strong = f => Math.max(0.2, f.stats.power * f.stats.tough) * (0.6 + 0.4 * f.hp / (f.full || 1000)), taken = R(); let taps = 0, wins = null, loses = null;
  for (const f of both) { f.n.onHit = null; f.n.travel = false; f.want = f.casting = null; f.freeze = 0; f.charging = false; f.n.rest = 'Idle'; }
  const meet = () => {
    const [x, y] = R() < 0.5 ? [h, r] : [r, h], name = BLOWS[Math.floor(R() * BLOWS.length)], M = x.n.moves[name], N = R() < 0.55 ? 'GuardHit' : BLOWS[Math.floor(R() * 3)]; x.n.speed = (M.hit || 0.2) / 0.07; x.n.play(name); y.n.speed = N === 'GuardHit' ? 1.6 : (y.n.moves[N].hit || 0.2) / 0.07; y.n.play(N); lunge = 1;
    fx.later(0.06, () => { if (over) return; h.chest(at).lerp(r.chest(V()), 0.5); at.y += (R() - 0.5) * 0.7; const c = x.colors, p = at.clone(); fx.flash(p, '#fff6d0', 0.3 + R() * 0.2, 0.1); fx.ring(p, R() < 0.5 ? c[0] : '#ffffff', { size: 1.3 + R(), life: 0.28, flat: false, dir: p.clone().add(V(R() - 0.5, R() * 0.4, R() - 0.5)) }); fx.spray(p, ['#fff3b0', c[0], y.colors[0]], { n: 12, speed: 6 }); s?.play(R() < 0.5 ? 'heavy' : x.armed && y.armed ? 'clang' : 'guard'); g.shake(0.6); });
  };
  const api = {
    a: h, b: r, C, get place() { return place; }, get over() { return over; },
    step(dt) {
      t += dt; const n = Math.floor(t / BEAT), dir = V(Math.sin(w), 0, Math.cos(w)); lunge *= Math.exp(-dt * 14);
      if (gone > 0) { if ((gone -= dt) <= 0) { // they appear again, already at it
        place++; const q = R() * 6.28, m = g.sky.on ? 4.5 : 3.4; C.copy(first).add(V(Math.sin(q) * m, g.sky.on ? (R() - 0.5) * 3 : 0, Math.cos(q) * m)); if (!g.sky.on && Math.hypot(C.x, C.z) > 5) C.setLength(5).setY(0); w = R() * 6.28; if (g.sky.free) { g.sky.free.keep(C); } for (const f of both) f.n.show(true); set(); for (const f of both) fx.vanish(f.pos.clone(), f.colors[0]); s?.play('appear'); if (!g.sky.on) { fx.dust(C.clone().setY(0.05), 1.6); g.wreck?.crater(C.clone(), 0.8); } beat = n; meet(); } }
      else if (n > beat && end === 0) { beat = n; if (n >= PLACES * PER) { end = 0.0001; const u = strong(h) * (g.sky.free && !g.auto.on ? 0.55 + 0.05 * Math.min(22, taps) : 1); wins = taken < u / (u + strong(r)) ? h : r; loses = wins.foe; wins.n.speed = 1.1; wins.n.play('Kick'); loses.n.speed = 1; loses.n.play('GuardHit'); s?.play('bigswing'); } else if (n > 0 && n % PER === 0) { gone = 0.16; for (const f of both) { fx.vanish(f.pos.clone(), f.colors[0]); f.n.show(false); } s?.play('vanish'); h.chest(at).lerp(r.chest(V()), 0.5); fx.ring(at.clone(), '#ffffff', { size: 3.4, life: 0.4, flat: false, dir: at.clone().add(V(0, 0.3, 1)) }); g.shake(1); } else meet(); }
      w += dt * 0.9; if (!gone) set(); for (const f of both) { const p = f.pos.clone(); f.n.update(gone > 0 ? 0 : dt); f.pos.copy(p); f.lift = p.y; if ((f.chip -= dt) <= 0) f.shown += (f.hp - f.shown) * (1 - Math.exp(-dt * 6)); }
      if (end > 0 && (end += dt) > (wins.n.moves.Kick.hit || 0.3) / 1.1) api.end(true);
      function set() { const k = 0.62 - 0.12 * lunge; h.pos.copy(C).addScaledVector(dir, -k); r.pos.copy(C).addScaledVector(dir, k); h.n.object.rotation.y = w; r.n.object.rotation.y = w + Math.PI; }
    },
    tap(k) { if (!/^(attack|heavy|special)$/.test(k)) return; taps++; g.shake(0.25); s?.play('swing'); },
    drop() { if (over) return; over = true; both.forEach((f, i) => { f.n.onHit = was[i]; f.n.travel = true; f.n.speed = 1; f.n.show(true); }); },
    end(blow = false) {
      if (over) return; if (gone > 0) for (const f of both) f.n.show(true); api.drop(); done(); if (g.state !== 'fight') return; for (const f of both) { f.last = null; if (g.sky.free) f.lift = f.pos.y; else { f.lift = base; f.pos.y = base; } }
      if (!blow || !wins) { for (const f of both) f.n.play('Idle'); return; } wins.combo += 2; wins.comboT = 1.5; wins.struck = true; loses.safe = 0; const p = loses.chest(V()); fx.boom(p, wins.colors, 1.3); g.shake(1.8); g.slowmo(0.45); s?.play('ko'); loses.take(wins, { dmg: 80, react: 'KnockDown', freeze: 0.12, heavy: true, pierce: true, skill: 'heavy' });
    },
  };
  puff(fx, C, 1); return api;
}
