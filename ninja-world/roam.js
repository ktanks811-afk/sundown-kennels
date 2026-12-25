// Free roam fights: no ring. Both fighters use the whole map, on the ground and in the air, and the fight goes wherever they fly.
//   fight.start({ ..., free: { at, yaw, foeYaw, seed, cam, look } })   at: where the rival is, measured from the player. fight.free is true meanwhile
//   fight.sky.free               this object while it lasts, null otherwise. sky.js asks it first about everything
//   input.sx, input.sy           the thumb stick: sideways round the locked rival, and towards or away from them; input.boost: full speed
//   free.gap                     how far apart the two are
//   free.pilot(fighter, dt)      the head of an AI fighter: hunts, runs, hides, shoots from afar, dives, baits, taunts. What it likes to do comes from its seed
// Close together the usual fight goes on (ninja-fight.js). Further apart than NEAR both really fly: fighter.v is the speed, fighter.aim3 where they want to go.
// Attack, Heavy, Special and the powers work from any distance: the fighter rushes over first. Heavy sends the other one down, up or through a mountain.
// Everything is measured from the stage's origin, which only moves when somebody casts (their feet are height 0 then), or when both are far from it.
import * as THREE from 'three';
import { stoneRing } from './events.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), Z = V(0, 0, 1), clamp = THREE.MathUtils.clamp, R = Math.random, ease = (k, dt) => 1 - Math.exp(-k * dt), a = V(), b = V(), c = V(), d1 = V();
const CAST = /^(Sig|Blast|Art|T_|K_)/, NEAR = 7, CRUISE = 40, BOOST = 132, RUN = 17, REACH = 160, LOST = 470, CHAIN = 3, big = f => Math.max(1, f.big || 1);
const turn = (o, yaw, k) => { const d = yaw - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k; }, pick = L => L[Math.floor(R() * L.length)];

// what somebody likes: chase, circle and shoot, run, climb and dive, bait and counter; the share of health at which they begin to run, and how long they stay close
const MOODS = {
  brawler: { hunt: 5, shoot: 0.7, run: 0.3, dive: 1.2, bait: 0.5, fear: 0.16, stay: [6, 11], lines: ['Stand still and fight!', 'Is that all you have?', 'I like this. Again!'] },
  sniper: { hunt: 1.4, shoot: 4, run: 1.4, dive: 0.8, bait: 0.8, fear: 0.42, stay: [2, 4], lines: ['You will not even touch me.', 'Dance for me!', 'I can hit you from here all day.'] },
  runner: { hunt: 2, shoot: 1.2, run: 3, dive: 1, bait: 1.8, fear: 0.5, stay: [2.5, 5], lines: ['Catch me if you can!', 'Too slow!', 'Are you even flying?'] },
  trickster: { hunt: 2, shoot: 1, run: 1, dive: 1.2, bait: 3.4, fear: 0.34, stay: [3, 6], lines: ['Behind you!', 'Did you think I was tired?', 'Look up!'] },
  hunter: { hunt: 3.4, shoot: 1.2, run: 0.5, dive: 3, bait: 1, fear: 0.24, stay: [4, 8], lines: ['There is nowhere to hide.', 'I never lose a trail.', 'Run. It makes it better.'] },
};
const HURT = ['Not like this!', 'I need a moment...', 'You are stronger than you look.'], BACK = ['Did you miss me?', 'My turn!', 'Now I am serious.'], NAMES = Object.keys(MOODS);

export class Roam {
  constructor(sky) { this.sky = sky; this.g = sky.g; this.prev = V(); this.lag = V(); this.rel = V(); this.lk = V(); this.dir = V(0, 0, 1); this.heads = new Map(); this.slab = null; this.stood = false; this.gap = 0; this.scarT = 0; this.gone = 0; sky.riders.push(this.prev); }
  begin({ at, yaw = 0, foeYaw = Math.PI, seed = 0, cam = null, look = null }) {
    const { hero: h, rival: r } = this.g; this.heads.clear(); this.stood = false; this.gone = this.scarT = this.time = 0; this.casting = null; this.own = false; this.lag.set(0, 0, 0); this.over = '';
    h.pos.set(0, 0, 0); r.pos.copy(at); h.n.object.rotation.y = yaw; r.n.object.rotation.y = foeYaw; for (const f of [h, r]) { f.lift = f.pos.y; f.v = V(); f.aim3 = V(); f.boost = f.loose = f.driven = f.onLand = false; f.sprint = null; f.lying = 0; f.last = null; f.surge = 0; f.n.object.rotation.order = 'YXZ'; }
    this.gap = at.length(); this.head(r).kind = NAMES[Math.abs(seed) % NAMES.length]; this.head(r).left = 0.35; if (cam) { this.rel.copy(cam); this.lk.copy(look); this.own = true; this.dir.copy(look).sub(cam).normalize(); } this.prev.copy(h.pos);
  }
  end() { this.sink(); for (const f of [this.g.hero, this.g.rival]) { f.sprint = null; f.loose = f.boost = false; f.lying = 0; f.v?.set(0, 0, 0); } }

  // ---------- the land. p is measured from the stage's origin
  under(p) { const S = this.sky, E = S.place; return (E.under ? E.under(S.at.x + p.x, S.at.z + p.z, S.at.y + p.y) : E.floor(S.at.x + p.x, S.at.z + p.z)) - S.at.y; }
  solid(p) { return this.sky.place.inside(d1.copy(p).add(this.sky.at)); }
  // out of walls and trunks, and never under the ground. Returns true when it ran into something
  keep(p, fell = 0) { const S = this.sky, E = S.place; let hit = false; if (fell > 0) { p.y += fell; const f = this.under(p); p.y = Math.max(p.y - fell, f); } if (E.push) { d1.copy(p).add(S.at); if (E.push(d1)) { p.x = d1.x - S.at.x; p.z = d1.z - S.at.z; hit = true; } } const low = this.under(p); if (p.y < low) p.y = low; const top = (E.top || 900) + 400 - S.at.y; if (p.y > top) p.y = top; return hit; }
  height(f) { return f.pos.y - this.under(f.pos); }
  busy(f) { return !!f.sprint; }

