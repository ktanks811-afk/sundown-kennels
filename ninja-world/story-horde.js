// A whole horde of demons for one shot of a cutscene: the figures of the open world (figures.js) in black flesh with burning eyes. They run in from all sides, are held in a circle, and burst.
//   const horde = new Horde(S, { n: 64, from: 30, to: 5 })     S: the scene. They start `from` metres away from its middle and stop at `to`
//   horde.rush(v)      runs in, v: metres per second     horde.near(k): how far along they are at once, 0 to 1
//   horde.hold()       caught where they are             horde.burst(s)  gone within s seconds, one after another
//   Give it to the scene with S.sky.add(horde.parts, dt => horde.step(dt)); clearing the sky takes it away. Without the figures (still loading) only the eyes are seen.
import * as THREE from 'three';
import { inks } from './figures.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, Q = new THREE.Quaternion(), Y = V(0, 1, 0), P = V(), W = V();
const SKINS = [['#120b16', '#2a0f18', '#4a1420', '#1c0e18', '#7a1420'], ['#1a1018', '#3a1420', '#5a2018', '#241018', '#a01c24'], ['#0e0a14', '#24101c', '#381018', '#140a12', '#50101a']].map(inks);
export class Horde {
  constructor(S, { n = 64, from = 30, to = 5 } = {}) {
    this.S = S; this.figs = S.G.explore.crowd?.figs || null; this.home = this.figs?.group.parent; if (this.figs) S.G.explore.scene.add(this.figs.group); this.t = 0; this.v = 0; this.state = 'run'; const r = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    this.list = Array.from({ length: n }, (_, i) => { const w = (i + 0.7 * r(i)) / n * TAU * 3, ring = Math.floor(i / n * 3); return { w, r: from + ring * 3.2 + r(i + 50) * 5, end: to + ring * 2.0 + r(i + 90) * 1.3, style: i % 4, ink: SKINS[i % 3], t: r(i + 7) * 3, speed: 0.85 + 0.3 * r(i + 21), gone: false, order: r(i + 33) }; });
    // two eyes each, seen from every side as soft red points
    const g = new THREE.BufferGeometry(); this.at = new THREE.BufferAttribute(new Float32Array(n * 6), 3); g.setAttribute('position', this.at); this.eyes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { tall: { value: 700 } }, vertexShader: 'uniform float tall;void main(){vec4 p=viewMatrix*vec4(position,1.);p.z+=.16;gl_Position=projectionMatrix*p;gl_PointSize=clamp(.17*tall/-p.z,2.,60.);}', fragmentShader: 'void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.08,.05),vec3(1.,.85,.5),smoothstep(.45,.1,r))*pow(1.-r,1.4)*1.6,1.);}' }));
    this.eyes.frustumCulled = false; this.eyes.renderOrder = 6; S.G.stage.scene.add(this.eyes); const drop = this.eyes.removeFromParent.bind(this.eyes); this.eyes.removeFromParent = () => { drop(); this.off(); return this.eyes; }; this.parts = [this.eyes]; this.step(0);
  }
  rush(v = 8) { this.v = v; return this; }
  near(k) { for (const f of this.list) f.r += (f.end - f.r) * k; return this; }
  hold() { this.state = 'held'; for (const f of this.list) f.t = 0; return this; }
  burst(s = 0.8) { this.state = 'gone'; this.over = s; this.age = 0; return this; }
  step(dt) {
    this.t += dt; if (this.state === 'gone') this.age += dt; const { S, figs } = this, base = S.G.explore.base, floor = S.G.explore.world; figs?.begin(); this.eyes.material.uniforms.tall.value = S.sky.tall; let k = 0;
    for (const f of this.list) {
      if (this.state === 'gone' && !f.gone && this.age > f.order * this.over) { f.gone = true; if (!S.quiet && k % 2 === 0) { S.at(Math.sin(f.w) * f.r, 1, Math.cos(f.w) * f.r, P); S.G.fx.spray(P.clone(), ['#4dffb0', '#1a1016', '#eafff6'], { n: 7, speed: 4 }); } }
      k++; const run = this.state === 'run' && f.r > f.end; if (run) f.r = Math.max(f.end, f.r - dt * this.v * f.speed); f.t += dt * (this.state === 'run' ? 1.15 : 0.25); S.at(Math.sin(f.w) * f.r, 0, Math.cos(f.w) * f.r, P); const yaw = Math.atan2(-P.x, -P.z); W.copy(P).add(base); P.y = Math.max(-1.5, Math.min(7, floor.floorAt(W.x, W.z) - base.y)); if (f.r < 9.5) P.y = 0; W.y = P.y + base.y;
      const i = this.list.indexOf(f) * 2, sx = Math.cos(yaw) * 0.045, sz = -Math.sin(yaw) * 0.045, fx = Math.sin(yaw) * 0.12, fz = Math.cos(yaw) * 0.12, h = f.gone ? -99 : P.y + (run ? 1.58 : this.state === 'run' ? 1.6 : 1.62), lean = run ? 1.6 : 1; this.at.setXYZ(i, P.x + sx + fx * lean, h, P.z + sz + fz * lean); this.at.setXYZ(i + 1, P.x - sx + fx * lean, h, P.z - sz + fz * lean);
      if (figs && !f.gone) figs.put(f.style, W, Q.setFromAxisAngle(Y, yaw), this.state !== 'run' ? 'HurtA' : run ? 'Run' : 'PowerUp', this.state !== 'run' ? 0.12 + 0.1 * Math.sin(f.t * 40 + f.w) : f.t, f.ink, f.r > 14);
    }
    figs?.end(); this.at.needsUpdate = true;
  }
  off() { if (this.home) { this.figs.begin(); this.figs.end(); this.home.add(this.figs.group); this.home = null; } }
}
