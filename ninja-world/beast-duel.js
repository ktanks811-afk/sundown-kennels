// The beast in a duel: somebody in their race form with full energy bursts into a smaller version of it, six ninjas tall, for a few seconds, once per fight.
//   const wild = makeWild(G, fight, say);  fight.wild = wild      ninja-fight.js asks it in press, take, update, reset, knockout and stop
//   wild.word(fighter)                     what the power button says, or '' when it has nothing to do with a beast
//   wild.view(camera, camAt, look, line, dt)   steps the camera back until the beast fits
// fighter.wild is the beast somebody is right now, fighter.big how much taller than a ninja it stands (1: a ninja). Its energy bar runs down while it is out.
// The ninja stays the fighter: health, place and direction are theirs, only hidden inside. Never against another player.
import * as THREE from 'three';
import { Beast, beastLook, loadBeast, beastReady } from './beasts.js';
import { BeastFX } from './beast-fx.js';
import { NAMES } from './beast-form.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.random, d1 = V(), d2 = V();
// its chest is a little behind the place of the fighter, so the one it fights stands before its jaws and not under its belly
const BACK = 0.24;
export const LASTS = 11, FULL = 0.9, NINJA = 1.75;
const BLOWS = { swipeL: { dmg: 50, react: 'Stagger', reach: 0.62, freeze: 0.07 }, swipeR: { dmg: 50, react: 'Stagger', reach: 0.62, freeze: 0.07 }, bite: { dmg: 84, react: 'KnockDown', reach: 0.66, freeze: 0.12, heavy: true }, slam: { dmg: 78, react: 'Launch', reach: 0.85, freeze: 0.12, heavy: true, breaks: true } };