  // ---------- what the player wants, from the thumb
  steer(f, input) {
    const o = f.foe, to = a.copy(o.pos).sub(f.pos); if (to.lengthSq() < 0.01) to.set(0, 0, 1); to.normalize(); const flat = b.set(this.dir.x, 0, this.dir.z); if (flat.lengthSq() < 1e-3) flat.set(0, 0, 1); flat.normalize(); const x = input.sx || 0, y = input.sy || 0, rise = this.sky.input.rise; f.boost = !!input.boost;
    f.aim3.set(-flat.z * x, 0, flat.x * x).addScaledVector(to, y || (f.boost && !x && !rise ? 1 : 0)); f.aim3.y += rise * 0.9; if (f.aim3.lengthSq() > 1) f.aim3.normalize();
  }
  roomy(f) { return this.gap > NEAR * Math.max(big(f), big(f.foe)) || f.boost && f.aim3.lengthSq() > 0.05; }
  // flying or running freely. Fighter.update asks for the clip that goes with it
  fly(f, dt) {
    const g = this.g, to = a.copy(f.foe.pos).sub(f.pos), gap = to.length() || 1; to.divideScalar(gap); const st = Math.min(1.35, 0.85 + 0.15 * f.stats.speed), ground = f.onLand && f.aim3.y < 0.16 && !f.boost, top = (ground ? RUN : f.boost ? BOOST * (f.side ? 0.84 : 1) : CRUISE) * st;
    if (f.boost && !f.wasFast && f.aim3.lengthSq() > 0.05) { const at = f.chest(V()); g.fx.ring(at, '#ffffff', { size: 3, life: 0.45, flat: false, dir: at.clone().add(f.aim3) }); g.fx.ring(at.clone(), f.colors[0], { size: 1.9, life: 0.35, flat: false, dir: at.clone().add(f.aim3) }); g.sound?.play('dash'); if (!f.side) g.shake(0.5); if (f.onLand) this.sky.puff(c.copy(f.pos).add(this.sky.at), 8, 0.8, 9, this.sky.place.tones[1]); } f.wasFast = f.boost;
    c.copy(f.aim3).multiplyScalar(top); if (ground) c.y = 0; const close = c.dot(to), most = Math.max(0, gap - 2.4) * 5; if (close > most) c.addScaledVector(to, most - close);
    f.v.lerp(c, ease(ground ? 8 : f.boost ? 3 : 3.8, dt)); f.driven = true; const sp = f.v.length(); return ground || f.onLand && sp < 20 ? sp > 1.6 ? 'Run' : 'Idle' : sp > 9 ? 'Fly' : 'Idle';
  }
  paceOf(f) { return f.n.current === 'Run' ? clamp(f.v.length() / 8, 0.7, 2.2) : 1; }
  landed(f) { return f.onLand; }
  // where the body looks: along the flight when it goes somewhere fast, otherwise at the other one
  face(f, dt) { const sp = Math.hypot(f.v.x, f.v.z); if (!f.loose || sp < 11 || f.attacking || !/^(Fly|Run|Idle)$/.test(f.n.current)) return false; turn(f.n.object, Math.atan2(f.v.x, f.v.z), ease(9, dt)); return true; }

  // ---------- buttons. Returns true when the press is used up, false when the usual fight goes on with it
  press(f, k) {
    const g = this.g, S = this.sky, F = S.flight, o = f.foe; if (g.state !== 'fight') return false; if (k === 'fly') return true;
    if (F && (f === F.who || f === F.by)) { if (f === F.who) { if (/^(dodge|vanish)$/.test(k)) S.recover(); } else if (/^(attack|heavy|vanish|special)$/.test(k)) S.chase(); return true; }
    if (f.float > 0 && f.n.current === 'Launch') { if (/^(dodge|vanish)$/.test(k) && f.float < 0.75) { f.float = 0; S.upright(f); f.safe = 0.3; } return true; }
    if (k === 'up' || k === 'down') { if (f.free && !(f.surge > 0)) { f.surge = 0.3; f.v.y += k === 'up' ? 24 : -26; f.safe = Math.max(f.safe, 0.2); g.sound?.play('dodge'); g.fx.ring(f.chest(V()), '#ffffff', { size: 1.1, life: 0.3 }); } return true; }
    if (f.sprint) { if (k === 'dodge') { f.sprint = null; f.n.play('Idle'); } else if (/^(attack|heavy|special)$/.test(k)) f.sprint.k = k; if (k !== 'vanish') return true; f.sprint = null; }
    if (f.wild || o.wild && k !== 'attack' && k !== 'heavy') return false; const far = this.gap, able = f.free && !f.dead && !f.n.transforming && !g.lock && !(f.frozen > 0) && !(f.bound > 0) && !(f.dazed > 0);
    if (k === 'dodge' && f.loose && able && f.cool <= 0) { const m = f.aim3.lengthSq() > 0.04 ? c.copy(f.aim3) : c.copy(o.pos).sub(f.pos).normalize().cross(UP).multiplyScalar(R() < 0.5 ? 1 : -1); f.v.addScaledVector(m.normalize(), 46); return false; }
    if (/^(attack|heavy)$/.test(k) && far > 3.5 * Math.max(1, big(o) * 0.8)) return able ? this.dash(f, k, 1.45) : false;
    if ((k === 'special' && f.energy >= f.cost('special') || /^t:\d/.test(k) || k === 'ult' || k === 'shot' && f.tool) && far > 10) return able ? this.dash(f, k, 6) : false;
    return false;
  }
  // over there in a moment, and then the blow that was asked for
  dash(f, k, stop) {
    if (this.gap > REACH) { f.aim3.copy(f.foe.pos).sub(f.pos).normalize(); f.v.addScaledVector(f.aim3, 40); f.v.clampLength(0, BOOST); return true; }
    const g = this.g, at = f.chest(V()), to = f.foe.chest(V()); f.sprint = { k, t: 0, stop: stop * (big(f) + big(f.foe)) / 2, v: Math.max(55, f.v.length()), ring: 0 }; f.want = null; f.n.rest = 'Idle'; f.n.play('Fly'); f.glide.set(0, 0, 0); g.fx.ring(at, f.colors[0], { size: 2.8, life: 0.4, flat: false, dir: to }); g.fx.flash(at, f.colors[1], 0.8); g.sound?.play('dash'); if (this.gap > 25) g.sound?.play('beam'); if (!f.side) g.shake(0.6); g.emit('rush', f); return true;
  }
  rushing(f, dt) {
    const Q = f.sprint, g = this.g, o = f.foe, n = f.n; if (n.current !== 'Fly' || f.dead || o.dead || g.lock || this.sky.flight) { f.sprint = null; if (n.current === 'Fly') n.play('Idle'); return false; }
    this.timers(f, dt); Q.t += dt; Q.v = Math.min(235, Q.v + dt * 520); a.copy(o.pos).sub(f.pos); const gap = a.length(), go = Math.min(Q.v * dt, Math.max(0, gap - Q.stop)); a.divideScalar(gap || 1); f.pos.addScaledVector(a, go); this.keep(f.pos); f.v.copy(a).multiplyScalar(Math.min(Q.v, 60)); n.travel = false; n.speed = 1.7; turn(n.object, Math.atan2(a.x, a.z), ease(20, dt)); n.object.rotation.x = -Math.asin(clamp(a.y, -1, 1)) * 0.9 + 0.15; f.tilt = n.object.rotation.x;
    if ((Q.ring -= dt) < 0 && gap > 14) { Q.ring = 0.09; const at = f.chest(V()); g.fx.ring(at, '#ffffff', { size: 1.7, life: 0.4, width: 0.05, flat: false, dir: at.clone().add(a) }); } b.copy(f.pos); n.update(dt); f.pos.copy(b); f.lift = f.pos.y;
    if (gap - go <= Q.stop + 0.35 || Q.t > 2.4) { f.sprint = null; f.v.copy(o.v); n.play('Idle'); n.object.rotation.x = 0; f.face(1); f.rest = 0; this.gap = f.pos.distanceTo(o.pos); if (Q.t <= 2.4) { g.fx.ring(f.chest(V()), '#ffffff', { size: 1.8, life: 0.3, flat: false, dir: o.chest(V()) }); if (Q.k === 'ult') g.ults?.press(f); else f.press(Q.k); } }
    return true;
  }
  timers(f, dt) { for (const k of ['freeze', 'safe', 'cool', 'rest', 'dazed']) f[k] = Math.max(0, f[k] - dt); if ((f.comboT -= dt) <= 0) f.combo = 0; if ((f.chip -= dt) <= 0) f.shown += (f.hp - f.shown) * ease(6, dt); f.charging = false; f.want = null; if (f.away) { f.away = 0; f.n.show(true); } }
  // both came at the same moment: too fast to follow, and the harder one breaks through (auto.js)
  clash(h, r) { for (const f of [h, r]) { f.sprint = null; f.v.set(0, 0, 0); f.n.object.rotation.x = 0; } const m = c.copy(h.pos).lerp(r.pos, 0.5), w = a.copy(r.pos).sub(h.pos).setY(0).normalize(); if (w.lengthSq() < 0.5) w.set(0, 0, 1); h.pos.copy(m).addScaledVector(w, -0.6); r.pos.copy(m).addScaledVector(w, 0.6); h.lift = r.lift = m.y; this.g.auto.clash(h, r); }

