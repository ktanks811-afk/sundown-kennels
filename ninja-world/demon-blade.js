// The inner demon in a weapon. Whoever has a demon and a bound weapon can put the one into the other, on the Weapons page of Origins, and take it back.
//   new Maw(arms)                 what grows on the weapon: fangs along the edge, a second jaw on a hinge, a tongue and an eye. ninja-arms.js calls its step() every frame; only while arms.tie.demon is 1 to 5
//     maw.want                    how far the jaws stand open, 0 to 1;   maw.say(1.2) it talks that long;   maw.snap() they close at once
//   makeBlade(G, g, D)            the fight. demon.js owns it and gives it D: talk, hunger, stage, shake
//     blade.home                  the demon lives in the bound weapon;   blade.held: and that weapon is in the player's hand
//     blade.loose()               it tears itself out of the hand and hunts alone for TIME seconds;   blade.back() calls it home
//   ritual(G)                     the demon moves from the chest into the weapon where the ninja stands
// While it lives there it never takes the body. The hungrier it is, the more often it swings by itself (OWN), also when nobody asked for it, and at full hunger it wants to be let go.
// Not let go within WAIT seconds, it goes by itself. The ninja is bare-handed meanwhile. A blade that comes home with less than FED bites in it bites its ninja.
// Online its look travels in the line of the bond ('katana3fd4', see bond.js). In duels between players it only looks like that: no swings of its own, no hunt.
import * as THREE from 'three';
import { Forge } from './ninja-weapons.js';
import { Sweep } from './ninja-arms.js';
import { SPOT } from './graft.js';
import { teachDemon } from './demon-moves.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2, { clamp } = THREE.MathUtils, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, R = Math.random, BONE = '#f7ecd2', mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const TIME = 7.5, WAIT = 6, FED = 3, OWN = 0.4;

