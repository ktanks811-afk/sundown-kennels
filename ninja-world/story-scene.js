// The director of the cutscenes: it moves the actors, places the camera for every shot, shows what is said and lets the player press on or skip.
//   const scene = new Scene(G, stageUi, { ring, north, cast, stars, sky, shots, end })
//   scene.step(dt, camera)     explore.js calls this instead of the player's own movement; places are measured from the ring's middle
// A shot is { d: seconds, cam, say: ['kaji', 'text'], on(S), at: [[seconds, S => ...], ...], choice: [{ text, way }], pick(S, way) }. With a line to read, a shot lasts at least as long as reading takes.
// A shot with `trace` waits for the player to draw the rune S.bag.rune (story-rune.js): S.finger is where the screen is touched, -1 to 1 both ways, S.stick what a controller or the arrow keys say. Then trace(S) is called, and a moment later comes the next shot.
// With a recording (voice: { time, seek, wait }) the scene follows it instead: `from` is where in the recording a shot starts, end_ where the scene ends, lines are [from, to, who, text], and mouth and rate say how far mouths are open (tools/voice.py). Presses do nothing then, only Skip does.
// In a script x is to the right and z leads away towards the landmark behind the ring, so the same picture works at every ring. face is in degrees, clockwise: 0 looks at the landmark, 90 to the right, 180 at the usual camera.
// Cameras: face, body, over, two, around, free. Each returns (S, u, t, c) => sets c.p, c.l, c.fov and c.roll; u runs 0 to 1 through the shot.
import * as THREE from 'three';
import { SkyShow } from './story-fx.js';
import { CAST, act, dress, undress, pieces, levelOf, faceOf } from './story-cast.js';
import { awakened } from './races.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;
const v1 = V(), v2 = V(), v3 = V(), wait = s => new Promise(r => setTimeout(r, s * 1000));

// the direction of the landmark a ring lies beside
export const northOf = (X, r) => { const p = X.world.info.places.find(p => p.id === r.id); return Math.atan2(p.x - r.x, p.z - r.z); };

