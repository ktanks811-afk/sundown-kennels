// The action movie camera of an auto fight: it cuts from shot to shot by what happens, and never hangs behind anybody's back for long.
//   const cinema = makeCinema(fight, calm)
//   cinema.note(type, who, data)              the events of the fight, which ask for a shot
//   cinema.view(camAt, look, dt, camera)      sets where the camera is and what it looks at;  cinema.fov, cinema.roll go with it
//   cinema.cut()                              the next picture is a new shot
// A shot is a function that places the camera for this moment. It stays on one side of the line between the two, so left stays left.
// With reduced motion there is one calm view from the side that hardly ever cuts.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, wrap = x => Math.atan2(Math.sin(x), Math.cos(x)), ease = (k, dt) => 1 - Math.exp(-k * dt), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180;
const tall = f => f.wild ? f.wild.H : 1.75, CASTS = /^(Sig|Blast|Art|T_)/;

export function makeCinema(g, calm) {
  const A = V(), B = V(), C = V(), p = V(), l = V(), t0 = V(), t1 = V(), head = V(), at = V(), aim = V(); g.sky.riders.push(A, B, at, aim);
  let S = null, side = 1, fov = 40, roll = 0, clock = 0, slowed = 0, asked = null, recent = [], F0 = null, spots = [null, null], aspect = 2, gap = 2, axis = 0, H = 1.75;
  const dirOf = w => V(Math.sin(w), 0, Math.cos(w)), fit = (hw, hh, f) => { const k = Math.tan(f * RAD / 2); return Math.max(hh / k, hw / (k * Math.min(aspect, 2.1))); };
  const spot = f => f === g.hero ? A : B, other = f => f.foe || (f === g.hero ? g.rival : g.hero), front = f => dirOf(f.n.object.rotation.y), away = f => t0.copy(spot(f)).sub(spot(other(f))).setY(0).lengthSq() > 0.01 ? t0.normalize().clone() : dirOf(axis), cross = d => V(d.z, 0, -d.x).multiplyScalar(side);
  const headOf = f => f.wild ? head.copy(spot(f)).add(t1.set(0, 0.8 * f.wild.H, 0)) : f.n.bone('Head', head);
  // how much the other one towers over this fighter: a giant beast needs the camera further back
  const over = f => { const x = tall(other(f)) - tall(f); return x > 1 ? x : 0; };
  // the way to look at both from the side: whichever side the camera is on already
  const flank = (s, off = 0, k = 1.6, dt = 0) => { let want = axis + Math.PI / 2 + off; if (Math.abs(wrap(want - s.yaw)) > Math.PI / 2) want += Math.PI; s.yaw += wrap(want - s.yaw) * ease(k, dt); return dirOf(s.yaw); };
  const pair = (s, f, more = 0) => fit(gap / 2 + 0.75 * H, 0.72 * H, f) + more;

  // ---------- the shots. u: how far along it is, 0 to 1; each sets p, l, and s.fov and s.roll when they are not the usual ones
  const SHOTS = {
    side(s, u, dt) { s.fov = 34; const d = flank(s, 0, 1.4, dt); p.copy(C).addScaledVector(d, pair(s, 34, 0.9 - 1.1 * u)); p.y += 0.62 * H; l.copy(C); l.y += 0.56 * H; },
    low(s, u, dt) { s.fov = 50; s.roll = 0.07 * s.tilt; const d = flank(s, 0.55 * s.tilt, 1.4, dt); p.copy(C).addScaledVector(d, pair(s, 50, 0.7 - 0.5 * u)); p.y += 0.16 * H; l.copy(C); l.y += 0.72 * H; },
    orbit(s, u, dt) { s.fov = 42; s.yaw += dt * 0.55 * s.tilt; p.copy(C).addScaledVector(dirOf(s.yaw), pair(s, 42, 0.7)); p.y += 0.75 * H; l.copy(C); l.y += 0.58 * H; },
    crane(s, u, dt) { s.fov = 44; const d = flank(s, 0.4 * s.tilt, 1, dt), e = smooth(u); p.copy(C).addScaledVector(d, pair(s, 44, 0.6) * lerp(0.75, 1, e)); p.y += H * lerp(2.5, 0.5, e); l.copy(C); l.y += 0.5 * H; },
    shoulder(s, u, dt) { const f = s.who, o = other(f), h = tall(f), d = away(f), x = over(f); s.fov = x ? 54 : 42; p.copy(spot(f)).addScaledVector(d, h * (0.95 + 0.25 * Math.max(0, 1.6 - gap) - 0.12 * u) + 0.75 * x).addScaledVector(cross(d), 0.42 * h + 0.45 * x); p.y += h * (x ? 0.6 : 0.93); l.copy(spot(o)).lerp(spot(f), x ? 0.4 : 0.15); l.y += tall(o) * (x ? 0.5 : 0.62); },
    face(s, u, dt) { const f = s.who, h = tall(f), d = front(f); s.fov = 34; headOf(f); d.applyAxisAngle(t0.set(0, 1, 0), side * (gap < 2.4 && !f.n.transforming ? 0.95 : 0.45)); p.copy(head).addScaledVector(d, h * (1.05 - 0.22 * u)); p.y -= 0.07 * h; l.copy(head); l.y -= 0.03 * h; },
    // somebody gathers power: low in front, coming closer
    cast(s, u, dt) { const f = s.who, h = tall(f), d = front(f); s.fov = 46; s.roll = -0.05 * side; p.copy(spot(f)).addScaledVector(d, h * (1.75 - 0.45 * u)).addScaledVector(cross(d), h * 0.9); p.y += 0.28 * h; l.copy(spot(f)); l.y += 0.66 * h; },
    // along the beam, from behind whoever fired it
    beam(s, u, dt) { const f = s.who, h = tall(f), d = away(f); s.fov = 54; s.roll = 0.05 * side; p.copy(spot(f)).addScaledVector(d, h * (1.5 + 0.4 * u)).addScaledVector(cross(d), h * 1.05); p.y += 0.5 * h; l.copy(spot(f)).lerp(spot(other(f)), 0.6); l.y += 0.6 * h; },
    impact(s, u, dt) { const f = s.who, h = tall(f) + 0.45 * over(f), d = away(f); s.fov = 42; s.roll = 0.09 * s.tilt; p.copy(spot(f)).addScaledVector(cross(d), h * 1.9).addScaledVector(d, h * 0.8); p.y += 0.36 * h; l.copy(spot(f)); l.y += 0.5 * h; },
    // from the ground beside the one who fell, up at the one who did it
    fallen(s, u, dt) { const f = s.who, o = other(f), h = tall(f), d = away(f); s.fov = 46; s.roll = 0.06 * s.tilt; p.copy(spot(f)).addScaledVector(d, h * 0.95 + 0.9 * over(f)).addScaledVector(cross(d), 0.55 * h); p.y += 0.2 * h; l.copy(spot(o)); l.y += tall(o) * 0.6; },
    // coming at the camera
    charge(s, u, dt) { const f = s.who, o = other(f), h = tall(f), d = away(f).negate(); s.fov = 56; p.copy(spot(o)).addScaledVector(d, tall(o) * 0.75).addScaledVector(cross(d), 0.5 * h); p.y += 0.4 * h; l.copy(spot(f)); l.y += 0.55 * h; },
    // from below, in the air only
    under(s, u, dt) { s.fov = 52; s.yaw += dt * 0.35 * s.tilt; p.copy(C).addScaledVector(dirOf(s.yaw), pair(s, 52, 0.2)); p.y -= 0.95 * H; l.copy(C); l.y += 0.6 * H; },
    climb(s, u, dt) { s.fov = 60; const d = flank(s, 0.3, 1, dt); p.copy(C).addScaledVector(d, 4.6 + gap * 0.4); p.y -= 2.4; l.copy(C); l.y += 1.2; },
    clash(s, u, dt) { s.fov = 48; s.yaw += dt * 1.1 * s.tilt; const Q = g.auto.flurry; if (Q) C.lerp(Q.C, 0.6); p.copy(C).addScaledVector(dirOf(s.yaw), 3.6 - 0.5 * u); p.y += s.tilt > 0 ? 0.45 : 1.3; l.copy(C); l.y += 1.05; s.roll = 0.08 * s.tilt; },
    ko(s, u, dt) { const f = s.who, h = tall(f), d = away(f); if (g.sky.on) { const o = other(f); s.fov = 46; p.copy(spot(o)).addScaledVector(d, -1.6 * tall(o)).addScaledVector(cross(d), 0.8 * tall(o)); p.y += 1.9 * tall(o); l.copy(f.pos).sub(p).clampLength(0, 40).add(p); return; }      // over the winner's shoulder, down after the one who falls
      s.fov = 40; s.roll = 0.06 * side; p.copy(spot(f)).addScaledVector(cross(d), h * (1.9 - 0.3 * u)).addScaledVector(d, h * (0.9 - 0.9 * u)); p.y += 0.24 * h; l.copy(spot(f)).lerp(spot(other(f)), 0.3); l.y += 0.55 * h; },
    // ---------- thrown across the land. Places on the land are measured from the ring, so sky.at is taken off
    launch(s, u, dt) { const F = g.sky.flight || F0, d = F.dir; s.fov = 58; p.copy(F.start).addScaledVector(d, -3.4).addScaledVector(cross(d), 2.0).sub(g.sky.at); p.y += 0.5; l.copy(F.start).addScaledVector(d, Math.max(6, F.s)).sub(g.sky.at); l.y += 1; s.snap = true; },
    wall(s, u, dt) { const F = g.sky.flight || F0, d = F.dir; s.fov = 52; p.copy(s.at).sub(g.sky.at); l.copy(F.start).addScaledVector(d, lerp(F.d1, Math.min(F.s, F.d1), 0.35)).sub(g.sky.at); s.snap = true; },
    exit(s, u, dt) { const F = g.sky.flight || F0, d = F.dir; s.fov = 56; p.copy(s.at).sub(g.sky.at); l.copy(F.start).addScaledVector(d, Math.max(F.s, F.d2)).sub(g.sky.at); s.snap = true; },
    // in front of the one who flies, looking back at who is coming after
    trail(s, u, dt) { const F = g.sky.flight || F0, back = !!F.back, m = back || !F.mid ? F.who.pos : F.mid, h = tall(F.who), d = back ? t1.copy(F.by.pos).sub(m).setY(0).normalize().clone() : F.dir; s.fov = 58; s.roll = 0.10 * s.tilt; p.copy(m).addScaledVector(d, h * 2.7).addScaledVector(cross(d), 1.2 * h); p.y += 0.85 * h; l.copy(m).addScaledVector(d, -0.6 * h); l.y += 0.66 * h; s.snap = true; },
  };
  const STAY = { side: 3.2, low: 2.6, orbit: 3.8, crane: 2.8, shoulder: 2.2, face: 1.5, charge: 1.5, under: 2.6, fallen: 1.6, impact: 1.1, beam: 1.0 };

  // prio: a more important shot breaks off a lesser one at once. until: the shot also ends when this is true; then: what follows it
  const roll1 = (k, who = g.hero, { dur = STAY[k] || 1.6, prio = 0, until = null, then = null, at: spot1 = null } = {}) => { const yaw = S ? Math.atan2(at.x - C.x, at.z - C.z) : axis + Math.PI / 2 * side; recent = [k, ...recent].slice(0, 3); S = { k, who, dur: dur * (0.85 + 0.3 * R()), prio, until, then, at: spot1, t: 0, tilt: R() < 0.5 ? 1 : -1, fov: 40, roll: 0, snap: false, yaw, fresh: true }; if (/^(side|low|crane|orbit|clash|under)$/.test(k) && R() < 0.5) S.yaw += (R() < 0.5 ? 1 : -1) * 0.5; };
  const ask = (k, who, o = {}) => { if (calm && !/^(ko|launch|wall|exit|trail)$/.test(k)) return; if (!asked || (o.prio || 0) >= (asked[2].prio || 0)) asked = [k, who, o]; };
  const slow = (t, every = 3.5) => { if (calm || clock - slowed < every) return; slowed = clock; g.slowmo(t); };
  const usual = () => {
    if (calm) return roll1('side', g.hero, { dur: 9 }); const air = g.sky.on, L = [], add = (w, k, who) => { if (!recent.includes(k)) L.push([w, k, who]); }, any = R() < 0.5 ? g.hero : g.rival, down = [g.hero, g.rival].find(f => f.down && !(f.float > 0)), giant = g.hero.wild || g.rival.wild;
    add(2.4, 'side'); add(giant ? 3.5 : 2, 'low'); add(2.2, 'orbit'); add(1.1, 'crane'); add(gap > 1.5 ? 2 : 0.5, 'shoulder', giant ? [g.hero, g.rival].find(f => !f.wild) || any : any); if (gap > 3.2) add(2.4, 'charge', any); if (air) add(1.6, 'under'); if (down && !air) add(3, 'fallen', down); const busy = [g.hero, g.rival].find(f => f.charging); if (busy) add(3, 'cast', busy); if (gap > 2 && !giant) add(0.7, 'face', any);
    let s = R() * L.reduce((q, x) => q + x[0], 0); for (const [w, k, who] of L) if ((s -= w) <= 0) return roll1(k, who); roll1('side');
  };
  // is somebody else standing in the way? alone: the picture is about one fighter, so the other one is in the way too
  const hidden = s => {
    const alone = /^(cast|face)$/.test(s.k), wx = l.x - p.x, wz = l.z - p.z, L = Math.hypot(wx, wz) || 1, end = alone ? L - 0.4 : L - gap / 2 - 0.3; for (const f of g.all) { if (f.gone || f.away || f.dead || f === s.who || !alone && (f === g.hero || f === g.rival)) continue; const x = f.pos.x - p.x, z = f.pos.z - p.z, along = (x * wx + z * wz) / L, off = Math.abs(x * wz - z * wx) / L; if (along > -0.4 && along < end && off < 0.5 + 0.12 * along && f.pos.y < p.y + 0.4) return true; } return false;
  };
  // the first of some places from which a point on the land can be seen, or null
  const vantage = (goal, list) => { const E = g.sky.place; for (const q of list) { free(q); let clear = true; for (let i = 0; i < 9 && clear; i++) if (E?.inside(t1.copy(q).lerp(goal, i / 9))) clear = false; if (clear) return q; } return null; };
  // a place on the land for a camera that waits there: out of the rock and above the ground
  const free = q => { const E = g.sky.place; for (let i = 0; i < 9 && E?.inside(q); i++) q.y += 5; if (E) q.y = Math.max(q.y, E.floor(q.x, q.z) + 2); return q; };
  const flying = F => {
    const d = F.dir, set = (k, o) => { if (S?.k !== k) roll1(k, F.who, { prio: 5, dur: 9, ...o }); }, from = (s1, x, y) => F.start.clone().addScaledVector(d, s1).addScaledVector(cross(d), x).add(V(0, y, 0));
    if (F !== F0) { // where the camera can wait for the crash, and for the one who comes out on the other side
      F0 = F; spots = [null, null]; if (F.d1) spots = [vantage(from(F.d1 - 3, 0, 1), [[9, 3], [-9, 3], [6, 10], [-6, 10], [2, 20]].map(([x, y]) => from(F.d1 - Math.min(20, F.d1 * 0.7), x, y))), vantage(from(F.d2 + 3, 0, 1), [[4.5, -0.5], [-4.5, -0.5], [5, 5], [-5, 5], [2, 14]].map(([x, y]) => from(F.d2 + 12, x, y)))];
    }
    const [wall, exit] = spots; if (F.d1 && !F.back) {
      if (!F.in) return F.t < 0.2 || (F.d1 - F.s) / F.v > 0.42 || !wall ? set('launch') : set('wall', { at: wall });
      if (S?.k === 'wall') { S.hit ??= S.t; if (S.t - S.hit < 0.14) return; }
      if (F.s < F.d2 + 14 && exit) return set('exit', { at: exit }); if (!F.out) return S?.k === 'wall' ? undefined : set('launch');
    } else if (!F.back && F.t < 0.3) return set('launch');
    set('trail');
  };

  const api = {
    get fov() { return fov; }, get roll() { return roll; }, get shot() { return S?.k; }, cut() { S = null; asked = null; },
    note(type, who, d) {
      if (type === 'fight') ask('low', who, { prio: 1 });
      if (type === 'special' || type === 'art') { const n = who.n, m = n.current, hit = n.moves[m].hits?.[0] ?? n.moves[m].hit ?? 0.8; ask('cast', who, { prio: 3, dur: 3, until: () => n.current !== m || n.time > hit - 0.1, then: () => { if (who.casting || /^(Sig|Blast|Art)/.test(n.current)) roll1('beam', who, { prio: 3, then: () => roll1('impact', other(who), { prio: 2, dur: 1 }) }); } }); }
      if (type === 'tech' && d !== 'freeze') ask('cast', who, { prio: 2, dur: 0.9 });
      if (type === 'trick') ask('low', who, { prio: 2, dur: 1.2 });
      if (type === 'stage' && d.stage === 'gather') ask('cast', who, { prio: 4, dur: 2.2 }); if (type === 'stage' && d.stage === 'strain') ask('face', who, { prio: 4, dur: 1.2 }); if (type === 'stage' && d.stage === 'burst') { ask('low', who, { prio: 4, dur: 1.4 }); slow(0.3, 1); }
      if (type === 'damage' && d > 42 && S && S.t > 1.1 && R() < 0.6) { ask('impact', who, { prio: 1 }); slow(0.32); }
      if (type === 'takeoff') ask('climb', who, { prio: 4, dur: 1.1 }); if (type === 'caught') { ask('low', who, { prio: 6, dur: 1.4 }); slow(0.35, 1); } if (type === 'recovered') ask('face', who, { prio: 6, dur: 0.9 });
      if (type === 'dodged' && R() < 0.35) { ask('impact', who, { prio: 1 }); slow(0.3, 6); } if (type === 'clash') { ask('face', who, { prio: 1, dur: 0.8 }); slow(0.3); }
      if (type === 'flurry') ask('clash', who, { prio: 4, dur: 6, until: () => !g.auto.flurry, then: () => roll1('impact', other(who).down || other(who).dead ? other(who) : who, { prio: 2, dur: 1 }) });
      if (type === 'tag') ask('low', who, { prio: 2, dur: 1.1 }); if (type === 'fell' || type === 'down') ask('ko', who?.dead ? who : g.rival, { prio: 4, dur: 1.2 }); if (type === 'ko') ask('ko', who, { prio: 9, dur: 20 });
    },
    view(camAt, look, dt, camera) {
      clock += dt; aspect = camera.aspect; const h = g.hero, r = g.rival, sky = g.sky, F = sky.flight, snap = !S; if (snap) at.copy(camAt);
      // where the two are, smoothed so that a blink does not throw the camera about
      const T = f => { const K = f.n.arms?.tricks; return K?.busy ? K.anchor : f.pos; }; for (const [v, f] of [[A, h], [B, r]]) { t0.copy(T(f)); if (sky.on && (f.grounded || f.climb)) t0.y = Math.max(t0.y, f.foe.pos.y - 2.5); if (snap || v.distanceTo(t0) > 14) v.copy(t0); else v.lerp(t0, ease(F ? 60 : 13, dt)); }
      C.copy(A).lerp(B, 0.5); t0.copy(B).sub(A).setY(0); gap = clamp(t0.length() + Math.abs(A.y - B.y) * 0.5, 0.8, 9); if (t0.length() > 0.5) axis = Math.atan2(t0.x, t0.z); H = Math.max(tall(h), tall(r));
      if (g.gang) { const L = g.gang.living; if (L.length > 1) gap = Math.min(7, gap + 1.6); }
      if (F && !h.dead && !r.dead) { flying(F); asked = asked && asked[2].prio >= 6 ? asked : null; } else { if (S && /^(launch|wall|exit|trail)$/.test(S.k)) S = asked ? S : null; F0 = F ? F0 : S && F0; }
      if (sky.glide && S?.k !== 'climb') roll1('climb', h, { prio: 4, dur: 1 });
      if (asked) { const [k, who, o] = asked, p1 = o.prio || 0; asked = null; if (!S || (p1 > S.prio || p1 === S.prio && S.t > 0.7) && (p1 > 3 || S.t > 0.9) || S.t > S.dur) { if (R() < 0.12 && !F) side = -side; roll1(k, who, o); } }
      if (!S) usual(); else if (!S.fresh && (S.t > S.dur || S.until?.())) { const { then } = S; S.then = null; if (then) then(); if (S.t > 0) usual(); }
      const s = S, was = s.fresh; s.t += dt; s.roll = 0; s.snap = false; const u = clamp(s.t / s.dur, 0, 1); SHOTS[s.k](s, calm ? 0 : u, dt); if (calm) s.roll = 0;
      // another side when somebody is in the way, and from above when that does not help. Later in the shot it is time for the next one
      if (!s.snap && s.k !== 'clash' && s.k !== 'crane' && hidden(s)) { if (was) { for (const turn of [1.2, -1.2, 2.4]) { side = -side; s.yaw = s.yaw + turn; SHOTS[s.k](s, 0, 0); if (!hidden(s)) break; } if (hidden(s)) { s.k = 'crane'; s.dur = STAY.crane; s.until = null; SHOTS.crane(s, 0, 0); } } else if ((s.hid = (s.hid || 0) + dt) > 0.45 && s.prio < 4) s.t = Math.max(s.t, s.dur + 0.01); }
      // breathing room: never inside a fighter, never under the ground or in the rock
      if (!s.snap) for (const f of [h, r]) { const q = spot(f), m = f.wild ? 0.42 * f.wild.H : 0.85, y = q.y + tall(f) * 0.6; t0.set(p.x - q.x, 0, p.z - q.z); const n = t0.length(); if (n < m && Math.abs(p.y - y) < tall(f) * 0.7) { if (n < 0.01) t0.copy(cross(dirOf(axis))); else t0.divideScalar(n); p.x = q.x + t0.x * m; p.z = q.z + t0.z * m; } }
      if (was || at.distanceTo(p) > 7) { at.copy(p); aim.copy(l); s.fresh = false; fov = s.fov; roll = s.roll; } else { at.lerp(p, s.snap ? 1 : ease(s.k === 'clash' ? 9 : 6, dt)); aim.lerp(l, s.snap ? 1 : ease(9, dt)); fov += (s.fov - fov) * ease(5, dt); roll += (s.roll - roll) * ease(5, dt); }
      camAt.copy(at); look.copy(aim);
      if (!calm && !s.snap) { const k = 0.006 * at.distanceTo(aim); camAt.x += k * Math.sin(clock * 1.7) + k * 0.6 * Math.sin(clock * 4.1); camAt.y += k * Math.sin(clock * 2.3 + 1); }      // held by hand
      if (!sky.on) camAt.y = Math.max(camAt.y, 0.24); else { const E = sky.place; if (!s.snap) { sky.clear1(camAt, [s.who, h, r].find(f => f && !f.grounded && !f.climb) || h, 1); const low = E.floor(sky.at.x + camAt.x, sky.at.z + camAt.z) + 0.8 - sky.at.y; camAt.y = Math.max(camAt.y, low); } }
    },
  };
  return api;
}