// ---------- the mouth
// how far a weapon reaches towards +z, and how thick it is, at height y
function slice(geo, y, turn) {
  const P = geo.attributes.position, c = Math.cos(turn), s = Math.sin(turn), at = i => [P.getX(i), P.getY(i) * c + P.getZ(i) * s, P.getZ(i) * c - P.getY(i) * s]; let z = -9, x = 0;
  for (let i = 0; i < P.count; i += 3) { const T = [at(i), at(i + 1), at(i + 2)]; for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3]; if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue; const k = (y - a[1]) / (b[1] - a[1]); z = Math.max(z, a[2] + (b[2] - a[2]) * k); x = Math.max(x, Math.abs(a[0] + (b[0] - a[0]) * k)); } }
  return z < -8 ? null : [z, x];
}
function jaws(id, geo, hue, stage) {
  const S = SPOT[id]; if (!S) return null; const k = (S.k || 1) * (0.9 + 0.06 * stage), turn = S.turns ? Math.PI / 4 : 0, a = S.back[0][0], b = S.back.at(-1)[0], N = 14, E = Array.from({ length: N }, (_, i) => { const y = a + (b - a) * i / (N - 1), q = slice(geo, y, turn); return V(q ? q[1] : 0, y, q ? q[0] : 0.02); });
  const edge = y => { const u = clamp((y - a) / (b - a) * (N - 1), 0, N - 1.001), i = Math.floor(u); return E[i].z + (E[i + 1].z - E[i].z) * (u - i); }, L = b - a, gum = mix(hue, '#16060f', 0.80), meat = mix(hue, '#5a0c22', 0.62), step = 0.040 * Math.sqrt(k), n = Math.max(4, Math.round(L / step));
  const fang = (F, y, z, l, way, r) => F.tube([V(0, y, z - way * 0.010), V(0, y + l * 0.10, z + way * l * 0.55), V(0, y + l * 0.42, z + way * l)], u => r * (1 - u * 0.95), BONE, 6);
  // the weapon itself is the upper jaw
  const top = new Forge(); for (let i = 0; i < n; i++) { const y = a + L * (i + 0.5) / n, l = (i % 3 === 0 ? 0.062 : 0.036 + 0.010 * R()) * k * (1 - 0.35 * i / n); fang(top, y, edge(y), l, 1, 0.0115 * k); } top.tube(E.filter((_, i) => i % 2 === 0 || i === N - 1).map(p => V(0, p.y, p.z - 0.004)), u => 0.0105 * k * (1 - 0.6 * u), gum, 6);
  // the lower jaw hangs on a hinge at the hilt
  const y0 = a - 0.012, z0 = edge(a) + 0.012 * k, long = L * 0.74, gap = 0.050 * k, low = new Forge(), J = Array.from({ length: 6 }, (_, i) => { const u = i / 5, y = a + long * u; return V(0, y - y0, edge(y) - z0 + gap * Math.min(1, u * 3.5) + 0.020 * k * Math.sin(u * Math.PI)); }), on = y => { const u = clamp(y / long * 5, 0, 4.999), i = Math.floor(u); return J[i].z + (J[i + 1].z - J[i].z) * (u - i); };
  low.tube(J, u => 0.023 * k * (1 - 0.84 * u) * (0.75 + 0.25 * Math.min(1, u * 6)), (i, j) => j % 3 ? gum : meat, 8); low.tube(J.map(p => V(0, p.y, p.z + 0.018 * k)), u => 0.007 * k * (1 - 0.7 * u), hue, 5, 2); for (let i = 0, m = Math.round(n * 0.72); i < m; i++) { const y = long * (i + 0.9) / (m + 0.4); fang(low, y, on(y), (i % 3 === 1 ? 0.058 : 0.034) * k * (1 - 0.30 * i / m), -1, 0.0105 * k); }
  for (let i = 0; i < 3; i++) { const y = long * (0.22 + 0.24 * i); low.tube([V(0, y, on(y)), V(0, y - 0.010, on(y) + 0.045 * k), V(0, y - 0.045 * k, on(y) + 0.075 * k)], u => 0.012 * k * (1 - 0.94 * u), BONE, 5); }
  const lick = new Forge(); lick.tube([V(0, 0, 0), V(0, long * 0.35, 0.010), V(0, long * 0.7, -0.004), V(0, long * 0.98, 0.022)], u => 0.0135 * k * (1 - 0.8 * u), meat, 6);
  // the muscle over the hinge, and the eye in it, on both sides
  const knot = new Forge(), eyes = new THREE.Group(), w = (E[0].x || 0.012) + 0.006; knot.turn([[-0.050 * k, 0.012 * k], [-0.020 * k, 0.036 * k], [0.020 * k, 0.034 * k], [0.060 * k, 0.010 * k]], (i, j) => (i + j) % 3 ? gum : meat, { n: 9, sx: Math.max(0.6, w / (0.034 * k)), sz: 1.1 });
  for (const s of [1, -1]) { const F = new Forge(), r = 0.021 * k; F.turn([[0, r], [r * 0.45, r * 0.72], [r * 0.62, 0.001]], '#fff6da', { n: 11, lit: 2 }); F.turn([[r * 0.42, r * 0.62], [r * 0.74, 0.001]], hue, { n: 10, lit: 2 }); F.turn([[r * 0.66, r * 0.42], [r * 0.80, 0.001]], '#0a0410', { n: 6, lit: 2, sx: 0.30 }); const e = F.mesh(); e.rotation.z = -s * Math.PI / 2; e.position.set(s * Math.max(w, 0.026 * k) * 0.88, 0, 0); eyes.add(e); }
  const root = new THREE.Group(), jaw = low.mesh(), tongue = lick.mesh(), up = top.mesh(), hinge = knot.mesh(); jaw.name = 'jaw'; tongue.name = 'tongue'; eyes.name = 'eyes'; for (const o of [jaw, tongue]) o.position.set(0, y0, z0); for (const o of [hinge, eyes]) o.position.set(0, y0, z0 - 0.010 * k); root.add(up, jaw, tongue, hinge, eyes); root.name = 'maw'; root.rotation.x = turn; return root;
}
const free = o => { o?.removeFromParent(); o?.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); };
// one mouth, wherever it hangs: g how far open, t the time, look 0 to 1 how wide awake the eye is
function pose(root, g, t, wake = 1) { const J = root.getObjectByName('jaw'), T = root.getObjectByName('tongue'), Y = root.getObjectByName('eyes'); J.rotation.x = 0.05 + 0.92 * g; T.rotation.x = 0.03 + 0.52 * g + 0.05 * Math.sin(t * 9) * g; T.scale.setScalar(Math.max(0.01, smooth(g * 3))); const blink = t % 3.7 < 0.13 ? 0.08 : 1; Y.scale.set(1, (0.45 + 0.65 * wake) * blink, 1); }
export class Maw {
  constructor(arms) { this.A = arms; this.list = []; this.key = ''; this.k = 0; this.g = 0; this.want = 0; this.hungry = 0.3; this.t = R() * 9; this.talk = 0; this.hold = 0; }
  say(t) { this.talk = t; } snap() { this.g = this.want = 0; this.hold = 0; } open(t = 0.3) { this.hold = t; }
  step(dt, M) {
    const A = this.A, tie = A.tie, stage = M && tie?.demon || 0, key = stage && !this.late ? `${A.id}${A.shape || 1}.${stage}${tie.hue}` : ''; this.t += dt;
    if (key !== this.key) { const same = this.key.split('.')[0] === key.split('.')[0]; this.list.forEach(free); this.list = []; this.key = key; if (!same) this.k = 0; if (key) for (const side of [M.right, M.left]) { let geo = null; side?.traverse(o => { geo ||= o.isMesh && o.geometry.attributes.lit ? o.geometry : null; }); const m = geo && jaws(A.id, geo, tie.hue, stage); if (m) { side.add(m); this.list.push(m); } } }
    if (!this.list.length) return; this.k = Math.min(1, this.k + dt * 1.8); this.talk -= dt; this.hold -= dt; const goal = A.quiet ? 0 : this.hold > 0 ? 1 : this.talk > 0 ? 0.25 + 0.55 * Math.abs(Math.sin(this.t * 13)) * Math.abs(Math.sin(this.t * 4.1 + 1)) : Math.max(this.want, 0.06 + 0.42 * this.hungry * (0.75 + 0.25 * Math.sin(this.t * (1.6 + 3 * this.hungry)))); this.g += (goal - this.g) * (1 - Math.exp(-dt * 20));
    const u = this.k, o = u >= 1 ? 1 : Math.max(0.01, 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2); for (const m of this.list) { m.scale.set(o, 0.4 + 0.6 * o, o); pose(m, this.g, this.t, A.quiet ? 0 : 0.35 + 0.65 * this.hungry); }
  }
}