export function makeWild(G, fight, say) {
  const { sound, motion, calm, stage } = G, fx = new BeastFX(stage.scene, calm); let near = 0, seen = null; const eye = V(), aim = V(), out = new Set();
  const foes = f => f.side ? [fight.hero] : fight.gang ? fight.gang.living : [fight.rival], roar = (l = 300) => { sound.play('roar', { depth: 1, level: l }); sound.play('roar', { depth: 0.7, level: l * 0.6, at: 0.05 }); };
  const able = f => !f.tame && !fight.net && fight.state === 'fight' && !fight.lock && !f.wild && !f.tamed && !f.grunt && !!f.form?.race && !f.form.final && !f.n.transforming && !f.dead && !f.down && !f.away && !f.star && !f.copying && beastReady(f.form.race);

  class Wild {
    constructor(f) {
      const form = f.form; Object.assign(this, { f, form, t: 0, stage: 'rise', left: 1, facing: f.n.object.rotation.y, H: 5.3 + 0.05 * form.rank, glow: [...f.colors], vel: V(), chain: 0, queue: null, landed: new Set(), hop: 0, hopT: 0, think: 0.5, beam: null, bright: 1, sway: 0 }); f.tamed = true; f.wild = this; f.big = this.H / NINJA; f.want = null; out.add(this);
      this.beast = new Beast(form.race, beastLook(form), this.H / 2); this.beast.object.visible = false; this.beast.U.lit.value = 0.12; stage.scene.add(this.beast.object); this.beast.move.onStep = L => { if (this.stage !== 'live') return; const p = L.foot.getWorldPosition(V()); sound.play('thud', { level: 40 }); fight.fx.dust(p.setY(f.pos.y + 0.05), 0.9); fight.shake(0.22); };
      f.chest = o => o.copy(f.pos).setY(f.pos.y + 0.42 * this.H); f.n.rest = 'Idle'; f.n.play('PowerUp'); f.safe = 2.2; fx.pillar(f.pos.clone(), 0.17 * this.H, 4 * this.H, this.glow, 1.7); fx.wave(f.pos.clone().setY(f.pos.y + 0.04), 0.7 * this.H, this.glow, 0.8); sound.play('gather', { level: 300 }); sound.play('thunder', { level: 40 }); sound.yell(f.n, 'beast', f.form, f === fight.player); motion.burst(this.glow[0], 1); fight.shake(0.8); say(NAMES[form.race], 1.6);
    }
    get reach() { return this.f.foe?.wild ? 0.42 * this.H : 0; }
    mouth(o) { return this.beast.spot('head', this.beast.info.mouth || [0, 1.5, 1], o); }
    press(k) {
      if (k === 'power') { if (this.stage === 'live') this.end(); return; } if (this.stage === 'rise') return; const M = this.beast.move; if (!M.free && !(k === 'attack' && this.queue)) { if (/attack|heavy|special|dodge|vanish|shot/.test(k)) this.queue = k; return; } this.queue = null; this.act(k);
    }
    act(k) {
      fight.tap?.('act', this.f, k); const M = this.beast.move, f = this.f; if (k === 'attack') { M.play(['swipeL', 'swipeR', 'bite'][this.chain++ % 3], 1.25); sound.play('bigswing'); } if (k === 'shot') { M.play('bite', 1.3); sound.play('bigswing'); roar(60); } if (k === 'heavy') { M.play('slam', 1.2); sound.play('bigswing'); }
      if (k === 'dodge' || k === 'vanish') { this.hopT = 0.0001; this.vel.copy(f.foe.pos).sub(f.pos).setY(0); const d = this.vel.length(); this.vel.normalize().multiplyScalar(clamp(d - 1.4, 0.5, 9) / 0.55); f.safe = 0.3; M.play('land', 1); M.name = null; sound.play('dash'); }
      if (k === 'special') { if (this.left < 0.22) return sound.play('empty'); this.left -= 0.17; const K = M.play('beam', 1.25); this.beam = { K, tick: 0, end: f.foe.chest(V()), shot: false }; sound.play('gather', { level: 300 }); fx.gather(o => this.mouth(o), 0.5 * this.H, this.glow, K.hits[0] / 1.25); } this.landed.clear();
    }
    // light blows do not stop it, and none throws it down
    hurt(S) { this.left -= S.dmg / 1500; this.flash = 0.15; if (S.heavy && this.beast.move.free) this.beast.play('hurt'); fight.shake(0.3); return { ...S, heavy: false, freeze: Math.min(S.freeze || 0, 0.04) }; }
    blow(S, at, r, far = false) {
      const f = this.f; let hit = false; for (const t of foes(f)) { if (t.dead || t.away || t.down && !far) continue; const d = d1.copy(t.pos).sub(at).setY(0).length(); if (Math.abs(t.pos.y - f.pos.y) > 0.8 * this.H && !S.special) continue; if (d > r + (t.wild ? 0.25 * t.wild.H : 0)) continue; if (t.safe > 0) { fight.emit('dodged', t); continue; } hit = true; const c = t.chest(V()); fx.burst(c, 0.16 * this.H * (S.heavy ? 1.5 : 1), this.glow, 0.32); fx.chips(c, 0.35 * this.H, this.glow, { n: S.heavy ? 22 : 10 }); t.take(f, { ...S, skill: S.special ? 'special' : 'heavy' }); f.combo++; f.comboT = 1.6; }
      if (hit) { fight.shake(S.heavy ? 1.3 : 0.7); if (S.heavy) motion.burst(this.glow[0], 0.4); f.freeze = S.freeze; } return hit;
    }
    lands(n) {
      const f = this.f, w = this.facing, H = this.H, front = (k, up = 0.3) => V(f.pos.x + Math.sin(w) * k * H, f.pos.y + up * H, f.pos.z + Math.cos(w) * k * H), S = BLOWS[n];
      if (n === 'slam') return this.quake(front(0.25, 0), 1); if (!S) { if (n === 'beam' && this.beam) { this.beam.shot = true; sound.play('beam'); roar(200); const b = this.beam; b.ray = fx.beam(o => this.mouth(o), o => o.copy(b.end), 0.11 * H, this.glow, (this.beam.K.till - this.beam.K.hits[0]) / 1.25); fight.shake(1); motion.burst(this.glow[0], 0.8); } return; }
      fx.claws(front(0.42, 0.36), w, 0.62 * H, n === 'swipeR' ? -1 : 1, this.glow, n === 'bite' ? 2 : 3); this.blow(S, front(0.18, 0), S.reach * H + this.reach); fight.wreck?.swipe?.(front(0.5, 0), V(Math.sin(w), 0, Math.cos(w)));
    }
    quake(p, k) { p.y = this.f.pos.y + 0.05; fx.wave(p, 1.0 * this.H * k, this.glow, 0.8); fx.chips(p, 0.7 * this.H, this.glow, { n: 26, rise: 0.8 }); if (!fight.sky.on) { fight.fx.dust(p, 2.4); fight.wreck?.crater?.(p, 1.6); fight.wreck?.blast?.(p, 0.4 * this.H); } sound.play('impact', { level: 200 }); sound.play('crash'); fight.shake(1.6); motion.burst(this.glow[0], 0.5); this.blow({ ...BLOWS.slam, dmg: BLOWS.slam.dmg * k }, p, BLOWS.slam.reach * 0.6 * this.H * k + this.reach); }
    step(dt, move) {
      const sky = fight.sky.on, f = this.f, n = f.n, g = fight, foe = f.foe, B = this.beast, M = B.move, H = this.H, o = B.object; this.t += dt; for (const k of ['freeze', 'safe', 'cool', 'rest']) f[k] = Math.max(0, f[k] - dt); if ((f.comboT -= dt) <= 0) f.combo = 0; if ((f.chip -= dt) <= 0) f.shown += (f.hp - f.shown) * (1 - Math.exp(-dt * 6));
      const T = this.t; if (this.stage === 'rise') {
        f.safe = Math.max(f.safe, 0.1); const e = clamp((T - 0.55) / 0.5, 0, 1);
        if (T >= 0.55 && !o.visible) { n.show(false); n.play('Idle'); o.visible = true; sound.yell(n, 'turn', f.form, f === fight.player); sound.play('burst', { level: 300 }); motion.burst('#fff', 1); fx.shell(q => q.copy(f.pos).setY(f.pos.y + 0.46 * H * e), u => 0.66 * H * Math.min(1, 0.1 + u * 1.3), this.glow, 0.75); }
        o.scale.setScalar(H / 2 * (0.08 + 0.92 * e * e * (3 - 2 * e)) * (1 + 0.07 * Math.sin(e * Math.PI))); if (T >= 1.05 && !this.roared) { this.roared = true; B.play('roar', 1.35); }
        if (T >= 1.45 && !this.broke) { this.broke = true; sound.quiet(n, 0.3); roar(); g.shake(2); motion.burst(this.glow[0], 1); sound.play('impact', { level: 260 }); const p = f.pos.clone(); fx.wave(p.clone().setY(p.y + 0.05), 1.5 * H, this.glow, 1); fx.burst(p.clone().setY(p.y + 0.5 * H), 0.9 * H, this.glow, 0.5); fx.chips(p.clone().setY(p.y + 0.5 * H), 1.2 * H, this.glow, { n: 46, life: 1.2 }); if (!sky) { g.wreck?.crater?.(p, 1.8); g.wreck?.blast?.(p, 2.6); } this.blow({ dmg: 40, react: 'KnockDown', freeze: 0.1, heavy: true }, p, 0.8 * H); }
        if (T > 2.0) { this.stage = 'live'; this.t = 0; }
      } else if (g.state === 'fight') { this.left -= dt / LASTS; if (this.left <= 0) { this.end(); return; } }
      if (f.want?.k === 'fly') { const t = f.want.t - dt; f.want = null; if (t > 0) { fight.sky.press(f, 'fly'); if (f.want) f.want.t = t; } } else f.want = null;
      f.energy = clamp(this.left, 0, 1); f.stone = 0.3; this.flash = Math.max(0, (this.flash || 0) - dt);
      const live = this.stage === 'live' && g.state === 'fight', slow = f.freeze ? 0.06 : 1, d = d1.copy(foe.pos).sub(f.pos).setY(0).length();
      if (live && f.side && !fight.net?.show) move = this.mind(dt, d); if (!live) move = null;
      // it turns to the one it fights, and walks where the thumb points
      this.facing += wrap(Math.atan2(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z) - this.facing) * (1 - Math.exp(-dt * (this.beam?.shot ? 1.3 : M.free ? 6 : 2.5))) * (foe.away ? 0 : 1); const sp = move ? Math.min(1, move.length()) : 0;
      if (this.hopT) { this.hopT += dt; const u = this.hopT / 0.55; this.hop = Math.sin(clamp(u, 0, 1) * Math.PI) * 0.45 * H; if (u >= 1) { this.hopT = this.hop = 0; this.vel.set(0, 0, 0); M.play('land', 1.4); this.quake(f.pos.clone(), 0.8); } }
      else { const v = M.free && !this.beam ? sky ? 13 : 5.4 : 1.0; d2.copy(move || this.vel).multiplyScalar(sp > 0.1 ? v : 0); this.vel.lerp(d2, 1 - Math.exp(-dt * 6)); const lunge = live && /swipe|bite/.test(M.name) && d > 2.2 + this.reach && !foe.away ? 5 : 0; if (lunge) f.pos.add(d2.set(Math.sin(this.facing), 0, Math.cos(this.facing)).multiplyScalar(lunge * dt * slow)); }
      f.pos.x += this.vel.x * dt * slow; f.pos.z += this.vel.z * dt * slow;
      for (const t of foes(f)) { if (t.away || t.gone) continue; const m = 1.45 + (t.wild ? 0.40 * H : 0), q = d2.copy(t.pos).sub(f.pos).setY(0), l = q.length() || 0.01; if (l < m && !this.hopT) { q.multiplyScalar((m - l) / l); if (t.wild) { t.pos.addScaledVector(q, 0.5); f.pos.addScaledVector(q, -0.5); } else { t.pos.add(q); if (!sky && Math.hypot(t.pos.x, t.pos.z) > 8.4) f.pos.sub(q); } } }
      f.pos.y = f.lift || 0; M.air = this.hopT > 0 || sky; B.go(Math.max(this.vel.length(), 0) / H, 0); M.look(0, foe.wild ? 0 : 0.35); o.position.copy(f.pos).addScaledVector(d2.set(Math.sin(this.facing), 0, Math.cos(this.facing)), -BACK * H * (this.stage === 'rise' ? clamp((T - 0.8) / 0.6, 0, 1) : 1)); o.position.y += this.hop; o.rotation.set(0, this.facing, 0); n.object.rotation.y = this.facing;
      this.bright = damp(this.bright, this.stage === 'rise' && T < 1.45 ? 1 : 0, 6, dt); B.U.white.value = this.bright + (this.flash > 0.08 ? 0.35 : 0); B.U.heat.value = 0.75 + (this.beam ? 0.6 : 0); B.update(dt * slow);
      if (live) { const name = M.name; if (name) M.hits.forEach((h, i) => { if (M.t >= h && !this.landed.has(i)) { this.landed.add(i); this.lands(name); } }); if (this.beam) this.breathe(dt); if (M.free && this.queue && !this.hopT) { const k = this.queue; this.queue = null; this.act(k); } }
      n.speed = 1; n.travel = false; n.update(dt);
    }
    follow(dt) { const o = this.beast.object, q = this.f.n.object; this.t += dt; if (!o.visible) return; if (this.stage === 'rise') { this.stage = 'live'; this.f.n.show(false); o.scale.setScalar(this.H / 2); } this.beast.move.air = true; this.facing = q.rotation.y; o.position.copy(q.position).addScaledVector(d2.set(Math.sin(this.facing), 0, Math.cos(this.facing)), -BACK * this.H); o.rotation.set(q.rotation.x * 0.5, this.facing, 0, 'YXZ'); this.beast.go(2, 0); this.beast.update(dt); }
    breathe(dt) {
      const b = this.beam, M = this.beast.move, f = this.f; if (M.name !== 'beam' || M.t > b.K.till) { if (M.name !== 'beam' && b.ray) fx.end(b.ray); this.beam = null; return; } b.end.lerp(d1.copy(f.foe.chest(d2)).setY(Math.max(f.pos.y + 0.3, d2.y - 0.5)), 1 - Math.exp(-dt * (f.foe.safe > 0 ? 0.5 : 5))); if (!b.shot || (b.tick -= dt) > 0) return; b.tick = 0.13; fight.shake(0.5); const last = M.t > b.K.till - 0.16; this.blow({ dmg: last ? 46 : 22, react: last ? 'KnockDown' : 'HurtLow', freeze: 0.02, special: true, heavy: last }, b.end, 1.3); if (!fight.sky.on) fight.fx.dust(V(b.end.x, 0.05, b.end.z), 1.2);
    }
    // the computer's beast
    mind(dt, d) {
      const f = this.f, D = fight.difficulty, r = R(), close = 0.5 * this.H + this.reach; if ((this.think -= dt) < 0 && this.beast.move.free && !this.hopT) { this.think = [1.3, 0.75, 0.45][D] * (0.7 + 0.6 * r); if (fight.practice) this.think = 1; else if (!f.foe.away) { const q = R(); if (d < close) this.act(q < 0.68 ? 'attack' : q < 0.9 ? 'heavy' : 'special'); else if (q < 0.25) this.act('vanish'); else if (q < 0.45 && this.left > 0.4) this.act('special'); } }
      return this.go = d > close * 0.8 ? V().copy(f.foe.pos).sub(f.pos).setY(0).normalize() : V();
    }
    end(quiet = false) {
      const f = this.f; if (f.wild !== this) return; out.delete(this); if (this.beam?.ray) fx.end(this.beam.ray); this.beam = null; f.wild = null; f.big = 1; f.stone = 0; delete f.chest; f.energy = Math.max(0.12, Math.min(f.energy, 0.3)); f.n.object.rotation.y = this.facing; f.n.show(true); if (!f.dead) { f.n.rest = 'Idle'; f.n.play('Idle'); f.safe = 0.5; }
      if (!quiet) { const p = f.pos.clone(); fx.burst(p.clone().setY(p.y + 0.4 * this.H), 0.7 * this.H, this.glow, 0.45); fx.chips(p.clone().setY(p.y + 0.5 * this.H), 0.8 * this.H, this.glow, { n: 34 }); fx.wave(p.setY(p.y + 0.04), 0.6 * this.H, this.glow, 0.6); sound.play('down'); sound.play('appear'); } this.beast.dispose();
    }
  }

  const wild = {
    fx, Wild, able, get any() { return out.size > 0; },
    reset(f) { f.wild?.end(true); f.big = 1; f.tamed = false; const r = !fight.net && f.kin?.race; if (r) loadBeast(r).catch(() => {}); },
    press(f, k) { if (f.wild) { if (!f.side) f.wild.press(k); return true; } if (k !== 'power' || f.energy < FULL || f.side || !able(f)) return false; new Wild(f); return true; },
    // true while the beast has taken over
    step(f, dt, move) {
      if (f.side && !f.wild && f.form?.race && fight.difficulty > 0 && !fight.practice && !fight.spar && !fight.gang && f.energy > 0.4 && (f.hp < (f.full || 1000) * 0.45 || f.foe.wild) && f.n.free && able(f) && R() < dt * (f.foe.wild ? 1.5 : 0.35 * fight.difficulty)) new Wild(f);
      if (!f.wild) return false; f.wild.step(dt, move); return true;
    },
    over() { for (const w of [...out]) w.end(); },
    clear() { for (const w of [...out]) w.end(true); fx.clear(); near = 0; },
    word: f => f.wild ? 'Ninja' : f.energy >= FULL && able(f) ? 'Beast' : '',
    // thrown, chasing or gliding in the sky: sky.js moves the fighter, and the beast goes along
    shift(v) { fx.shift(v); for (const w of out) w.beam?.end.add(v); eye.add(v); aim.add(v); },
    follow(f, dt) { f.wild?.follow(dt); },
    // everything that is only looked at. The camera goes back and up so the beast and the one it fights are both in the picture
    // film: the auto fight's own camera has the picture, see cinema.js
    view(camera, camAt, look, line, dt, film = false) {
      fx.step(dt * (fight.slow || 1)); if (film) { near = 0; seen = null; return; } const S = fight.sky, go = out.size && fight.state === 'fight' && !(S.on && (S.flight || S.glide)); near = damp(near, go ? 1 : 0, go ? 3.2 : 6, dt); if (near < 0.01) { seen = null; return; } const me = fight.hero, W = me.wild, them = fight.rival.wild, H = Math.max(W?.H || 0, them?.H || 0, 5.3), gap = d1.copy(fight.rival.pos).sub(me.pos).setY(0).length(), tall = camera.aspect < 1 ? 1.35 : 1;
      // seen from the side, more than from behind: two giants, or a giant and the one before it, both whole
      const back = ((W ? 1.55 : 0.75) * H + 0.30 * gap) * tall, side = (W ? 1.75 : 1.05) * H * tall, up = (W ? S.on ? 0.62 : 0.98 : S.on ? 0.40 : 0.72) * H; d2.copy(me.pos).addScaledVector(line, -back).add(d1.set(-line.z * side, up, line.x * side)); d1.copy(me.pos).lerp(fight.rival.pos, W ? 0.62 : 0.8); d1.y += (W ? 0.44 : 0.40) * H;
      // the thumbs and buttons lie over the lower corners, so the middle of the fight is a little higher and left of them
      d1.y -= 0.06 * H;
      if (!seen) { seen = true; eye.copy(camAt); aim.copy(look); } eye.lerp(d2, 1 - Math.exp(-dt * 4)); aim.lerp(d1, 1 - Math.exp(-dt * 6)); camera.position.copy(camAt).lerp(eye, near); camera.lookAt(d1.copy(look).lerp(aim, near));
    },
  };
  return wild;
}
