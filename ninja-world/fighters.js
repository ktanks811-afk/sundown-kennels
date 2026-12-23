// The fighters who live in the open world: about a thousand of them at some 170 places, and travellers in the sky. They spar, train, wander and rest,
// call the player out, and watch when somebody fights. Beaten ones leave, and somebody new takes their place a few minutes later.
//   const crowd = makeCrowd(G, W);  await crowd.load();     W holds what explore.js lends
//   crowd.step(dt, camera, mode)      mode: 'free', 'busy' (a menu is open), 'duel' or 'away' (nobody is shown)
//   crowd.struck()                    the player hits out: somebody close takes it as a challenge, and true comes back
//   crowd.blast(reach)                a special in the open: weak ones are blown away, strong ones want a fight
//   crowd.paint(ctx), crowd.map(ctx)  on the small map and the big one
// Who they are is in cast.js, the drawing of the many in figures.js. The closest ones are full ninjas; all others are figures.
// Online everybody on a server has the same fighters: same people, same strength, doing the same (routine.js). The server only keeps who was beaten; a fight that
// somebody else is having is played by shows.js, and its fighters are missing here meanwhile.
//   crowd.server(net)                 net: { now(), gone: [[id, turn, until]], send(message) } while on a server, null when off it again
//   crowd.told(message, from)         what another player did: 'out' beaten, 'blow' blown away, 'hunt' somebody runs at them
//   crowd.audience(key, ring)         spectators round the ring of somebody else's fight, and away again with null
// A fight carries foe.roam = { tier, rank, race, el, size }.
import * as THREE from 'three';
import { rng } from './kit.js';
import { loadNinja, FORMS } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { Arms } from './ninja-arms.js';
import { bodyLook } from './lineage.js';
import { RACES } from './races.js';
import { stoneRing } from './events.js';
import { teach } from './poses.js';
import { makeFigures } from './figures.js';
import { makeRoutine, roll } from './routine.js';
import { STYLES, TIERS, person, payOf, tinted } from './cast.js';
const TAU = Math.PI * 2, R = Math.random, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, pick = L => L[Math.floor(R() * L.length)];
const SEE = 620, FORGET = 900, HITS = ['Jab', 'Cross', 'Hook', 'Uppercut', 'Roundhouse', 'SpinKick', 'Kick'], $ = id => document.getElementById(id);
const CSS = `#callout{position:fixed;left:calc(50% - 65px);bottom:22px;translate:-50% 0;border-radius:3px;transform:skewX(-9deg);font:400 clamp(21px,3cqw,26px)/1 Bangers,Impact,sans-serif;letter-spacing:.03em;min-height:56px;padding:0 22px;max-width:calc(100cqw - 460px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff;-webkit-text-stroke:5px #1a1238;paint-order:stroke fill;border:3px solid #1a1238;background:linear-gradient(100deg,var(--el) 0 50%,var(--race) 51%);touch-action:none;animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}#callout[hidden]{display:none}#meet:not([hidden])~#callout{bottom:84px}
.foetag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;white-space:nowrap;font-size:17px;line-height:1}.foetag[hidden]{display:none}.foetag i{font:900 19px/26px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;width:26px;text-align:center;background:var(--race);color:#1a1238;text-shadow:none;border:2px solid #1a1238;transform:skewX(-9deg)}.foetag b{display:block}.foetag span{display:block;font-size:14px;color:var(--el)}.foetag.far b,.foetag.far span{display:none}.foetag.t2 i,.foetag.t3 i{outline:3px solid #ffd23f}.foetag.t3 i{width:34px;font-size:25px;line-height:34px}`;

