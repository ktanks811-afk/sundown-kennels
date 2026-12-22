// Tag team: two against two, one of each side in the ring. fight.team while it lasts.
//   fight.start({ team: { mate: { n, name, level, ... }, second: { ... } or null } })   see enlist() for what a member can have
//   fight.press('tag')    the partner flies in with a kick and takes over, also in the middle of a combo. While being hit it costs a third of the team gauge
//   fight.press('team')   both at once, for a full gauge, see duo.js. fight.duo while that scene plays
// The one in the ring is always fight.hero (or fight.rival), so nothing else needs to know that there are two.
// Whoever waits is `gone` for the rest of the game: nobody aims at them, nothing hits them, and they get a little health back.
// A press that comes at a bad moment is kept for a second and done as soon as it can be, so one press is enough.
import * as THREE from 'three';
import { puff } from './ninja-tricks.js';
import { held } from './ninja-techs.js';
import { cleanKin } from './race-fight.js';
import { makeDuo } from './duo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, clamp = THREE.MathUtils.clamp, a = V();
// health of each one, seconds between two swaps, and what breaking out of a beating takes from the gauge
export const TEAM_HP = 700, COOL = 1.3, SAVE = 1 / 3;
const KEEP = 1.4, POSTS = [[-5.4, -7.5], [5.4, 7.5]], HURT = /^(Hurt|Stagger|GuardHit)/, BUSY = /^(Sig|Blast|Art|K_|Shot$|Eat|T_(palm|breath|freeze|threads|realm|fuse|land|lock))/;

export class Team {
  constructor(fight, { mate, second = null, names = ['', ''] }, fighter) {
    this.g = fight; this.t = 0; this.duos = 0;
    this.sides = [[fight.hero, mate], [fight.rival, second]].map(([first, m], side) => ({ side, at: 0, gauge: 0, cool: 0, wish: 0, wishDuo: 0, since: 0, dead: 0, list: m ? [first, this.enlist(fighter(m.n, side), m)] : [first] }));
    this.sides.forEach((S, i) => { S.list[0].name = names[i]; if (S.list[1]) this.rest(S.list[1], true); }); this.link();
  }
  enlist(f, m) {
    Object.assign(f, { full: TEAM_HP, name: m.name, kin: cleanKin(m.kin), ranks: m.ranks, own: m.stats || null, techs: m.techs || [], fuse: null, second: null, tool: m.tool || null, cursedDrain: 1, tint: m.tint, victory: m.pose, ultimate: m.ultimate || null, grunt: false }); f.foe = f.side ? this.g.hero : this.g.rival; f.reset(f.side ? 2 : -2, m.level); return f;
  }
  get all() { return this.sides.flatMap(S => S.list); }
  active(side) { const S = this.sides[side]; return S.list[S.at]; } other(side) { const S = this.sides[side]; return S.list[1 - S.at] || null; }
  // the partner, when there is one who can still fight
  mate(side) { const o = this.other(side); return o && !o.dead ? o : null; }
  // everybody faces whoever is in the ring on the other side
  link() { const g = this.g; g.hero = this.active(0); g.rival = this.active(1); for (const f of this.all) { f.foe = f.side ? g.hero : g.rival; const T = f.n.arms?.tricks; if (T) T.act = { f, foe: f.foe, g }; } }

  // ---------- waiting at the edge of the ring
  rest(f, quiet = false) { f.gone = true; f.posing = false; f.leave = null; f.tagIn = null; f.want = null; f.charging = false; f.combo = 0; f.n.travel = false; f.n.speed = 1; f.n.rest = 'Idle'; f.n.play('Idle'); f.n.object.rotation.x = f.n.object.rotation.z = 0; this.place(f, quiet); }
  place(f, quiet) { const g = this.g, up = g.sky.on; f.posted = !up; f.n.show(!up && !f.dead); if (up || f.dead) return; const [x, z] = POSTS[f.side]; f.lift = 0; f.pos.set(x, 0, z); f.n.object.rotation.y = Math.atan2(-x, -z); if (!quiet) puff(g.fx, f.pos, 1); }