  // ---------- fighters who are not their own masters. undefined: sky.js knows what to do
  hold(f, dt) {
    if (f.sprint) return this.rushing(f, dt); const S = this.sky, F = S.flight; if (F && (f === F.who || f === F.by && F.chase) || f.dead || f.float > 0 && f.n.current === 'Launch') return undefined; if (f.float > 0) f.float = 0;
    if (f.down && !f.onLand && this.height(f) > 1.2 && f.n.current !== 'GetUp') return undefined; if (f.down && f.n.current !== 'GetUp') f.n.rest = 'GetUp'; return false;
  }
  // thrown: down into the ground, up into the sky, or across the land and through whatever stands there
  fling(by, f, S) {
    const g = this.g, K = this.sky; if (f.dead || g.state !== 'fight') { K.juggle(f, 0.4); return true; } if (K.flight) return true; if (by.wild || f.wild) return false; if ((by.chained || 0) >= CHAIN) { by.chained = 0; K.juggle(f, 0.32); return true; }
    const flat = a.copy(f.pos).sub(by.pos).setY(0).lengthSq() > 0.01 ? a.normalize().clone() : V(Math.sin(by.n.object.rotation.y), 0, Math.cos(by.n.object.rotation.y)), start = f.pos.clone().add(K.at), high = this.height(f), D = g.difficulty, D3 = this.stick(by);
    let kind = S.react === 'Launch' ? 'launch' : high < 5 ? (S.skill === 'heavy' && D3 !== 'side' ? 'launch' : 'side') : D3 || (S.skill === 'heavy' ? 'slam' : R() < 0.55 ? 'slam' : 'side'), W = { dir: flat, d1: 0, d2: 0, what: null }, end = 0, v = 120;
    if (kind === 'side') { W = K.route(start, flat); end = (W.d2 || 60) + 34; v = Math.max(115, W.d1 / 0.8); if (!W.d1 && high < 12) W.dir = W.dir.clone().setY(0.18).normalize(); }
    if (kind === 'slam') { const d = flat.clone().multiplyScalar(0.5).setY(-0.86).normalize(); W.dir = d; end = this.ground(start, d); v = clamp(end / 0.75, 95, 260); }
    if (kind === 'launch') { W.dir = flat.clone().multiplyScalar(0.36).setY(1).normalize(); end = 46; v = 105; }
    if (big(by) > 1.5) v *= 1.2; f.sprint = by.sprint = null; f.v.set(0, 0, 0);
    const F = K.flight = { who: f, by, start, ...W, kind, s: 0, t: 0, end, v, chase: null, back: null, over: 0, ring: 0, in: false, out: false, hard: !!S.heavy || !!S.special, aiChase: by.side ? (R() < [0.4, 0.66, 0.88][D] ? 0.22 + R() * 0.3 : 99) : 99, aiSave: f.side ? (R() < [0.06, 0.16, 0.3][D] ? 0.25 + R() * 0.25 : 99) : 99 };
    f.want = by.want = null; f.casting = null; f.float = 0; f.bound = 0; f.lying = 0; K.tumble(f); g.shake(1.4); g.slowmo(0.13); const at = f.chest(V()), to = at.clone().add(F.dir); g.fx.ring(at.clone(), '#ffffff', { size: 3.4, life: 0.4, flat: false, dir: to }); g.fx.ring(at.clone(), by.colors[0], { size: 5.4, life: 0.55, flat: false, dir: to }); g.fx.flash(at, '#fff6d0', 1.5, 0.2); g.sound?.play('beam'); g.sound?.play('bigswing'); K.wind.copy(F.dir); g.emit('flung', f, W.what ? 'rock' : kind); return true;
  }
  // which way the one who strikes points the blow
  stick(f) { if (f.side || this.g.auto?.on) return R() < 0.5 ? '' : pick(['side', 'slam']); const I = this.input || {}; return Math.abs(I.sx || 0) > 0.55 ? 'side' : this.sky.input.rise > 0 ? 'launch' : ''; }
  ground(p, d) { const E = this.sky.place, q = V(); for (let s = 2; s < 1100; s += 3) { q.copy(p).addScaledVector(d, s); if (q.y <= (E.under ? E.under(q.x, q.z, q.y + 3) : E.floor(q.x, q.z)) || E.inside(q)) return Math.max(3, s - 2); } return 200; }
  thrown(F, dt) {
    const K = this.sky, f = F.who, o = F.by, g = this.g, slam = F.kind === 'slam'; F.t += dt; K.rush = 1; if (F.t > 0.05) { const left = F.end - F.s, inside = F.d1 && F.s >= F.d1 && F.s < F.d2, v = inside ? Math.max(F.v * 0.75, (F.d2 - F.d1) / 0.7) : slam || F.d1 && F.s < F.d1 ? F.v : Math.min(F.v, 5 + left * 4.5); F.s = Math.min(F.end, F.s + v * dt); }
    if (F.d1 && !F.in && F.s >= F.d1) { F.in = true; K.crash(F, true); } if (F.d1 && !F.out && F.s >= F.d2) { F.out = true; K.crash(F, false); }
    const spot = c.copy(F.start).addScaledVector(F.dir, F.s); if (!slam && !(F.in && !F.out) && !(F.d1 && !F.in)) { const E = K.place, low = E.floor(spot.x, spot.z) + 2.5; if (spot.y < low) spot.y = low; } (F.mid ||= V()).copy(spot).sub(K.at); f.pos.copy(F.mid); f.lift = f.pos.y; f.pos.y += 1; f.pos.sub(a.set(0, 1, 0).applyQuaternion(f.n.object.quaternion));
    if ((F.ring -= dt) < 0 && F.end - F.s > 10 && !(F.in && !F.out)) { F.ring = 0.06; const at = f.chest(V()); g.fx.ring(at, '#ffffff', { size: 2, life: 0.45, width: 0.05, flat: false, dir: at.clone().add(F.dir) }); }
    if (F.t > F.aiSave && !F.in) return K.recover(); if (F.t > F.aiChase) { F.aiChase = 99; K.chase(); }
    if (F.chase) { const C = F.chase; C.v = Math.min(C.v + dt * 900, F.v * 1.9 + 60); a.copy(F.mid).addScaledVector(F.dir, -1.3).sub(o.pos); const gap = a.length(), hidden = F.in && !F.out, go = Math.min(C.v * dt, Math.max(0, gap - (hidden ? 7 : 0))); if (gap > 1e-3) o.pos.addScaledVector(a.divideScalar(gap), go); o.lift = o.pos.y; o.safe = Math.max(o.safe, 0.1); if (gap - go < 0.9) { if (slam) F.ridden = true; else if (!hidden && (!F.d1 || F.out || F.s < F.d1 - 40 && F.t > 0.5)) { K.caught(F); f.v.set(0, 0, 0); o.v.set(0, 0, 0); o.sprint = null; return; } } }
    if (slam) { if (F.s >= F.end) this.impact(F); return; }
    if (F.end - F.s < 1.5 && (F.over += dt) > (F.kind === 'launch' ? 0.7 : 0.4)) this.release(F);
  }
  // back in control, right where the flight ended
  release(F) { const K = this.sky, f = F.who, o = F.by; K.flight = null; if (F.mid) f.pos.copy(F.mid); this.keep(f.pos); f.lift = f.pos.y; K.upright(f); f.v.copy(F.dir).multiplyScalar(14); if (o.n.current === 'Fly') { o.n.rest = 'Idle'; o.n.play('Idle'); } o.n.object.rotation.x = 0; o.last = null; if (F.chase) o.v.copy(F.dir).multiplyScalar(30); if (!f.side) return; const P = this.head(f); P.left = 0; }
  // into the ground like a meteor
  impact(F) {
    const K = this.sky, g = this.g, f = F.who, o = F.by, E = K.place, T = E.tones, hard = F.ridden ? 1.4 : 1; K.flight = null; f.pos.copy(F.start).addScaledVector(F.dir, F.end).sub(K.at); f.pos.y = this.under(a.copy(f.pos).setY(f.pos.y + 4)); const p = f.pos.clone().add(K.at), wet = E.wet?.(p);
    if (E.scar && this.scarT <= 0 && !wet && E.scar(p.clone(), (10 + Math.min(9, F.end * 0.05)) * hard)) this.scarT = 4; else if (!wet) K.craters.add(p.clone().setY(p.y + 0.05), 3.6 * hard, T[0]); f.pos.y = this.under(f.pos); f.lift = f.pos.y;
    K.pieces.burst(p, wet ? ['#dff4ff', '#8fd8f4'] : T, { n: 44, size: 0.7, speed: 13, up: 15, life: 2.2 }); K.puff(p, 18, 2.4 * hard, 17, wet ? '#ffffff' : T[1]); g.fx.ring(f.pos.clone().setY(f.pos.y + 0.3), '#ffffff', { size: 9 * hard, life: 0.55, width: 0.05 }); g.fx.ring(f.pos.clone().setY(f.pos.y + 0.4), o.colors[0], { size: 5 * hard, life: 0.45, width: 0.1 }); g.sound?.play('crash'); g.sound?.play('heavy'); g.sound?.play('ko', { level: 80 }); g.shake(2.8 * hard); g.slowmo(F.ridden ? 0.2 : 0.12);
    const dmg = Math.min(f.hp - 1, 62 * hard / Math.max(0.6, f.stats.tough) * (o.side ? g.might * 0.8 : 1)); if (dmg > 0) { f.hp -= dmg; f.chip = 0.6; g.emit('damage', f, dmg); } f.dirt = Math.min(1, f.dirt + 0.4); g.emit('slammed', f, F.ridden);
    const n = f.n, q = n.object; q.rotation.x = q.rotation.z = 0; q.rotation.y = Math.atan2(-F.dir.x, -F.dir.z); f.float = f.spin = 0; f.onLand = true; f.lying = 1; f.v.set(0, 0, 0); n.play('KnockDown'); n.rest = 'GetUp'; n.actions.KnockDown.time = Math.max(0, (n.moves.KnockDown.land || 0.57)); f.wasDown = true; f.landing = 0; f.stomped = false; f.last = null;
    if (F.chase) { o.pos.copy(f.pos).addScaledVector(a.copy(F.dir).setY(0).normalize(), F.ridden ? -1.4 : -3); o.pos.y += F.ridden ? 0 : 3; this.keep(o.pos); o.lift = o.pos.y; o.v.set(0, F.ridden ? 9 : 0, 0); } if (o.n.current === 'Fly') { o.n.rest = 'Idle'; o.n.play('Idle'); } o.n.object.rotation.x = 0; o.last = null; o.chained = (o.chained || 0) + (F.ridden ? 1 : 0); if (f.side) this.head(f).left = 0.9;
  }

