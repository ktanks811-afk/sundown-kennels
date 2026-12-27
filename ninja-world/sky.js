// Fighting in full flight: taking off, moving up and down, being knocked across the land and through mountains, and the chase after it.
//   fight.sky.on                 true in the air. fighter.lift is a fighter's own height, the same as its pos.y
//   fight.sky.at                 how far the fight has moved from the ring it began on. Both fighters always stay near the stage's origin, and the land moves past
//   fight.sky.press(fighter, k)  'fly' takes off or goes back down, 'up' and 'down' are quick bursts; during a flight: attack chases, dodge recovers
//   fight.sky.cue                { k, label } while a button does something special
//   fight.sky.free              a fight all over the map instead of round a ring, see roam.js. null in every other fight
//   fight.sky.env                what is around: { inside(p), floor(x, z), high, top, room, reach, tones, broke(solid, dir), dent(p), fell(p) }, all measured from the ring. explore.js and dojo.js give one each
// Everything drawn at height 0 still fits: while somebody casts, both come to the same height, and that height is 0.
import * as THREE from 'three';
import { PUFF, smoke as vapour } from './cutout.js';
import { Kit, propMaterial, rng } from './kit.js';
import { Craters } from './wreck.js';
import { Chips } from './chips.js';
import { Shatter } from './fracture.js';
import { gfx } from './gfx.js';
import { setClothFloor } from './ninja-fighter.js';
import { Roam } from './roam.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), Z = V(0, 0, 1), clamp = THREE.MathUtils.clamp, R = Math.random, ease = (k, dt) => 1 - Math.exp(-k * dt), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const a = V(), b = V(), c = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), CAST = /^(Sig|Blast|Art|T_|K_)/, GAP = 7, CHAIN = 3, HOLE = 5;
const big = f => Math.max(1, f.big || 1);