// ---------- the demon moves house
export function ritual(G, { shake = () => {} } = {}) {
  if (!G.demon.put()) return false; const { hero, fx, sound, motion } = G, A = G.armory.arms, C = G.demon.colors, hand = () => hero.bone('RightHand', V()), chest = () => hero.bone('Chest', V()); if (A.id !== G.bond.id) G.armory.use(G.bond.id); A.maw ||= new Maw(A); A.maw.late = true; teachDemon(hero); hero.rest = 'Idle'; hero.play('D_Howl'); sound.play('heartbeat'); sound.play('curse'); fx.later(0.3, () => sound.play('heartbeat'));
  fx.later(0.5, () => { sound.play('gush'); sound.play('roar', { depth: 1, level: 160 }); shake(1); motion.burst(C[0], 0.6); fx.spray(chest(), ['#120c1c', '#05030a', C[0]], { n: 34, speed: 4, size: 0.06, shape: 'chip', gravity: 7, life: 0.8 }); });
  for (let i = 0; i < 9; i++) fx.later(0.55 + i * 0.075, () => { const from = chest(), w = V(Math.cos(i * 2.3), 0.7 + 0.5 * Math.sin(i), Math.sin(i * 2.3)).multiplyScalar(0.8), c = C[i % C.length]; fx.fly(0.5, put => [put(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#0b0610' : c, transparent: true, opacity: 0.95, fog: false })), put(new THREE.ConeGeometry(0.075, 0.6, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.3), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, fog: false, side: THREE.DoubleSide }))], u => { const q = 1 - u; return from.clone().multiplyScalar(q * q).addScaledVector(from.clone().add(w), 2 * q * u).addScaledVector(hand(), u * u); }, () => sound.play('whisper', { depth: R() })); });
  fx.later(1.62, () => { A.maw.late = false; A.maw.open(0.9); A.sheen = 0; const p = A.tip(V()).lerp(hand(), 0.5), c = A.hue || C[0]; sound.play('bone'); sound.play('gush'); sound.play('roar', { depth: 1, level: 280 }); sound.play('burst', { level: 160 }); fx.boom(p, [C[0], '#ffffff'], 1.5); fx.spray(p, ['#d4102c', c, '#2a0b14', BONE], { n: 40, speed: 4.4, size: 0.05, gravity: 7, life: 0.8 }); fx.ring(hero.object.position.clone().setY(hero.object.position.y + 0.05), C[0], { size: 3.8, life: 0.7, width: 0.16 }); motion.burst(C[0], 1); shake(2); hero.play('Flourish'); });
  fx.later(2.7, () => { A.maw.say(1.2); sound.play('whisper', { depth: 1 }); }); return true;
}

// ---------- in a fight
export function makeBlade(G, g, D) {
  const { sound, fx, stage, motion } = G, me = g.player, a = V(), b = V(), O = V(); let F = null, own = 3, pull = 0, full = 0, on = false, beat = 0, sweep = null;
  const arms = () => me.n.arms, maw = () => arms()?.maw, calmNow = () => g.state === 'fight' && !g.lock && !g.scene && !g.ultra && !g.duo && !g.feast && !g.ascend && !g.view && !g.xray?.on && !g.soulmind?.on && !g.horror?.still;
  const foes = () => g.all.filter(f => f.side && !f.dead && !f.gone && !f.away), near = from => { let f = null, d = 1e9; for (const o of foes()) { const q = o.pos.distanceTo(from) + (o === me.foe ? -1.5 : 0); if (q < d) { d = q; f = o; } } return f; };
  const api = {
    get home() { return G.demon.inBlade; }, get held() { return on && !F && arms()?.id === G.demon.inBlade; }, get out() { return !!F; }, get left() { return F ? 1 - F.t / TIME : 0; },
    begin(allowed) { on = allowed && !!G.demon.inBlade; own = 2.5 + R() * 2; full = pull = 0; },
    can: () => api.held && calmNow() && g.hero === me && me.free && !me.down && !me.demon && !me.n.transforming && !me.wild && !me.star && !me.copying && !(me.frozen > 0) && !(me.bound > 0) && !(me.quiet > 0) && !!near(me.pos) && !!arms().model,
    // it goes. The shape flying about is a copy of the weapon with everything that grew on it
    loose() {
      const A = arms(), M = A.model, id = A.id, hue = A.hue || A.color, root = new THREE.Group(), spin = new THREE.Group(), from = A.R.getWorldPosition(V()); root.add(spin); [M.right, M.left].forEach((o, i) => { if (!o) return; const c = o.clone(true); c.position.set(0, 0, 0); c.scale.setScalar(1); if (i) { c.rotation.z = 0.55; c.position.x = 0.10; } else if (M.left) { c.rotation.z = -0.55; c.position.x = -0.10; } spin.add(c); });
      const tall = M.to.y, mid = spin.children.length > 1 ? 0.3 : (SPOT[id]?.back[0][0] ?? 0.2); for (const c of spin.children) c.position.y = -mid; root.scale.setScalar(1.8 * (A.size.y > 1.1 ? 1.2 : 1)); stage.scene.add(root); root.position.copy(from); A.R.getWorldQuaternion(root.quaternion);
      F = { root, spin, id, hue, t: 0, bites: 0, tip: tall - mid, maws: [], g: 0.4, step: 'rise', s: 0, from: from.clone(), q0: root.quaternion.clone(), hover: from.clone().add(V(0, 1.5, 0)), side: 1, no: 0, clock: 0 }; root.traverse(o => { if (o.name === 'maw') { o.scale.setScalar(1); F.maws.push(o); } }); sweep ||= new Sweep(hue, stage.scene); sweep.mesh.material.uniforms.color.value.set(hue); sweep.mesh.visible = true;
      A.equip('fists', { quiet: true }); teachDemon(me.n); me.want = null; me.casting = null; me.face(1); me.n.play('D_Snap'); full = 0; pull = 0; sound.play('gush'); sound.play('roar', { depth: 1, level: 240 }); sound.play('swing'); D.shake(1.2); motion.burst(hue, 0.6); fx.boom(from, [hue, '#ffffff'], 1); fx.spray(from, ['#d4102c', hue, '#2a0b14'], { n: 26, speed: 4, size: 0.05, gravity: 7, life: 0.7 }); D.talk('loose', { force: true }); g.emit('demon', me, 'loose');
    },
    back() { if (F && F.step !== 'home' && F.t > 0.8) { F.step = 'home'; F.s = 0; F.from.copy(F.root.position); F.q0.copy(F.root.quaternion); } },
    // it is in the hand again, whatever happened
    end({ fast = false } = {}) {
      if (!F) return; const f = F; F = null; free(f.root); sweep?.update(9, false); if (sweep) sweep.mesh.visible = false; const A = arms(); if (A.id === 'fists') A.equip(f.id, { quiet: true }); D.hunger = 0; if (fast) return; if (A.maw) { A.maw.k = 1; A.maw.snap(); } if (!me.dead && g.state !== 'over') me.n.play('Idle');
      const at = A.R.getWorldPosition(V()); fx.flash(at, f.hue, 0.8); sound.play('slash'); D.shake(0.4); if (g.state !== 'fight' || me.dead) return; if (f.bites >= FED) { D.talk('home', { force: true, soft: true }); return; }
      const d = Math.min(me.hp - 1, 0.05 * (me.full || 1000)); if (d > 0) { me.hp -= d; me.n.play('HurtA'); sound.play('gush'); fx.spray(at, ['#d4102c', '#8a0a1c'], { n: 26, speed: 3, size: 0.045, gravity: 8, life: 0.7 }); } D.talk('starved', { force: true });
    },
    // the swing it takes by itself
    swing() { const m = maw(); own = (5.2 - 3 * D.hunger) * (0.8 + 0.5 * R()); me.fang = 0.7; m?.open(0.22); sound.play('whisper', { depth: 1 }); if (R() < 0.6) sound.play('roar', { depth: 1, level: 10 }); fx.ring(arms().tip(V()), arms().hue || arms().color, { size: 0.9, life: 0.28, flat: false, dir: me.foe.chest(V()) }); me.press('attack'); D.talk('own', { soft: true }); },
    bit() { const m = maw(); if (m?.hold > 0) m.snap(); if (me.fang > 0) { me.fang = 0; D.hunger -= 0.05; D.shake(0.5); sound.play('bone'); } },
    drive(f) { if (f !== me || !(pull > 0) || !api.held || me.down) return null; return O.copy(me.foe.pos).sub(me.pos).setY(0).normalize(); },
    // the time of the fight
    frame(dt) {
      if (F) return hunt(dt); const m = maw(); if (m) m.hungry = on ? D.hunger : 0.3; if (me.fang > 0) me.fang -= dt; if (!api.held || g.state !== 'fight' || g.hero !== me) { full = pull = 0; return; }
      const H = D.hunger; if (calmNow()) D.hunger += dt / 75; if (H > 0.7 && (beat -= dt) < 0) { beat = 0.9; sound.play('heartbeat'); fx.spray(arms().tip(a).lerp(arms().R.getWorldPosition(b), 0.5).clone(), ['#d4102c', '#5a0c22'], { n: 3, speed: 0.8, size: 0.03, gravity: 9, life: 0.5 }); }
      if (H >= 1) { full += dt; if ((full > WAIT || g.auto?.on && full > 1) && api.can()) return api.loose(); } else full = 0;
      const foe = me.foe, d = a.copy(foe.pos).sub(me.pos).length(); if (pull > 0) { pull -= dt; if (d < 2 || pull <= 0) { pull = 0; if (d < 2.6 && me.free) api.swing(); } return; }
      if (H < OWN || g.auto?.on || !calmNow() || foe.dead || foe.away || foe.down || foe.safe > 0 || (own -= dt) > 0 || me.attacking || !me.free || me.down || me.charging || me.quiet > 0 || me.n.transforming || me.wild || me.copying || me.want) return;
      if (d < 2.3) api.swing(); else if (H > 0.7 && d < 5 && Math.abs(foe.pos.y - me.pos.y) < 0.5) { pull = 0.45; maw()?.open(0.6); sound.play('swing'); sound.play('whisper', { depth: 1 }); }
    },
    view(dt) { if (F && (g.feast || g.duo || g.ultra || g.ascend || g.soulmind?.on)) api.end({ fast: true }); },
  };
  // where it flies: up out of the hand, then again and again a short aim and a cut right through somebody, then home
  const q = new THREE.Quaternion(), x = V(), y = V(), z = V(), mat = new THREE.Matrix4(), face = dir => { y.copy(dir).normalize(); x.crossVectors(y, Math.abs(y.y) > 0.95 ? V(1, 0, 0) : UP).normalize(); z.crossVectors(x, y); return q.setFromRotationMatrix(mat.makeBasis(x, y, z)); };
  const bite = (f, last) => {
    if (f.dead || f.away || f.safe > 0) { sound.play('swing'); return; } F.bites++; const at = f.chest(V()), S = { dmg: (last ? 58 : 22) + 2 * D.stage, react: last ? 'KnockDown' : 'HurtLow', freeze: last ? 0.12 : 0.03, heavy: last, special: true, cut: true, skill: 'special' };
    fx.flash(at, F.hue, last ? 1.2 : 0.7); fx.spray(at, ['#d4102c', '#8a0a1c', F.hue], { n: last ? 34 : 14, speed: 4.5, size: 0.05, gravity: 8, life: 0.7 }); sound.play('bone'); D.shake(last ? 1.6 : 0.5); me.combo++; me.comboT = 1.8; f.take(me, S); if (last) { fx.dust(f.pos.clone(), 1.6); g.wreck?.crater?.(f.pos, 0.8); }
  };
  const hunt = dt => {
    const r = F.root, over = g.state !== 'fight'; if (over && F.step !== 'home') { F.step = 'home'; F.s = 0; F.from.copy(r.position); F.q0.copy(r.quaternion); } if (!over && !calmNow()) return; F.t += dt; F.s += dt; F.clock += dt; if (F.t > TIME && F.step === 'aim' && !F.last) F.last = true; let cut = false, gape = 0.5;
    if (F.step === 'rise') { const u = smooth(F.s / 0.5); r.position.lerpVectors(F.from, F.hover, u); r.quaternion.slerpQuaternions(F.q0, face(b.copy(me.foe.pos).sub(me.pos).setY(1.2)), u); F.spin.rotation.y = u * TAU * 2; gape = 1; if (F.s > 0.5) { F.spin.rotation.y = 0; F.step = 'aim'; F.s = 0; F.from.copy(r.position); } }
    else if (F.step === 'aim') {
      const f = F.foe = near(r.position); if (!f) return api.back(); f.chest(a); const w = F.no * 2.4 + 0.6, long = F.last ? 0.5 : 0.36; if (F.last) b.set(a.x, a.y + 2.9, a.z); else b.set(a.x + Math.cos(w) * 2.3, a.y + 0.35 + 0.8 * Math.abs(Math.sin(F.no * 1.7)), a.z + Math.sin(w) * 2.3); r.position.lerp(b, 1 - Math.exp(-dt * 13)); r.quaternion.slerp(face(a.sub(r.position)), 1 - Math.exp(-dt * 16)); F.spin.position.set(0.012 * Math.sin(F.clock * 90), 0, 0.012 * Math.sin(F.clock * 77)); gape = smooth(F.s / long * 1.3);
      if (F.s > long) { F.step = 'dash'; F.s = 0; F.hit = false; F.spin.position.set(0, 0, 0); F.from.copy(r.position); f.chest(F.hover); if (F.last) F.hover.y = Math.max(f.pos.y + 0.55, F.hover.y - 0.9); else F.hover.addScaledVector(a.copy(F.hover).sub(F.from).normalize(), 1.7); F.q0.copy(r.quaternion); sound.play(F.last ? 'bigswing' : 'swing'); if (R() < 0.4) sound.play('whisper', { depth: 1 }); }
    } else if (F.step === 'dash') { const T = F.last ? 0.16 : 0.22, u = clamp(F.s / T, 0, 1); r.position.lerpVectors(F.from, F.hover, u); F.spin.rotation.x = F.last ? 0 : u * TAU; cut = true; gape = u < 0.5 ? 1 : 0; if (!F.hit && u >= (F.last ? 0.9 : 0.5)) { F.hit = true; bite(F.foe, F.last); if (!F) return; } if (u >= 1) { F.spin.rotation.x = 0; F.no++; F.s = 0; if (F.last) { F.step = 'stay'; } else F.step = 'aim'; } }
    else if (F.step === 'stay') { gape = 0; if (F.s > 0.35) api.back(); }
    else { const u = clamp(F.s / 0.45, 0, 1), k = smooth(u); arms().R.getWorldPosition(a); r.position.lerpVectors(F.from, a, k); r.position.y += Math.sin(u * Math.PI) * 0.7; arms().R.getWorldQuaternion(q); r.quaternion.slerpQuaternions(F.q0, q, k); F.spin.rotation.x = k * TAU * 2; cut = u < 0.9; gape = 0.2; if (u >= 1 && (me.n.free || me.dead || F.s > 1.6)) return api.end(); }
    F.g += (gape - F.g) * (1 - Math.exp(-dt * 24)); for (const m of F.maws) pose(m, F.g, F.clock); r.updateMatrixWorld(true); if (sweep) sweep.update(dt, cut, F.spin.localToWorld(a.set(0, F.tip * 0.15, 0)), F.spin.localToWorld(b.set(0, F.tip, 0)));
  };
  return api;
}