  // ---------- level ground in the middle of nowhere, for scenes that need it: a disk of rock comes up under both
  grounding() {
    const K = this.sky, g = this.g, { hero: h, rival: r } = g; if (this.stood) return; const m = h.pos.clone(); if (this.gap < 40) m.lerp(r.pos, 0.5); let low = -1e9; for (let i = 0; i < 9; i++) { const q = i ? 11 : 0; low = Math.max(low, this.under(a.set(m.x + Math.cos(i * 0.785) * q, m.y + 6, m.z + Math.sin(i * 0.785) * q))); } m.y = Math.max(m.y, low + 0.5);
    const at = [h, r].map(f => f.pos.clone().sub(m)), clips = [h, r].map(f => f.n.current); K.flight = null; h.sprint = r.sprint = null; K.shift(m); this.stood = true; K.on = false; K.air(false); this.slab ||= K.group.add(stoneRing()).children.at(-1); this.slab.position.copy(K.at); this.slab.visible = true; K.pieces.burst(K.at.clone(), K.place.tones, { n: 26, size: 0.5, speed: 13, up: 9 }); K.puff(K.at, 14, 2.2, 15, K.place.tones[1]); g.sound?.play('crash');
    [h, r].forEach((f, i) => { K.settle(f); f.lift = 0; f.v.set(0, 0, 0); f.pos.copy(at[i]).setY(0).clampLength(0, 4.5); if (i && f.pos.distanceTo(h.pos) < 1.4) f.pos.addScaledVector(a.set(0.3, 0, 1).normalize(), 2.4); f.n.object.rotation.x = f.n.object.rotation.z = 0; if (f.dead && clips[i] !== 'KnockOut') f.n.play('KnockOut'); }); this.own = false;
  }
  sink() { if (!this.stood) return; this.stood = false; const K = this.sky; if (this.slab) this.slab.visible = false; K.pieces.burst(K.at.clone(), K.place?.tones || ['#8b7f82', '#6f656b'], { n: 40, size: 0.8, speed: 12, up: 7 }); K.puff(K.at, 12, 2.4, 14, '#d8c7a8'); }
  // the scene is over: up and on with it
  rise() { const g = this.g, K = this.sky; if (g.state !== 'fight' || g.ultra || g.feast || g.ascend || g.duo || g.scene || g.demon?.out || g.soulmind?.on || g.horror?.still) return; this.sink(); K.on = true; K.air(true); for (const f of [g.hero, g.rival]) { f.lift = f.pos.y; f.v.set(0, 0, 0); f.last = null; f.onLand = false; } }