// the black bars take a slice off the top and bottom, so every picture is taken a little wider
const WIDE = 1.14;
// ---------- cameras
const eyes = (S, who, out) => S.a[who].n.bone('Head', out).add(v3.set(0, 0.09 * S.a[who].n.object.scale.y, 0));
// close on a face. a: degrees round from straight ahead, d: distance, up: height above the eyes, push: how much closer by the end, turn: degrees travelled
export const face = (who, { a = 22, d = 2.3, up = 0, push = 0.25, turn = 4, fov = 22, roll = 0, side = 0 } = {}) => (S, u, t, c) => { const A = S.a[who], w = A.n.object.rotation.y + (a + turn * u) * D, r = d - push * smooth(u); eyes(S, who, v1); if (c.fresh) S.held.copy(v1); else S.held.lerp(v1, 0.18); c.l.copy(S.held); c.p.set(c.l.x + Math.sin(w) * r, c.l.y + up, c.l.z + Math.cos(w) * r); if (side) { v2.set(Math.cos(w), 0, -Math.sin(w)).multiplyScalar(side); c.l.add(v2); c.p.add(v2); } c.fov = fov; c.roll = roll; };
// the whole figure, h: camera height, look: height looked at
export const body = (who, { a = 28, d = 4.2, h = 0.5, look = 1.15, push = 0.5, turn = 6, fov = 34, roll = 0, side = 0 } = {}) => (S, u, t, c) => { const A = S.a[who], o = A.n.object, w = o.rotation.y + (a + turn * u) * D, r = d - push * smooth(u); v1.copy(o.position); if (c.fresh) S.held.copy(v1); else S.held.lerp(v1, S.a[who].go ? 0.5 : 0.16); c.l.set(S.held.x, S.held.y + look, S.held.z); c.p.set(S.held.x + Math.sin(w) * r, Math.max(0.18, S.held.y + h), S.held.z + Math.cos(w) * r); if (side) { v2.set(Math.cos(w), 0, -Math.sin(w)).multiplyScalar(side); c.l.add(v2); c.p.add(v2); } c.fov = fov; c.roll = roll; };
// over the shoulder of one at the other
export const over = (from, to, { side = 0.75, d = 1.7, up = 0.22, push = 0.2, fov = 30, roll = 0 } = {}) => (S, u, t, c) => { eyes(S, from, v1); eyes(S, to, v2); if (c.fresh) { S.held.copy(v1); S.kept.copy(v2); } else { S.held.lerp(v1, 0.12); S.kept.lerp(v2, 0.16); } v3.copy(S.kept).sub(S.held); const l = v3.length() || 1; v3.divideScalar(l); c.p.copy(S.held).addScaledVector(v3, -d + push * u); c.p.x += v3.z * side; c.p.z -= v3.x * side; c.p.y += up; c.l.copy(S.kept).lerp(S.held, 0.12); c.fov = fov; c.roll = roll; };
// two people from the side. gap: extra distance, turn: degrees round
export const two = (a, b, { d = 3.4, h = 1.25, look = 1.25, turn = 8, from = 0, fov = 32, push = 0.3, roll = 0 } = {}) => (S, u, t, c) => { v1.copy(S.a[a].n.object.position); v2.copy(S.a[b].n.object.position); if (c.fresh) { S.held.copy(v1); S.kept.copy(v2); } else { S.held.lerp(v1, 0.14); S.kept.lerp(v2, 0.14); } v3.copy(S.kept).sub(S.held); const w = Math.atan2(v3.z, -v3.x) + (from + turn * u) * D, r = d + v3.length() * 0.75 - push * u; c.l.copy(S.held).lerp(S.kept, 0.5); c.l.y += look + 0.1; c.p.set(c.l.x + Math.sin(w) * r, Math.min(S.held.y, S.kept.y) + h, c.l.z + Math.cos(w) * r); c.fov = fov; c.roll = roll; };
// round a point in the script's own places
export const around = ([x, y, z], { a = 180, d = 8, h = 2, turn = 20, push = 0, rise = 0, fov = 40, roll = 0 } = {}) => (S, u, t, c) => { S.at(x, y, z, c.l); const w = S.north - (a + turn * u) * D, r = d - push * smooth(u); c.p.set(c.l.x + Math.sin(w) * r, h + rise * smooth(u), c.l.z + Math.cos(w) * r); c.fov = fov; c.roll = roll; };
// from one place to another, looking from one place to another
export const free = (p0, p1, l0, l1 = l0, { fov = 40, fov2 = fov, roll = 0, linear = false } = {}) => (S, u, t, c) => { const k = linear ? u : smooth(u); S.at(...p0, c.p).lerp(S.at(...p1, v1), k); S.at(...l0, c.l).lerp(S.at(...l1, v1), k); c.fov = lerp(fov, fov2, k); c.roll = roll; };

