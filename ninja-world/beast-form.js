// Turning into the giant beast of your race in the open world, and being it: walking, swimming and running through the air, claws, slam and breath.
//   const beast = makeBeastForm(G, ctx)    ctx: what explore.js lends out, see there
//   beast.ready                            the race form is awake and the beast has its strength
//   beast.toggle()                         out it comes, or back into the ninja
//   beast.on                               while true explore.js lets the beast do the moving and the camera
//   beast.step(dt)  beast.idle(dt)         every frame, with and without the beast
//   beast.strike()  beast.cast()  beast.slam()
// While it is out G.giant = { scale, radius, reach, power, tough, hurt(dmg, { x, z, heavy }), shove(x, z) }, which the titans use (titans.js).
// Its strength runs down with time, blows it takes and breath it spends, comes back a little with every hit, and fills up again while the ninja is out.
import * as THREE from 'three';
import { Beast, beastLook, loadBeast, beastReady } from './beasts.js';
import { BeastFX } from './beast-fx.js';
// what appears on the screen when it breaks out
export const NAMES = { kitsora: 'Ninefold Fox', onikai: 'Crimson Demon', ryuuka: 'Skyfang Dragon', tengari: 'Three-Legged Crow', volfen: 'Thunder Wolf', gorum: 'Walking Mountain', abyssan: 'Lord of the Deep', kumora: 'Silk Widow', novan: 'Night Sky Lion', yureth: 'King of Ghosts' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = id => document.getElementById(id), UP = V(0, 1, 0);
export const LASTS = 75, RESTS = 26, BREATH = 0.10;      // seconds at full strength, seconds to fill up again, what a breath costs
// how tall the beast of a race form stands in the open world
export const beastHeight = rank => 60 + rank;

export function makeBeastForm(G, C) {
  const { hero, sound, calm, motion } = G, { world, scene, camera, pos, vel, puff, pieces, craters, view } = C, fx = new BeastFX(scene, calm), button = $('beast'), a = V(), b = V(), c = V(), dir = V(), look = V(), eye = V();
  let on = false, beast = null, H = 75, power = 1, stage = '', t = 0, facing = 0, air = false, vy = 0, speed = 0, shake = 0, chain = 0, queued = false, landed = [], clock = 0, tilt = 0, dist = 150, lookT = 0, glow = ['#fff', '#fff'], aimed = null, breath = null, fast = false, pound = false, treeT = 0, sway = 0, bright = 0, name = '', sinceHit = 9, downWas = false, downTap = false, form = null, wet = false, camH = 0, wish = 0, told = -9;
  const titans = () => C.titans?.() || null, foe = () => { const T = titans(); return T?.now && T.now.hp > 0 ? T.now : null; };
  const floor = (x, z) => Math.max(world.heightAt(x, z), -0.30 * H), bump = k => { shake = calm ? 0 : Math.max(shake, k); }, dusty = (x, z) => world.heightAt(x, z) < 0 ? '#ffffff' : C.dust(x, z);
  const cloud = (x, y, z, n, s, v) => { const tone = dusty(x, z); for (let i = 0; i < n; i++) { const w = i / n * 6.283 + Math.random(); puff(x + Math.cos(w) * s, y + s * 0.3, z + Math.sin(w) * s, s * (0.6 + 0.7 * Math.random()), v, tone); } };
  // everything that grows within r of a point is gone
  const clear = (x, z, r, throwIt = true) => { let n = 0; for (let k = 0; k < 5; k++) { const L = world.smash(x, world.heightAt(x, z) + 2, z, r); if (!L.length) break; n += L.length; if (throwIt) for (const [kind, p, q, s, size] of L.slice(0, 3)) pieces.burst(a.set(p, q + 3, s), kind === 'rock' ? ['#8f8a86', '#d8cfc4'] : ['#6b4630', '#5fae45', '#4f9f45'], { n: 7, size: 0.7 + 0.4 * size, speed: 26, up: 24, life: 2 }); if (L.length < 6) break; } if (n && clock - treeT > 0.16) { treeT = clock; sound.play('crash'); } return n; };
  const front = (far, up = 0.5, o = V()) => o.set(pos.x + Math.sin(facing) * far * H, pos.y + up * H, pos.z + Math.cos(facing) * far * H);
  // a blow of the beast at a point: the titan, a fallen star, trees. Returns true when it hit something that fights back
  const hit = (p, r, dmg, more = {}) => {
    const T = titans(), got = !!T?.strike?.(p, r, dmg, more), low = p.y - floor(p.x, p.z); if (low < 0.35 * H) clear(p.x, p.z, Math.min(r, 0.36 * H)); const E = C.star?.(p, r); if (E) C.knock(E, 6);
    if (got || E) { power = Math.min(1, power + (more.special ? 0.006 : more.heavy ? 0.035 : 0.022)); fx.burst(p, 0.20 * H * (more.heavy ? 1.5 : 1), glow, 0.35); fx.chips(p, 0.45 * H, glow, { n: more.special ? 8 : 20 }); if (!more.special) { sound.play('heavy'); sound.play('impact', { level: 40 }); bump(more.heavy ? 5 : 3); motion.burst(glow[0], 0.35); } } return got;
  };
  const near = r => { const T = titans(); return T?.near?.(front(0.35, 0.6, c), r) || null; };
  // rock towers and ancient trees give in after a few blows
  const batter = (p, r, force) => { const S = C.scars?.(), q = S && world.near(p.x, p.z).find(s => s.giant && !S.broken.has(s.giant.id) && Math.hypot(s.x - p.x, s.z - p.z) < s.r + r && p.y < s.y1 + r); if (q) S.wound(q.giant, force, V(Math.sin(facing), 0, Math.cos(facing))); return !!q; };
  const roar = (depth = 1, level = 300) => { sound.play('roar', { depth, level }); sound.play('roar', { depth: 0.7, level: 200, at: 0.05 }); };

  const api = {
    get on() { return on; }, get power() { return power; }, set power(v) { power = v; }, get stage() { return stage; }, get beast() { return beast; }, get height() { return H; }, get air() { return air; }, get facing() { return facing; }, get ray() { return breath?.ray ? [breath.end.x, breath.end.y, breath.end.z].map(Math.round) : null; }, fx,
    get able() { return !!hero.form?.race && !hero.transforming && G.grind.open('beast'); }, get ready() { return !on && api.able && power >= 0.999 && beastReady(hero.form.race); },
    toggle() {
      if (on) return api.end(); if (!C.usable() || !hero.form?.race) return;
      // not strong enough yet: say what it takes
      if (!G.grind.open('beast')) { sound.play('guard'); motion.jolt(button, 0.8); if (clock - told > 3) { told = clock; C.banner('Beast locked', `Opens at race level ${G.grind.at('beast')}. Yours is ${G.kin.level}`); } return; }
      // in the middle of a move: it comes out as soon as that is over
      if (hero.transforming || C.casting() > 0) { wish = clock + 4; return; } wish = 0; if (power < 0.999) { sound.play('empty'); motion.jolt(button, 0.6); return; } if (!beastReady(hero.form.race)) { motion.jolt(button, 0.6); loadBeast(hero.form.race).then(() => { if (!on && C.usable() && api.able) api.begin(); }).catch(() => C.banner('The beast did not load', 'Check your connection')); return; } api.begin();
    },
    begin() {
      wish = 0;
      form = hero.form; on = true; stage = 'rise'; t = 0; chain = 0; queued = false; breath = null; pound = false; H = beastHeight(form.rank); const L = beastLook(form); glow = [...form.glow]; name = NAMES[form.race]; beast = new Beast(form.race, L, H / 2); beast.object.visible = false; scene.add(beast.object);
      facing = view.facing; vy = speed = 0; vel.set(0, 0, 0); air = pos.y - floor(pos.x, pos.z) > 0.4 * H; if (!air) pos.y = Math.max(0, world.floorAt(pos.x, pos.z, pos.y)); dist = 16; camH = 2; shake = 0; landed = []; C.begin(); beast.move.onStep = tread; document.body.classList.add('beast'); document.body.classList.remove('beastup');
      G.giant = { scale: H / 2, radius: 0.24 * H, reach: 0.75 * H, power: form.boost.power, tough: form.boost.tough, hurt: api.hurt, shove(x, z) { vel.x += x; vel.z += z; } };
      fx.pillar(a.copy(pos).setY(pos.y - 2), 0.16 * H, 5 * H, glow, 2.3); fx.wave(a.copy(pos), 0.7 * H, glow, 1.1); sound.play('gather', { level: 300 }); sound.play('thunder', { level: 60 }); sound.yell(hero, 'beast', form, true); motion.burst(glow[0], 1); hero.rest = 'Idle'; hero.play('PowerUp');
    },
    // back into the ninja, high up where the beast's heart was. quiet: at once, without a show
    end(quiet = false) {
      if (!on || stage === 'fall' && !quiet) return; G.giant = null; hush(); if (!quiet) { stage = 'fall'; t = 0; sound.play('down'); fx.shell(o => o.copy(pos).setY(pos.y + 0.5 * H), u => H * 0.75 * (1 - u) ** 0.7, glow, 0.7); return; }
      on = false; stage = ''; fx.clear(); beast?.dispose(); beast = null; document.body.classList.remove('beast', 'beastup'); shake = 0; bright = 0; C.end();
    },
    hurt(dmg, { x = 0, z = 0, heavy = false } = {}) { if (!on || stage !== 'live') return; power -= dmg / 2400; sinceHit = 0; bump(heavy ? 6 : 3); sound.play(heavy ? 'impact' : 'heavy', { level: 60 }); const l = Math.hypot(x, z) || 1; if (heavy) { vel.x += x / l * H * 1.3; vel.z += z / l * H * 1.3; } if (heavy || beast.move.free) { hush(); queued = false; beast.play('hurt'); } motion.jolt(button, 1); },
    strike() { if (stage !== 'live') return; if (!beast.move.free) { queued = true; return; } swing(); },
    cast() { if (stage !== 'live' || breath || !beast.move.free && beast.move.name !== 'land') return; if (power < BREATH + 0.02) return sound.play('empty'); power -= BREATH; const K = beast.play('beam'); breath = { t: 0, tick: 0, shot: false, K, end: V(), aim: V() }; sound.play('gather', { level: 300 }); fx.gather(mouth, 0.5 * H, glow, K.hits[0]); },
    slam() { if (stage !== 'live' || breath) return; if (air) { if (!pound) { pound = true; vy = Math.min(vy, -1.2 * H); sound.play('dash'); } return; } if (beast.move.free) { beast.play('slam'); landed = []; sound.play('bigswing'); roar(1, 60); } },
    // the strength comes back while the ninja is out
    idle(dt) { clock += dt; power = Math.min(1, power + dt / RESTS); fx.step(dt); if (hero.form?.race && !beastReady(hero.form.race) && !(lookT > clock)) { lookT = clock + 8; loadBeast(hero.form.race).catch(() => {}); } if (wish > clock && C.casting() <= 0 && !hero.transforming) api.toggle(); if (!on) paint(); },
    step,
  };
  // the breath is broken off, and its light goes out with it
  const endLine = () => { const l = breath?.line; if (!l) return; breath.line = null; l.end(); C.scars()?.impact(breath.end, 0.26 * H, glow, { deep: 0.4, quiet: true }); };
  const hush = () => { endLine(); if (breath?.ray) fx.end(breath.ray); breath = null; };
  const paint = () => { const show = on || !!hero.form?.race && !hero.transforming; if (button.hidden === show) { button.hidden = !show; if (show) motion.pop(button, 1.6); } if (!show) return; const text = on ? 'Ninja' : 'Beast'; if (button.lastElementChild.textContent !== text) { button.lastElementChild.textContent = text; button.removeAttribute('aria-label'); } button.style.setProperty('--cd', (1 - power).toFixed(3)); button.style.setProperty('--glow', (on ? glow : hero.form.glow)[0]); const shut = !on && !G.grind.open('beast'); if (button.classList.contains('closed') !== shut) { button.classList.toggle('closed', shut); button.dataset.at = G.grind.at('beast'); button.setAttribute('aria-label', shut ? `Beast, race level ${G.grind.at('beast')}` : 'Beast'); } button.classList.toggle('full', !on && !shut && power >= 0.999); button.classList.toggle('low', on && power < 0.2); };
  const mouth = o => { beast.spot('head', beast.info.mouth || [0, 1.5, 1], o); return o; };
  const tread = L => { if (stage !== 'live') return; const p = L.foot.getWorldPosition(V()), run = beast.move.run; sound.play('thud'); bump(0.5 + 1.1 * run); cloud(p.x, floor(p.x, p.z), p.z, 2 + Math.round(2 * run), H * 0.045, H * 0.22); clear(p.x, p.z, 0.10 * H, true); };
  const swing = () => { const clip = ['swipeL', 'swipeR', 'bite'][chain % 3]; chain++; queued = false; landed = []; aimed = near(1.5 * H); if (aimed) facing = Math.atan2(aimed.x - pos.x, aimed.z - pos.z); else if (Math.hypot(...C.input().slice(0, 2)) > 0.2) facing += wrap(Math.atan2(vel.x, vel.z) - facing) * 0.7; beast.play(clip, 1.05); sound.play('bigswing'); if (clip === 'bite') roar(0.9, 40); };
  // the moment a move of the beast lands
  const lands = () => {
    const n = beast.move.name, w = facing;
    if (/swipe/.test(n)) { const left = n === 'swipeL', p = front(0.62, 0.55); fx.claws(front(0.75, 0.58, a), w, 0.80 * H, left ? 1 : -1, glow); if (!hit(aimed ? V(aimed.x, aimed.y, aimed.z).lerp(p, 0.4) : p, 0.55 * H, 70)) bump(1.2); batter(p, 0.32 * H, 0.2 * H); clear(p.x, p.z, 0.30 * H); }
    if (n === 'bite') { const p = mouth(V()); fx.burst(p, 0.22 * H, glow, 0.3); fx.claws(p, w, 0.68 * H, 1, glow, 2); hit(aimed ? V(aimed.x, aimed.y, aimed.z).lerp(p, 0.4) : p, 0.60 * H, 110, { heavy: true }); batter(p, 0.32 * H, 0.35 * H); vel.addScaledVector(dir.set(Math.sin(w), 0, Math.cos(w)), 0.5 * H); }
    if (n === 'slam') quake(front(0.45, 0), 1);
    if (n === 'beam' && breath) { breath.shot = true; sound.play('beam'); sound.play('beam', { at: 0.75 }); roar(1, 200); const B = breath; B.ray = fx.beam(mouth, o => o.copy(B.end), 0.15 * H, glow, breath.K.till - breath.K.hits[0]); bump(4); motion.burst(glow[0], 0.8); }
  };
  const quake = (p, k) => {
    p.y = floor(p.x, p.z); const sea = world.heightAt(p.x, p.z) < -2; if (sea) p.y = 0.5; fx.wave(p, 1.5 * H * k, glow, 0.95); fx.chips(p, 0.9 * H, glow, { n: 30, rise: 0.8 }); sound.play('impact', { level: 220 }); sound.play('crash'); bump(7 * k); motion.burst(glow[0], 0.5); cloud(p.x, p.y, p.z, 14, H * 0.10, H * 0.9);
    if (!sea) { craters.add(p, 0.15 * H, C.dust(p.x, p.z), 6); C.scars?.()?.impact(p, 0.33 * H * k, glow, { deep: 0.3, quiet: true }); pieces.burst(p, ['#8a7a6a', C.dust(p.x, p.z), '#6d5a4e'], { n: 34, size: 1.5, speed: 48, up: 52, life: 2.6 }); } for (let i = 0; i < 6; i++) clear(p.x + Math.sin(i * 1.047) * 0.42 * H, p.z + Math.cos(i * 1.047) * 0.42 * H, 0.26 * H, i % 2 === 0); clear(p.x, p.z, 0.3 * H); hit(p.clone().setY(p.y + 0.35 * H), 1.0 * H, 150 * k, { heavy: true });
  };
  const breathe = dt => {
    const B = breath; B.t = beast.move.t; const on_ = beast.move.name === 'beam'; if (!on_ || B.t > B.K.till) { if (!on_) hush(); else { endLine(); if (B.t > B.K.len - 0.05) breath = null; } return; }
    const T = near(5 * H), from = mouth(a); dir.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch) - 0.13, Math.cos(view.yaw) * Math.cos(view.pitch)); if (T) dir.lerp(b.set(T.x, T.y, T.z).sub(from).normalize(), 0.9); dir.normalize(); if (!B.aim.lengthSq()) B.aim.copy(dir); B.aim.lerp(dir, 1 - Math.exp(-dt * 5)).normalize(); facing += wrap(Math.atan2(B.aim.x, B.aim.z) - facing) * (1 - Math.exp(-dt * 5));
    if (!B.shot) return; let far = 9 * H; if (T) far = Math.min(far, b.set(T.x, T.y, T.z).sub(from).length()); let ground = false, tower = null; const scars = C.scars?.(); for (let s = 0.4 * H; s < far; s += 0.12 * H) { b.copy(from).addScaledVector(B.aim, s); if (b.y < Math.max(0, world.heightAt(b.x, b.z))) { far = s; ground = true; break; } if (scars && (tower = world.near(b.x, b.z).find(q => q.giant && !scars.broken.has(q.giant.id) && b.y > q.y0 && b.y < q.y1 && Math.hypot(q.x - b.x, q.z - b.z) < q.r))) { far = s; break; } } B.end.copy(from).addScaledVector(B.aim, far); bump(2.2);
    if ((B.tick -= dt) < 0) { B.tick = 0.11; hit(B.end.clone(), 0.30 * H, 26, { special: true }); if (tower) scars.wound(tower.giant, 0.12 * H, B.aim.clone().setY(0).normalize()); if (ground) { if (scars) { if (world.heightAt(B.end.x, B.end.z) < 0) scars.part(B.end.x, B.end.z, 0.16 * H); (B.line ||= scars.drag(0.17 * H, 0.10 * H, glow)).to(B.end.x, B.end.z); } cloud(B.end.x, B.end.y, B.end.z, 4, H * 0.07, H * 0.6); clear(B.end.x, B.end.z, 0.30 * H); pieces.burst(B.end, ['#8a7a6a', glow[0], '#5a4a40'], { n: 6, size: 1.1, speed: 40, up: 42, life: 1.6 });  } for (const k of [0.3, 0.55, 0.8]) { b.copy(from).lerp(B.end, k); if (b.y - world.heightAt(b.x, b.z) < 0.22 * H) clear(b.x, b.z, 0.13 * H); } }
  };

  // ---------- coming out: the ninja burns brighter, a shell swells round it, and the beast breaks through
  const rise = dt => {
    t += dt; const grow = clamp((t - 0.95) / 0.75, 0, 1), e = grow < 1 ? grow * grow * (3 - 2 * grow) : 1; if (t < 0.95) { bump(0.4 + t); hero.object.visible = true; }
    if (t - dt < 0.95 && t >= 0.95) { hero.show(false); for (let i = 1; i < 6; i++) clear(pos.x - Math.sin(view.yaw + 1.1) * i * 0.34 * H, pos.z - Math.cos(view.yaw + 1.1) * i * 0.34 * H, 0.26 * H, i % 2 === 0), clear(pos.x - Math.sin(view.yaw + 0.4) * i * 0.34 * H, pos.z - Math.cos(view.yaw + 0.4) * i * 0.34 * H, 0.24 * H, false); beast.object.visible = true; sound.yell(hero, 'turn', form, true); sound.play('burst', { level: 300 }); motion.burst('#fff', 1); fx.shell(o => o.copy(pos).setY(pos.y + 0.48 * H * clamp((t - 0.95) / 0.75, 0.05, 1)), u => 0.72 * H * Math.min(1, 0.08 + u * 1.25), glow, 0.95); }
    if (beast.object.visible) { beast.object.scale.setScalar(H / 2 * (0.06 + 0.94 * e) * (1 + 0.06 * Math.sin(grow * Math.PI))); bright = t < 1.85 ? 1 : damp(bright, 0, 5, dt); }
    if (t - dt < 1.72 && t >= 1.72) { sound.quiet(hero, 0.3); beast.play('roar', 1.05); document.body.classList.add('beastup'); }
    if (t - dt < 2.32 && t >= 2.32) { roar(1, 300); sound.play('impact', { level: 260 }); bump(9); motion.burst(glow[0], 1); C.banner(name, form.name); const p = pos.clone(); p.y = Math.max(0.5, floor(p.x, p.z)); if (!air) { fx.wave(p, 2.2 * H, glow, 1.3); cloud(p.x, p.y, p.z, 20, H * 0.11, H * 1.1); for (let i = 0; i < 8; i++) clear(p.x + Math.sin(i * 0.785) * 0.55 * H, p.z + Math.cos(i * 0.785) * 0.55 * H, 0.28 * H, i % 3 === 0); clear(p.x, p.z, 0.4 * H); } fx.burst(pos.clone().setY(pos.y + 0.6 * H), 1.1 * H, glow, 0.6); fx.chips(pos.clone().setY(pos.y + 0.6 * H), 1.4 * H, glow, { n: 60, life: 1.5 }); }
    if (t > 3.1) { stage = 'live'; t = 0; }
  };
  function step(dt) {
    clock += dt; sinceHit += dt; const M = beast.move; let [ix, iy, up, down, boost, tap] = C.input(); if (stage !== 'live') { ix = iy = 0; up = down = boost = tap = false; } if (stage === 'rise') rise(dt);
    if (stage === 'fall') { t += dt; bright = Math.min(1.4, bright + dt * 5); beast.object.scale.setScalar(H / 2 * Math.max(0.02, 1 - (t / 0.55) ** 2)); if (t > 0.55) { const at = pos.clone().setY(pos.y + 0.45 * H); fx.chips(at, 0.8 * H, glow, { n: 40 }); beast.dispose(); beast = null; on = false; stage = ''; bright = 0; pos.copy(at); document.body.classList.remove('beast', 'beastup'); motion.burst(glow[0], 0.6); sound.play('appear'); C.end(facing); paint(); return; } }
    if (stage === 'live') { power -= dt / LASTS; if (power <= 0) { power = 0; api.end(); return; } }
    if (Math.hypot(ix, iy) > 1) { const l = Math.hypot(ix, iy); ix /= l; iy /= l; } if (boost && !ix && !iy) iy = 1; const busy = !!M.name && !M.free, root = breath || busy && M.name !== 'hurt';
    if ((down || downTap) && !downWas) api.slam(); downWas = down; downTap = false;
    // where it wants to go, seen from the camera
    const fx_ = Math.sin(view.yaw), fz = Math.cos(view.yaw), wx = fx_ * iy - fz * ix, wz = fz * iy + fx_ * ix, wl = Math.hypot(wx, wz), top = (air ? (boost ? 3.4 : 1.7) : boost ? 2.5 : 1.05) * H * (root ? 0.12 : 1); fast = boost && wl > 0.1; if (wl > 0.1 && !breath && !(busy && M.name !== 'hurt')) { const turn = wrap(Math.atan2(wx, wz) - facing), k = turn * (1 - Math.exp(-dt * (fast ? 2.6 : 3.6))); facing += k; sway = damp(sway, clamp(-turn * 1.4, -1, 1), 5, dt); } else sway = damp(sway, 0, 5, dt);
    const along = wl > 0.1 ? Math.max(0, Math.cos(wrap(Math.atan2(wx, wz) - facing))) * wl : 0, sx = Math.sin(facing) * along * top, sz = Math.cos(facing) * along * top, grip = air ? 1.8 : 3.2; vel.x = damp(vel.x, sx, grip, dt); vel.z = damp(vel.z, sz, grip, dt);
    if (air) { const lift = pound ? -3.4 * H : up ? (boost ? 1.7 : 1.1) * H : iy * Math.sin(view.pitch) * top * 0.8; vy = damp(vy, lift, pound ? 5 : 2.4, dt); } else vy -= 2.6 * H * dt;
    pos.x = clamp(pos.x + vel.x * dt, -7500, 7500); pos.z = clamp(pos.z + vel.z * dt, -7500, 7500); pos.y = Math.min(2600, pos.y + vy * dt);
    // towers and cliffs taller than its chest stop it; houses it steps over
    for (const s of world.near(pos.x, pos.z)) { if (s.y1 < pos.y + 0.5 * H || s.y0 > pos.y + H || s.y1 - s.y0 < 0.4 * H) continue; const dx = pos.x - s.x, dz = pos.z - s.z, d = Math.hypot(dx, dz) || 1, m = s.r + 0.16 * H; if (d < m) { pos.x = s.x + dx / d * m; pos.z = s.z + dz / d * m; } } const enemy = foe(); if (enemy) { const dx = pos.x - enemy.pos.x, dz = pos.z - enemy.pos.z, d = Math.hypot(dx, dz) || 1, m = (enemy.radius || 0.26 * (enemy.height || 110)) + 0.22 * H; if (d < m && pos.y < enemy.pos.y + (enemy.height || 110)) { pos.x = enemy.pos.x + dx / d * m; pos.z = enemy.pos.z + dz / d * m; } }
    const s1 = Math.sin(facing) * 0.24 * H, c1 = Math.cos(facing) * 0.24 * H, g1 = floor(pos.x + s1, pos.z + c1), g2 = floor(pos.x - s1, pos.z - c1), g = Math.max((g1 + g2) / 2, floor(pos.x, pos.z) - 0.02 * H), sea = world.heightAt(pos.x, pos.z) < -0.05 * H;
    if (pos.y <= g + (air || vy > 1 ? 0 : 0.05 * H) && vy <= 1) { const hard = -vy; if (air || hard > 0.9 * H) { if (pound) { const p = pos.clone(); quake(p, 1.35); } else { sound.play('impact', { level: 60 }); bump(4); cloud(pos.x, Math.max(g, 0), pos.z, 10, H * 0.08, H * 0.6); clear(pos.x, pos.z, 0.3 * H); } if (stage === 'live') M.play('land'); } air = pound = false; pos.y = pos.y < g ? damp(pos.y, g, 18, dt) : damp(pos.y, g, 9, dt); if (g - pos.y > 0.08 * H) pos.y = g - 0.08 * H; vy = 0;
      if (tap && !breath) { vy = 1.55 * H; pos.y = g + 0.06 * H; sound.play('dash'); sound.play('thud'); cloud(pos.x, Math.max(g, 0), pos.z, 8, H * 0.07, H * 0.5); fx.wave(a.copy(pos).setY(Math.max(g, 0.5)), 0.6 * H, glow, 0.6); api.leapt = clock; } } else if (!air && (tap || up && vy < 0.35 * H)) { air = true; vy = Math.max(vy, 0.4 * H); fx.wave(a.copy(pos), 0.8 * H, glow, 0.6); }
    // spray and foam while it wades
    if (sea && !air && speed > 0.2 * H && Math.random() < dt * 16) { cloud(pos.x + (Math.random() - 0.5) * 0.4 * H, 0, pos.z + (Math.random() - 0.5) * 0.4 * H, 2, H * 0.06, H * 0.35); if (!wet) sound.play('crash'); } wet = sea;
    speed = Math.hypot(vel.x, vel.z); if (!air && speed > 0.5 * H) clear(pos.x + Math.sin(facing) * 0.3 * H, pos.z + Math.cos(facing) * 0.3 * H, 0.20 * H);
    // the body
    M.air = air || vy > 0.2 * H || pos.y - g > 0.25 * H; const p2 = beast.info.plan, slope = clamp((g2 - g1) / (0.48 * H), -0.5, 0.5); tilt = damp(tilt, M.air ? clamp(-vy / (3 * H), -0.5, 0.5) : p2 === 'biped' || p2 === 'bird' ? 0 : slope, 6, dt); beast.go(speed / H, sway); const aimAt = enemy && Math.hypot(enemy.pos.x - pos.x, enemy.pos.z - pos.z) < 5 * H; M.look(aimAt ? wrap(Math.atan2(enemy.pos.x - pos.x, enemy.pos.z - pos.z) - facing) : wrap(view.yaw - facing) * 0.5, aimAt ? -0.1 : -view.pitch * 0.5);
    beast.object.position.copy(pos); beast.object.rotation.set(tilt, facing, 0, 'YXZ'); beast.U.white.value = bright; beast.U.lit.value = 0.14 + 0.30 * clamp(1 - world.light.sun / 1.4, 0, 1); beast.U.heat.value = 0.75 + 0.5 * (breath ? 1 : 0) + (sinceHit < 0.15 ? 1 : 0); beast.update(dt); if (stage === 'live') bright = damp(bright, 0, 6, dt);
    if (stage === 'live') { M.hits.forEach((h, i) => { if (M.t >= h && !landed.includes(i + M.name)) { landed.push(i + M.name); lands(); } }); if (!M.name) { landed = []; if (!queued) chain = clock - api.last > 0.7 ? 0 : chain; } else api.last = clock; if (breath) breathe(dt); if (queued && M.free && !breath) swing(); }
    fx.step(dt); film(dt, enemy); if (G.giant) { G.giant.x = pos.x; G.giant.y = pos.y; G.giant.z = pos.z; } vel.y = vy; world.uniforms.shade.value.set(pos.x, pos.z, 0.42 * H + (pos.y - g) * 0.1, clamp(0.5 - (pos.y - g) / (6 * H), 0, 0.5)); paint();
  }
  // the camera stands low behind it, so it looks as big as it is; near a titan it steps back until both fit
  const calmBody = () => !beast.move.name || beast.move.free;
  const film = (dt, enemy) => {
    const tall = camera.aspect < 0.8, close = enemy ? Math.hypot(enemy.pos.x - pos.x, enemy.pos.z - pos.z) : 1e9, both = close < 4.5 * H, wide = { spider: 1.25, quad: 1.05 }[beast.info.plan] || 1, want = stage === 'rise' && t < 0.95 ? 13 + 8 * t : (stage === 'rise' ? 1.75 : 2.05 + (fast ? 0.35 : 0) + (both ? 0.55 : 0)) * H * wide * view.zoom * (tall ? 1.15 : 1);
    dist = damp(dist, want, stage === 'rise' ? 3.6 : 3, dt); camH = damp(camH, stage === 'rise' && t < 0.95 ? 1.6 : 0.74 * H, stage === 'rise' ? 3.4 : 5, dt); const fov = (tall ? 66 : 56) + (calm ? 0 : clamp(speed / H - 1.2, 0, 1.6) * 9); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); }
    if (both && view.idle > 0.9 && stage === 'live') { view.yaw += wrap(Math.atan2(enemy.pos.x - pos.x, enemy.pos.z - pos.z) - view.yaw) * (1 - Math.exp(-dt * 1.6)); view.pitch = damp(view.pitch, 0.02, 1.2, dt); }
    const swing_ = stage === 'rise' ? (t < 2.9 ? 2.35 - 0.12 * t : 2.0 * Math.max(0, (3.1 - t) / 0.2)) : 0; { const w = { quad: 0.46, spider: 0.36 }[beast.info.plan] || 0.26; api.side = damp(api.side ?? 0, stage !== 'live' ? 0 : close < 2.4 * H ? 0.86 : breath || !calmBody() ? w + 0.22 : fast ? w * 0.6 : w, 2.5, dt); } api.swing = damp(api.swing ?? 0, stage === 'rise' && t < 2.75 ? swing_ : 0, stage === 'rise' && t < 0.3 ? 30 : 3, dt); const yaw = view.yaw + api.swing + api.side, pitch = view.pitch - 0.10 + (stage === 'rise' ? 0.10 : 0), cp = Math.cos(pitch), sp = Math.sin(pitch); dir.set(Math.sin(yaw) * cp, sp, Math.cos(yaw) * cp);
    eye.set(pos.x, pos.y + camH, pos.z); camera.position.copy(eye).addScaledVector(dir, -dist); camera.position.y += dist * 0.05; const low = Math.max(1.5, world.heightAt(camera.position.x, camera.position.z) + 0.05 * H * Math.min(1, dist / H) + 1); if (camera.position.y < low) camera.position.y = low; look.copy(eye).addScaledVector(dir, 0.6 * H); if (stage === 'rise') look.copy(eye); else if (both) { api.pair = damp(api.pair ?? 0, 1, 2.5, dt); } else api.pair = damp(api.pair ?? 0, 0, 2.5, dt); if (enemy && stage === 'live') look.lerp(b.set((pos.x + enemy.pos.x) / 2, pos.y + 0.62 * H, (pos.z + enemy.pos.z) / 2), 0.8 * api.pair * clamp(2.6 - close / H, 0, 1)); if (stage !== 'rise') look.addScaledVector(b.set(Math.cos(yaw), 0, -Math.sin(yaw)), -0.42 * api.side * H); camera.lookAt(look);
    shake *= Math.exp(-dt * 5); if (shake > 0.02) { const k = Math.min(1, dist / 100); camera.position.x += Math.sin(clock * 47) * shake * 0.45 * k; camera.position.y += Math.sin(clock * 59 + 1) * shake * 0.55 * k; if (!calm) camera.rotateZ(Math.sin(clock * 37) * shake * 0.0016); }
  };
  $('down').addEventListener('pointerdown', () => { downTap = on; });      // a tap shorter than one picture still counts
  button.addEventListener('pointerdown', e => { e.preventDefault(); api.toggle(); }); button.addEventListener('click', e => { if (e.detail === 0) api.toggle(); });
  return api;
}
