// Soul moves: the blood in a ninja decides how they get around in the open world. Hold the button (KeyF, LB on a controller) to travel, let go to break out of it.
//   const stride = makeStride(G, W)      W: what explore.js lends (see there)
//   stride.ride(dt, input)      from move(): null, or { clip, lean, roll, far } while a soul move carries the player; it sets pos and vel itself
//   stride.finish()             break out right now, with the burst;  stride.stop() end it without one (a fight begins, a menu opens)
//   stride.tag                  the short text that tells other players what to draw; stride.other(o, dt, eye) draws it for somebody else, stride.gone(o) ends that
//   stride.step(dt), stride.under(camera)      every frame, the second one after world.update
// Every race has one move. The biggest soul leads, then the others, the own race last. The second one colours the trail, adds its burst and its half of the name.
// The others help where the leading one cannot go on: with water blood any digger swims on through a lake, with shadow blood a swimmer's wave goes through a rock.
import * as THREE from 'three';
import { RACES } from './races.js';
import { bloodOf } from './clans.js';
import { makeStrideFx, KINDS, HIDES } from './stride-fx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp, $ = id => document.getElementById(id);
//              the move, the word on the button, its full name alone, and what it adds to the name of another
export const MOVES = {
  gorum: ['tunnel', 'Tunnel', 'Stone Tunnel', 'Stone'], abyssan: ['surf', 'Dive', 'Deep Dive', 'Tidal'], volfen: ['bolt', 'Bolt', 'Lightning Run', 'Thunder'], yureth: ['shadow', 'Shadow', 'Shadow Slip', 'Shadow'], kitsora: ['fire', 'Pounce', 'Foxfire Pounce', 'Foxfire'],
  onikai: ['leap', 'Leap', 'Blood Leap', 'Blood'], ryuuka: ['serpent', 'Serpent', 'Sky Serpent', 'Dragon'], tengari: ['crows', 'Flock', 'Crow Flock', 'Crow'], kumora: ['swing', 'Swing', 'Web Swing', 'Web'], novan: ['comet', 'Comet', 'Star Comet', 'Star'],
};
const LOW = new Set(['tunnel', 'surf', 'bolt', 'shadow']), WALL = new Set(['tunnel', 'shadow', 'bolt']), PHASE = new Set(['tunnel', 'shadow']);
const TOP = { tunnel: 62, stones: 58, swim: 95, surf: 85, bolt: 125, shadow: 76, fire: 78, leap: 150, serpent: 330, crows: 170, swing: 92, comet: 520 }, SOUND = { tunnel: 'crash', surf: 'gush', bolt: 'thunder', shadow: 'whisper', fire: 'dash', leap: 'heartbeat', serpent: 'roar', crows: 'vanish', swing: 'throw', comet: 'gather' };
const CSS = `#soulgo{position:fixed;right:121px;bottom:108px;width:74px;height:74px;min-height:0;padding:0;border-radius:50%;border:3px solid var(--s0,#fff);background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--s0,#fff) 55%,#0d0b14),#0d0b14e6 72%);box-shadow:inset 0 0 0 3px #0d0b14,inset 0 0 0 6px var(--s1,#fff);color:#fff;touch-action:none;animation:popin .35s .1s cubic-bezier(.2,1.6,.4,1) backwards}#soulgo[hidden]{display:none}#soulgo b{display:block;font:900 27px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif;text-shadow:0 2px 0 #0d0b14;pointer-events:none}#soulgo span{display:block;font-size:14px;line-height:1.1;text-shadow:0 0 3px #0d0b14,0 0 3px #0d0b14,0 1px 2px #0d0b14;pointer-events:none}#soulgo.on{background:var(--s0,#fff);color:#fff;scale:.93}body:is(.titan,.beast,.story,.fighting) #soulgo{display:none}body.pad #soulgo{visibility:hidden}@container(max-height:350px){#soulgo{width:62px;height:62px}#soulgo b{font-size:22px}}`;

