// Ninja tricks on top of the moves: afterimages, shadow clones, flash steps, a log left behind, weapons that grow.
//   const tricks = new Tricks(ninja, scene, fx);      ninja.arms.tricks = tricks;      // updated by ninja-arms.js every frame
//   tricks.act = { f, foe, g };                       // who it is aimed at: the same three things the arts get
// A move asks for tricks with `tricks: [[seconds, 'name', options], ...]` in its info, see ninja-arms.js.
import * as THREE from 'three';
import { clone as copyRig } from 'three/addons/utils/SkeletonUtils.js';
import { Sweep } from './ninja-arms.js';
import { cutMark, wave } from './ninja-armfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), D = Math.PI / 180, TAU = Math.PI * 2, ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, fog: false });

// ---------- drawn effects
// A round cartoon cloud that pops open and shrinks away
export function puff(fx, at, size = 1, color = '#ffffff') {
  const n = 13, P = Array.from({ length: n }, (_, i) => ({ a: i * 2.4, r: 0.15 + 0.5 * ((i * 7) % n) / n, y: 0.15 + 1.5 * ((i * 5) % n) / n, k: 0.8 + 0.4 * ((i * 3) % 4) / 4 })), M = new THREE.Object3D(), C = [new THREE.Color(color), new THREE.Color(color).lerp(new THREE.Color('#8fa0d8'), 0.38)];
  size *= 0.72; return fx.add(0.42, (put, g) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 2), new THREE.MeshBasicMaterial({ fog: false }), n); m.frustumCulled = false; P.forEach((_, i) => m.setColorAt(i, C[i % 2])); g.add(m); return m; }, (m, u, t) => { const o = ease(u * 3); P.forEach((q, i) => { M.position.set(Math.cos(q.a + t) * q.r * (0.5 + o), q.y * (0.6 + 0.4 * o) + 0.35 * u, Math.sin(q.a + t) * q.r * (0.5 + o)).multiplyScalar(size); M.scale.setScalar(size * q.k * o * (1 - u ** 2.2) + 1e-4); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.instanceMatrix.needsUpdate = true; }, at.clone().setY(0));
}
// The line a flash step leaves in the air
function streak(fx, a, b, color) {
  const d = b.clone().sub(a), l = d.length(); if (l < 0.5) return; const e = fx.add(0.26, put => [[0.95, 0.9, color], [0.62, 0.55, '#ffffff'], [1.30, 0.6, color], [0.30, 0.7, '#ffffff'], [1.55, 0.35, color]].map(([y, w, c]) => { const m = put(new THREE.PlaneGeometry(l * (0.75 + 0.5 * w), 0.055 * w).translate(0, y, 0), flat(c, 0.95), 7); return m; }), (P, u) => P.forEach((m, i) => { m.scale.set(1, 1 - u, 1); m.position.x = (i % 2 ? 1 : -1) * 0.1; m.material.opacity = 0.95 * (1 - u * u); }), a.clone().lerp(b, 0.5).setY(0)); e.g.rotation.y = -Math.atan2(d.z, d.x);
}
function log(fx, at) {
  fx.add(1.5, (put, g) => { const toon = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), w = [put(new THREE.CylinderGeometry(0.21, 0.23, 1.05, 9), toon('#7d4a2a'), 0), put(new THREE.CylinderGeometry(0.175, 0.175, 1.07, 9), toon('#e9c08a'), 0), put(new THREE.CylinderGeometry(0.09, 0.09, 1.08, 9), toon('#b9814d'), 0), put(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 6).rotateZ(1).translate(0.27, 0.2, 0), toon('#7d4a2a'), 0)]; return w; }, (P, u, t, dt, g) => { const fall = Math.min(1, t / 0.42), b = Math.max(0, Math.sin(Math.min(1, (t - 0.42) / 0.28) * Math.PI)) * 0.16 * (t > 0.42); g.position.y = 1.15 - 0.93 * fall * fall + b; g.rotation.set(1.57 * fall, 0.6, 0.3 * (1 - fall)); g.scale.setScalar(u > 0.8 ? Math.max(0.01, (1 - u) * 5) : 1); }, at.clone().setY(1.15));
}
export function tornado(fx, who, color, { life = 1, size = 1, height = 3.2, y = 0.08 } = {}) {
  const n = 11; fx.add(life, put => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), m = put(new THREE.TorusGeometry(1, 0.05, 4, 26, 3.6 + (i % 3) * 0.7), flat(i % 3 ? color : '#ffffff', 0.7), 6); m.userData.k = k; return m; }), (P, u, t, dt, g) => { g.position.set(who.pos.x, 0, who.pos.z); P.forEach((m, i) => { const k = m.userData.k, up = ease(u * 4) * (1 - ease((u - 0.8) * 5)), r = size * (0.35 + 1.0 * k ** 1.3) * up + 0.01; m.position.set(Math.sin(t * 9 + k * 5) * 0.10 * k, y + height * k * up, Math.cos(t * 9 + k * 5) * 0.10 * k); m.rotation.set(-Math.PI / 2 + 0.1 * Math.sin(i), 0, -t * (17 - 6 * k) - i * 1.3); m.scale.set(r, r, 1.6); m.material.opacity = 0.55 * up; }); }, who.pos.clone().setY(0));
}