  // ---------- every frame, after both have moved
  step(dt) {
    const g = this.g, K = this.sky, { hero: h, rival: r } = g; this.time += dt; this.scarT -= dt; if (this.stood) { this.rise(); if (this.stood) return true; } if (!K.on) return true; const F = K.flight; this.gap = h.pos.distanceTo(r.pos);
    if (F) { if (h.dead || r.dead) { if (F.by.n.current === 'Fly') { F.by.n.rest = 'Idle'; F.by.n.play('Idle'); } K.flight = null; } else this.thrown(F, dt); for (const f of [h, r]) if (f !== K.flight?.who && f !== K.flight?.by) f.last = null; this.gap = h.pos.distanceTo(r.pos); if (K.flight) { K.moor(); if (!F.chase) this.move(F.by, dt, false); return true; } }
    if (g.state !== 'fight' || h.dead || r.dead || g.auto?.flurry) { this.gap = h.pos.distanceTo(r.pos); K.moor(); return true; }
    if (h.sprint && r.sprint && this.gap < 9) { this.clash(h, r); return true; }
    // somebody casts: their feet become height 0, where every effect is made for, and the other one comes level when close
    const c1 = [h, r].find(f => CAST.test(f.n.current) || f.n.transforming || f.frozen > 0 || f.bound > 0) || (g.lock || g.realm ? h : null); if (c1 && this.casting !== c1 && !this.casting && Math.abs(c1.pos.y) > 1e-3) K.shift(V(0, c1.pos.y, 0)); this.casting = c1;
    for (const f of [h, r]) this.move(f, dt, !!c1); if (!c1 && Math.max(h.pos.length(), r.pos.length()) > 380) K.shift(h.pos.clone());
    for (const f of [h, r]) this.lean(f, dt); K.moor(); this.gap = h.pos.distanceTo(r.pos);
    // nobody follows any more: the fight is over without a winner
    if (this.gap > LOST) { if ((this.gone += dt) > 2.5 && !this.over) { this.over = h.boost || this.away(h) ? 'left' : 'escaped'; g.emit('gone', r, this.over); } } else this.gone = 0; return true;
  }
  away(f) { return f.v.dot(a.copy(f.foe.pos).sub(f.pos)) < 0; }
  move(f, dt, flat) {
    const g = this.g, o = f.foe, side = Math.hypot(f.pos.x - o.pos.x, f.pos.z - o.pos.z); if (f.sprint || f.float > 0) return; f.surge = Math.max(0, (f.surge || 0) - dt); let y = 0; if (f.wild && this.roomy(f) && f.aim3.lengthSq() > 0.02) this.fly(f, dt);
    if (this.casting === f && flat) { f.v.multiplyScalar(Math.exp(-dt * 12)); if (!CAST.test(f.n.current) || f.pos.y < this.under(f.pos)) f.pos.y = Math.max(f.pos.y, this.under(f.pos)); f.lift = f.pos.y; return; }
    if (!f.driven) f.v.multiplyScalar(Math.exp(-dt * (f.n.current === 'Shot' || f.n.current === 'Dash' || /^(Slip|Hop)/.test(f.n.current) ? 1.4 : f.surge > 0 ? 3 : 7)));
    // a blow against somebody who flies goes along with them
    if (f.attacking && this.gap < 5) f.v.lerp(b.copy(o.v), ease(16, dt));
    if (!f.freeze && f.v.lengthSq() > 1e-4) { const n = Math.max(1, Math.ceil(f.v.length() * dt / 2.5)); for (let i = 0; i < n; i++) { f.pos.addScaledVector(f.v, dt / n); if (this.keep(f.pos, -f.v.y * dt / n)) f.v.multiplyScalar(0.985); } }
    // close together the heights are looked after here: the player climbs and dives, the rival keeps up, and a blow always finds its height
    if (flat && side < 16 && this.casting && !f.down) y = clamp(-f.pos.y * 11, -40, 40); else if (f.attacking && side < 5) y = clamp((o.pos.y - f.pos.y) / Math.max(dt, 1e-3), -22, 22); else if (!f.loose && !f.down) { if (!f.side && !g.auto?.on) y = K0(this.sky.input.rise) * 9; else { if ((f.hoverT -= dt) < 0) { f.hoverT = 1 + R() * 1.6; f.hover = side > 3.4 ? (R() - 0.5) * 5 : 0; } if (Math.abs(o.pos.y - f.pos.y) > 0.4 || f.hover) y = clamp((o.pos.y + (o.onLand ? 0 : f.hover) - f.pos.y) * 3, -8, 8); } }
    const was0 = f.pos.y; if (!f.freeze) f.pos.y += y * dt; if (f.down && !(f.onLand) && f.n.current !== 'GetUp') f.pos.y -= 20 * dt; this.keep(f.pos, was0 - f.pos.y); f.lift = f.pos.y; const high = f.pos.y - this.under(f.pos), was = f.onLand; f.onLand = high < (was ? 0.5 : 0.12) && f.v.y < 3 && y < 1; if (f.onLand) { f.pos.y -= high; f.lift = f.pos.y; if (!was && !f.down && f.wasY > 4) { this.sky.puff(c.copy(f.pos).add(this.sky.at), 7, 0.7, 8, this.sky.place.tones[1]); g.sound?.play('thud'); } f.wasY = 0; } else f.wasY = Math.max(f.wasY || 0, high); f.driven = false;
    // trees and huts do not stop anybody this fast, and dust or spray follows close over the ground
    const sp = f.v.length(); if (sp > 60 && high < 14) { this.sky.place.smash?.(c.copy(f.pos).add(this.sky.at), a.copy(f.v).normalize().clone()); } if (sp > 26 && high < 6 && (f.wake = (f.wake || 0) - dt) < 0) { f.wake = 0.05; const p = c.copy(f.pos).add(this.sky.at).setY(this.sky.at.y + f.pos.y - high + 0.3); this.sky.puff(p, 1, sp > 70 ? 1.3 : 0.6, 5, this.sky.place.wet?.(p) ? '#ffffff' : this.sky.place.tones[1]); }
  }
  lean(f, dt) {
    if (!f.loose || f.v.length() < 9 || f.onLand) return this.sky.lean(f, dt); const o = f.n.object, sp = f.v.length(), face = Math.atan2(f.v.x, f.v.z), d = Math.atan2(Math.sin(face - o.rotation.y), Math.cos(face - o.rotation.y)), fly = f.n.current === 'Fly'; f.tilt += ((fly ? -Math.asin(clamp(f.v.y / sp, -1, 1)) * 0.85 + (f.boost ? 0.3 : 0) : 0) - f.tilt) * ease(8, dt); f.bank += ((fly ? clamp(-d * 2.2, -0.8, 0.8) : 0) - f.bank) * ease(7, dt); o.rotation.x = f.tilt; o.rotation.z = f.bank; f.last = null; if (f.base !== undefined) f.n.model.position.y = f.base;
  }
  // light behind whoever is fast
  streaks(dt) {
    const g = this.g, K = this.sky; [g.hero, g.rival].forEach((f, i) => { const T = K.tails[i], U = T.material.uniforms, sp = f.v?.length() || 0, on = f.sprint || f.loose && sp > 62; U.t.value = g.time; U.k.value += ((on ? f.side ? 1 : 0.65 : 0) - U.k.value) * ease(on ? 12 : 7, dt); T.visible = K.on && U.k.value > 0.03; if (!T.visible) return; T.position.copy(f.pos).y += 1; if (sp > 1) T.quaternion.setFromUnitVectors(Z, a.copy(f.v).normalize()); U.c.value.set(f.colors[0]); T.scale.setScalar(big(f)); }); if (g.hero.sprint || g.hero.loose && g.hero.v.length() > 80) { K.rush = 1; K.wind.copy(g.hero.v).normalize(); }
  }