export function makeCrowd(G, W) {
  const { world, scene, pos, vel, base, camps, taken, puff, hoop, banner, smash, pieces, shakeBy } = W, { sound, motion, touch, hero } = G, H = world.heightAt, MAX = touch ? 3 : 5, A = () => G.armory;
  let figs = null, looks = null, clock = 0, cool = 25, going = false, fight = null, nearest = null, still = 0, scan = 0, kos = 0; const root = new THREE.Group(), was = V(); scene.add(root);

  // ---------- where they live: level, dry, open ground, one place in every square of the map
  const level = (x, z, slack = 8) => { if (!world.biomeAt(x, z)) return null; let lo = 1e9, hi = -1e9; for (let i = 0; i < 13; i++) { const q = i ? (i % 2 ? 7 : 13) : 0, h = H(x + Math.cos(i * 0.5236) * q, z + Math.sin(i * 0.5236) * q); lo = Math.min(lo, h); hi = Math.max(hi, h); if (lo < 3 || hi - lo > slack) return null; } return [[0, 0], [16, 16], [16, -16], [-16, 16], [-16, -16]].some(([a, b]) => world.near(x + a, z + b).some(s => Math.hypot(s.x - x, s.z - z) < s.r + 18)) || taken.some(t => Math.hypot(t.x - x, t.z - z) < 130) ? null : { x, z, lo, hi }; };
  const spots = []; { const r = rng(4711); for (let a = 0; a < 17; a++) for (let b = 0; b < 17; b++) for (let k = 0; k < 14; k++) { const s = level(-5900 + (a + r() * 0.84) * 700, -5900 + (b + r() * 0.84) * 700); if (!s) continue; const i = spots.length; spots.push({ ...s, i, race: RACES[i % 10].id, el: (i * 7) % 15, n: 5 + Math.floor(r() * 6), horde: i % 9 === 4, crew: i % 3 === 1, folk: null, gone: [], turn: [] }); break; } }
  const mine = () => G.training.level;
  let net = null; const gone = new Map(), now = () => net.now() / 1000, taken2 = f => !!net && !!G.online?.shows.taken(f.id), levelOf = s => 1 + (s.i * 7) % 20;      // online the strength belongs to the place, from 1 to 20
  const turnOf = (s, i) => net ? gone.get(s.i * 16 + i)?.[0] || 0 : s.turn[i] || 0, away = (s, i) => net ? (gone.get(s.i * 16 + i)?.[1] || 0) > net.now() : s.gone[i] > clock;

  // ---------- the members of one place. Half are of its own race and element, the others come from everywhere
  const make = (seed, more) => { const f = Object.assign(person(seed, { mine: mine(), ...more }), { at: V(), yaw: R() * TAU, lean: 0, clip: 'Idle', t: R() * 2, rate: 1, starts: 0, role: 'rest', wait: R() * 2, body: null, sky: false, glow2: 0 }); return f; };
  const settle = (s, i, arriving = false) => {
    const turn = turnOf(s, i), seed = s.i * 40 + i + turn * 9001, own = (seed * 31 % 100) < 55, lot = s.horde ? 8 : s.crew && i < 3 ? 3 : 1, f = make(seed, { race: own ? s.race : RACES[(s.i + i * 3 + turn) % 10].id, el: own ? s.el : (s.i * 4 + i * 7 + turn * 2) % 15, size: lot, ...(net ? { mine: levelOf(s) } : {}) }); f.home = s; f.i = i; f.id = s.i * 16 + i; f.yaw0 = f.yaw = roll(seed, 3) * TAU;
    if (lot > 1) f.role = 'gang'; else { const k = i - (s.crew ? 3 : 0); f.role = k < 2 && s.n - (s.crew ? 3 : 0) > 1 ? 'spar' : ['walk', 'train', 'charge', 'rest', 'walk'][(k + s.i) % 5]; }
    const a = lot > 1 ? i * 2.4 : i / s.n * TAU + s.i, q = lot > 1 ? (i ? 2.2 + (i % 3) * 1.1 : 0) : 7 + (i * 5) % 14, ox = lot > 1 ? Math.sin(s.i) * 9 : 0, oz = lot > 1 ? Math.cos(s.i) * 9 : 0; f.post = V(s.x + ox + Math.sin(a) * q, 0, s.z + oz + Math.cos(a) * q); f.at.copy(f.post); world.pushOut(f.at.setY(H(f.at.x, f.at.z)), 0.6); f.at.y = ground(f); f.post.copy(f.at);
    if (arriving) { f.at.y += 60; f.drop = 60; } return f;
  };
  const ground = f => Math.max(0, world.floorAt(f.at.x, f.at.z, f.at.y + 3));
  const wake = s => { s.folk = []; for (let i = 0; i < (s.horde ? 8 : s.n); i++) if (!away(s, i)) s.folk.push(settle(s, i)); pair(s); };
  const pair = s => { const L = s.folk.filter(f => f.role === 'spar'); if (L.length === 2) { L[0].mate = L[1]; L[1].mate = L[0]; L[0].leads = true; L[1].leads = false; Object.assign(L[0], { step: 'meet', wait: 0.5 }); } else for (const f of L) { f.role = 'train'; f.mate = null; f.sky = false; f.lean = 0; } };
  const free = f => { if (f.body) { f.body.n.show(false); f.body.f = null; f.body = null; } if (f.tag) f.tag.hidden = true; }, forget = s => { for (const f of s.folk) leaveOut(f); s.folk = null; }, leaveOut = f => { free(f); f.tag?.remove(); f.tag = null; };
  // gone for a few minutes; the next one there is somebody else
  const beaten = f => { leaveOut(f); if (f.mate) { f.mate.mate = null; f.mate.role = 'train'; f.mate.sky = false; f.mate.lean = 0; } if (!f.home) { f.dead = true; return; } const s = f.home; if (net) { if (s.folk) s.folk = s.folk.filter(o => o !== f); return; } s.gone[f.i] = clock + 120 + R() * 120; s.turn[f.i] = (s.turn[f.i] || 0) + 1; if (s.folk) s.folk = s.folk.filter(o => o !== f); };

  // ---------- travellers: always a few in the sky around the player, alone or fighting each other
  const roamers = Array.from({ length: touch ? 8 : 10 }, () => null); let tn = 1;
  const travel = i => {
    const a = W.yaw() + (R() - 0.5) * 2.6, d = 120 + R() * 240, x = pos.x + Math.sin(a) * d, z = pos.z + Math.cos(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 5900) return; const f = make(900000 + tn++ * 17 + Math.floor(R() * 1e5), {}); f.sky = true; f.at.set(x, Math.max(0, H(x, z)) + 22 + R() * 60, z); f.yaw = R() * TAU; f.pace = 24 + R() * 22; f.role = 'travel'; f.i = -1; roamers[i] = f;
    if (i < 4 && i % 2 === 0) { const m = make(900000 + tn++ * 17, {}); if (roamers[i + 1]) leaveOut(roamers[i + 1]); roamers[i + 1] = m; m.sky = true; m.i = -1; m.at.copy(f.at).x += 4; f.role = m.role = 'spar'; f.mate = m; m.mate = f; f.leads = true; f.step = 'air'; f.wait = 1e9; f.t0 = 0; f.mid = f.at.clone(); f.high = 0; }
  };
  // online the travellers fly fixed routes round the whole map
  const routes = () => { const near = new Set(routine.ways(pos.x, pos.z, 700)); for (const [k, L] of flown) if (!near.has(k) || L.some(f => f.dead) || L.length !== wing(k).length) { L.forEach(leaveOut); flown.delete(k); } for (const k of near) if (!flown.has(k)) { const L = wing(k).map(i => { const id = 10000 + k * 2 + i, f = make(900000 + id * 17 + (gone.get(id)?.[0] || 0) * 9001, { mine: 1 + k * 11 % 20 }); f.id = id; f.way = k; f.sky = true; f.i = -1; f.role = 'travel'; return f; }); if (L.length === 2) { L[0].mate = L[1]; L[1].mate = L[0]; L[0].leads = true; L[1].leads = false; } flown.set(k, L); } };
  const flown = new Map(), wing = k => (k % 4 ? [0] : [0, 1]).filter(i => !((gone.get(10000 + k * 2 + i)?.[1] || 0) > net.now()));
  const all = function* () { for (const s of spots) if (s.folk) yield* s.folk; for (const r of rounds.values()) yield* r.extra; for (const L of flown.values()) yield* L; for (const f of roamers) if (f) yield f; };

  // ---------- what they do
  const play = (f, clip, rate = 1) => { if (f.clip === clip && figs.loops(clip)) return; f.clip = clip; f.t = 0; f.rate = rate; f.starts++; }, over = f => !figs.loops(f.clip) && f.t >= figs.length(f.clip);
  const go = (f, x, z, speed, dt) => { const dx = x - f.at.x, dz = z - f.at.z, d = Math.hypot(dx, dz), k = Math.min(1, speed * dt / (d || 1)); f.yaw = turnTo(f.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 8)); f.at.x += dx * k; f.at.z += dz * k; world.pushOut(f.at, 0.6); f.at.y = ground(f); play(f, 'Run', clamp(speed / 6, 0.7, 2)); return d; }, face = (f, p, dt, k = 6) => { f.yaw = turnTo(f.yaw, Math.atan2(p.x - f.at.x, p.z - f.at.z), 1 - Math.exp(-dt * k)); };
  const spark = (p, c, big) => { for (let i = 0; i < (big ? 9 : 4); i++) puff(p.x, p.y + 1.2, p.z, big ? 0.5 : 0.22, big ? 13 : 7, i % 2 ? '#ffffff' : c); }, heard = (p, name, far = 30) => { if (p.distanceTo(pos) < far) sound.play(name); };
  const DO = {
    rest(f, dt) { if ((f.wait -= dt) < 0) { f.wait = 3 + R() * 6; play(f, pick(['Idle', 'Idle', 'Guard', 'Win_laugh', 'Win_arms'])); } if (over(f)) play(f, 'Idle'); },
    walk(f, dt) { if (f.goal) { if (go(f, f.goal.x, f.goal.z, 4.6, dt) < 0.6 || (f.wait -= dt) < 0) { f.goal = null; f.wait = 1.5 + R() * 4; play(f, pick(['Idle', 'Guard'])); } } else if ((f.wait -= dt) < 0) { const a = R() * TAU, q = 5 + R() * 20, x = f.home.x + Math.sin(a) * q, z = f.home.z + Math.cos(a) * q; if (H(x, z) > 2) { f.goal = { x, z }; f.wait = 9; } } },
    train(f, dt) { if (f.clip === 'Run') play(f, 'Idle'); if (over(f) || figs.loops(f.clip) && (f.wait -= dt) < 0) { f.combo = ((f.combo ?? -1) + 1) % 9; if (f.combo < 7) play(f, HITS[f.combo], 1.15); else { play(f, f.combo === 7 ? 'Backflip' : 'Guard'); f.wait = 1.2 + R(); } } },
    charge(f, dt) { const on = Math.sin(clock * 0.45 + f.phase) > -0.3; play(f, on ? 'PowerUp' : 'Idle'); f.glow2 += ((on ? 1 : 0) - f.glow2) * (1 - Math.exp(-dt * 3)); if (on && R() < dt * 9) { const a = R() * TAU; puff(f.at.x + Math.cos(a) * 1.3, f.at.y + 0.2, f.at.z + Math.sin(a) * 1.3, 0.2, 5, f.glow[R() < 0.5 ? 0 : 1]); } },
    gang(f, dt) { const boss = f.home.folk.find(o => o.role === 'gang'); if (boss && boss !== f && f.at.distanceTo(pos) > 20) face(f, boss.at, dt, 3); DO.rest(f, dt); },
    watch(f, dt) { if (f.to) { if (go(f, f.to.x, f.to.z, 9, dt) < 0.5) { f.to = null; play(f, 'Idle'); } return; } face(f, f.ring || f.home, dt); if ((f.wait -= dt) < 0) { f.wait = 1.5 + R() * 3; play(f, pick(['Win_arms', 'Idle', 'Win_laugh', 'Guard', 'Backflip'])); } if (over(f)) play(f, 'Idle'); },
    // somebody who has seen the player and wants a fight
    hunt(f, dt) {
      // somebody else's: they are only seen running there
      if (f.prey) { const o = G.online?.others.get(f.prey); if (!o || (f.wait -= dt) < 0 || Math.hypot(o.pos.x - f.at.x, o.pos.z - f.at.z) > 75) return home(f); if (go(f, o.pos.x, o.pos.z, 13.5, dt) < 3.4) f.wait -= dt * 3; if (R() < dt * 14) puff(f.at.x, f.at.y + 0.2, f.at.z, 0.4, 4, '#e8dcc0'); return; }
      const d = Math.hypot(pos.x - f.at.x, pos.z - f.at.z); if (d > 70 || W.flying() && pos.y - f.at.y > 12 || cool > 0) { if (net) return home(f); f.role = 'walk'; f.goal = null; return; } go(f, pos.x, pos.z, 13.5, dt); if (R() < dt * 14) puff(f.at.x, f.at.y + 0.2, f.at.z, 0.4, 4, '#e8dcc0'); if (d < 3.4 && Math.abs(pos.y - f.at.y) < 5) call(f); },
    travel(f, dt) { f.wait -= dt; if (f.wait < 0) { f.wait = 3 + R() * 5; f.aim = f.yaw + (R() - 0.5) * 1.6; } f.yaw = turnTo(f.yaw, f.aim ?? f.yaw, 1 - Math.exp(-dt * 0.7)); f.at.x += Math.sin(f.yaw) * f.pace * dt; f.at.z += Math.cos(f.yaw) * f.pace * dt; const y = Math.max(0, H(f.at.x + Math.sin(f.yaw) * 40, f.at.z + Math.cos(f.yaw) * 40)) + 26 + 14 * Math.sin(clock * 0.3 + f.phase); f.at.y += clamp(y - f.at.y, -14, 30) * dt * 0.8; f.lean = 0.1; play(f, 'Fly'); },
    spar(f, dt) {
      if (!f.leads) return; const m = f.mate; if (!m) { f.role = 'train'; return; } f.wait -= dt;
      if (f.step === 'meet') { const x = (f.at.x + m.at.x) / 2, z = (f.at.z + m.at.z) / 2, d = f.at.distanceTo(m.at); if (d > 1.7) { go(f, x, z, 6, dt); go(m, x, z, 6, dt); } else if (f.wait < 0) { f.step = 'trade'; f.left = 5 + Math.floor(R() * 6); f.now = null; play(f, 'Guard'); play(m, 'Guard'); } if (f.wait < -12) { f.wait = 1; m.at.copy(f.at).x += 1.6; } }
      // blow for blow; the last one sends the other flying, and both take to the air
      else if (f.step === 'trade') {
        face(f, m.at, dt, 14); face(m, f.at, dt, 14); if (!f.now) { f.now = R() < 0.55 ? f : m; f.landed = false; play(f.now, f.left === 1 ? 'SpinKick' : pick(HITS), 1.1); } const a = f.now, b = a === f ? m : f;
        if (!f.landed && a.t > figs.length(a.clip) * 0.42) { f.landed = true; const block = R() < 0.35 && f.left > 1; play(b, block ? 'Guard' : f.left === 1 ? 'KnockDown' : pick(['HurtA', 'HurtB'])); spark(b.at, a.glow[0], f.left === 1); heard(b.at, block ? 'guard' : f.left === 1 ? 'heavy' : 'hit', 16); if (!block) { b.at.x -= Math.sin(b.yaw) * 0.35; b.at.z -= Math.cos(b.yaw) * 0.35; } }
        if (f.landed && over(a)) { f.now = null; const d = f.at.distanceTo(m.at); if (d > 1.7) { f.at.lerp(m.at, 1 - 1.5 / d); f.at.y = ground(f); } if (--f.left <= 0) { f.step = R() < 0.6 ? 'air' : 'rest'; f.wait = f.step === 'air' ? 9 + R() * 6 : 3; f.mid = f.at.clone().lerp(m.at, 0.5); f.t0 = 0; f.high = 14; for (const o of [f, m]) { o.sky = f.step === 'air'; if (!o.sky) play(o, 'Idle'); else for (let i = 0; i < 6; i++) puff(o.at.x, o.at.y + 0.2, o.at.z, 0.7, 9, '#e8dcc0'); } } }
      } else if (f.step === 'rest') { if (f.wait < 0) { f.step = 'meet'; f.wait = 0.5; } }
      // in the air they circle wide and crash into each other, again and again
      else { const cycle = 1.5, u = (f.t0 += dt) / cycle, k = u % 1, wide = 1.0 + 9 * Math.sin(Math.PI * k) ** 0.8, a = Math.floor(u) * 2.1 + k * 1.5 + f.phase, up = f.high * Math.min(1, f.t0 / 0.8) * (f.wait < 0.8 ? Math.max(0, f.wait / 0.8) : 1), tilt = 3 * Math.sin(u * 1.7);
        for (const [o, s] of [[f, 1], [m, -1]]) { const x = f.mid.x + Math.sin(a) * wide * s, z = f.mid.z + Math.cos(a) * wide * s, y = Math.max(f.mid.y + up + tilt * s * Math.min(1, up / 6), Math.max(0, H(x, z)) + 0.05); o.at.set(x, y, z); o.yaw = Math.atan2(f.mid.x - x, f.mid.z - z) + (k < 0.5 ? Math.PI * 0.6 * s : 0); o.lean = k < 0.12 || k > 0.88 ? 0 : 0.5; if (k > 0.86) play(o, s > 0 ? 'Cross' : 'Roundhouse', 1.5); else if (k > 0.14) play(o, 'Fly'); }
        if (Math.floor(u) !== f.beat) { f.beat = Math.floor(u); if (f.t0 > 1) { spark(f.at, f.glow[0], true); spark(m.at, m.glow[0], true); flash(f.mid.x, f.at.y + 1, f.mid.z, f.glow[0]); heard(f.at, 'heavy', 60); } }
        if (f.wait < 0) { f.sky = m.sky = false; f.lean = m.lean = 0; f.step = 'rest'; f.wait = 2; for (const o of [f, m]) { o.at.y = ground(o); play(o, 'Guard'); spark(o.at, '#e8dcc0', true); } } }
    },
    // hit by a special that was far too strong
    blown(f, dt) { f.v.y -= 30 * dt; f.at.addScaledVector(f.v, dt); f.spin += dt * 9; f.lean = -f.spin; if (f.at.y < ground(f) || (f.wait -= dt) < 0) { spark(f.at, '#e8dcc0', true); beaten(f); if (f.home?.folk) pair(f.home); } },
  };
  // back to what they were doing
  const home = f => { f.role = f.job || 'walk'; f.prey = null; f.goal = null; f.lean = 0; f.from = f.at.clone(); f.back = true; f.beatKey = ''; };
  const routine = makeRoutine({ world, play, figs: () => figs, ground, heard, burst(p, c, big, light) { spark(p, c, big); if (light) flash(p.x, p.y + 1, p.z, c); } });
  const live = (f, dt) => {
    f.t += dt * f.rate; if (f.drop) { f.drop = Math.max(0, f.drop - dt * 75); f.at.y = ground(f) + f.drop; play(f, 'Fly'); f.lean = 1.4; if (!f.drop) { f.lean = 0; play(f, 'Guard'); f.wait = 1; spark(f.at, f.glow[0], true); heard(f.at, 'thud', 60); } return; }
    const d = f.at.distanceTo(pos); if (net && !/^(blown|hunt|watch)$/.test(f.role)) { routine.live(f, now(), dt); if (/^(rest|gang)$/.test(f.role)) for (const q of [{ pos }, ...G.online.others.values()]) if (q.pos.distanceTo(f.at) < 11) { face(f, q.pos, dt, 14); break; } } else { if (d < 11 && !f.sky && (f.role === 'walk' || f.role === 'rest' || f.role === 'gang') && !fight) { f.goal = null; face(f, pos, dt); if (f.clip === 'Run') play(f, 'Guard'); }
    DO[f.role](f, dt); }
    if (f.hot && f.role !== 'hunt' && !f.sky && !f.mate && f.size === 1 && !fight && cool <= 0 && still < 12 && d < 34 && Math.abs(pos.y - f.at.y) < 8 && f.rank <= mine() + 3 && W.usable()) { f.job = f.role; f.role = 'hunt'; f.hot = false; cool = 0; net?.send({ k: 'hunt', ids: [f.id] }); banner(f.name, f.line); heard(f.at, 'appear', 60); }
  };

  // ---------- light: a flame of both colours behind everybody, race within and element round it, and a flash where two in the sky meet
  const N = 90, quad = new THREE.InstancedBufferGeometry(), bit = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); quad.setAttribute(n, a); return a; }; quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); const fAt = bit('spot', 4), fA = bit('inner', 3), fB = bit('outer', 3), fK = bit('size', 2);
  const flame = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: world.uniforms.time }, vertexShader: 'attribute vec4 spot;attribute vec3 inner,outer;attribute vec2 size;varying vec3 a,b;varying vec2 u;varying float k,s;void main(){a=inner;b=outer;u=position.xy;s=spot.w;vec3 d=cameraPosition-spot.xyz;float l=length(d);k=size.y*smoothstep(5.,14.,l);vec3 r=normalize(vec3(d.z,0.,-d.x));vec3 p=spot.xyz-normalize(vec3(d.x,0.,d.z))*.5+r*position.x*size.x*.62+vec3(0.,position.y*size.x*1.7-.15,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float t;varying vec3 a,b;varying vec2 u;varying float k,s;void main(){float y=u.y,w=(1.-y)*(.62+.38*smoothstep(0.,.18,y))+.10*sin(y*9.-t*7.+s)*y+.07*sin(y*21.-t*13.+s*2.);float e=abs(u.x+.10*y*sin(y*6.-t*5.+s))/max(w,.01);if(e>1.||k<.01)discard;float i=step(e,.62);gl_FragColor=vec4(mix(b,mix(a,vec3(1.),.25),i),k*(i>.5?.62:.85)*(1.-smoothstep(.55,1.,y)));\n#include <colorspace_fragment>\n}' })); flame.frustumCulled = false; flame.renderOrder = 4; root.add(flame);
  const flashes = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.userData.t = 9; root.add(m); return m; }); let fi = 0; const flash = (x, y, z, c) => { const m = flashes[fi++ % 4]; m.position.set(x, y, z); m.material.color.set(c); m.userData.t = 0; };
  const col = new THREE.Color(), light = (i, f, d) => { if (fight) d = 0; const big = fight ? 1.3 : [1.45, 1.8, 2.3, 3.4][f.tier] * (1 + 0.5 * f.glow2) * (1 + Math.min(4.5, Math.max(0, d - 25) / 75)); fAt.setXYZW(i, f.at.x, f.at.y, f.at.z, f.phase); fA.setXYZ(i, ...col.set(f.glow[1]).toArray()); fB.setXYZ(i, ...col.set(f.glow[0]).toArray()); fK.setXY(i, big, fight ? 0.35 : [0.42, 0.6, 0.8, 1][f.tier] + 0.3 * f.glow2 + Math.min(0.4, d / 500)); };

  // ---------- full ninjas for the closest ones
  const pool = []; let making = false; const Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const looksOf = p => bodyLook({ race: p.race, stage: Math.max(1, p.stage) }), noShade = n => n.model.traverse(o => { if (o.isSkinnedMesh) o.castShadow = false; });
  const body = async () => { making = true; try { const n = await loadNinja(null, { from: hero, moves: hero }); n.show(false); n.travel = false; new Arms(n, G.stage.scene); teach(n); G.stage.scene.add(n.object); pool.push({ n, f: null }); } catch (e) { console.error(e); } making = false; };
  const embody = f => { const b = pool.find(b => !b.f); if (!b) return; b.f = f; f.body = b; const n = b.n; if (n.form) n.powerDown(); n.object.position.copy(f.at).sub(base); n.dress(tinted(n, looks, f)); n.repaint(f.palette); n.evolve(looksOf(f)); noShade(n); n.arms.equip(f.weapon, { quiet: true }); n.aura.dim = 0.5; n.show(true); b.seen = -1; if (f.tier > 1) n.transform(f.level, { instant: true }); };
  const bodies = (L, dt) => {
    if (pool.length < MAX && !making) body(); const near = L.slice(0, MAX + 1).filter((f, i) => f.far < (f.body ? 52 : 44) && (i < MAX || f.body)); for (const b of pool) if (b.f && !near.includes(b.f)) free(b.f); let fresh = 1;
    for (const f of near) { if (!f.body && fresh && pool.some(b => !b.f)) { fresh--; embody(f); } const b = f.body; if (!b) continue; const n = b.n; if (f.starts !== b.seen) { b.seen = f.starts; if (n.moves[f.clip]) { n.rest = n.moves[f.clip].loop ? f.clip : 'Idle'; n.play(f.clip); } } n.speed = f.rate; n.object.rotation.set(f.lean, f.yaw, 0, 'YXZ'); n.object.position.copy(f.at).sub(base); n.travel = false; n.update(dt); n.object.position.copy(f.at).sub(base); if (n.arms.chain) n.arms.chain.root.position.copy(n.object.position); }
  };

  // ---------- names over their heads
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, tags = $('tags'), btn = el('button', { id: 'callout', hidden: true }); $('meet').after(btn); const v = V();
  const label = (L, cam, on) => {
    // names that would lie over a closer one shrink to the sign of their race, or stay away
    let n = 0; const put = [], W2 = G.view.w / 2, H2 = G.view.h / 2; cam.updateMatrixWorld(); for (const f of L) { f.want = on && G.hunt?.wants(f); const want = on && n < 12 && (f.role !== 'gang' || f === f.home.folk.find(o => o.role === 'gang')) && f.far < (f.tier === 3 ? 900 : f.tier === 2 || f.want ? 320 : 130); if (want) { v.copy(f.at).y += 2.6 + Math.min(4, f.far * 0.012); v.project(cam); } if (!want || v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) { if (f.tag) f.tag.hidden = true; continue; } const x = v.x * W2, y = -v.y * H2, clash = w => put.some(([a, b, q]) => Math.abs(a - x) < (q + w) / 2 && Math.abs(b - y) < 34), long = 60 + 7 * Math.max(f.name.length, 14), far = f.far > 60 || clash(long); if (far && clash(32)) { if (f.tag) f.tag.hidden = true; continue; } put.push([x, y, far ? 32 : long]); n++;
      if (!f.tag) { f.tag = el('div', { className: `foetag soft t${f.tier}` }, el('i', { textContent: f.blood.mark }), el('div', {}, el('b', { textContent: f.name }), el('span', { textContent: `${TIERS[f.tier]} ${f.element} ${f.rank}${f.size > 1 ? `, ${f.size} fighters` : ''}`.trim() }))); f.tag.style.setProperty('--race', f.glow[1]); f.tag.style.setProperty('--el', f.glow[0]); tags.append(f.tag); }
      f.tag.hidden = false; f.tag.classList.toggle('far', far); f.tag.classList.toggle('wanted', !!f.want); f.tag.style.transform = `translate(${((v.x + 1) / 2 * G.view.w - G.view.left).toFixed(1)}px,${((1 - v.y) / 2 * G.view.h).toFixed(1)}px) translate(-50%,-100%)`; }
  };

  // ---------- the fight
  const slab = stoneRing(); root.add(slab); let solid = null, clearing = null;
  const lift = s => { const y = s.hi + 0.9; slab.position.set(s.x, y, s.z); slab.visible = true; solid = world.solid(s.x, s.z, 12.3, s.lo - 8, y); smash(s.x, s.hi, s.z, 13, false); clearing = { x: s.x, z: s.z, r: 14 }; world.clearings.push(clearing); world.regrow(clearing); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; puff(s.x + Math.cos(a) * 13, s.hi + 0.5, s.z + Math.sin(a) * 13, 2, 8, '#d8c7a8'); } pieces.burst(V(s.x, s.hi, s.z), ['#8b7f82', '#6f656b'], { n: 20, size: 0.4, speed: 14, up: 11 }); sound.play('crash'); shakeBy(1); return y; };
  const lower = () => { if (!solid) return; world.unsolid(solid); solid = null; slab.visible = false; world.clearings.splice(world.clearings.indexOf(clearing), 1); world.regrow(clearing); };
  const place = f => { if (f.home) return f.home; for (let i = 0; i < 70; i++) { const a = R() * TAU, d = i * 5, s = level(f.at.x + Math.sin(a) * d, f.at.z + Math.cos(a) * d, 9); if (s) return s; } return spots.reduce((b, s) => Math.hypot(s.x - f.at.x, s.z - f.at.z) < Math.hypot(b.x - f.at.x, b.z - f.at.z) ? s : b); };
  // the others there make room and watch, and more come running until there is a crowd. Everybody has the same seat on every phone
  const rounds = new Map(), gather = (key, r, L) => {
    const s = L[0]?.home || spots.find(s => Math.hypot(s.x - r.x, s.z - r.z) < 40), out = f => L.includes(f) || taken2(f), there = (s?.folk || []).filter(o => !out(o) && !/^(blown|hunt|watch)$/.test(o.role)), was = new Map(), extra = [], n0 = Math.abs(Math.round(r.x) * 31 + Math.round(r.z)) % 9973;
    for (let k = 0; there.length < 18; k++) { const o = make(net ? 800000 + n0 * 32 + k : 800000 + tn++ * 17, net ? { mine: 1 + n0 % 20 } : {}); o.home = s; o.i = -1; o.guest = true; extra.push(o); there.push(o); }
    let i = 0; for (const o of there) { const a = i++ / there.length * TAU + 0.2 * Math.sin(i * 5), q = 14.7 + (i % 3) * 0.9; was.set(o, o.role); if (o.mate) { o.sky = false; o.lean = 0; } o.role = 'watch'; o.ring = r; o.drop = 0; o.at.set(r.x + Math.sin(a) * q, 0, r.z + Math.cos(a) * q); o.at.y = ground(o); o.to = null; o.wait = R() * 2; play(o, 'Idle'); }
    rounds.set(key, { was, extra });
  };
  const scatter = key => { const r = rounds.get(key); if (!r) return; rounds.delete(key); for (const [o, role] of r.was) { o.role = o.job = role; o.wait = R() * 2; o.goal = null; if (net) home(o); play(o, 'Idle'); } r.extra.forEach(leaveOut); if (net) for (const s of new Set([...r.was.keys()].map(o => o.home))) if (s?.folk && ![...rounds.values()].some(q => [...q.was.keys()].some(o => o.home === s))) pair(s); };
  const team = f => f.size > 1 && f.home?.folk ? f.home.folk.filter(o => o.role === 'gang') : [f];
  const call = async f => {
    if (going || fight || taken2(f) || !figs || !G.rival || !G.duel || !W.usable() || G.online?.dueling) return; going = true; btn.hidden = true; const L = team(f), boss = L.includes(f) ? f : L[0], m = mine(), many = L.length; if (many > 1) await camps.crewIn(); if (many > 1 && !camps.ready() || !W.usable()) { going = false; return; }
    sound.play('gong'); motion.wipe(() => {
      going = false; if (!W.usable()) return; const s = place(boss), y = lift(s), r = { x: s.x, y, z: s.z, level: boss.level }, gap = boss.rank - m, roam = { tier: boss.tier, rank: boss.rank, race: boss.race, el: boss.el, size: many }, pay = payOf(roam, m), hard = clamp((gap > 2 ? 2 : gap > -3 ? 1 : 0) + (boss.tier > 1) - (m < 4), 0, 2), kin = p => G.kin.race ? { race: p.race, rank: Math.min(30, Math.round(p.rank * 1.25)), path: 0, tier: 0, born: 0 } : null, own = statsFor(boss.element, G.training.might(boss.rank, boss.element)); if (boss.tier) { own.tough *= [1, 1.12, 1.3, 1.6][boss.tier]; own.power *= [1, 1.04, 1.1, 1.18][boss.tier]; }
      camps.hide(); for (const o of all()) { free(o); if (o.tag) o.tag.hidden = true; } fight = { s, L }; const crew = L.length > 1 ? camps.crew.slice(0, many - 1) : [], dressUp = (n, p) => { n.dress(tinted(n, looks, p)); n.repaint(p.palette); n.evolve(looksOf(p)); if (n !== G.rival) { n.show(true); n.arms.equip(p.weapon, { quiet: true }); } }; dressUp(G.rival, boss); const rest = L.filter(o => o !== boss); crew.forEach((n, i) => dressUp(n, rest[i]));
      gather('me', r, L);
      W.versus(r, { title: boss.name, name: boss.name, line: boss.line, palette: boss.palette, level: boss.level, kin: kin(boss), stats: own, difficulty: hard, ...pay, weapon: boss.weapon, tool: boss.tier ? pick(['star', 'kunai', 'smoke', 'bomb']) : null, roam, once: true, air: boss.sky && many === 1,
        ...(crew.length ? { gang: { pair: many > 3 && m > 7, list: [{ n: G.rival, name: boss.name, hp: 380 + 16 * boss.rank, level: boss.level, boss: true }, ...crew.map((n, i) => ({ n, name: rest[i].name, hp: 190 + 9 * rest[i].rank, level: rest[i].level }))], reserve: rest.slice(crew.length).map(p => ({ name: p.name, hp: 170 + 8 * p.rank, level: p.level })) } } : {}),
        onEnd(won) { fight.won = won; if (won) { kos += many; return many > 1 ? `All ${many} are down.` : ''; } return ''; },
        onLeave() { const F = fight; fight = null; cool = 30; still = 0; lower(); for (const n of [G.rival, ...crew]) { n.dress(null); n.evolve(null); if (n !== G.rival) n.show(false); } scatter('me'); if (net) { const ids = F.L.map(o => o.id); if (F.won) { out(ids); for (const o of F.L) beaten(o); } else for (const o of F.L) home(o); if (F.s.folk) pair(F.s); return; } if (F.won) for (const o of F.L) beaten(o); for (const o of F.L) if (!F.won) o.role = o.size > 1 ? 'gang' : o.mate ? 'spar' : o.sky ? 'travel' : o.role; if (F.s.folk) pair(F.s); for (const f of F.L) if (!F.won && !f.home) f.dead = true; } });
      for (const o of L) if (net) o.job = o.job || o.role; if (boss.tier) G.duel.say(`${TIERS[boss.tier]}!`, 1.2);
    });
  };
  btn.onpointerdown = e => { e.preventDefault(); if (nearest) call(nearest); }; btn.onclick = e => { if (e.detail === 0 && nearest) call(nearest); };

  const out = ids => { for (const id of ids) gone.set(id, [(gone.get(id)?.[0] || 0) + 1, net.now() + 150000]); net.send({ k: 'out', ids }); };
  const blow = (f, p) => { f.role = 'blown'; f.wait = 2.2; f.spin = 0; f.v = V(f.at.x - p.x, 0, f.at.z - p.z).normalize().multiplyScalar(24 + roll(f.seed, 1) * 14).setY(15 + roll(f.seed, 2) * 9); play(f, 'KnockOut'); spark(f.at, f.glow[0], true); };
  const api = {
    server(n) { if (!n && !net) return; for (const k of [...rounds.keys()]) if (k !== 'me') scatter(k); for (const s of spots) if (s.folk && fight?.s !== s) forget(s); for (const L of flown.values()) L.forEach(leaveOut); flown.clear(); roamers.forEach((f, i) => { if (f) leaveOut(f); roamers[i] = null; }); gone.clear(); net = n; if (n) for (const [id, turn, until] of n.gone) gone.set(id, [turn, until]); scan = 0; },
    told(m, from) {
      if (!net) return; if (m.k === 'out') { for (const [id, turn, until] of m.l) { gone.set(id, [turn, until]); for (const f of all()) if (f.id === id && f.role !== 'blown' && !fight?.L.includes(f)) { const s = f.home; beaten(f); if (s?.folk && !s.folk.some(o => o.role === 'watch')) pair(s); break; } } return; }
      const o = G.online?.others.get(from); if (!o) return; for (const f of [...all()]) if (m.ids.includes(f.id) && !fight?.L.includes(f) && f.role !== 'blown') { if (m.k === 'blow') { if (f.mate) { f.mate.mate = null; f.mate.role = 'train'; f.mate = null; } blow(f, o.pos); } if (m.k === 'hunt' && !f.mate) { f.job = f.role; f.role = 'hunt'; f.prey = from; f.wait = 14; } }
    },
    audience(key, ring) { if (!figs) return; if (!ring) scatter(key); else if (!rounds.has(key)) { const s = spots.find(s => Math.hypot(s.x - ring.x, s.z - ring.z) < 40); if (s && !s.folk) wake(s); gather(key, ring, []); } },
    get looks() { return looks; }, spots, get folk() { return [...all()]; }, get count() { return spots.reduce((n, s) => n + (s.horde ? 8 : s.n), 0) + roamers.length; }, get fight() { return fight; }, get nearest() { return nearest; }, pool, call, get figs() { return figs; }, calm(s) { cool = s; },
    async load() { const wardrobe = await G.maker.load(); looks = []; for (const o of STYLES) { const L = wardrobe.build(o); L.hair.dispose = () => {}; looks.push(L); await G.breathe(); } const spare = await loadNinja(null, { from: hero, moves: hero }); teach(spare); figs = makeFigures(spare, looks, world, 60); root.add(figs.group); },
    step(dt, cam, mode) {
      if (!figs) return; clock += dt; root.visible = mode !== 'away'; if (mode === 'away') { btn.hidden = true; nearest = null; for (const f of all()) { free(f); } return; } const duel = mode === 'duel', open = mode === 'free'; if (open) { cool -= dt; still = was.distanceToSquared(pos) > 0.01 ? 0 : still + dt; was.copy(pos); }
      if ((scan -= dt) < 0) { scan = 0.5; for (const s of spots) { const d = Math.hypot(s.x - pos.x, s.z - pos.z); if (!s.folk && d < SEE) wake(s); else if (s.folk && d > FORGET && fight?.s !== s) forget(s); if (net && s.folk && fight?.s !== s && !rounds.size) { for (let i = 0; i < (s.horde ? 8 : s.n); i++) if (!away(s, i) && !s.folk.some(o => o.i === i)) { s.folk.push(settle(s, i, true)); s.folk.sort((a, b) => a.i - b.i); pair(s); } } else if (!net && s.folk && !fight) for (let i = 0; i < s.gone.length; i++) if (s.gone[i] && s.gone[i] < clock) { s.gone[i] = 0; s.folk.push(settle(s, i, true)); pair(s); } }
        if (net) routes(); else if (!duel) roamers.forEach((f, i) => { if (f && (f.dead || Math.hypot(f.at.x - pos.x, f.at.z - pos.z) > 700)) { leaveOut(f); if (f.mate) { f.mate.dead = true; f.mate.mate = null; } roamers[i] = f = null; } if (!f && R() < 0.4) travel(i); }); }
      const L = []; for (const f of all()) { if (fight?.L.includes(f) || f.dead) continue; if (taken2(f)) { free(f); f.job ||= f.role; continue; } f.far = Math.hypot(f.at.x - pos.x, f.at.y - pos.y, f.at.z - pos.z); if (f.far > SEE + 60) { free(f); continue; } if (duel && f.role === 'hunt') f.role = 'walk'; if (mode !== 'busy' || net && f.role !== 'hunt') live(f, dt); L.push(f); } L.sort((a, b) => a.far - b.far);
      if (!duel) bodies(L, dt); figs.begin(); let n = 0; for (const f of L) { if (f.dead) continue; if (!f.body) figs.put(f.style, f.at, Q.setFromEuler(E.set(f.lean, f.yaw, 0, 'YXZ')), f.clip, f.t, f.ink, f.far > 75); if (n < N) light(n++, f, f.far); } figs.end(); quad.instanceCount = n; for (const a of [fAt, fA, fB, fK]) a.needsUpdate = true;
      for (const m of flashes) { const u = (m.userData.t += dt) / 0.28; m.visible = u < 1; if (m.visible) { m.scale.setScalar(1 + 4 * Math.sqrt(u)); m.material.opacity = (1 - u) ** 1.5; } }
      label(L, cam, open); nearest = null; if (open && vel.length() < 95 && !G.online?.dueling) for (const f of L) { if (f.far > 30) break; if (f.role === 'blown' || f.drop) continue; if (f.sky ? f.far < 30 : Math.hypot(f.at.x - pos.x, f.at.z - pos.z) < 9 && Math.abs(f.at.y - pos.y) < 6) { nearest = f; break; } }
      const show = !!nearest && !going; if (btn.hidden === show) btn.hidden = !show; if (show) { const t = nearest.size > 1 ? `Fight all ${team(nearest).length}` : `Fight ${nearest.name}`; if (btn.textContent !== t) { btn.textContent = t; btn.style.setProperty('--el', nearest.glow[0]); btn.style.setProperty('--race', nearest.glow[1]); } }
    },
    struck() { if (!nearest || nearest.far > (nearest.sky ? 12 : 4.6)) return false; call(nearest); return true; },
    blast(reach) {
      if (!figs || fight) return; const y = W.facing(), m = mine(), hit = [...all()].filter(f => { const dx = f.at.x - pos.x, dz = f.at.z - pos.z, d = Math.hypot(dx, dz); return !f.dead && f.role !== 'blown' && d < reach && Math.abs(f.at.y - pos.y) < 14 && (d < 5 || (dx * Math.sin(y) + dz * Math.cos(y)) / d > 0.8); }), weak = hit.filter(f => f.rank <= m - 4 && f.tier < 2), strong = hit.filter(f => !weak.includes(f)).sort((a, b) => b.rank - a.rank)[0];
      for (const f of weak) { if (f.mate) { f.mate.mate = null; f.mate.role = 'train'; f.mate.sky = false; f.mate.lean = 0; f.mate = null; } blow(f, pos); kos++; const roam = { tier: f.tier, rank: f.rank, race: f.race, el: f.el, size: 1 }, pay = payOf(roam, m), worth = Math.round(pay.worth[1] / 2); A().earn(Math.round(pay.purse[1] / 2)); const up = G.grind ? G.grind.ko({ race: f.race, el: f.el, level: f.level, worth }) : G.training.add(worth); if (up) banner(`Level ${up}!`, FORMS[G.level - 1].name); for (const n of G.kin.news()) banner(...n); }
      if (net && weak.length) { net.send({ k: 'blow', ids: weak.map(f => f.id).slice(0, 20) }); out(weak.map(f => f.id).slice(0, 20)); } if (weak.length) { sound.play('ko'); banner(weak.length > 1 ? `${weak.length} blown away!` : `${weak[0].name} blown away!`, ''); } if (strong) setTimeout(() => { if (!strong.dead && !fight && strong.far < 60) call(strong); }, 700);
    },
    leave() { nearest = null; btn.hidden = true; for (const f of all()) free(f); root.visible = false; cool = 25; },
    // the closest as dots in the colour of their element, and every place in the colour of the race that lives there
    paint(x) { if (!figs) return; for (const f of all()) { if (f.dead || f.far > 1300) continue; x.beginPath(); x.arc(f.at.x, f.at.z, f.tier > 1 ? 52 : 34, 0, 7); x.fillStyle = f.glow[0]; x.fill(); if (f.tier > 1) { x.save(); x.lineWidth = 12; x.strokeStyle = '#ffd23f'; x.stroke(); x.restore(); } } },
    map(x) { for (const s of spots) { const r = RACES.find(q => q.id === s.race); x.beginPath(); x.arc(s.x, s.z, 78, 0, 7); x.fillStyle = r.glow[0]; x.globalAlpha = 0.92; x.fill(); x.lineWidth = 16; x.strokeStyle = '#1a1238'; x.stroke(); x.globalAlpha = 1; x.fillStyle = '#1a1238'; x.font = '900 110px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.mark, s.x, s.z + 6); } },
  };
  return api;
}