// ---------- somebody in the scene
class Actor {
  constructor(S, id, n) { this.S = S; this.id = id; this.n = n; this.p = V(); this.yaw = 0; this.want = null; this.go = null; this.hidden = false; this.v = 0; }
  put(x, z, face = 0, y = 0) { if (!/^(S_|Idle)/.test(this.n.current)) { this.n.play('S_stand'); this.n.update(0.4); } this.up = null; this.p.set(x, y, z); this.yaw = face * D; this.want = this.go = null; this.n.object.position.copy(this.S.at(x, y, z)); this.n.object.rotation.set(0, this.S.north - this.yaw, 0); this.settle = 2; return this; }
  play(clip, speed = 1) { this.n.rest = 'S_stand'; this.pace = speed; if (!this.go) this.n.play(clip); else { this.go = null; this.n.play(clip); } return this; }
  // walks, runs or flies to a place, turning into the direction it goes
  to(x, z, { clip = 'WalkF', v = 1.1, y = this.p.y, then = 'S_stand', face = null, back = false } = {}) { this.go = { from: this.p.clone(), to: V(x, y, z), t: 0, v, then, face }; const d = this.go.to.clone().sub(this.p); this.go.time = Math.max(0.05, d.length() / v); if (Math.hypot(d.x, d.z) > 0.05 && face !== false) this.turn(Math.atan2(d.x, d.z) / D + (back ? 180 : 0)); this.n.rest = clip; this.pace = 1; this.n.play(clip); return this; }
  // thrown back by a blow
  fly(x, z, seconds, clip = 'Launch', h = 1.2) { this.go = { from: this.p.clone(), to: V(x, 0, z), t: 0, time: seconds, arc: h, then: null }; this.n.rest = 'S_stand'; this.pace = 1; this.n.play(clip); return this; }
  turn(deg, rate = 7) { this.want = deg * D; this.rate = rate; return this; }
  look(who, rate = 7) { const o = typeof who === 'string' ? this.S.a[who].p : V(who[0], 0, who[1]); return this.turn(Math.atan2(o.x - this.p.x, o.z - this.p.z) / D, rate); }
  show(on = true) { this.hidden = !on; this.n.show(on); return this; }
  lift(y, v = 1.4) { this.up = { to: y, v }; return this; }
  step(dt) {
    const { n, S } = this, G = this.go, F = faceOf(n); F?.ease(); if (this.want !== null) { const d = Math.atan2(Math.sin(this.want - this.yaw), Math.cos(this.want - this.yaw)); this.yaw += d * (1 - Math.exp(-dt * this.rate)); }
    if (G) { G.t += dt; const u = clamp(G.t / G.time); this.p.copy(G.from).lerp(G.to, G.arc ? 1 - (1 - u) ** 2 : u); if (G.arc) this.p.y += G.arc * 4 * u * (1 - u); if (u >= 1) { this.go = null; if (G.then) { n.rest = 'S_stand'; n.play(G.then); if (G.face !== null && G.face !== false) this.turn(G.face); } } }
    if (this.up) { const d = this.up.to - this.p.y, m = this.up.v * dt; this.p.y += clamp(d, -m, m); if (Math.abs(d) < 1e-3) this.up = null; }
    n.travel = false; n.speed = (this.pace || 1) * (n.transforming ? 1 : S.slow); n.update(this.settle > 0 ? 0.016 : dt); if (this.settle > 0) this.settle--; n.object.position.copy(S.at(this.p.x, this.p.y, this.p.z)); n.object.rotation.set(0, S.north - this.yaw, 0); F?.step(dt);
  }
}