  // ---------- changing places
  can(side) {
    const g = this.g, f = this.active(side), S = g.sky; if (g.state !== 'fight' || g.lock || g.scene || g.feast || g.ultra || g.duo || g.realm || !this.mate(side) || this.mate(side).leave) return false;
    return !(S.flight || S.glide || S.up || f.dead || f.away || f.down || f.float > 0 || f.grounded || f.climb || f.star || f.tagIn || f.foe.tagIn || f.n.transforming || f.foe.dead || held(f) || BUSY.test(f.n.current));
  }
  press(side, k) {
    const S = this.sides[side], g = this.g, no = () => { if (!side) { g.sound?.play('empty'); g.emit('empty', this.active(0), k); } }; if (!this.mate(side)) return no();
    if (k === 'team') { if (S.gauge < 1) return no(); S.wishDuo = KEEP; } else S.wish = KEEP; this.tryNow(S);
  }
  tryNow(S) {
    if (!(S.wish > 0 || S.wishDuo > 0) || !this.can(S.side)) return; if (S.wishDuo > 0 && (held(this.active(1 - S.side)) || S.side && this.active(0).n.transforming)) return; const f = this.active(S.side), hurt = HURT.test(f.n.current);
    if (S.wishDuo > 0 && !hurt) { S.wish = S.wishDuo = 0; return this.unite(S); } if (!(S.wish > 0)) return;
    if (hurt) { if (S.gauge < SAVE) return; S.gauge -= SAVE; } else if (S.cool > 0) return; S.wish = 0; this.swap(S.side, hurt);
  }
  // burst: an entrance that blows the other one away, for breaking out of a beating and after a knockout
  swap(side, burst = false) {
    const g = this.g, S = this.sides[side], out = this.active(side), inn = this.other(side), foe = out.foe, chain = out.comboT > 0 ? out.combo : 0; out.wild?.end();
    S.at = 1 - S.at; S.cool = COOL; S.since = 0; this.link(); inn.gone = false; inn.dirt = Math.max(inn.dirt, 0); g.sky.settle(inn); Object.assign(inn, { away: 0, freeze: 0, rest: 0, dazed: 0, wasDown: false, landing: 0, want: null, casting: null, struck: false, landed: false, combo: chain, comboT: chain ? 1.6 : 0, blocks: 0 }); inn.gain(0.08);
    const dir = a.copy(out.pos).sub(foe.pos).setY(0); if (dir.lengthSq() < 0.01) dir.set(0, 0, side ? 1 : -1); dir.normalize(); const w = Math.atan2(dir.x, dir.z) + (side ? -1 : 1) * 0.42, reach = inn.armed ? inn.weapon.reach * 0.5 : 0;
    // the one who was hit last hangs on for the moment it takes to arrive, so the combo goes on
    if (chain && !burst) foe.freeze = Math.max(foe.freeze, 0.32);
    const K = inn.n.moves.Kick; inn.tagIn = { t: 0, dur: burst ? 0.40 : 0.30, dir: V(Math.sin(w), 0, Math.cos(w)), far: 5.4, near: 1.12 + reach, high: 2.3, burst, hit: K.hit }; inn.n.show(true); inn.n.travel = false; inn.n.rest = 'Idle'; inn.n.play('Kick'); inn.lastMove = 'Kick'; inn.safe = 0.4; this.fly(inn, 0);
    if (out.dead) { puff(g.fx, out.pos, 1.1); this.rest(out, true); } else { out.want = null; out.casting = null; out.freeze = 0; out.gone = true; out.leave = { t: 0, dir: dir.clone(), y: out.pos.y }; out.n.speed = 1.3; out.n.rest = 'Idle'; out.n.play('HopBack'); }
    const at = inn.chest(V()); g.fx.vanish(inn.pos.clone(), inn.colors[0]); g.fx.flash(at, inn.colors[1], 0.9); g.sound?.play('dash'); g.sound?.play('vanish'); if (burst) { g.sound?.play('roar', { level: 90, depth: side ? 0.8 : 0.35 }); g.slowmo(0.16); }
    if (side) Object.assign(g.ai, { t: 1, plan: 'combo', hits: 2 + g.difficulty, start: true, guard: false, charge: false }); g.emit('tag', inn, { out, burst });
  }
  // the way in: a kick out of the air that lands exactly when the move does
  fly(f, dt) {
    const D = f.tagIn, foe = f.foe, u = clamp((D.t += dt) / D.dur, 0, 1), far = D.far + (D.near - D.far) * u; f.pos.copy(foe.pos).addScaledVector(D.dir, far); f.lift = foe.lift + D.high * (1 - u) ** 1.5; f.pos.y = f.lift; f.face(1); f.n.object.rotation.x = 0.45 * (1 - u);
    f.n.speed = D.hit / D.dur; f.n.update(dt); f.pos.y = f.lift; if (dt && R() < 0.6) this.g.fx.spray(f.chest(V()), f.colors, { n: 2, speed: 0.8, life: 0.35, gravity: 0 });
    if (u >= 1 && f.n.time >= D.hit) { f.lift = foe.lift; f.pos.y = f.lift; f.n.object.rotation.x = 0; f.tagIn = null; f.n.travel = true; f.last = null; if (!this.g.sky.on) this.g.fx.dust(f.pos.clone().setY(0.05), 1.3); }
  }
  // true while a fighter is on the way in and nothing else may move it
  hold(f, dt) { if (!f.tagIn) return false; if (f.dead || f.n.current !== 'Kick') { f.tagIn = null; f.lift = this.g.sky.on ? f.foe.lift : 0; f.n.object.rotation.x = 0; f.n.travel = true; return false; } for (const k of ['cool', 'rest', 'freeze']) f[k] = Math.max(0, f[k] - dt); f.safe = Math.max(f.safe, 0.12); if (f.want) f.want.t = 0.35; if ((f.chip -= dt) <= 0) f.shown += (f.hp - f.shown) * (1 - Math.exp(-dt * 6)); this.fly(f, dt); return true; }
  // the blow of an entrance
  blow(f, S) { const side = this.sides[f.side]; side.gauge = Math.min(1, side.gauge + 0.06); return f.tagIn.burst ? { ...S, dmg: 34, react: 'KnockDown', heavy: true, pierce: true } : { ...S, dmg: 48 }; }