  // ---------- the camera: behind the player, over the shoulder, with the locked one always in the picture
  view(camAt, look, line, dt, tall, calm) {
    const g = this.g, K = this.sky, h = g.hero, r = g.rival, k = Math.max(big(h), 1); if (this.stood) { this.own = false; return false; } if (K.flight) { this.own = false; this.prev.copy(h.pos); return undefined; }
    const at = h.pos; if (!this.own) { this.own = true; this.rel.copy(camAt).sub(at); this.lk.copy(look).sub(at); this.lag.set(0, 0, 0); this.prev.copy(at); if (this.rel.length() > 40) this.rel.setLength(40); if (this.lk.length() > 30) this.lk.setLength(30); }
    if (g.state === 'over') { const W = g.winner, y = W.n.object.rotation.y + 0.45 + (calm ? 0 : 0.3 * Math.sin(g.time * 0.4)); if (g.posed) { a.set(W.pos.x + Math.sin(y) * 4.2 * big(W), W.pos.y + 0.7, W.pos.z + Math.cos(y) * 4.2 * big(W)); c.copy(W.pos); c.y += 1.15; } else { b.copy(W.foe.pos).sub(W.pos).setY(0); if (b.lengthSq() < 0.01) b.set(0, 0, 1); b.normalize(); a.copy(W.pos).addScaledVector(b, -4.2); a.y += 2.6; c.copy(W.foe.pos).sub(W.pos).clampLength(0, 60).add(W.pos); } camAt.lerp(a, ease(g.posed ? 3 : 5, dt)); look.lerp(c, ease(6, dt)); K.wide += (6 - K.wide) * ease(4, dt); this.own = false; return K.clear1(camAt, W, 1); }
    // the camera flies with the player; only what they do suddenly, such as vanishing, makes it swing after them
    this.lag.add(this.prev).sub(at); if (!h.freeze && (h.loose || h.sprint)) this.lag.addScaledVector(h.v, dt); this.lag.multiplyScalar(Math.exp(-dt * 11)); this.lag.clampLength(0, 60); this.prev.copy(at);
    b.copy(r.pos).sub(at); const gap = b.length(), sp = clamp((h.sprint ? 150 : h.v.length()) / 130, 0, 1); if (gap > 0.8) { b.divideScalar(gap); const tip = clamp(Math.asin(clamp(b.y, -1, 1)), -0.95, 0.85) * clamp((gap - 1) / 6, 0.25, 1), yaw = Math.abs(b.y) > 0.985 ? Math.atan2(this.dir.x, this.dir.z) : Math.atan2(b.x, b.z), y0 = Math.atan2(this.dir.x, this.dir.z), p0 = Math.asin(clamp(this.dir.y, -1, 1)); let q = yaw - y0; q = Math.atan2(Math.sin(q), Math.cos(q)); const y1 = y0 + q * ease(gap < 4 ? 3.6 : Math.abs(q) > 1 ? 7 : 6, dt), p1 = p0 + (tip - p0) * ease(5, dt); this.dir.set(Math.sin(y1) * Math.cos(p1), Math.sin(p1), Math.cos(y1) * Math.cos(p1)); }
    const D = this.dir, s = c.set(-D.z, 0, D.x).normalize(), near = Math.max(0, 1 - Math.max(0, gap - 1) / 2.5), far = clamp((gap - 8) / 60, 0, 1), back = ((tall ? 4.8 : 4.0) + Math.min(gap, 9) * 0.26 + far * 1.6 + (calm ? 0 : 2.4 * sp)) * k * (1 - 0.12 * near), off = (tall ? 1.4 : 2.0) + near * 1.4 + far * 0.4;
    a.copy(D).multiplyScalar(-back).addScaledVector(s, off); a.y += 1.7 * k + 0.35 * far - 0.3 * sp; this.rel.lerp(a, ease(6.5, dt)); a.copy(D).multiplyScalar(gap < 9 ? gap * 0.5 : 4.5 + Math.min(26, gap - 9)); a.y += 1.05 * k + far * 0.4; if (gap > 9) a.addScaledVector(s, off * 0.55); this.lk.lerp(a, ease(8, dt));
    camAt.copy(at).add(this.lag).add(this.rel); look.copy(at).addScaledVector(this.lag, 0.6).add(this.lk); line.set(D.x, 0, D.z).normalize(); const low = this.under(a.copy(camAt).setY(camAt.y + 3)) + 0.7; if (camAt.y < low) camAt.y = low; K.wide += ((calm ? 8 : 10 + 7 * clamp(gap / 14, 0, 1) + 15 * sp) - K.wide) * ease(4, dt); return K.clear1(camAt, h, k);
  }