// ---------- the ninja's body, frozen in one colour
class Ghost {
  constructor(scene) { this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; this.g.visible = false; scene.add(this.g); this.mat = new THREE.MeshBasicMaterial({ transparent: true, fog: false }); this.mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z += .012 * gl_Position.w;'); }; this.t = 9; this.life = 1; this.skins = []; this.hard = []; }
  take(n, src, color, life, alpha) {
    this.t = 0; this.life = life; this.alpha = alpha; this.mat.color.set(color); this.g.visible = true;
    src.skins.forEach((m, i) => { let o = this.skins[i]; if (!o || o.from !== m) { if (o) { o.mesh.skeleton.dispose(); o.mesh.removeFromParent(); } const bones = m.skeleton.bones.map(() => ({ matrixWorld: new THREE.Matrix4() })), mesh = new THREE.SkinnedMesh(m.geometry, this.mat); mesh.bind(new THREE.Skeleton(bones, m.skeleton.boneInverses), m.bindMatrix); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 4; this.g.add(mesh); o = this.skins[i] = { from: m, mesh }; }
      m.skeleton.bones.forEach((b, j) => o.mesh.skeleton.bones[j].matrixWorld.copy(b.matrixWorld)); o.mesh.matrix.copy(m.matrixWorld); m.morphTargetInfluences?.forEach((v, j) => { o.mesh.morphTargetInfluences[j] = v; }); o.mesh.visible = true; });
    for (let i = src.skins.length; i < this.skins.length; i++) this.skins[i].mesh.visible = false;
    src.hard.forEach((m, i) => { let o = this.hard[i]; if (!o) { o = this.hard[i] = new THREE.Mesh(m.geometry, this.mat); o.matrixAutoUpdate = false; o.frustumCulled = false; o.renderOrder = 4; this.g.add(o); } o.geometry = m.geometry; o.matrix.copy(m.matrixWorld); o.visible = true; }); for (let i = src.hard.length; i < this.hard.length; i++) this.hard[i].visible = false;
  }
  update(dt) { if (!this.g.visible) return; this.t += dt; const u = this.t / this.life; if (u >= 1) { this.g.visible = false; return; } this.mat.opacity = this.alpha * (1 - u) ** 1.3; }
}

// ---------- a shadow clone: a full copy of the ninja that plays one move and pops
class Clone {
  constructor(n, scene) { this.n = n; this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root); this.model = copyRig(n.model); this.model.visible = true; this.root.add(this.model); this.mixer = new THREE.AnimationMixer(this.model); const skins = m => { const o = []; m.traverse(x => { if (x.isSkinnedMesh) o.push(x); }); return o; }; this.a = skins(n.model); this.b = skins(this.model); this.R = this.model.getObjectByName('ArmR'); this.L = this.model.getObjectByName('ArmL'); this.sweeps = [new Sweep('#fff', scene), new Sweep('#fff', scene)]; this.t = -1; }
  free() { this.root.removeFromParent(); this.b.forEach(m => m.skeleton.dispose()); this.sweeps.forEach(s => { s.mesh.removeFromParent(); s.geo.dispose(); s.mesh.material.dispose(); }); }
  play(name, at, yaw, { from = 0, to = null, speed = 1 } = {}) { const info = this.n.moves[name]; if (!info) return; this.a.forEach((m, i) => { this.b[i].visible = m.visible; m.morphTargetInfluences?.forEach((v, j) => { this.b[i].morphTargetInfluences[j] = v; }); }); this.root.scale.copy(this.n.object.scale); this.root.position.copy(at).setY(0); this.root.rotation.y = yaw; this.mixer.stopAllAction(); const A = this.mixer.clipAction(this.n.actions[name].getClip()); A.reset().setLoop(THREE.LoopOnce); A.clampWhenFinished = true; A.play(); A.time = from; this.info = info; this.t = from; this.speed = speed; this.to = to ?? Math.min(A.getClip().duration, (info.cancel ?? 0.4) + 0.16); this.root.visible = true; this.moved = this.at(from); for (const s of this.sweeps) s.pts = []; }
  at(t) { const r = this.info.root; return r ? r[Math.min(r.length - 1, Math.round(t * 60))] : 0; }
  update(dt, arms, fx) {
    if (!this.root.visible) { for (const s of this.sweeps) if (s.pts.length) s.update(dt, false); return; } this.t += dt * this.speed; this.mixer.update(dt * this.speed); const x = this.at(this.t); this.root.translateZ((x - this.moved) * this.root.scale.z); this.moved = x; this.root.updateMatrixWorld(true);
    const e = this.info.edge?.find(e => this.t >= e[0] && this.t <= e[1]), M = arms.model; [this.R, this.L].forEach((o, i) => { const on = !!(M && e && dt && (e[2] === 'rl'[i] || e[2] === 'both')), s = this.sweeps[i]; s.mesh.material.uniforms.color.value.set(arms.info.color); s.update(dt, on, on ? o.localToWorld(V().copy(M.from).lerp(M.to, 0.12)) : null, on ? o.localToWorld(V().copy(M.to)) : null); });
    if (this.t >= this.to) { this.root.visible = false; puff(fx, this.root.position, 0.8); }
  }
}

