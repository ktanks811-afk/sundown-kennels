// A rune on the ground that the player draws with a finger: the light follows as far as it has been traced. It cannot go wrong; whoever lets go carries on from the same place.
//   const rune = new Rune(S, 'silver', { r })      S: the scene. SHAPES has the runes, each one line without a break
//   A shot with `trace: rune => ...` waits until the rune S.bag.rune is finished (story-scene.js). Its picture is up to `cam`.
//   rune.touch(point)     a finger is at this place on the ground, every place it passes      rune.steer(x, y, camera, dt)   a stick or the arrow keys: the light runs along while they point its way
//   rune.finish()         all of it at once       rune.k  0 to 1      rune.tip   where the light is
import * as THREE from 'three';
import { shade } from './ninja-techfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, STEP = 0.03, WIDTH = 0.13, REACH = 0.42, AHEAD = 0.75, q = V(), w = V();
const arc = (x, z, r, from, to, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * TAU; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; });
// the old signs: silver is the moon, salt a circle with a bar, soulfire the triangle of fire with a flame in it
export const SHAPES = {
  silver: { color: '#bcd8ff', line: [...arc(0, 0, 1, 0.38, 1.12), ...arc(0.95, 0, 0.777, -0.055, -0.445).slice(1)] },
  salt: { color: '#fff0d0', line: [[-1, 0], [1, 0], ...arc(0, 0, 1, 0.25, 1.25, 60).slice(1)] },
  soulfire: { color: '#4dffb0', line: [[-1, -0.72], [0, 1.02], [1, -0.72], [0.05, -0.72], ...arc(0.05, -0.42, 0.3, 0.5, 0.02, 16).slice(1), ...arc(0.05, 0.1, 0.22, 0.5, 1, 14).slice(1)] },
};
const INK = `float x=abs(u.x*2.-1.),d=u.y,on=smoothstep(k+.004,k-.004,d);float edge=smoothstep(1.,.55,x),core=smoothstep(.5,.0,x);
  float run=smoothstep(.07,.0,abs(d-g))*(1.-on)*step(k,.999);vec3 c=a*edge*(.20+.05*sin(t*3.)+run*1.5);c+=on*(a*edge*.95+vec3(1.)*core*.8)*(1.+full*(.8+.4*sin(t*9.)));float tip=smoothstep(.02,.0,abs(d-k))*step(k,.999);c+=tip*vec3(1.);gl_FragColor=vec4(c,1.);`;
const DOT = 'float r=length(u*2.-1.);float o=smoothstep(.16,.0,abs(r-.45-.3*fract(t*.9)))*(1.-fract(t*.9))+smoothstep(.34,.1,r);gl_FragColor=vec4(mix(a,vec3(1.),smoothstep(.3,.0,r))*o*k,1.);';
export class Rune {
  constructor(S, name, { r = 1.45, x = 0, z = 0 } = {}) {
    const { color, line } = SHAPES[name]; Object.assign(this, { S, name, color, k: 0, d: 0, t: 0, done: false, heard: 0, still: 0, had: null }); const P = this.path = [], c = line.map(([a, b]) => S.at(x + a * r, 0.05, z + b * r)); let left = 0;
    for (let i = 1; i < c.length; i++) { const l = c[i].distanceTo(c[i - 1]); let s = left; for (; s < l; s += STEP) P.push(c[i - 1].clone().lerp(c[i], s / l)); left = s - l; } P.push(c.at(-1).clone()); this.long = (P.length - 1) * STEP;
    const n = P.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = []; for (let i = 0; i < n; i++) { q.copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); for (const s of [0, 1]) { const o = i * 2 + s, e = (s * 2 - 1) * WIDTH; pos.set([P[i].x - q.z * e, P[i].y, P[i].z + q.x * e], o * 3); uv.set([s, i / (n - 1)], o * 2); } if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); this.mesh = new THREE.Mesh(g, shade(INK, { a: color, g: 0, full: 0, k: 0 })); this.dot = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), shade(DOT, { a: color }));
    // the ground goes dark under it, so that it can be read in the morning light
    this.dark = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5).rotateX(-Math.PI / 2), shade('float r=length(u*2.-1.);gl_FragColor=vec4(.02,.035,.09,smoothstep(1.,.86,r)*.86*k);', {}, { add: false })); this.dark.position.copy(S.at(x, 0.028, z)); this.parts = [this.mesh, this.dot, this.dark]; for (const m of this.parts) { m.frustumCulled = false; m.renderOrder = m === this.dark ? 5 : 7; S.G.stage.scene.add(m); } this.tip = P[0].clone(); this.step(0);
  }
  to(d) {
    if (this.done || d <= this.d) return; const { S } = this; this.d = Math.min(d, this.long); this.k = this.d / this.long; this.still = 0; this.tip.copy(this.path[Math.min(this.path.length - 1, Math.round(this.d / STEP))]);
    if (this.d - this.heard > 0.3) { this.heard = this.d; if (!S.quiet) { S.G.fx.spray(this.tip.clone().setY(0.12), [this.color, '#ffffff'], { n: 5, speed: 1.8 }); S.sfx('read', { level: 0.3 }); } } if (this.long - this.d < 0.12) this.finish();
  }
  finish() { if (this.done) return; const { S } = this; this.done = true; this.d = this.long; this.k = 1; this.tip.copy(this.path.at(-1)); if (S.quiet) return; S.sfx('bell'); S.sfx('appear'); S.shake(1.4); S.lines(this.color, 0.8); S.flash(this.color, 0.18); for (let i = 0; i < 9; i++) S.G.fx.spray(this.path[Math.floor(i / 9 * this.path.length)].clone().setY(0.1), [this.color, '#ffffff'], { n: 8, speed: 3 }); }
  // the furthest place of the line within reach of the finger, a short way ahead at most, so that crossing the line does not jump
  touch(p) { if (this.done) return; const from = Math.floor(this.d / STEP), to = Math.min(this.path.length - 1, from + Math.round(AHEAD / STEP)); let best = -1, near = REACH; for (let i = from; i <= to; i++) { const l = Math.hypot(this.path[i].x - p.x, this.path[i].z - p.z); if (l <= near) { near = l; best = i; } } if (best >= 0) this.to(best * STEP); }
  // everything between where the finger was and where it is
  drag(p) { if (this.had) for (let i = 1, n = Math.ceil(this.had.distanceTo(p) / 0.25); i < n; i++) this.touch(w.copy(this.had).lerp(p, i / n)); this.touch(p); (this.had ||= V()).copy(p); }
  lift() { this.had = null; }
  steer(x, y, camera, dt) { if (this.done || Math.hypot(x, y) < 0.3) return; const i = Math.round(this.d / STEP), n = this.path.length - 1; q.copy(this.path[Math.min(n, i + 6)]).project(camera); w.copy(this.path[Math.min(n, i)]).project(camera); q.sub(w); q.x *= camera.aspect; const l = Math.hypot(q.x, q.y) || 1, k = (q.x * x - q.y * y) / l / Math.hypot(x, y); if (k > 0.35) this.to(this.d + dt * 2.7 * k); }
  step(dt) { this.t += dt; this.still += dt; const U = this.mesh.material.uniforms; U.t.value = this.t; U.k.value = this.k; U.full.value += ((this.done ? 1 : 0) - U.full.value) * (1 - Math.exp(-dt * 8)); U.g.value = this.k + (this.t * 0.42 % 1.25) * (1 - this.k); this.dot.visible = !this.done; this.dot.position.copy(this.tip).setY(0.06); this.dot.material.uniforms.t.value = this.t; }
}