// ---------- the scene
export class Scene {
  constructor(G, ui, o) {
    this.G = G; this.ui = ui; this.o = o; this.north = o.north || 0; this.a = {}; this.shots = [...o.shots]; this.i = -1; this.t = 0; this.held = V(); this.kept = V(); this.c = { p: V(), l: V(), fov: 40, roll: 0, fresh: true }; this.jolt = 0; this.slow = 1; this.bag = {}; this.clock = 0; this.quiet = false; this.over = false; this.lead = o.lead || 1; this.eyes = {}; this.waited = 0; this.finger = null; this.stick = [0, 0]; this.drawn = 0;
    if (o.voice) this.shots = o.shots.map((s, i) => ({ ...s, d: (o.shots[i + 1]?.from ?? o.end_) - s.from }));
    this.sky = new SkyShow(G.stage.scene, G.calm); const free = [...G.explore.camps.crew]; for (const [id, part] of Object.entries(o.cast)) { const n = part === 'hero' ? G.hero : part === 'rival' ? G.rival : free[part]; this.a[id] = new Actor(this, id, n); }
  }
  // needs the bandits to be loaded; the first scene ever also works out the acting clips
  static async ready(G) { await G.explore.camps.crewIn(); for (const n of [G.hero, G.rival, ...G.explore.camps.crew]) await act(n, G.breathe); }
  start() {
    const { G, o } = this; for (const [id, A] of Object.entries(this.a)) { const n = A.n; dress(n, o.wear?.[id] || id, this.lead); n.onHit = null; n.onStage = (s, f) => { if (!this.quiet) G.stageSound(s, f); if (s === 'burst') this.shake(1.6); }; if (n !== G.hero) n.batter(0, 0, true); if (n.form) n.powerDown(); n.show(true); n.speed = 1; n.travel = false; n.rest = 'S_stand'; n.play('S_stand'); A.put(0, 0, 180); }
    for (const n of [G.rival, ...G.explore.camps.crew]) if (!Object.values(this.a).some(A => A.n === n)) n.show(false);
    G.armory.hold('fists'); G.hero.aura.dim = 1; if (o.sky) G.explore.sky.hold(...o.sky); this.stars(o.stars ?? 1, true); G.explore.world.resetMood(); for (const [k, v] of Object.entries(o.air || {})) this.sky.drift(k, v); if (o.score !== undefined) this.music(o.score); o.begin?.(this); this.next();
  }
  // which person of story-cast.js a part of this scene is
  who(id) { return this.o.wear?.[id] || id; }
  at(x, y, z, out = V()) { const c = Math.cos(this.north), s = Math.sin(this.north); return out.set(z * s - x * c, y, x * s + z * c); }
  // ---------- what scripts call
  sfx(name, o) { if (!this.quiet) this.G.sound.play(name, o); }
  voice(el, what = 'cast') { if (!this.quiet) this.G.sound.special(el, what); }
  music(m) { this.ui.score.mood(m); }
  stars(k, now = false) { this.wantStars = k; if (now) this.G.explore.world.uniforms.stars.value = k; }
  shake(k) { if (!this.G.calm && !this.quiet) this.jolt = Math.max(this.jolt, k); }
  flash(color = '#fff', s = 0.35) { if (!this.quiet) this.ui.flash(color, s); }
  lines(color = '#fff', k = 0.8) { if (!this.quiet) this.G.motion.burst(color, k); }
  cut(who, color) { if (!this.quiet) this.G.cutin.show(this.a[who].n, color || CAST[this.who(who)].color); }
  // the picture stops dead for a blow
  freeze(s = 0.12) { if (!this.quiet && !this.G.calm) this.stop = s; }
  bone(who, name = 'RightFingers1', out = V()) { return this.a[who].n.bone(name, out); }
  hit(at, colors = ['#fff3b0', '#ff8a1f'], k = 1) { const F = this.G.fx; if (this.quiet) return; F.flash(at.clone(), '#ffffff', 0.7 * k); F.boom(at.clone(), colors, 1.2 * k); F.spray(at.clone(), colors, { n: 26, speed: 6 * k }); this.shake(1.3 * k); this.freeze(0.09); this.flash('#fff', 0.14); }
  ring(who, color, size = 3) { if (!this.quiet) this.G.fx.ring(this.a[who].n.object.position.clone().setY(this.a[who].n.object.position.y + 0.05), color, { size, life: 0.6 }); }
  gone(who, color = '#9b84ff') { const A = this.a[who]; if (!this.quiet) { this.G.fx.vanish(A.n.object.position.clone(), color); this.sfx('vanish'); } A.show(false); }
  come(who, x, z, face, y = 0, color = '#9b84ff') { const A = this.a[who]; A.put(x, z, face, y).show(true); if (!this.quiet) { this.G.fx.vanish(A.n.object.position.clone(), color); this.sfx('appear'); } return A; }
  // a light in somebody's hand goes where the hand goes, until it is gone
  carry(who, lamp, up = 0.12) { this.bag.held = lamp; this.hands = [who, lamp, up]; return lamp; }
  // the black star breaks and the light inside goes home
  freed(who) { const w = pieces(this.a[who].n); if (w.star) w.star.visible = false; if (this.quiet) return; const at = this.a[who].n.bone('Head', V()).add(this.at(-0.36, 0.05, -0.1)); this.G.fx.spray(at.clone(), ['#1a1030', '#8f7bff', '#fff1c4'], { n: 30, speed: 4 }); this.G.fx.flash(at.clone(), '#fff1c4', 0.9, 0.4); this.sfx('shatter'); this.sfx('bell', { at: 0.25 }); this.bag.star = this.sky.rise(at); }
  // somebody turns into somebody else in the middle of a scene: other clothes, hair, halo or star
  dye(who, id) { dress(this.a[who].n, id, this.lead); }
  // the last form of Zaon, taken from the night itself
  eclipse() { return awakened({ race: 'novan', rank: 30, level: levelOf('zaon', this.lead + 2), path: 2 }); }
  // on to another ring in the middle of a scene; everybody has to be put in place again
  move(i) { const X = this.G.explore, r = X.rings.find(r => r.i === i); this.north = northOf(X, r); this.sky.clear(); X.cast(r, this); }
  title(...a) { this.ui.title(...a); }
  // a face to act with, and where somebody looks: at a person, a place [x, z], or straight ahead. Whoever is not told looks at the one who speaks
  face(who) { return faceOf(this.a[who].n) || MUTE; }
  gaze(who, at) { this.eyes[who] = at; }
  later(t, f) { this.cues.push([this.t + t, f]); }