  // ---------- the head of an AI fighter
  head(f) { let P = this.heads.get(f); if (!P) this.heads.set(f, P = { kind: 'hunter', plan: 'hunt', left: 0.4, side: R() < 0.5 ? 1 : -1, wave: R() * 6, shot: 0.6, said: 6 + R() * 6, fled: 0, close: 0, hp: 1, rushSeen: null, out: { move: V(), guard: false, charge: false } }); return P; }
  say(f, L) { const P = this.head(f); if (P.said > 0) return; P.said = 11 + R() * 9; this.g.emit('taunt', f, pick(L)); }
  go(P, plan, left) { P.plan = plan; P.left = left; P.t = 0; P.side = R() < 0.5 ? 1 : -1; P.bend = (R() - 0.5) * 1.5; P.low = R() < 0.55; P.up = 0; }
  choose(f, P) {
    const g = this.g, M = MOODS[P.kind], o = f.foe, D = g.difficulty, hp = f.hp / (f.full || 1000), gap = this.gap, L = [], add = (w, k, t) => { if (w > 0) L.push([w, k, t]); }, scared = hp < M.fear && P.fled < 3 && hp < o.hp / (o.full || 1000) + 0.15;
    if (scared) { P.fled++; this.say(f, HURT); return this.go(P, 'flee', 4 + R() * 3.5); } if (P.plan === 'flee' || P.plan === 'rest') { P.said -= 5; this.say(f, BACK); }
    add(M.hunt * (o.charging || o.n.transforming ? 2.5 : 1) * (1 + 0.25 * D), 'hunt', 4 + R() * 3); add(f.energy > 0.2 ? M.shoot : 0, 'strafe', 2.4 + R() * 2.4); add(M.run * (gap < 30 ? 1 : 0.2), 'flee', 1.8 + R() * 2.2); add(M.dive, 'climb', 1.6 + R() * 0.8); add(gap < 60 ? M.bait : 0, 'bait', 1.1 + R() * 0.8); add(f.energy < 0.3 && gap > 14 ? 3 : 0, 'rest', 1.2 + R()); add(f.energy > 0.3 && gap > 12 ? 0.7 + (P.kind === 'trickster') * 1.5 : 0, 'ambush', 0.6); if (R() < 0.3) this.say(f, M.lines);
    let s = R() * L.reduce((q, l) => q + l[0], 0); for (const [w, k, t] of L) if ((s -= w) <= 0) return this.go(P, k, t);
  }
  pilot(f, dt) {
    const g = this.g, P = this.head(f), O = P.out, o = f.foe, auto = g.auto?.on, mine = !f.side, D = mine ? 2 : g.difficulty, near = () => mine || auto ? g.auto.drive(f, dt) : g.think(dt, f); O.guard = O.charge = false; O.move.set(0, 0, 0); f.aim3.set(0, 0, 0); f.boost = false; if (mine) this.sky.input.rise = 0;
    if (dt <= 0 || g.state !== 'fight' || f.dead || o.dead) return O; if (this.stood || g.lock || f.wild || o.wild && this.gap < 24) { if (f.wild) f.aim3.copy(o.pos).sub(f.pos).normalize(); return near(); }
    P.left -= dt; P.said -= dt; P.wave += dt; P.shot -= dt; P.t = (P.t || 0) + dt; const F = this.sky.flight; if (F || f.sprint || f.float > 0 || f.dazed > 0 || f.n.transforming || f.away) return O; const gap = this.gap, to = V().copy(o.pos).sub(f.pos).divideScalar(gap || 1), cross = V(-to.z, 0, to.x).normalize(), M = MOODS[P.kind], hp = f.hp / (f.full || 1000);
    // somebody comes flying: out of the way, gone, or straight back at them
    if (o.sprint && P.rushSeen !== o.sprint && gap < 60) { P.rushSeen = o.sprint; const q = R(), w = [0.3, 0.55, 0.78][D]; P.answer = q > w ? '' : q < w * 0.34 ? 'dodge' : q < w * 0.62 ? 'meet' : q < w * 0.82 ? 'guard' : 'vanish'; }
    if (o.sprint && P.answer && f.free) { if (P.answer === 'meet' && gap > 8) { P.answer = ''; f.press('attack'); return O; } if (P.answer === 'guard' && gap < 12) O.guard = true; if (P.answer === 'dodge' && gap < 11) { P.answer = ''; f.aim3.copy(cross).multiplyScalar(P.side); f.v.addScaledVector(f.aim3, 44); f.safe = Math.max(f.safe, 0.45); f.press('dodge'); return O; } if (P.answer === 'vanish' && gap < 9) { P.answer = ''; if (f.energy > 0.2) f.press('vanish'); P.left = Math.max(P.left, 0.6); return O; } if (O.guard) return O; }
    // hit hard and often: away from here
    if (hp < P.hp - 0.2 && f.free) { P.hp = hp; if (R() < 0.3 + M.fear) this.go(P, R() < 0.6 ? 'flee' : 'bait', 1.6 + R() * 2); } if (P.left <= 0 && (f.free || gap > NEAR)) this.choose(f, P);
    const chase = o.boost && o.v.dot(to) > 60;      // the other one is running from us
    if (P.plan === 'hunt') {
      if (gap < NEAR) { P.close += dt; if (P.close > (P.stay ??= M.stay[0] + R() * (M.stay[1] - M.stay[0]))) { P.close = 0; P.stay = null; P.left = 0; } else P.left = Math.max(P.left, 0.5); return near(); }
      f.aim3.copy(to); f.aim3.addScaledVector(cross, 0.35 * Math.sin(P.wave * 1.9)).normalize(); f.boost = gap > 26 || chase; if (chase && P.t > 14 && !mine) return this.go(P, 'strafe', 3), O; if (gap < 48 && P.t > 0.35 && f.free && R() < dt * [1.1, 1.9, 2.8][D]) f.press(R() < 0.72 ? 'attack' : R() < 0.6 ? 'heavy' : 'special'); else if (gap > 20 && P.shot < 0 && f.energy > 0.35 && f.free) { P.shot = 1 + R() * 1.6; f.press('shot'); }
    } else if (P.plan === 'strafe') {
      const want = 30 + 14 * Math.sin(P.wave * 0.6); f.aim3.copy(cross).multiplyScalar(P.side).addScaledVector(to, clamp((gap - want) / 22, -1, 1)); f.aim3.y += 0.35 * Math.sin(P.wave * 1.4); f.aim3.normalize(); f.boost = gap < 12 || gap > 120; if (P.shot < 0 && f.free && f.energy > 0.12) { P.shot = R() < 0.55 ? 0.24 : 0.9 + R() * 0.8; f.press('shot'); }
    } else if (P.plan === 'flee' || P.plan === 'rest') {
      // away, in curves, low between the trees and rocks or up to the clouds. Far enough off they stop and gather strength
      const hunted = o.sprint || o.boost && o.v.dot(to) < -40; if (gap > 95 && !hunted || P.plan === 'rest' && gap > 16 && !hunted) { if (!f.form && f.energy > 0.55 && f.free && R() < dt * 2) { f.press('power'); return O; } O.charge = f.energy < 0.85 && f.free; if (!O.charge) P.left = Math.min(P.left, 0.2); if (f.free && f.hp < 0.5 * (f.full || 1000)) f.hp = Math.min(f.hp + dt * 7, 0.5 * (f.full || 1000)); return O; }
      f.aim3.copy(to).negate().setY(0).normalize(); const w = P.bend + 0.7 * Math.sin(P.wave * 1.6); f.aim3.applyAxisAngle(UP, w); const high = this.height(f); f.aim3.y = P.low ? clamp((9 - high) * 0.05, -0.5, 0.6) : high > 170 ? 0 : 0.35; f.aim3.normalize(); f.boost = gap < 70 || hunted; if (hunted && gap < 30 && f.energy > 0.3 && f.free && R() < dt * [0.15, 0.35, 0.6][D]) f.press('vanish'); else if (P.shot < 0 && gap > 18 && f.free && f.energy > 0.3 && R() < 0.6) { P.shot = 1.2 + R(); f.press('shot'); }
    } else if (P.plan === 'climb') {
      const up = f.pos.y - o.pos.y; f.aim3.copy(to).setY(0).normalize().multiplyScalar(gap > 40 ? 0.7 : 0.15).addScaledVector(cross, 0.4 * P.side); f.aim3.y = 1; f.aim3.normalize(); f.boost = up < 34; if (up > 26 && f.free) { this.go(P, 'hunt', 3); f.press(R() < 0.7 ? 'heavy' : 'special'); return O; }
    } else if (P.plan === 'bait') {
      // backing off, open on purpose; whoever comes gets a surprise
      f.aim3.copy(to).multiplyScalar(-0.8).addScaledVector(cross, 0.5 * P.side).normalize(); f.boost = gap < 9; if (o.sprint && gap < 15 && f.free) { this.go(P, 'hunt', 3); if (f.energy > 0.25 && R() < 0.6) f.press('vanish'); else { f.safe = Math.max(f.safe, 0.3); f.press('heavy'); } return O; } if (P.left < 0.15 && f.free) { this.go(P, 'hunt', 3); f.press('attack'); return O; }
    } else if (P.plan === 'ambush') { if (f.free && gap < 135) { this.go(P, 'hunt', 3); P.t = 0.3; f.press('vanish'); Object.assign(g.ai, { plan: 'combo', hits: 3 + D, start: true, t: 1 }); } else f.aim3.copy(to); }
    // not into the mountain
    if (f.aim3.lengthSq() > 0.05 && f.v.length() > 20) { c.copy(f.pos).addScaledVector(a.copy(f.v).normalize(), Math.min(46, f.v.length() * 0.5)); if (this.solid(c)) P.up = 0.5; } if ((P.up -= dt) > 0) { f.aim3.y += 1.2; f.aim3.normalize(); }
    if (g.ults?.has?.(f) && f.ult >= 1 && gap < 45 && f.free && R() < dt * [0, 0.3, 0.7][D]) g.ults.press(f); if (gap < NEAR && !f.boost) { const A = near(); f.aim3.set(0, 0, 0); return A; } return O;
  }
}
const K0 = v => v || 0;