export function makeStride(G, W) {
  const { world, pos, vel, scars, craters, pieces, puff, hoop } = W, { hero, sound } = G; document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const fx = makeStrideFx({ ...W, touch: G.touch, calm: G.calm }), b = $('soulgo'), at = V(), v = V(), w = V(); let on = null, held = false, want = false, rest = 0, key = null, L = [], told = '', eye = W.camera.position;

  // ---------- which moves this blood has
  const natures = () => { const K = G.kin, now = `${K.race}.${K.breed}.${(K.soul?.list || []).map(q => q.race + (q.line || 0)).join()}`; if (now === key) return L; key = now; const list = (K.soul?.list || []).map(q => ({ race: q.race, line: q.line || 0 })); if (K.race && !list.some(q => q.race === K.race)) list.push({ race: K.race, line: K.breed || 0 }); L = list.filter(q => MOVES[q.race]).map(q => { const R = bloodOf(q.race, q.line); return { ...q, kind: MOVES[q.race][0], mark: R.mark, glow: R.glow }; }); return L; };
  const nameOf = l => l.length > 1 ? `${MOVES[l[1].race][3]} ${MOVES[l[0].race][1]}` : MOVES[l[0].race][2], colorsOf = l => [l[0].glow[0], (l[1] || l[0]).glow[l[1] ? 0 : 1]];
  const paint = () => { const l = natures(); if (!l.length) { b.hidden = true; return; } b.hidden = false; const [c, d] = colorsOf(l), t = l[0].mark + MOVES[l[0].race][1] + c + d; if (b.dataset.t === t) return; b.dataset.t = t; b.style.setProperty('--s0', c); b.style.setProperty('--s1', d); b.firstChild.textContent = l[0].mark; b.lastChild.textContent = MOVES[l[0].race][1]; b.setAttribute('aria-label', nameOf(l)); };

  // ---------- the ground as each move sees it: diggers and shadows only know the land, the others also what stands on it
  const land = (x, z) => Math.max(0, world.floorAt(x, z, world.heightAt(x, z) + 0.3)), top = (x, z, y) => Math.max(0, world.floorAt(x, z, y)), wet = (x, z) => world.heightAt(x, z) < -0.4;
  const blocked = (p, up = 0.6) => { at.copy(p).y += up; w.copy(at); return world.pushOut(at, 0.5) ? at.sub(w).setY(0) : null; }, free = () => { v.copy(pos).setY(land(pos.x, pos.z)); return !blocked(v); };
  const wear = kind => { if (on.kind === kind) return; on.guise?.end(); on.kind = kind; on.guise = fx.guise(kind, on.c); hero.show(!HIDES.has(kind)); on.tag = `~${KINDS.indexOf(kind).toString(36)}${RACES.findIndex(r => r.id === on.l[0].race)}${RACES.findIndex(r => r.id === (on.l[1] || on.l[0]).race)}`; };
  const has = kind => on.l.some(q => q.kind === kind), wall = () => on.l.find(q => WALL.has(q.kind))?.kind;

  const start = () => {
    const l = natures(); if (on || rest > 0 || !l.length || !W.usable() || !W.free()) return false; on = { l: [...l], c: colorsOf(l), kind: '', t: 0, end: false, wait: 0, charge: 0, thru: 0, climb: 0, wade: false, tag: '', yaw: W.facing, anchor: null, shot: 0, noise: 0, last: 1e9 };
    on.lead = l[0].kind; W.begin(); on.drop = LOW.has(on.lead) && pos.y - (PHASE.has(on.lead) ? land(pos.x, pos.z) : top(pos.x, pos.z, pos.y)) > 3; wear(on.lead); if (!on.drop && /tunnel|surf|shadow/.test(on.lead)) fx.burst(l[0].race, pos, on.c); if (on.lead === 'bolt') W.sky.glare(0.25); hoop(UP, 3); sound.play(SOUND[on.lead], { level: 60 }); const n = nameOf(l); if (told !== n) { told = n; W.banner(n, ''); } b.classList.add('on'); return true;
  };
  const press = () => { held = true; want = !on && rest > 0; return start(); }, release = () => { held = false; b.classList.remove('on'); if (on) on.end = true; };
  // out of it: up into the air, and the blood breaks out around the player. Whoever stands there is hit
  const out = (how = '') => {
    if (!on) return; const { kind, l, c } = on, wasLow = LOW.has(kind) || kind === 'stones', hit = how === 'hit' || wasLow && !on.drop || kind === 'swim' && pos.y > -6; on.guise.end(); on = null; rest = 0.35; hero.show(true); held = false; b.classList.remove('on');
    const floor = top(pos.x, pos.z, pos.y); if (kind === 'swim') { pos.y = Math.max(pos.y, 0.2); vel.multiplyScalar(0.5).setY(36); } else if (wasLow) { pos.y = Math.max(pos.y, floor); vel.multiplyScalar(0.45).setY(20); } else if (how === 'hit') { pos.y = Math.max(pos.y, floor); vel.multiplyScalar(0.06).setY(14); } else vel.clampLength(0, 85);
    for (const q of l.slice(0, 2)) fx.burst(q.race, pos, q.glow); hoop(UP, 6); sound.play(how === 'hit' || kind === 'tunnel' ? 'crash' : kind === 'swim' || kind === 'surf' ? 'gush' : kind === 'bolt' ? 'thunder' : 'burst', { level: 90 }); W.shakeBy(how === 'hit' ? 1.4 : 0.7);
    if (hit && !W.quiet()) { const dry = floor > 0.1; if (dry) { craters.add(v.copy(pos).setY(floor).clone(), how === 'hit' ? 4 : 2.6, W.dust(pos.x, pos.z), 40); W.smash(pos.x, floor + 1, pos.z, how === 'hit' ? 9 : 6); if (kind === 'comet' && floor - world.heightAt(pos.x, pos.z) < 1) scars().impact(v.copy(pos).setY(floor).clone(), 17, c, { deep: 0.34 }); } W.ambush(how === 'hit' ? 16 : 9); }
    W.done(wasLow && kind !== 'stones' || how === 'hit');
  };
  // the end without a show; a player inside a rock comes out of its side
  const stop = () => { held = want = false; b.classList.remove('on'); if (!on) return; const deep = on.kind === 'swim'; on.guise.end(); on = null; rest = 0.35; hero.show(true); if (deep) pos.y = Math.max(pos.y, 0.9); for (let i = 0; i < 12 && world.pushOut(pos, 0.7); i++); pos.y = Math.max(pos.y, 0, world.heightAt(pos.x, pos.z)); W.done(false); };

  // ---------- one frame of travelling
  const go = V(), aim = V(), steer = (I, dt, speed, k) => { go.set(0, 0, 0).addScaledVector(I.fwd, I.iy).addScaledVector(I.side, I.ix); if (go.lengthSq() < 0.02) go.copy(I.fwd); go.normalize().multiplyScalar(speed); const e = 1 - Math.exp(-k * dt); vel.x += (go.x - vel.x) * e; vel.z += (go.z - vel.z) * e; };
  const steer3 = (I, dt, speed, k, rise = 0) => { const y = I.iy || (I.ix ? 0 : 1); go.set(0, 0, 0).addScaledVector(I.fwd, y * Math.cos(I.tilt)).addScaledVector(I.side, I.ix).setY(y * Math.sin(I.tilt) + (I.up ? 0.6 : 0) - (I.down ? 0.6 : 0) + rise); if (go.lengthSq() < 0.02) go.copy(I.fwd); go.normalize().multiplyScalar(speed); vel.lerp(go, 1 - Math.exp(-k * dt)); };
  const parts = (dt, size, f) => { const n = Math.max(1, Math.ceil(vel.length() * dt / size)); for (let i = 0; i < n; i++) if (f(dt / n) === false) return; };
  const RUN = {
    // down to the ground first, when it began high up
    drop(I, dt) { const deep = PHASE.has(on.lead); steer(I, dt, 70, 4); vel.y = damp(vel.y, -190, 5, dt); let hit = false; parts(dt, 3, d => { const was = pos.y; pos.addScaledVector(vel, d); const f = deep ? land(pos.x, pos.z) : top(pos.x, pos.z, was); if (!deep) world.pushOut(pos, 0.6); if (pos.y <= f) { pos.y = f; hit = true; return false; } }); if (hit) { on.drop = false; vel.y = 0; fx.burst(on.l[0].race, pos, on.c); sound.play('impact'); W.shakeBy(0.9); hoop(UP, 5); } return hit; },
    tunnel(I, dt) { steer(I, dt, TOP[on.kind] * I.k, 5); pos.x += vel.x * dt; pos.z += vel.z * dt; const f = land(pos.x, pos.z); pos.y = on.kind === 'stones' ? f : damp(pos.y, f, 22, dt); if (pos.y < f) pos.y = f; vel.y = 0; },
    shadow(I, dt) { steer(I, dt, TOP.shadow * I.k, 9); pos.x += vel.x * dt; pos.z += vel.z * dt; const f = land(pos.x, pos.z); pos.y = Math.max(f, damp(pos.y, f, 25, dt)); vel.y = 0; },
    surf(I, dt) { steer(I, dt, TOP.surf * I.k, 3.4); on.wall = null; parts(dt, 2, d => { pos.x += vel.x * d; pos.z += vel.z * d; const n = blocked(pos); if (n) { on.wall = n.clone(); pos.add(n); } const f = top(pos.x, pos.z, pos.y + 0.5); if (f > pos.y) pos.y = f; else pos.y = damp(pos.y, f, 9, d); }); vel.y = 0; },
    // lightning follows the ground whatever its slope, and a wall is only another ground
    bolt(I, dt) {
      steer(I, dt, TOP.bolt * I.k, on.climb > 0 ? 12 : 6); let up = false; if (on.climb <= 0) vel.y -= 75 * dt; else vel.y = 125 * I.k; parts(dt, 1.2, d => {
        pos.y += vel.y * d; pos.x += vel.x * d; pos.z += vel.z * d; const n = blocked(pos, 0.2); if (n && n.lengthSq() > 1e-7) { pos.add(n); up = true; on.wall = n.clone().normalize(); on.rise = (on.rise || 0) + d; }
        const f = top(pos.x, pos.z, pos.y + 0.4); if (pos.y <= f || !up && on.climb <= 0 && vel.y <= 0 && pos.y - f < 2.6) { pos.y = f; if (vel.y < 0) vel.y = 0; } });
      if (up) { on.climb = 0.12; } else if (on.climb > 0) { on.climb -= dt; if (on.climb <= 0) { vel.y = 34; hoop(UP, 4); sound.play('dodge'); } }
    },
    swim(I, dt) {
      const x = pos.x, z = pos.z; if (pos.y > -0.4 && on.air) { vel.y -= 62 * dt; steer(I, dt, TOP.swim * I.k, 1); } else if (on.sink > 0) { on.sink -= dt; steer(I, dt, TOP.swim * I.k, 3); vel.y = damp(vel.y, -34, 6, dt); } else steer3(I, dt, TOP.swim * I.k, 3.2);
      parts(dt, 2, d => { pos.addScaledVector(vel, d); const n = blocked(pos); if (n) pos.add(n); }); const h = world.heightAt(pos.x, pos.z), low = Math.max(-42, h + 1.2); if (pos.y < low) { pos.y = Math.min(low, Math.max(-0.75, h)); if (vel.y < 0) vel.y = 0; }
      const air = pos.y > 0.1; if (air && !on.air) { if (vel.y > 16) { fx.burst('abyssan', v.copy(pos).setY(0), on.c); sound.play('gush'); hoop(UP, 4); } else { pos.y = -0.6; vel.y = 0; } } if (!air && on.air) { fx.burst('abyssan', v.copy(pos).setY(0), on.c); sound.play('gush'); on.sink = 0.2; } on.air = pos.y > 0.1;
    },
    fire(I, dt) { steer(I, dt, TOP.fire * I.k, 4); vel.y -= 62 * dt; let hit = false; parts(dt, 2, d => { const was = pos.y; pos.addScaledVector(vel, d); const n = blocked(pos); if (n && n.lengthSq() > 1e-7) { pos.add(n); hit = 'wall'; } const f = top(pos.x, pos.z, was); if (pos.y <= f) { pos.y = f; hit ||= 'floor'; } }); if (hit && vel.y < 12) { vel.y = I.up ? 42 : hit === 'wall' ? 34 : 26; on.spin = !on.spin; fx.burst('kitsora', v.copy(pos), on.c); hoop(UP, 3.4); sound.play('dodge'); W.shakeBy(0.25); hero.play('Backflip'); W.flip(); } },
    leap(I, dt) {
      if (!on.fly) { on.charge = Math.min(1, on.charge + dt / 0.9); vel.multiplyScalar(Math.exp(-9 * dt)); if (pos.y - top(pos.x, pos.z, pos.y) < 1) pos.y = top(pos.x, pos.z, pos.y); on.yaw = Math.atan2(I.fwd.x, I.fwd.z); if (on.noise <= 0) { on.noise = 0.42; sound.play('heartbeat'); } if (!on.end) return; on.fly = true; const k = 0.35 + 0.65 * on.charge; go.set(0, 0, 0).addScaledVector(I.fwd, I.iy).addScaledVector(I.side, I.ix); if (go.lengthSq() < 0.02) go.copy(I.fwd); go.normalize(); vel.copy(go).multiplyScalar(TOP.leap * k).setY(24 + 62 * k + 40 * Math.max(0, I.tilt)); fx.burst('onikai', pos, on.c); hoop(UP, 6); sound.play('roar', { level: 80 }); W.shakeBy(0.8); pos.y += 0.3; return; }
      vel.y -= 68 * dt; steer(I, dt, Math.hypot(vel.x, vel.z), 0.9); parts(dt, 3, d => { const was = pos.y; pos.addScaledVector(vel, d); const n = blocked(pos); if (n) pos.add(n); if (pos.y <= top(pos.x, pos.z, was)) { pos.y = top(pos.x, pos.z, was); out('hit'); return false; } });
    },
    serpent(I, dt) { steer3(I, dt, TOP.serpent * I.k, 2.3); this.air(dt, 4.5); },
    crows(I, dt) { steer3(I, dt, TOP.crows * I.k, 5); this.air(dt, 1.2); },
    air(dt, gap) { parts(dt, 5, d => { const was = pos.y; pos.addScaledVector(vel, d); const n = blocked(pos, 0); if (n) { pos.add(n); vel.multiplyScalar(0.98); } const f = top(pos.x, pos.z, was) + gap; if (pos.y < f) { pos.y = f; if (vel.y < 0) vel.y = 0; } }); if (pos.y < 60 && vel.length() > 150) W.smash(pos.x, pos.y, pos.z, 4, go.copy(vel).normalize().clone()); },
    // one thread after the other: to a rock if there is one, else to the sky
    swing(I, dt) {
      const f = top(pos.x, pos.z, pos.y); steer(I, dt, TOP.swing * I.k, 1.6); vel.y -= 58 * dt; on.shot = Math.min(1, on.shot + dt * 7);
      if (!on.anchor && (on.wait -= dt) <= 0) { go.copy(vel).setY(0).normalize(); aim.copy(pos).addScaledVector(go, 34).y = Math.max(pos.y, f + 8) + 32; for (let d = 14; d < 60; d += 9) for (const q of [0, 14, -14]) { const x = pos.x + go.x * d + go.z * q, z = pos.z + go.z * d - go.x * q, t = world.towerAt(x, z, 1e5); if (t > pos.y + 16 && t < pos.y + 130) { aim.set(x, Math.min(t - 2, pos.y + 44), z); d = 99; break; } } on.anchor = aim.clone(); on.rope = Math.min(pos.distanceTo(aim), aim.y - f - 4); on.shot = 0; sound.play('throw'); hero.play('Backflip'); W.flip(); }
      if (on.anchor) { v.copy(pos).sub(on.anchor); const l = v.length(); if (l > on.rope) { v.divideScalar(l); const out_ = vel.dot(v); if (out_ > 0) vel.addScaledVector(v, -out_); vel.addScaledVector(v, -Math.min(60, (l - on.rope) * 9) * dt * 6); } go.copy(on.anchor).sub(pos); if (go.dot(vel) < 0 && vel.y > 6 && go.setY(0).dot(vel) < 0 || on.t - on.last > 2.4) { on.anchor = null; on.wait = 0.16; vel.y = Math.max(vel.y, 22); on.last = on.t; hoop(v.copy(vel).normalize().clone(), 3); } } else on.last = on.t;
      parts(dt, 2, d => { const was = pos.y; pos.addScaledVector(vel, d); const n = blocked(pos); if (n && n.lengthSq() > 1e-7) { pos.add(n); vel.y = Math.max(vel.y, 26); on.anchor = null; } const g = top(pos.x, pos.z, was) + 0.6; if (pos.y < g) { pos.y = g; if (vel.y < 0) vel.y = 18; } });
    },
    comet(I, dt) {
      if (on.charge < 1) { on.charge = Math.min(1, on.charge + dt / 0.38); vel.multiplyScalar(Math.exp(-10 * dt)); if (on.charge >= 1) { const low = pos.y - top(pos.x, pos.z, pos.y) < 6; go.copy(I.fwd).multiplyScalar(Math.cos(I.tilt)).setY(Math.sin(I.tilt) + (low && I.tilt > -0.25 ? 0.16 : 0)).normalize(); vel.copy(go).multiplyScalar(TOP.comet); if (low) pos.y += 1.5; hoop(go.clone(), 9); sound.play('beam'); W.shakeBy(1.2); on.t0 = on.t; } return; }
      steer3(I, dt, TOP.comet, 0.9); if (on.t - on.t0 > 2.6) return void out(); let hit = false; parts(dt, 3, d => { const was = pos.y; pos.addScaledVector(vel, d); if (blocked(pos)) { hit = true; return false; } const f = top(pos.x, pos.z, was); if (pos.y <= f) { pos.y = f; if (vel.y < -110 || top(pos.x + vel.x * 0.03, pos.z + vel.z * 0.03, pos.y + 40) > f + 9) { hit = true; return false; } vel.y = Math.max(vel.y, 20); } }); if (hit) out('hit'); else if (pos.y - top(pos.x, pos.z, pos.y) < 20) W.smash(pos.x, pos.y + 1, pos.z, 4, go.copy(vel).normalize().clone());
    },
  };
  RUN.stones = RUN.tunnel;
  const CLIP = { swim: 'Fly', surf: 'Idle', bolt: 'Run', stones: 'Run', fire: 'Fly', leap: 'Fly', serpent: 'Fly', swing: 'Fly' };
  const spice = V();
  const ride = (dt, I) => {
    rest -= dt; if (!on && want && rest <= 0) { want = false; if (start() && !held) { on.end = true; b.classList.remove('on'); } } if (!on) return null; if (!W.usable() || !W.free()) { stop(); return null; } on.t += dt; on.noise -= dt; const l = on.l, lowly = LOW.has(on.lead); I.k = I.fast ? 1.3 : 1;
    // where the leading blood cannot go, another one takes over for as long as it lasts
    if (!on.drop) { const over = wet(pos.x, pos.z) && pos.y < 3.5; on.thru -= dt; let kind = on.lead; if (lowly) { if (over && has('surf')) { if (on.kind !== 'swim') { on.sink = 0.35; on.air = false; pos.y = Math.min(pos.y, -0.5); fx.burst('abyssan', v.copy(pos).setY(0), on.c); sound.play('gush'); } kind = 'swim'; } else if (on.kind === 'swim') { if (on.air && pos.y > 0.1) kind = 'swim'; else pos.y = Math.max(pos.y, land(pos.x, pos.z)); } if (kind === 'tunnel' && over) kind = 'stones'; if (kind === 'surf') { if (on.kind === 'surf' && on.wall && wall()) { on.thru = 0.35; on.by = wall(); } if (on.thru > 0) { kind = on.by; if (!free() || on.climb > 0) on.thru = 0.2; } } }
      else if (I.down && !on.fly && on.charge === 0 && pos.y - top(pos.x, pos.z, pos.y) < 5) { const q = over ? has('surf') && 'surf' : l.find(q => LOW.has(q.kind))?.kind; if (q) { on.back = on.lead; on.lead = q; kind = over ? 'swim' : q; on.sink = 0.35; } }
      if (on.back && I.up) { kind = on.lead = on.back; on.back = null; pos.y = Math.max(1, pos.y) + 2; vel.y = 40; } wear(kind); if (kind !== 'bolt') on.climb = 0; }
    const kind = on.kind; if (on.drop) RUN.drop(I, dt); else RUN[kind](I, dt); if (!on) return { clip: 'Idle', lean: 0, roll: 0, far: 1 };
    pos.y = Math.min(pos.y, 2600); for (const a of ['x', 'z']) if (Math.abs(pos[a]) > 7600) { pos[a] = 7600 * Math.sign(pos[a]); vel[a] = 0; }
    const flat = Math.hypot(vel.x, vel.z), floor = kind === 'swim' ? Math.min(0, pos.y) : PHASE.has(kind) ? land(pos.x, pos.z) : top(pos.x, pos.z, pos.y); let turn = 0; const to = on.climb > 0 && on.wall ? Math.atan2(-on.wall.x, -on.wall.z) : flat > 2 ? Math.atan2(vel.x, vel.z) : on.yaw; turn = Math.atan2(Math.sin(to - on.yaw), Math.cos(to - on.yaw)); on.yaw += turn * (1 - Math.exp(-dt * 12)); W.facing = on.yaw;
    const s = { pos, vel, yaw: on.yaw, speed: vel.length(), floor, anchor: on.anchor, shot: on.shot, charge: kind === 'leap' && !on.fly || kind === 'comet' && on.charge < 1 ? on.charge : undefined }; on.guise.step(dt, s); if (l[1]) fx.spice(l[1].race, dt, s, l[1].glow); if (HIDES.has(kind) !== on.hid) { on.hid = HIDES.has(kind); hero.show(!on.hid); }
    if (kind === 'tunnel' && on.noise <= 0) { on.noise = 0.3; sound.play('thud'); W.shakeBy(0.16); } if (kind === 'bolt' && on.noise <= 0) { on.noise = 0.5; sound.play('dodge'); }
    // a tap still gives a short stretch of it, and nobody comes out inside a rock
    if (on.end && on.t > 0.35 && !on.drop && kind !== 'leap' && (kind !== 'comet' || on.charge >= 1 && on.t - on.t0 > 0.3)) { if (!PHASE.has(kind) || free()) { out(); return { clip: 'Backflip', lean: 0, roll: 0, far: 1, flip: true }; } if ((on.stuck = (on.stuck || 0) + dt) > 5) { stop(); return null; } }
    const pitch = on.climb > 0 ? -1.4 : kind === 'bolt' && flat > 5 ? -Math.atan2(top(pos.x + vel.x * 0.02, pos.z + vel.z * 0.02, pos.y + 6) - top(pos.x, pos.z, pos.y + 1), flat * 0.02) * 0.8 + 0.25 : /swim|leap|serpent|swing|fire/.test(kind) && s.speed > 6 && s.charge === undefined ? -Math.asin(clamp(vel.y / s.speed, -1, 1)) * 0.85 + 0.3 : kind === 'surf' ? 0.12 : 0;
    return { clip: on.drop ? 'Fly' : s.charge !== undefined ? 'Guard' : CLIP[kind] || 'Idle', lean: pitch, roll: /surf|serpent|swim|bolt/.test(kind) && on.climb <= 0 ? clamp(-turn * 2.4, -0.7, 0.7) : 0, far: Math.max(0, pos.y - floor), high: /serpent|crows|swing|leap|comet|swim/.test(kind) || on.drop, phase: PHASE.has(kind) && !on.drop };
  };

  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} press(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (held || on) release(); }); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (e.detail === 0) { press(); release(); } });

  // ---------- somebody else on their way
  const gone = o => { if (!o.stride) return; const s = o.stride; o.stride = null; s.guise.end(); if (o.far < 700) for (const r of new Set(s.races)) fx.burst(r, o.pos, s.c); if (o.far < 250) sound.play('burst', { level: 60 * (1 - o.far / 250) }); };
  const other = (o, dt) => {
    const m = /^~([0-9a-b])(\d)(\d)$/.exec(o.clip || ''); if (!m || o.big || o.far > 900 || !KINDS[parseInt(m[1], 36)]) { if (o.stride) gone(o); return false; } const kind = KINDS[parseInt(m[1], 36)], races = [RACES[+m[2]].id, RACES[+m[3]].id], lineIn = r => o.me.kin?.race === r ? o.me.kin.line : o.me.kin?.soul?.list?.find(q => q.race === r)?.line;
    if (o.stride?.tag !== o.clip) { o.stride?.guise.end(); const g = races.map(r => (bloodOf(r, lineIn(r) || 0) || RACES[0]).glow), c = [g[0][0], races[0] === races[1] ? g[0][1] : g[1][0]]; o.stride = { tag: o.clip, races, c, glow: g[1], guise: fx.guise(kind, c), v: V() }; }
    const S = o.stride; S.v.lerp(o.vel, 1 - Math.exp(-dt * 8)); const s = { pos: o.pos, vel: S.v, yaw: o.yaw, speed: S.v.length(), floor: kind === 'swim' ? Math.min(0, o.pos.y) : PHASE.has(kind) ? land(o.pos.x, o.pos.z) : top(o.pos.x, o.pos.z, o.pos.y + 1), anchor: null, charge: /leap|comet/.test(kind) && S.v.length() < 20 ? 0.7 : undefined }; S.guise.step(dt, s); if (races[0] !== races[1]) fx.spice(races[1], dt, s, S.glow); return HIDES.has(kind);
  };
  return {
    ride, press, release, finish() { if (on && !on.drop && on.kind !== 'leap' && (!PHASE.has(on.kind) || free())) out(); else if (on) on.end = true; }, stop, other, gone, natures, get name() { return natures().length ? nameOf(L) : ''; }, get on() { return !!on; }, get kind() { return on?.kind || ''; }, get now() { return on; }, get tag() { return on?.tag || ''; }, get ghost() { return !!on && PHASE.has(on.kind); }, get deep() { return on?.kind === 'swim' && pos.y < -1.6; },
    step(dt) { paint(); fx.step(dt, eye); }, under: c => fx.under(c), fx,
  };
}