  // ---------- the gauge both fill together: by hitting, and a little by being hit
  scored(from, to, dmg) { if (this.g.duo || !(dmg > 0)) return; const f = this.sides[from.side], t = this.sides[to.side]; if (f) f.gauge = Math.min(1, f.gauge + dmg / 900); if (t) t.gauge = Math.min(1, t.gauge + dmg / 1700); }
  // somebody is beaten. True when the fight goes on, because the partner comes in
  fell(f) { if (!this.mate(f.side)) return false; const g = this.g, S = this.sides[f.side]; f.wild?.end(); S.dead = 1.05; S.wish = S.wishDuo = 0; g.sky.flight = null; f.foe.want = null; g.slowmo(0.35); g.sound?.play('ko'); g.shake(1.2); g.emit('fell', f, this.mate(f.side)); return true; }

  unite(S) { const g = this.g, f = this.active(S.side), m = this.mate(S.side); f.wild?.end(); f.foe.wild?.end(); S.gauge = 0; S.cool = COOL; this.duos++; g.sound?.charge(false); m.leave = null; g.duo = makeDuo(g, f, m, () => { g.duo = null; f.gone = false; this.rest(m); }); g.emit('duo', f, { mate: m, name: g.duo.name }); }

  // ---------- every frame, before the two in the ring move
  step(dt) {
    const g = this.g, live = g.state === 'fight'; this.t += dt;
    for (const S of this.sides) {
      S.cool = Math.max(0, S.cool - dt); S.since += dt; if (live) { this.tryNow(S); S.wish = Math.max(0, S.wish - dt); S.wishDuo = Math.max(0, S.wishDuo - dt); }
      if (S.dead > 0 && live && (S.dead -= dt) <= 0) { const f = this.active(S.side); if (f.dead && this.mate(S.side)) { S.dead = 0; if (g.sky.glide || g.sky.up || g.duo || f.foe.tagIn) S.dead = 0.1; else this.swap(S.side, true); } }
      const o = this.other(S.side); if (!o || g.duo) continue;
      if (o.leave) { const L = o.leave; L.t += dt; o.pos.addScaledVector(L.dir, dt * 8.5); o.pos.y = L.y + 1.1 * Math.sin(Math.min(1, L.t / 0.36) * 2.6); o.n.update(dt); if (L.t >= 0.36) { puff(g.fx, o.pos, 0.9); this.rest(o); } continue; }
      if (o.dead) continue; if (o.posted === g.sky.on && !o.posing) this.place(o); if (live) { o.hp = Math.min(Math.max(o.hp, 0.6 * o.full), o.hp + dt * 9); o.shown = o.hp; o.energy = Math.min(Math.max(o.energy, 0.7), o.energy + dt * 0.035); for (const k in o.cd) o.cd[k] -= dt; }
      if (o.posing) { o.n.update(dt); o.lift = o.pos.y = g.winner ? g.winner.pos.y : 0; continue; }
      if (o.posted) { a.copy(this.active(S.side).pos); o.n.object.rotation.y += Math.atan2(Math.sin(Math.atan2(a.x - o.pos.x, a.z - o.pos.z) - o.n.object.rotation.y), Math.cos(Math.atan2(a.x - o.pos.x, a.z - o.pos.z) - o.n.object.rotation.y)) * (1 - Math.exp(-dt * 5)); if (o.n.moves[o.n.current].loop) o.n.speed = 1; o.n.update(dt); o.pos.y = 0; }
    }
    if (live && this.sides[1].list[1]) this.think(dt);
  }
  // when a computer team changes places or attacks together
  think(dt) {
    if ((this.tick = (this.tick || 0) - dt) > 0) return; this.tick = 0.25; const g = this.g, D = g.difficulty, S = this.sides[1], f = this.active(1), m = this.mate(1); if (g.practice || !m || !this.can(1)) return; const hurt = HURT.test(f.n.current), r = R();
    if (hurt) { if (f.foe.combo >= 3 && S.gauge >= SAVE && r < [0.03, 0.10, 0.22][D]) this.press(1, 'tag'); return; } if (g.ai.plan === 'guard') return;
    if (S.gauge >= 1 && !f.foe.down && r < [0.04, 0.10, 0.20][D]) return this.press(1, 'team'); if (S.cool > 0) return;
    if (f.hp < 0.4 * f.full && m.hp > f.hp + 120 ? r < 0.18 : f.combo >= 2 && f.landed ? r < [0.04, 0.10, 0.16][D] : S.since > 14 && r < 0.06) this.press(1, 'tag');
  }
  // the winner's partner comes back into the picture and poses too
  cheer(w) { const m = this.mate(w.side); if (!m) return null; const g = this.g, y = w.n.object.rotation.y; this.rest(m, true); m.pos.set(w.pos.x + Math.cos(y) * 1.35 - Math.sin(y) * 0.5, w.pos.y, w.pos.z - Math.sin(y) * 1.35 - Math.cos(y) * 0.5); m.lift = w.lift; m.n.show(true); m.posted = false; m.posing = true; m.n.object.rotation.y = y; puff(g.fx, m.pos, 1.1); return m; }
  // the player's own ninja takes the partner's place, for scenes that are about them
  home() { const g = this.g, S = this.sides[0]; if (S.at === 0) return; const m = this.active(0), h = S.list[0]; S.at = 0; const p = m.pos.clone(), y = m.n.object.rotation.y; this.rest(m, true); m.n.show(false); Object.assign(h, { gone: false, dead: false, leave: null, posing: false }); h.hp = Math.max(h.hp, 1); h.n.show(true); h.pos.copy(p); h.lift = 0; h.n.object.rotation.set(0, y, 0); h.n.rest = 'Idle'; h.n.play('Idle'); if (g.winner === m) g.winner = h; this.link(); }
  // the player's own ninja ends up where the fight ended
  close() { const [h, m] = this.sides[0].list, f = this.active(0); if (f === m) { h.pos.copy(m.pos).setY(0); h.n.object.rotation.set(0, m.n.object.rotation.y, 0); } for (const o of this.all) { o.gone = false; o.dead = false; o.tagIn = o.leave = o.tint = null; o.posing = false; o.n.object.rotation.x = o.n.object.rotation.z = 0; } }
}