export class Tricks {
  constructor(ninja, scene, fx) { this.n = ninja; this.scene = scene; this.fx = fx; this.ghosts = Array.from({ length: 9 }, () => new Ghost(scene)); this.k = 0; this.wait = 0; this.blur = 0; this.gap = 0.045; this.clones = []; this.act = null; this.move = null; this.i = 0; this.busy = false; this.turned = false; this.anchor = V(); this.queue = []; }
  get color() { return this.n.form ? this.n.form.glow[0] : this.n.arms?.id !== 'fists' && this.n.arms ? this.n.arms.info.color : '#' + this.n.color.getHexString(); }
  parts() { const skins = [], hard = []; this.n.model.traverse(o => { if (o.isSkinnedMesh && o.visible && o.material.side !== THREE.BackSide) skins.push(o); }); const A = this.n.arms; if (A?.model) for (const o of [A.R, A.L]) o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.material.side !== THREE.BackSide && !m.material.isShaderMaterial && hard.length < 5) hard.push(m); }); return { skins, hard }; }
  ghost(life = 0.30, alpha = 0.55, color = this.color) { if (!this.n.model.visible) return; this.ghosts[this.k++ % this.ghosts.length].take(this.n, this.parts(), color, life, alpha); }
  // clones are only copied again when the weapon or the clothes have changed
  clone(i) { const key = (this.n.arms?.id || '') + this.n.model.children.length + this.n.model.uuid; if (this.key !== key) { for (const c of this.clones) c.free(); this.clones = []; this.key = key; } return this.clones[i] ||= new Clone(this.n, this.scene); }
  ready(n = 3) { for (let i = 0; i < n; i++) this.clone(i); }
  // a second self made of light: it plays one move and `path(u)` says where it stands, from 0 to 1
  soul(move, colors, life, path) {
    const key = this.n.model.children.length + this.n.model.uuid; if (this.soulKey !== key) { this.twin?.free(); this.twin = new Clone(this.n, this.scene); this.soulKey = key; this.twin.model.traverse(m => { if (!m.isMesh) return; if ([m.material].flat().some(x => x.side === THREE.BackSide)) m.visible = false, m.scale.setScalar(0); m.castShadow = false; m.material = this.soulSkin ||= new THREE.MeshLambertMaterial({ transparent: true, fog: false }); }); }
    const C = this.twin; this.soulSkin.color.set(colors[0]); this.soulSkin.emissive.set(colors[1]).multiplyScalar(0.45); const p = path(0); C.play(move, p.pos, p.yaw, { to: life }); C.path = path;
  }
  clear() { if (this.twin) this.twin.root.visible = false; for (const g of this.ghosts) g.g.visible = false; for (const c of this.clones) c.root.visible = false; this.queue = []; this.blur = 0; this.busy = this.turned = false; this.n.arms?.grow(1, 1); }
  // where `a` degrees round the target, `d` metres away is, counted from where the ninja stands now
  round(a, d) { const { foe } = this.act, p = this.n.object.position, o = p.clone().sub(foe.pos).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize().applyAxisAngle(UP, a * D).multiplyScalar(d).add(foe.pos).setY(0); }
  goto(to, face = true) { const o = this.n.object, was = o.position.clone(), { foe, g, f } = this.act; this.ghost(0.34, 0.7); o.position.x = to.x; o.position.z = to.z; g.bound(f); if (face) { o.rotation.y = Math.atan2(foe.pos.x - o.position.x, foe.pos.z - o.position.z); this.turned = true; } streak(this.fx, was, o.position, this.color); const A = this.n.arms; if (A) { for (const s of Object.values(A.sweeps)) s.pts = []; if (A.chain) A.chain.p = null; } o.updateMatrixWorld(true); }
  log(at) { puff(this.fx, at, 1); log(this.fx, at); }
  run(name, o = {}) {
    const { f, foe, g } = this.act, fx = this.fx; if (name === 'blur') { this.blur = o.t || 0.3; this.gap = o.gap || 0.045; return; } if (name === 'grow') { this.n.arms?.grow(o.w ?? o.k, o.k); return; } if (name === 'slow') { g.slowmo?.(o.t || 0.25); return; } if (name === 'puff') { puff(fx, f.pos, o.size || 1); return; }
    if (name === 'tornado') { tornado(fx, f, this.color, o); g.sound?.play('bigswing'); return; } if (foe.away) return;
    if (name === 'blink') { if (o.near && f.pos.distanceTo(foe.pos) > o.near) return; this.goto(this.round(o.a || 0, o.d || 1.5)); g.sound?.play(o.loud ? 'vanish' : 'dash'); return; }
    // a heavy blow that starts out of reach flashes in close first
    if (name === 'close') { const d = f.pos.distanceTo(foe.pos); if (d > o.d + 0.5 && d < 4.6 && !foe.down) { this.goto(this.round(0, o.d)); g.sound?.play('dash'); } return; }
    // a finisher that lands carries on out of the other side, and the cuts open a moment later
    if (name === 'through') { if (!f.landed && !f.show) return; this.goto(this.round(180, o.d || 1.7), false); g.sound?.play('dash'); this.blur = 0.12; const c = V(), W = f.weapon; for (let i = 0; i < 4; i++) fx.later(0.10 + i * 0.045, () => { foe.chest(c); if (f.show) c.copy(foe.pos).setY(1.2); if (W?.edge) { cutMark(fx, c.clone().add(V(0, (i - 1.5) * 0.22, 0)), f, i === 3, [-0.7, 0.5, -0.2, 1.1][i]); if (i % 2) g.sound?.play('cut'); } else fx.flash(c.clone().add(V((i % 2 - 0.5) * 0.4, (i - 1.5) * 0.2, 0)), this.color, 0.45); }); g.slowmo?.(0.22); return; }
    if (name === 'clones') { o.list.forEach(([a, d, move, wait = 0, opt], i) => this.queue.push({ t: wait, i, go: () => { const p = o.beside ? f.pos.clone().add(V(a, 0, d).applyAxisAngle(UP, this.n.object.rotation.y)) : this.round(a, d), C = this.clone(i); C.play(move, p, Math.atan2(foe.pos.x - p.x, foe.pos.z - p.z), opt); puff(fx, p, 0.85); g.sound?.play('appear'); } })); return; }
    if (name === 'waves') { for (const c of this.clones) if (c.root.visible) wave({ pos: c.root.position, n: { object: c.root }, weapon: f.weapon, form: f.form }, foe, g, { roll: o.roll, size: o.size || 1.5, speed: o.speed || 15, show: true }); }
  }
  update(dt, m, t) {
    const n = this.n; if (n.current !== this.move || t < this.last) { this.i = 0; this.queue = this.queue.filter(q => this.move === n.current); if (this.busy && n.current !== 'Art') this.busy = false; if (this.move === 'Art' && n.current !== 'Art') n.arms?.grow(1, 1); this.move = n.current; if (n.current === 'Art' && this.act) { const { foe, f } = this.act; this.busy = true; this.anchor.copy(f.pos).sub(foe.pos).setY(0); this.anchor.setLength(Math.min(2.6, this.anchor.length() || 1)).add(foe.pos); } } this.last = t;
    if (this.act && m.tricks) while (this.i < m.tricks.length && t >= m.tricks[this.i][0] && n.current === this.move) { const [, k, o] = m.tricks[this.i++]; this.run(k, o); }
    for (const q of [...this.queue]) if ((q.t -= dt) <= 0) { this.queue.splice(this.queue.indexOf(q), 1); q.go(); }
    this.blur -= dt; if (dt > 0 && this.blur > 0 && (this.wait -= dt) <= 0) { this.wait = this.gap; this.ghost(0.24, 0.42); } for (const g of this.ghosts) g.update(dt); if (n.arms) for (const c of this.clones) c.update(dt, n.arms, this.fx); const s = this.twin; if (s?.root.visible && n.arms) { const u = s.t / s.to, p = s.path(u); s.root.position.copy(p.pos); s.root.rotation.y = p.yaw; this.soulSkin.opacity = 0.82 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 5); s.update(dt, n.arms, this.fx); }
  }
}