export class Sky {
  constructor(g) { this.g = g; this.at = V(); this.on = false; this.allowed = false; this.env = this.home = null; this.group = new THREE.Group(); this.input = { rise: 0 }; this.lens = V(0, 1e5, 0); this.riders = []; this.clear(); }
  // stage: the scene both fighters stand in. riders: points that must stay where they are when the origin moves, such as the camera's
  build(scene, earth, riders = []) {
    this.scene = scene; this.earth = earth; this.riders = riders; scene.add(this.group); this.pieces = new Chips(this.group, 600, { floor: () => -1e5 }); this.craters = new Craters(this.group, 8); this.crack = new Shatter(this.group, 6); this.rock = propMaterial(); this.wall = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }); this.scars = [];
    const N = this.N = 84, m = this.lines = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, fog: false }), N); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); this.lp = Array.from({ length: N }, () => V((R() - 0.5) * 26, (R() - 0.5) * 18, (R() - 0.5) * 60)); this.wind = V(0, 0, 1);
    const D = this.puffs = new THREE.InstancedMesh(PUFF, vapour({ opacity: 0.86, fog: false, lit: true }), 72); D.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72 * 3).fill(1), 3); D.frustumCulled = false; D.count = 0; this.group.add(D); this.pp = Array.from({ length: 72 }, () => ({ p: V(), v: V(), t: 9, life: 1, s: 1 })); this.pn = 0;
    // the tail of light behind somebody flying fast
    const tail = c => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.95, 13, 18, 8, true).rotateX(-Math.PI / 2).translate(0, 0, -5.2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,k;uniform vec3 c;varying vec3 p;void main(){float a=atan(p.y,p.x),z=(1.3-p.z)/13.;float f=.55+.45*sin(a*5.+sin(p.z*1.1+t*22.)*1.5);gl_FragColor=vec4(c*smoothstep(.25,.8,f)*smoothstep(0.,.08,z)*pow(max(0.,1.-z),1.3)*k,1.);}' })); t.visible = false; t.frustumCulled = false; t.renderOrder = 6; scene.add(t); return t; }; this.tails = [tail('#fff'), tail('#fff')];
  }
  get place() { return this.env || this.home; }
  can() { const g = this.g; return this.allowed && g.state === 'fight' && !!this.place && !g.lock && !g.scene; }
  // nobody can do anything of their own while being thrown, chasing or on the way down
  busy(f) { const F = this.flight; if (f.sprint) return true; return !!this.glide || !!F && (f === F.who || !!F.chase || f === F.by && F.back) || f.float > 0 || f.grounded; }
  get fov() { return this.wide; }

  // ---------- beginning and end of a fight
  clear() { this.flight = this.glide = null; this.flat = this.rise = this.wide = this.rush = 0; this.follow = 0; this.isles = []; this.left = false; }
  begin(allowed) { this.end(); this.left = false; this.escaped = undefined; this.allowed = allowed; this.at.set(0, 0, 0); this.moor(); }
  // everywhere and in the air from the first moment
  roam(o) { this.free = this.wander ||= new Roam(this); this.on = true; this.air(true); this.free.begin(o); }
  end() {
    const g = this.g; this.left = this.on; this.free?.end(); this.free = null; this.on = false; this.flight = this.glide = null; this.wide = this.rush = this.follow = 0; this.air(false); for (const f of [g.hero, g.rival]) if (f) { this.settle(f); f.lift = 0; } if (!this.scene) return;
    for (const o of this.scars) { this.group.remove(o); o.geometry.dispose(); } this.scars.length = 0; for (const i of this.isles) { this.group.remove(i.o); i.o.geometry.dispose(); } this.isles = []; this.craters.clear(); this.crack.clear(); this.lines.visible = false; for (const t of this.tails) t.visible = false; for (const p of this.pp) p.t = 9; this.pieces.clear(); this.home?.mend?.();
  }
  settle(f) { f.grounded = false; f.float = f.spin = f.chained = f.dropV = 0; f.hover = 0; f.hoverT = 0; f.burst = 0; f.tilt = f.bank = 0; f.last = null; f.trailed = 0; const o = f.n.object; o.rotation.x = o.rotation.z = 0; o.rotation.order = 'YXZ'; if (f.base !== undefined) { f.n.model.position.y = f.base; f.base = undefined; } }
  // effects learn whether there is ground below
  air(on) { const { fx, wreck } = this.g; setClothFloor(on ? -1e6 : 0.02); if (fx) { fx.floor = on ? -1e6 : undefined; fx.lift = on ? p => this.raise(p) : null; } if (wreck) wreck.air = on; }
  // something meant for the ground at a fighter's feet follows that fighter up
  raise(p) { if (p.y > 0.35 || p.y < -0.01) return; let best = null, low = 1.7; for (const f of [this.g.hero, this.g.rival]) { const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (d < low) { low = d; best = f; } } if (best) p.y += best.lift; }

  // what stands on the land stays there
  moor() { this.group.position.copy(this.at).negate(); this.earth?.position.copy(this.group.position); }
  // the origin moves by v, and nothing seems to
  shift(v) {
    const g = this.g; if (v.lengthSq() < 1e-10) return; this.at.add(v); this.moor(); b.copy(v).negate(); for (const f of [g.hero, g.rival]) { f.pos.add(b); f.lift = f.pos.y; f.last?.add(b); f.n.shift?.(b); } for (const o of g.fx.root.children) o.position.add(b); for (const e of g.fx.list) e.shift?.(b); for (const r of this.riders) r.add(b);
    g.wild?.shift(b);
  }

  // ---------- buttons
  press(f, k) {
    const g = this.g, F = this.flight; if (this.free) return this.free.press(f, k); if (k === 'fly' || k === 'up' || k === 'down') { if (g.state !== 'fight' || F || this.glide) return true; if (k === 'fly') this.on ? this.land() : this.takeoff(f); else if (this.on && !(f.burst > 0) && !this.flat) { f.burst = 0.22; f.burstWay = k === 'up' ? 1 : -1; f.safe = Math.max(f.safe, 0.2); g.sound?.play('dodge'); g.fx.ring(f.chest(V()), '#ffffff', { size: 1.1, life: 0.3 }); } return true; }
    if (!this.on) return false; if (this.glide || f.grounded) return true;
    if (F) { if (f === F.who) { if (/^(dodge|vanish)$/.test(k)) this.recover(); } else if (/^(attack|heavy|vanish)$/.test(k)) this.chase(); return true; }
    if (f.float > 0 && f.n.current === 'Launch') { if (/^(dodge|vanish)$/.test(k) && f.float < 0.55) { f.float = 0; this.upright(f); f.safe = 0.3; } return true; }
    return false;
  }
  get cue() {
    const F = this.flight, me = this.g.hero; if (F && this.g.state === 'fight') { if (F.by === me && !F.chase && !F.back && F.t > 0.1) return { k: 'attack', label: 'Chase!' }; if (F.who === me && !F.back && F.t > 0.2 && !F.in) return { k: 'dodge', label: 'Recover' }; return null; }
    return !this.on && this.follow > 0 && this.can() ? { k: 'fly', label: 'Follow!' } : null;
  }

  // ---------- up and down
  takeoff(f) {
    const g = this.g, o = f.foe, hit = /^(Hurt|Stagger)/.test(f.n.current), burst = hit && !(g.time - this.escaped < 6);      // taking off breaks out of a beating, once every 6 seconds
    if (this.can() && !f.dead && (T_BUSY.test(f.n.current) && !burst || f.down || f.away)) f.want = { k: 'fly', t: 1.2 }; if (!this.can() || f.dead || T_BUSY.test(f.n.current) && !burst || f.down || f.away || f.frozen > 0 || f.bound > 0 || f.n.transforming) return; const carry = o.n.current === 'Launch' && o.n.time < 0.75;
    g.fx.dust(f.pos.clone().setY(0.05), 2.4); g.fx.ring(f.pos.clone().setY(0.06), f.colors[0], { size: 3.4, life: 0.5, width: 0.07 }); g.fx.ring(f.pos.clone().setY(0.1), '#ffffff', { size: 2, life: 0.35 }); g.wreck?.crater(f.pos, 1.1); g.sound?.play('burst', { level: 60 }); g.sound?.play('dash'); g.shake(1);
    this.on = true; this.follow = 0; this.up = { t: 0, from: 0 }; this.air(true); for (const w of [f, o]) { this.settle(w); w.lift = 0; } if (burst) { this.escaped = g.time; f.safe = Math.max(f.safe, 0.5); f.freeze = f.dazed = 0; } if (!CAST.test(f.n.current) && (f.free || burst)) { f.n.rest = 'Idle'; f.n.play('Idle'); } f.want = null;
    if (carry) { this.juggle(o, 1.35); f.gain(0.05); } else o.grounded = 0.38; this.raiseRocks(); g.emit('takeoff', f);
  }
  land() { const g = this.g; if (this.up) return; if (this.flat > 0 || g.lock || g.hero.n.transforming || g.rival.n.transforming || g.hero.float > 0 || g.rival.float > 0) { g.hero.want = { k: 'fly', t: 1.2 }; return; } const d = this.at.length(); this.glide = { t: 0, dur: 0.55 + Math.min(0.75, d / 500), from: this.at.clone(), dir: this.at.clone().negate().normalize(), lifts: [g.hero.lift, g.rival.lift] }; for (const f of [g.hero, g.rival]) { f.want = null; f.n.rest = 'Idle'; f.n.play('Fly'); } g.sound?.play('dash'); this.wind.copy(this.glide.dir); }
  touch() { const g = this.g; this.glide = null; this.on = false; this.at.set(0, 0, 0); this.moor(); this.air(false); for (const f of [g.hero, g.rival]) { this.settle(f); f.lift = 0; f.pos.y = 0; f.n.rest = 'Idle'; f.n.play('Idle'); g.fx.dust(f.pos.clone().setY(0.05), 1.7); g.wreck?.crater(f.pos, 1); } g.sound?.play('thud'); g.shake(1.2); g.emit('touchdown', g.hero); this.dropRocks(); }

  // straight back to the ring, for a scene that needs level ground
  grounding() { if (!this.on) return; if (this.free) return this.free.grounding(); const { hero: h, rival: r } = this.g, at = [h, r].map(f => f.pos.clone()), clips = [h, r].map(f => f.n.current); this.end(); this.at.set(0, 0, 0); this.moor(); [h, r].forEach((f, i) => { f.pos.set(at[i].x, 0, at[i].z).clampLength(0, 5); f.n.object.rotation.x = f.n.object.rotation.z = 0; if (f.dead && clips[i] !== 'KnockOut') f.n.play('KnockOut'); }); }

  // great rocks torn out of the ground by the power of the start, so there is always something to go through
  raiseRocks() {
    const E = this.place, n = E.rocks ?? 5, T = E.tones || ['#b5502f', '#8f9684', '#8fae4e'], turn = R() * 6.28, r = rng(Math.floor(R() * 1e9));
    for (let i = 0; i < n; i++) {
      const w = turn + i / n * 6.283 + (R() - 0.5) * 0.5, d = (E.near || 48) + R() * 34, s = 8 + R() * 6, p = V(Math.sin(w) * d, E.high + (R() - 0.35) * 9, Math.cos(w) * d); if (E.inside(p) || E.floor(p.x, p.z) > p.y - s - 3) continue;
      const k = new Kit(), rough = (g, q) => { const P = g.attributes.position, at = V(); for (let j = 0; j < P.count; j++) { at.fromBufferAttribute(P, j); const h = 1 + q * (Math.sin(at.x * 3.1 + i) * Math.sin(at.y * 2.7 + 1.3) + Math.sin(at.z * 3.7 + i * 2)) * 0.5; P.setXYZ(j, at.x * h, at.y * h, at.z * h); } return g; };
      k.add(rough(new THREE.IcosahedronGeometry(1, 2), 0.24), T[0], new THREE.Matrix4().makeScale(1, 0.72, 1), { top: T[1] }); k.add(rough(new THREE.ConeGeometry(0.78, 1.5, 9, 4).rotateX(Math.PI), 0.16), T[0], new THREE.Matrix4().makeTranslation(0, -0.72, 0)); k.add(rough(new THREE.CylinderGeometry(0.80, 0.94, 0.16, 11), 0.05), T[2], new THREE.Matrix4().makeTranslation(0, 0.62, 0)); for (let j = 0; j < 4; j++) { const q = r() * 6.28; k.add(new THREE.DodecahedronGeometry(0.16 + 0.12 * r(), 0), T[0], new THREE.Matrix4().makeTranslation(Math.cos(q) * 1.25, -0.6 + r() * 0.9, Math.sin(q) * 1.25)); }
      const o = new THREE.Mesh(k.geometry(), this.rock); o.scale.setScalar(s); o.rotation.y = R() * 6; const low = E.floor(p.x, p.z) - s; o.position.set(p.x, low, p.z); this.group.add(o); this.isles.push({ o, p, r: s * 0.95, low, t: -R() * 0.35 - 0.1, bob: R() * 6 });
      this.puff(a.set(p.x, low + s, p.z), 6, s * 0.5, 9, T[1]);
    }
  }
  dropRocks() { for (const i of this.isles) this.shatter(i, null, 0.5); }
  shatter(i, dir, k = 1) { const n = this.isles.indexOf(i); if (n < 0) return; this.isles.splice(n, 1); this.group.remove(i.o); i.o.geometry.dispose(); const T = this.place.tones || ['#b5502f', '#d8cfc4', '#8fae4e']; const real = gfx.level > 0, s = i.r / 0.95; if (real) this.crack.go(a.copy(i.o.position).setY(i.o.position.y - s * 1.0), { shape: 'rock', scale: [s * 2.1, s * 1.75, s * 2.1], tones: [T[0], T[2]], dir, speed: 9 * (0.6 + 0.4 * k), up: 5, life: 3, floor: null, from: dir ? dir.clone().multiplyScalar(-s).setY(s) : null, yaw: i.o.rotation.y, spin: 3 }); this.pieces.burst(i.o.position.clone(), T, { n: Math.round((real ? 24 : 46) * k), size: i.r * 0.17, speed: 13, up: 9, dir, life: 2.4 }); this.puff(i.o.position, Math.round(14 * k), i.r * 0.42, 15, T[1]); }
  puff(p, n, size, speed, tone = '#ffffff') { const C = new THREE.Color(tone).lerp(new THREE.Color('#ffffff'), 0.45); for (let j = 0; j < n; j++) { const i = this.pn++ % 72, q = this.pp[i]; q.p.copy(p); q.v.set(R() - 0.5, R() - 0.4, R() - 0.5).normalize().multiplyScalar(speed * (0.4 + R())); q.t = 0; q.life = 0.8 + R() * 0.7; q.s = size * (0.5 + R() * 0.7); this.puffs.setColorAt(i, C); } this.puffs.instanceColor.needsUpdate = true; this.puffs.count = 72; }

  // ---------- being knocked away
  // what lies in the way: the nearest mountain, tower or floating rock roughly in the direction of the blow
  route(from, dir) {
    const E = this.place, reach = E.reach, yaw = Math.atan2(dir.x, dir.z), p = V(), d = V(); let best = null, low = 1e9; const rock = q => this.isles.find(i => a.copy(q).sub(i.o.position).length() < i.r);
    const test = (d, off, far, cost) => { let d1 = 0, hit = null; for (let s = 9; s < far; s += d1 ? 2.5 : 4) { p.copy(from).addScaledVector(d, s); const w = rock(p) || E.inside(p); if (w && !d1) { if (s < 13) return; d1 = s; hit = w; } if (d1) { if (s - d1 > 240) return; if (!w) { if (s - d1 < 5) { d1 = 0; continue; } for (const k of [12, 26]) if (E.inside(a.copy(p).addScaledVector(d, k)) || rock(p.clone().addScaledVector(d, k))) return; const score = Math.abs(off) * 230 + d1 + cost; if (score < low) { low = score; best = { dir: d.clone(), d1: d1 - 2, d2: s, what: hit }; } return; } } if (d1 === 0 && Math.abs(off) * 230 + s + cost > low) return; } };
    for (let i = 0; i < 17; i++) { const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.155; for (const tilt of Math.abs(off) < 0.7 ? [0, -0.13, 0.12] : [0]) { d.set(Math.sin(yaw + off) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw + off) * Math.cos(tilt)); test(d, off, reach, 0); } }
    for (const i of this.isles) { d.copy(i.o.position).sub(from).normalize(); const off = Math.atan2(d.x, d.z) - yaw; test(d, Math.atan2(Math.sin(off), Math.cos(off)), 130, 150); } return best || { dir: dir.clone(), d1: 0, d2: 0, what: null };
  }
  // returns true when the fall has become a flight
  fling(by, f, S) {
    const g = this.g; if (this.free && this.on) return this.free.fling(by, f, S); if (!this.on) { if (S.react === 'Launch' && !this.free && !by.side && this.can()) this.follow = 0.75; return false; } if (this.glide || f.dead || f.grounded || g.state !== 'fight') return this.glide ? false : (this.juggle(f, 0.4), true); if (this.flight) return true; if ((by.chained || 0) >= CHAIN) { by.chained = 0; this.juggle(f, 0.32); return true; }
    const dir = a.copy(f.pos).sub(by.pos).setY(0).lengthSq() > 0.01 ? a.normalize().clone() : V(0, 0, by.side ? -1 : 1), start = f.pos.clone().add(this.at), W = this.route(start, dir), hard = big(by) > 1.5 ? 1.2 : 1, D = g.difficulty;
    this.flight = { who: f, by, start, ...W, s: 0, t: 0, end: (W.d2 || 55) + 34, v: Math.max(105, W.d1 / 0.8) * hard, chase: null, back: null, over: 0, ring: 0, in: false, out: false, aiChase: by.side ? (R() < [0.35, 0.62, 0.85][D] ? 0.28 + R() * 0.35 : 99) : 99, aiSave: f.side ? (R() < [0.08, 0.2, 0.34][D] ? 0.3 + R() * 0.3 : 99) : 99 };
    f.want = by.want = null; f.casting = null; f.float = 0; f.bound = 0; this.tumble(f); g.shake(1.3); g.slowmo(0.12); const at = f.chest(V()); g.fx.ring(at.clone(), '#ffffff', { size: 3.2, life: 0.4, flat: false, dir: at.clone().add(W.dir) }); g.fx.ring(at.clone(), by.colors[0], { size: 5, life: 0.55, flat: false, dir: at.clone().add(W.dir) }); g.fx.flash(at, '#fff6d0', 1.5, 0.2); g.sound?.play('beam'); g.sound?.play('bigswing'); this.wind.copy(W.dir); g.emit('flung', f, W.what ? 'rock' : 'sky'); return true;
  }
  tumble(f) { const n = f.n; f.n.rest = 'Idle'; n.play('Launch'); f.wasDown = true; f.landing = 0; }
  juggle(f, t) { this.tumble(f); f.float = t; }
  upright(f) { const n = f.n; f.float = 0; f.spin = 0; f.wasDown = false; f.landing = 0; n.object.rotation.x = n.object.rotation.z = 0; n.rest = 'Idle'; n.play('Idle'); f.face(1); f.last = null; }
  chase() { const F = this.flight, g = this.g; if (!F || F.chase || F.back || F.t < 0.08) return; const f = F.by; if (f.dead || CAST.test(f.n.current) && !f.free) return; F.chase = { v: 60 }; f.want = null; f.n.rest = 'Idle'; f.n.play('Fly'); f.safe = Math.max(f.safe, 0.4); const at = f.chest(V()); g.fx.ring(at, f.colors[0], { size: 2.6, life: 0.4, flat: false, dir: at.clone().add(F.dir) }); g.fx.flash(at, f.colors[1], 0.9); g.sound?.play('dash'); g.sound?.play('vanish'); g.shake(0.8); g.emit('chase', f); }
  // catching yourself before the crash
  recover() { const F = this.flight, g = this.g; if (!F || F.back || F.in || F.t < 0.18) return; const f = F.who; g.sound?.play('appear'); g.fx.ring(f.chest(V()), '#ffffff', { size: 3, life: 0.4, flat: false, dir: f.chest(V()).add(F.dir) }); this.puff(a.copy(f.pos).add(this.at), 6, 0.7, 6); f.safe = 0.5; F.by.chained = 0; if (F.chase) { F.by.n.play('Idle'); } this.comeBack(F); g.emit('recovered', f); }
  comeBack(F) { if (this.free) return this.free.release(F); const f = F.who, o = F.by; if (F.mid) f.pos.copy(F.mid); this.upright(f); f.n.play('Fly'); F.chase = null; F.back = { t: 0, from: f.pos.clone(), to: null }; F.back.dur = clamp(f.pos.distanceTo(o.pos) / 260, 0.35, 0.9); }
  // the chaser is there: the other one hangs in the air for a moment, open to the next blow
  caught(F) {
    const g = this.g, f = F.who, o = F.by; this.flight = null; this.snap = !!o.side; if (F.mid) f.pos.copy(F.mid); o.chained = (o.chained || 0) + 1; o.pos.copy(f.pos).addScaledVector(a.copy(F.dir).setY(0).normalize(), -1.35 * (big(o) + big(f)) / 2); o.pos.y = f.pos.y; this.shift(V().copy(f.pos).lerp(o.pos, 0.5)); f.lift = f.pos.y; o.lift = o.pos.y; o.comboT = 2.2; o.gain(0.06); this.juggle(f, 1.15); f.face(1); o.n.rest = 'Idle'; o.n.play('Idle'); o.n.object.rotation.x = o.n.object.rotation.z = 0; o.face(1); f.last = o.last = null; o.rest = 0; g.slowmo(0.22); const at = o.chest(V()); g.fx.ring(at, o.colors[0], { size: 2.4, life: 0.35, flat: false, dir: at.clone().add(F.dir) }); g.sound?.play('appear'); g.shake(0.7); g.emit('caught', o);
    if (o.side) Object.assign(g.ai, { plan: 'combo', hits: 2 + g.difficulty, start: true, t: 1.1 }); else o.want = { k: 'attack', t: 0.3 };
  }

  // the wall of a mountain, from outside in and from inside out
  hole(p, out, k) {
    const E = this.place, T = E.tones, n = E.normal?.(p, out) || out, g = this.craters.add(p.clone().addScaledVector(n, 0.5), 2.6 * k, T[0]); g.quaternion.setFromUnitVectors(UP, n);
    const m = new THREE.Mesh(new THREE.CircleGeometry(HOLE * 0.92, 22), new THREE.MeshBasicMaterial({ color: '#120b16', fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.position.copy(p).addScaledVector(n, 0.9); m.quaternion.setFromUnitVectors(Z, n); this.group.add(m); this.scars.push(m);
  }
  tunnel(p, q) {
    const L = p.distanceTo(q), g = new THREE.CylinderGeometry(HOLE, HOLE, L, 15, Math.max(3, Math.round(L / 5)), true).toNonIndexed(), P = g.attributes.position, col = [], T = new THREE.Color(this.place.tones[0]); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = 1 + 0.17 * Math.sin(x * 2.3 + y * 0.9) * Math.sin(z * 2.1 - y * 0.7); P.setXYZ(i, x * w, y, z * w); } for (let i = 0; i < P.count; i += 3) { const y = Math.abs(P.getY(i)) / (L / 2), k = 0.20 + 0.75 * Math.max(0, y - 0.35) ** 2 + 0.10 * R(); for (let j = 0; j < 3; j++) col.push(T.r * k, T.g * k, T.b * k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, this.wall); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(UP, a.copy(q).sub(p).normalize()); m.frustumCulled = false; this.group.add(m); this.scars.push(m);
  }
  crash(F, first) {
    const g = this.g, f = F.who, E = this.place, T = E.tones, p = F.start.clone().addScaledVector(F.dir, first ? F.d1 : F.d2), isle = F.isle ??= this.isles.includes(F.what); g.shake(first ? 2.6 : 2); g.sound?.play('crash'); g.sound?.play('heavy'); g.sound?.play(first ? 'ko' : 'burst', { level: 80 });
    if (isle) { if (first) this.shatter(F.what, F.dir.clone()); } else { const out = F.dir.clone().multiplyScalar(first ? -1 : 1), broken = first ? E.broke?.(F.what, F.dir) : F.gone; if (first) F.gone = broken; if (!broken) { E.dent?.(p.clone()); this.hole(p, out, first ? 1 : 1.15); if (first) this.tunnel(p.clone().addScaledVector(F.dir, -2), F.start.clone().addScaledVector(F.dir, F.d2 + 2)); } this.pieces.burst(p, T, { n: first ? 52 : 64, size: 0.75, speed: 19, up: 11, dir: out.clone(), life: 2.3 }); this.puff(p, first ? 16 : 20, 2.3, 22, T[1]); }
    if (!first) return; f.dirt = Math.min(1, f.dirt + 0.35); g.slowmo(0.1); g.emit('pierced', f, isle ? 'rock' : F.what?.kind || 'solid'); const dmg = Math.min(f.hp - 1, 70 / Math.max(0.6, f.stats.tough) * (F.by.side ? g.might * 0.8 : 1)); if (dmg > 0 && !(g.practice && f.side)) { f.hp -= dmg; f.chip = 0.6; g.emit('damage', f, dmg); }
  }

  // ---------- a fighter who is thrown, chasing, hanging or falling. Returns true when nothing else may move it
  hold(f, dt) {
    if (!this.on) return false; if (this.free) { const q = this.free.hold(f, dt); if (q !== undefined) return q; } const n = f.n, F = this.flight, G = this.glide, g = this.g; const mine = F && (f === F.who || f === F.by && F.chase), hang = !mine && f.float > 0 && n.current === 'Launch'; if (f.float > 0 && !hang) { f.float = 0; f.spin = 0; f.wasDown = false; }
    if (!(mine || hang || G || f.grounded || f.dead || f.down)) return false; for (const k of ['freeze', 'safe', 'cool', 'rest', 'dazed']) f[k] = Math.max(0, f[k] - dt); if (!(F && f === F.by) && (f.comboT -= dt) <= 0) f.combo = 0; if ((f.chip -= dt) <= 0) f.shown += (f.hp - f.shown) * ease(6, dt); f.charging = false; f.want = f.want && !mine ? f.want : null; if (f.away) { f.away = 0; n.show(true); } n.travel = false; const o = n.object;
    if (f.dead) { if (g.state !== 'over' && !g.team?.mate(f.side)) g.knockout(f); f.dropV = Math.min(70, (f.dropV || 4) + dt * 34); const low = this.place.floor(this.at.x + f.pos.x, this.at.z + f.pos.z) - this.at.y; if (n.current !== 'Launch' && !f.fell) this.tumble(f); if (!f.fell) { f.pos.y -= f.dropV * dt; f.pos.addScaledVector(f.dropD ||= a.copy(f.pos).sub(f.foe.pos).setY(0).normalize().clone(), dt * 9); o.rotation.x -= dt * 7; if (f.pos.y <= low) { f.fell = true; f.pos.y = low; const p = f.pos.clone().add(this.at); this.craters.add(p, 3.2, this.place.tones[0]); this.place.fell?.(p.clone()); this.puff(p, 14, 2, 12, this.place.tones[1]); this.pieces.burst(p, this.place.tones, { n: 24, size: 0.6, speed: 9, up: 11 }); g.sound?.play('crash'); o.rotation.x = 0; n.play('KnockOut'); } } n.speed = n.current === 'Launch' && n.time > 0.42 ? 1e-4 : 1; n.update(dt); f.lift = f.pos.y; return true; }
    if (f.grounded) { if (n.current === 'GetUp') n.rest = 'Idle'; f.grounded -= dt; if (typeof f.grounded !== 'number' || f.grounded <= 0) { if (f.down) f.grounded = 0.01; else { f.grounded = false; f.climb = 1; if (n.current !== 'Fly') { n.rest = 'Idle'; n.play('Fly'); } g.fx.lift = null; g.fx.ring(f.pos.clone(), '#ffffff', { size: 2.4, life: 0.4 }); this.air(true); g.sound?.play('dash'); } } f.pos.y = f.lift = -this.at.y; n.speed = 1; n.update(dt); f.pos.y = f.lift; return true; }
    if (G) { turnTo(o, Math.atan2(G.dir.x, G.dir.z) || o.rotation.y, ease(12, dt)); o.rotation.x = 0.75 * Math.sin(Math.min(1, G.t / G.dur) * 3.14); n.speed = 1.2; n.update(dt); f.pos.y = f.lift; return true; }
    if (hang) { f.float -= dt; n.speed = f.freeze ? 0.04 : n.time > 0.40 ? 1e-4 : 1.6; o.rotation.x = 0.25 * Math.sin(f.float * 5); n.update(dt); f.pos.y = f.lift; if (f.float <= 0) { this.upright(f); if (f.foe.chained) f.foe.chained = 0; f.safe = Math.max(f.safe, 0.22); g.fx.ring(f.chest(V()), '#ffffff', { size: 1.4, life: 0.3 }); } return true; }
    if (mine) { const v = f === F.who && !F.back; n.speed = v ? (n.time > 0.40 ? 1e-4 : 2) : 1.6; if (v) { o.rotation.y = Math.atan2(-F.dir.x, -F.dir.z); o.rotation.x = F.s < F.end - 6 ? o.rotation.x - dt * 15 : o.rotation.x * (1 - ease(7, dt)); } else { a.copy(F.back ? F.by.pos : F.who.pos).sub(f.pos); turnTo(o, Math.atan2(a.x, a.z), ease(18, dt)); o.rotation.x = -Math.asin(clamp(a.y / (a.length() || 1), -1, 1)) + 0.12; } n.update(dt); f.pos.y = f.lift; return true; }
    this.juggle(f, 0.45); n.update(dt); f.pos.y = f.lift; return true;      // any other fall in the air
  }

  // ---------- every frame, after both fighters
  step(dt) {
    const g = this.g; if (g.feast) this.grounding(); this.follow = Math.max(0, this.follow - dt); if (!this.scene) return; this.draw(dt); if (this.free) return void this.free.step(dt); if (!this.on) return; const { hero: h, rival: r } = g, E = this.place, F = this.flight;
    if (this.glide) { const G = this.glide; G.t += dt; const u = smooth(G.t / G.dur); this.at.copy(G.from).multiplyScalar(1 - u); h.lift = G.lifts[0] * (1 - u); r.lift = G.lifts[1] * (1 - u); h.pos.y = h.lift; r.pos.y = r.lift; this.moor(); this.rush = 1; if (G.t >= G.dur) this.touch(); return; }
    if (F && (h.dead || r.dead)) { if (F.by.n.current === 'Fly') { F.by.n.rest = 'Idle'; F.by.n.play('Idle'); } this.flight = null; return; }
    if (F) { this.fly(F, dt); this.moor(); return; }
    if (g.state === 'over' || h.dead || r.dead) return;
    // the climb
    if (this.up) { const U = this.up; U.t += dt; const u = smooth(U.t / 1.05), was = this.at.y; this.at.y = Math.max(was, E.high * u); this.wind.set(0, 1, 0.001).normalize(); this.rush = u < 0.85 ? 1 : 0; if (U.t >= 1.05) this.up = null; }
    const casting = [h, r].some(f => CAST.test(f.n.current) || f.n.transforming || f.frozen > 0 || f.bound > 0) || g.lock || g.realm; this.flat = casting ? 1.1 : Math.max(0, this.flat - dt); const flat = this.flat > 0;
    // heights: the player climbs and dives, the rival keeps up, and a blow always finds its height
    for (const f of [h, r]) {
      if (f.grounded) continue; const o = f.foe, far = Math.hypot(f.pos.x - o.pos.x, f.pos.z - o.pos.z); let v = 0; if (f.climb) { f.lift += (o.lift - f.lift) * ease(5, dt); if (Math.abs(o.lift - f.lift) < 0.5) { f.climb = 0; if (f.n.current === 'Fly') f.n.play('Idle'); } f.pos.y = f.lift; continue; }
      if (f.float > 0) continue; if (flat) f.lift *= 1 - ease(11, dt); else if (f.attacking && far < 5) { const k = o.lift - f.lift; v = clamp(k / Math.max(dt, 1e-3), -17, 17); }
      else if (!f.side) v = this.input.rise * 8.5 * Math.min(1.4, f.stats.speed); else { if ((f.hoverT -= dt) < 0) { f.hoverT = 1 + R() * 1.6; f.hover = far > 3.4 ? (R() - 0.5) * 6 : 0; } if (far < 2.6 || g.ai.plan === 'combo' || g.ai.plan === 'close') f.hover = 0; v = clamp((o.lift + f.hover - f.lift) * 3, -[5, 6.5, 8][g.difficulty], [5, 6.5, 8][g.difficulty]); }
      if (f.burst > 0 && !flat) { f.burst -= dt; v = f.burstWay * 19; } if (!f.freeze) f.lift += v * dt; if (Math.abs(f.lift - o.lift) > GAP && !o.grounded) { const past = Math.abs(f.lift - o.lift) - GAP; f.lift -= Math.sign(f.lift - o.lift) * past; if (!f.side) this.at.y += Math.sign(v) * past; }
      f.pos.y = f.lift;
    }
    // the origin stays between the two, and the fight stays over the land and out of the rock
    if (!r.grounded && !r.climb && !h.climb && !h.grounded) { const m = c.copy(h.pos).lerp(r.pos, 0.5), side = Math.hypot(m.x, m.z), k = !flat && side > 2.5 ? ease(3, dt) : 0; this.shift(V(m.x * k, flat ? 0 : m.y, m.z * k)); }
    if (!this.up) { let low = -1e9; for (const [x, z] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) low = Math.max(low, E.floor(this.at.x + x, this.at.z + z)); const need = low + 4.5; if (this.at.y < need) this.at.y += Math.min(need - this.at.y, dt * 45); if (this.at.y > E.top) this.at.y = E.top; if (E.inside(a.copy(this.at).setY(this.at.y - 1))) this.at.y += dt * 40; const d = Math.hypot(this.at.x, this.at.z); if (d > E.room) { const k = 1 - Math.min(d - E.room, dt * 14) / d; this.at.x *= k; this.at.z *= k; }
      if (this.input.rise < -0.5 && this.at.y < need + 1 && d < 60) { this.low = (this.low || 0) + dt; if (this.low > 0.35) { this.low = 0; this.land(); } } else this.low = 0; }
    for (const f of [h, r]) this.lean(f, dt); this.moor();
  }
  // bodies lean into the way they move, and never hang quite still
  lean(f, dt) { const o = f.n.object; if (f.float > 0 || f.grounded) return; f.last ||= f.pos.clone(); a.copy(f.pos).sub(f.last).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 16); f.last.copy(f.pos); const y = o.rotation.y, fwd = a.x * Math.sin(y) + a.z * Math.cos(y), side = a.x * Math.cos(y) - a.z * Math.sin(y), calm = f.n.moves[f.n.current].loop, fly = f.n.current === 'Fly'; f.tilt += ((calm ? fly ? -clamp(a.y * 0.05, -0.7, 0.7) : clamp(fwd * 0.05, -0.35, 0.45) : 0) - f.tilt) * ease(8, dt); f.bank += ((calm ? -clamp(side * 0.055, -0.5, 0.5) : 0) - f.bank) * ease(8, dt); o.rotation.x = f.tilt; o.rotation.z = f.bank; f.base ??= f.n.model.position.y; f.n.model.position.y = f.base + 0.07 * Math.sin(this.g.time * 2.3 + f.side * 2); }

  fly(F, dt) {
    const f = F.who, o = F.by, g = this.g; F.t += dt; this.rush = 1; const place = (w, p) => { w.pos.copy(p).sub(this.at); w.lift = w.pos.y; w.pos.y += 1; w.pos.sub(a.set(0, 1, 0).applyQuaternion(w.n.object.quaternion)); };      // it tumbles round its middle, not its feet
    if (F.back) { const B = F.back; B.t += dt; const u = smooth(B.t / B.dur); b.copy(B.from).sub(o.pos).setY(0).normalize(); a.copy(o.pos).addScaledVector(b, 3); f.pos.lerpVectors(B.from, a, u); f.lift = f.pos.y; if (B.t >= B.dur) { this.flight = null; this.upright(f); o.face(1); o.chained = 0; if (o.n.current === 'Fly') { o.n.rest = 'Idle'; o.n.play('Idle'); } o.last = null; } return; }
    if (F.t > 0.05) { const left = F.end - F.s, inside = F.d1 && F.s >= F.d1 && F.s < F.d2, v = inside ? Math.max(F.v * 0.75, (F.d2 - F.d1) / 0.7) : F.d1 && F.s < F.d1 ? F.v : Math.min(F.v, 5 + left * 4.5); F.s = Math.min(F.end, F.s + v * dt); }
    if (F.d1 && !F.in && F.s >= F.d1) { F.in = true; this.crash(F, true); } if (F.d1 && !F.out && F.s >= F.d2) { F.out = true; this.crash(F, false); }
    const spot = c.copy(F.start).addScaledVector(F.dir, F.s); { const low = this.place.floor(spot.x, spot.z) + 4; if (!(F.in && !F.out) && !(F.d1 && !F.in) && spot.y < low) { spot.y = low; } } (F.mid ||= V()).copy(spot).sub(this.at); place(f, spot);
    if ((F.ring -= dt) < 0 && F.end - F.s > 12 && !(F.in && !F.out)) { F.ring = 0.07; const at = f.chest(V()); g.fx.ring(at, '#ffffff', { size: 1.9, life: 0.45, width: 0.05, flat: false, dir: at.clone().add(F.dir) }); }
    if (F.t > F.aiSave && !F.in) return this.recover(); if (F.t > F.aiChase) { F.aiChase = 99; this.chase(); }
    if (F.chase) { const C = F.chase; C.v = Math.min(C.v + dt * 900, F.v * 1.9 + 60); a.copy(f.pos).addScaledVector(F.dir, -1.3).sub(o.pos); const gap = a.length(), hidden = F.in && !F.out, stay = hidden ? 7 : 0, go = Math.min(C.v * dt, Math.max(0, gap - stay)); if (gap > 1e-3) o.pos.addScaledVector(a.divideScalar(gap), go); o.lift = o.pos.y; o.safe = Math.max(o.safe, 0.1); if (!hidden && gap - go < 0.8 && (!F.d1 || F.out || F.s < F.d1 - 40 && F.t > 0.5)) return this.caught(F); return; }
    if (F.end - F.s < 1.5 && (F.over += dt) > 0.85) this.comeBack(F);
  }
  // true while the camera is inside a mountain, where it must not be pushed out
  get deep() { const F = this.flight; return !!F && !!F.d1 && !F.gone; }

  // ---------- the camera. A: the player's ninja, line: from it to the rival. Returns false when the usual camera should do it
  view(camAt, look, line, dt, tall, calm) {
    if (this.free) { const q = this.free.view(camAt, look, line, dt, tall, calm); if (q !== undefined) return q; }
    if (!this.on) { this.wide += (0 - this.wide) * ease(6, dt); return false; } const g = this.g, h = g.hero, r = g.rival, F = this.flight, k = Math.max(big(h), 1), side = b.set(-line.z, 0, line.x); let wide = 9, snap = 4.8;
    if (g.state === 'over') { const W = g.winner, y = W.n.object.rotation.y + 0.45 + (calm ? 0 : 0.3 * Math.sin(g.time * 0.4)); a.set(W.pos.x + Math.sin(y) * 4.2 * big(W), W.pos.y + 0.7, W.pos.z + Math.cos(y) * 4.2 * big(W)); if (!g.posed) { a.copy(W.pos).add(V(0, 3.4, 0)).addScaledVector(line, W === h ? -4.5 : 4.5); c.copy(W.foe.pos).clampLength(0, 60); } else c.copy(W.pos).setY(W.pos.y + 1.15); camAt.lerp(a, ease(3, dt)); look.lerp(c, ease(5, dt)); this.wide += (0 - this.wide) * ease(4, dt); return this.clear1(camAt, W, 1); }
    if (F && !F.back) {
      // right behind whoever is flying, so the mountain comes at the player
      const me = F.who === h && F.mid || h.pos, dir = F.dir, s = V(-dir.z, 0, dir.x).normalize(), rel = this.rel ||= V(), lk = this.rlk ||= V(); if (this.relOf !== F) { this.relOf = F; rel.copy(camAt).sub(me); lk.copy(look).sub(me); this.cut = F.who === h; } const moving = !!F.chase || F.who === h;
      const far = (moving ? F.who === h ? 5 : 5.2 : 4.4) * k; a.copy(dir).multiplyScalar(-far).addScaledVector(s, moving ? 1.1 : 1.7).add(V(0, moving ? 1.9 : 1.7, 0)); rel.lerp(a, this.cut ? 1 : ease(moving ? 9 : 6, dt)); c.copy(dir).multiplyScalar(moving ? 9 : 16).add(V(0, 1.1, 0)); lk.lerp(c, this.cut ? 1 : ease(9, dt)); this.cut = false; camAt.copy(me).add(rel); look.copy(me).add(lk); wide = moving ? 30 : 16; this.wide += ((calm ? 6 : wide) - this.wide) * ease(6, dt); return true;
    }
    this.relOf = null; const cut = this.snap && !F; this.snap = false;
    // caught by the rival: a clean cut to behind the hero. Otherwise the camera rises and falls along with the hero
    if (cut) { line.copy(r.pos).sub(h.pos).setY(0).normalize(); side.set(-line.z, 0, line.x); } const top = this.at.y + h.lift, rise = top - (this.tall ?? top); this.tall = top; if (Math.abs(rise) < 4 && !this.up) { camAt.y += rise * 0.75; look.y += rise * 0.75; }
    const low = r.grounded || r.climb, dy = low ? 0 : r.lift - h.lift, gap = Math.min(16, Math.hypot(r.pos.x - h.pos.x, r.pos.z - h.pos.z)), near = Math.max(0, 1 - Math.max(0, gap - 1) / 2.5); if (this.glide || this.up || F) { wide = 18; snap = 6; }
    a.copy(h.pos).addScaledVector(line, -((tall ? 4.6 : 3.9) + gap * 0.26 + Math.abs(dy) * 0.3) * k * (1 - 0.14 * near)).addScaledVector(side, (tall ? 1.4 : 2.1) + near * 1.4); a.y = h.lift + 1.75 * k + gap * 0.05 - dy * 0.22 + (this.up ? -2.4 * Math.sin(Math.min(1, this.up.t) * 3.14) : 0); camAt.lerp(a, cut ? 1 : ease(snap, dt)); c.copy(h.pos).lerp(r.pos, low ? 0 : gap > 5 ? 0.35 : 0.5); c.y = h.lift + 1.05 * k + dy * 0.45; look.lerp(c, cut ? 1 : ease(7, dt)); this.wide += ((calm ? 3 : wide) - this.wide) * ease(3.5, dt); return this.clear1(camAt, h, k);
  }
  // the camera comes closer instead of going into the rock
  clear1(camAt, f, k) { const E = this.place; for (let i = 0; i < 6 && E.inside(a.copy(camAt).add(this.at)); i++) camAt.lerp(c.copy(f.pos).setY(f.pos.y + 1.6 * k), 0.24); return true; }

  // ---------- rocks, dust, tails and lines of wind
  draw(dt) {
    const lens = this.riders[0]; this.pieces.eye = this.on && lens ? this.lens.copy(lens).add(this.at) : null; this.pieces.step(dt); this.crack.step(dt); this.craters.step(dt); const g = this.g, t = g.time; for (const i of this.isles) { i.t += dt; const u = smooth(i.t / 1.3); i.o.position.y = i.low + (i.p.y - i.low) * u + 0.5 * Math.sin(t * 0.7 + i.bob) * u; i.o.rotation.y += dt * 0.03; const cam = this.riders[0]; i.o.visible = !cam || a.copy(i.o.position).sub(this.at).distanceTo(cam) > i.r + 2; }
    if (this.puffs.count) { let any = false; this.pp.forEach((p, i) => { p.t += dt; const u = p.t / p.life; if (u < 1) { any = true; p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(Math.exp(-dt * 2.6)); } this.puffs.setMatrixAt(i, M.compose(p.p, Q.identity(), S.setScalar(u < 1 ? p.s * (0.3 + 0.9 * Math.sqrt(u)) * (1 - u ** 3) * clamp((p.p.distanceTo(this.lens) - 3) / 9, 0, 1) + 1e-4 : 0))); }); this.puffs.instanceMatrix.needsUpdate = true; if (!any) this.puffs.count = 0; }
    const F = this.flight, fast = this.on ? this.rush : 0; this.rush = 0; this.blow = (this.blow || 0) + ((this.on ? fast ? 1 : 0.16 : 0) - (this.blow || 0)) * ease(7, dt); const L = this.lines, cam = this.riders[0]; L.visible = this.blow > 0.02 && !!cam && !g.calm; if (L.visible) { L.material.opacity = 0.62 * this.blow; if (!fast) this.wind.lerp(a.set(0.8, 0, 0.6), ease(2, dt)).normalize(); Q.setFromUnitVectors(Z, this.wind); S.set(1, 1, 1.5 + 15 * this.blow); const sp = 14 + 190 * this.blow; this.lp.forEach((p, i) => { p.z -= sp * dt; if (p.z < -32) { p.z += 64; p.x = (R() - 0.5) * 28; p.y = (R() - 0.5) * 20; if (Math.hypot(p.x, p.y) < 3) p.x += 5 * Math.sign(p.x || 1); } L.setMatrixAt(i, M.compose(a.copy(p).applyQuaternion(Q).add(cam), Q, S)); }); L.instanceMatrix.needsUpdate = true; }
    if (this.free && !F) return this.free.streaks(dt);
    [F && !F.back && F.end - F.s > 5 ? F.who : null, F?.chase ? F.by : null].forEach((f, i) => { const T = this.tails[i], U = T.material.uniforms; U.t.value = t; U.k.value += ((f ? f.side ? 1 : 0.6 : 0) - U.k.value) * ease(f ? 14 : 8, dt); if (f) { T.position.copy(i ? f.pos : F.mid || f.pos).y += 1; T.quaternion.setFromUnitVectors(Z, F.dir); U.c.value.set(f.colors[0]); T.scale.setScalar(big(f)); } T.visible = U.k.value > 0.03 && !!F; });
  }
}
const T_BUSY = /^(Sig|Blast|Art|T_|K_|Hurt|Stagger)/;
const turnTo = (o, yaw, k) => { let d = yaw - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * k; };