  // ---------- running
  flush() { this.quiet = true; for (const [, f] of this.cues || []) f(this); this.cues = []; this.quiet = !!this.fast; }
  next() {
    this.flush(); this.stop = 0; const s = this.shot = this.shots[++this.i]; if (!s) { this.finish(); return; } this.t = 0; this.drawn = 0; this.finger = null; this.c.fresh = true; this.slow = s.slow || 1; this.cues = (s.at || []).map(c => [...c]); s.on?.(this);
    const text = typeof s.say?.[1] === 'function' ? s.say[1](this) : s.say?.[1]; this.d = this.o.voice ? s.d : Math.max(s.d || 0, text ? 1.15 + text.length * 0.056 : 0) || 2; if (s.wipe && !this.quiet) this.ui.cutTo(); if (!this.o.voice) this.ui.say(text ? this.who(s.say[0]) : null, text); if (s.choice) this.ui.choose(s.choice, way => { this.o.chose?.(way); const more = s.pick?.(this, way) || []; this.shots.splice(this.i + 1, 0, ...more); this.chosen = true; this.next(); });
  }
  // a press goes on to the next picture; the first press of a long line only finishes writing it
  press() { if (this.over || this.o.voice || this.shot?.choice || this.shot?.trace || this.t < 0.22) return; if (this.ui.finishLine() && this.t < 0.9) return; if (this.shot?.solid && this.t < this.shot.solid) return; this.next(); }
  // past everything up to the next choice
  skip() { if (this.over) return; let n = 0; this.fast = true; while (!this.over && !this.shot?.choice && n++ < 200) this.next(); this.fast = this.quiet = false; }
  finish() { if (this.over) return; this.over = true; this.flush(); this.ui.say(null); this.o.end(this); }
  step(dt, camera) {
    const T = this.o.time?.(); if (T != null) { if (this.heard != null && Math.abs(T - this.heard - this.told) < 1) dt = clamp(dt + (T - this.heard - this.told) * 0.2, 0, 0.1); else { this.heard = T; this.told = 0; } this.told += dt; }
    if (this.o.voice && !this.over) dt = this.follow(dt); this.clock += dt; const c = this.c, G = this.G; if (this.stop > 0) { this.stop -= dt; dt = 0.0001; } const h = dt * this.slow;
    if (!this.over) { this.t += dt; for (let i = 0; i < this.cues.length; i++) if (this.t >= this.cues[i][0]) { const [[, f]] = this.cues.splice(i--, 1); f(this); if (this.over) return; } if (this.t >= this.d && !this.shot.choice && !this.shot.trace) { const late = this.t - this.d; this.next(); if (this.o.time || this.o.voice) this.t = late; } }
    if (this.o.lines) this.speak();
    for (const k in this.a) this.a[k].step(h); G.fx.update(h); this.sky.tall = G.view.h; const s = this.shot || this.last; this.last = s; if (s?.cam) { s.cam(this, clamp(this.t / this.d), this.t, c); c.fresh = false; }
    // a hand held camera breathes a little
    const q = G.calm ? 0 : 0.012 * (c.fov / 30); camera.position.copy(c.p); camera.position.x += q * Math.sin(this.clock * 0.9); camera.position.y += q * Math.sin(this.clock * 1.27 + 1); v1.copy(c.l); this.jolt *= Math.exp(-dt * 5.5); if (this.jolt > 0.01) { v1.x += this.jolt * 0.05 * Math.sin(this.clock * 67); v1.y += this.jolt * 0.05 * Math.sin(this.clock * 79 + 1); } camera.up.set(0, 1, 0); camera.lookAt(v1); if (c.roll) camera.rotateZ(c.roll * D); { const fov = c.fov * WIDE; if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); } }
    if (this.shot?.trace && !this.over) { camera.updateMatrixWorld(); this.draw(dt, camera); }
    if (this.hands) { const [w, l, up] = this.hands; if (l.gone) this.hands = null; else if (!l.end) this.bone(w, 'RightFingers1', l.at).y += up; }
    this.sky.step(h || dt, camera); const U = G.explore.world.uniforms.stars; U.value += (this.wantStars - U.value) * (1 - Math.exp(-dt * 1.8)); s?.tick?.(this, h, this.t);
  }
  // the finger on the screen is a place on the ground
  draw(dt, camera) {
    const R = this.bag.rune; if (this.drawn) { if ((this.drawn += dt) > 0.75) this.next(); return; } if (!R) return;
    if (this.finger) { v1.set(this.finger[0], this.finger[1], 0.5).unproject(camera).sub(camera.position).normalize(); if (v1.y < -0.02) R.drag(v1.multiplyScalar((0.05 - camera.position.y) / v1.y).add(camera.position)); } else R.lift();
    R.steer(...this.stick, camera, dt); if (R.done) { this.drawn = 1e-3; this.finger = null; this.shot.trace(this); }
  }
  // the picture waits for the recording to start, and keeps its pace. Without sound it runs by itself
  follow(dt) {
    const R = this.o.voice, here = this.shot.from + this.t, T = R.time(); if (T == null) return !here && R.wait() && (this.waited += dt) < 4 ? 0 : dt; const off = T - here;
    if (off < -1) { R.seek(here); return dt; } return off > 0.25 ? Math.min(0.5, dt + off) : clamp(dt + off * 0.25, 0, 0.1);
  }
  // mouths, nods and glances: the one who speaks moves with the sound, the others turn to them
  speak() {
    const { o } = this, now = this.shot ? this.shot.from + this.t : 1e9, line = o.lines.find(l => now >= l[0] && now < l[1]), i = Math.floor(now * o.rate) * 2, loud = line ? +(o.mouth[i] || 0) / 9 : 0; if (line !== this.line) { this.line = line; this.ui.say(line ? line[2] : null, line?.[3]); }
    const by = line && Object.values(this.a).find(A => !A.hidden && pieces(A.n).id === line[2]);
    for (const id in this.a) { const A = this.a[id], F = faceOf(A.n); if (!F) continue; const me = A === by, to = this.eyes[id] === undefined ? (me ? null : by) : typeof this.eyes[id] === 'string' ? this.a[this.eyes[id]] : this.eyes[id]; let yaw = 0, nod = 0; F.open(me ? loud : pieces(A.n).id.startsWith('hybrid') ? 0.35 + 0.3 * Math.sin(this.clock * 5) : 0, +(o.mouth[i + 1] || 4) / 9);
      if (to && to !== A && !A.go) { if (Array.isArray(to)) this.at(to[0], 1.5, to[1], v1); else if (to.hidden) v1.copy(A.n.object.position); else v1.copy(to.n.bone('Head', v2)); A.n.object.worldToLocal(v1); if (v1.z > -0.4 && v1.lengthSq() > 0.1) { yaw = Math.atan2(v1.x, Math.max(0.15, v1.z)); nod = -Math.atan2(v1.y - 1.55, Math.hypot(v1.x, v1.z)) * 0.6; } }
      F.look(yaw * 0.85, nod + (me ? 0.13 * (loud - 0.35) : 0)); }
  }
  end() { this.over = true; this.sky.clear(); this.sky.root.removeFromParent(); for (const id in this.a) { const { n } = this.a[id]; n.onStage = n.onHit = null; n.speed = 1; n.travel = true; if (n.form) n.powerDown(); n.rest = 'Idle'; n.play('Idle'); n.object.position.y = 0; undress(n); if (n !== this.G.hero) n.show(false); } this.G.fx.clear(); this.G.cutin.clear(); }
}
const MUTE = { open() { return this; }, smile() { return this; }, look() { return this; } };
export { wait };
