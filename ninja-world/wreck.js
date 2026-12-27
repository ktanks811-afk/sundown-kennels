// Things that break: rocks, trees and walls around a fight, craters where somebody lands hard, and flying pieces.
//   const wreck = makeWreck({ scene, fx, sound, calm });      for fights, near the stage's origin
//   wreck.set('forest')         new things round the ring; wreck.clear() takes everything away
//   wreck.mind(fighter)         every frame: walking round them, or crashing through when knocked off your feet. Returns what broke
//   wreck.blast(at, r)          breaks everything within r;  wreck.swipe(at) the closest thing at a fist or a foot
//   wreck.scar(at, { size, kind, element, from })   a blow too big for the ring; explore.js sets it while a duel stands in the open world, elsewhere it is null
//   wreck.crater(at, size)      wreck.step(dt, camera, hero)
// Online both players see the ring from their own end, turned half round, so everything stands in pairs opposite each other.
import * as THREE from 'three';
import { Kit, propMaterial, xf } from './kit.js';
import { Shatter, plates } from './fracture.js';
import { gfx } from './gfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

const clip = x => Math.max(-2.5, Math.min(2.5, x));
// loose pieces that fly, bounce once or twice and shrink away
export class Pieces {
  constructor(scene, n = 120, floor = () => 0) { this.floor = floor; this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ t: 9, life: 1, s: 1, at: V(), v: V(), spin: V(), r: new THREE.Euler() })); const m = this.mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; m.count = 0; scene.add(m); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.S = V(); this.C = new THREE.Color(); }
  burst(at, colors, { n = 12, size = 0.18, speed = 5, up = 4, dir = null, life = 1.5 } = {}) { for (let k = 0; k < n; k++) { const i = this.i++ % this.n, p = this.p[i], a = Math.random() * TAU; p.t = 0; p.life = life * (0.7 + Math.random() * 0.6); p.s = size * (0.5 + Math.random()); p.at.copy(at).add(V((Math.random() - 0.5) * size * 5, Math.random() * size * 7, (Math.random() - 0.5) * size * 5)); p.v.set(Math.cos(a) * speed * Math.random(), up * (0.4 + Math.random()), Math.sin(a) * speed * Math.random()); if (dir) p.v.addScaledVector(dir, speed * (0.4 + Math.random() * 0.8)); p.spin.set(Math.random() * 14 - 7, Math.random() * 14 - 7, 0); p.long = 0.5 + Math.random() * 1.3; this.mesh.setColorAt(i, this.C.set(colors[k % colors.length]).multiplyScalar(0.75 + Math.random() * 0.4)); } this.mesh.instanceColor.needsUpdate = true; this.live = true; }
  step(dt) { if (!this.live) return; let any = false; this.p.forEach((p, i) => { p.t += dt; const u = p.t / p.life; if (u < 1) { any = true; p.v.y -= 17 * dt; p.at.addScaledVector(p.v, dt); const f = this.floor(p.at.x, p.at.z, p.at.y) + p.s * 0.4; if (p.at.y < f) {
      // thrown back off the ground as it lies there, not straight up, and what slides along it begins to roll
      p.at.y = f; if (p.v.y < -0.6) { const d = 0.4, a = clip((f - p.s * 0.4 - this.floor(p.at.x + d, p.at.z, p.at.y)) / d), b = clip((f - p.s * 0.4 - this.floor(p.at.x, p.at.z + d, p.at.y)) / d), l = 1 / Math.hypot(a, 1, b), n = (p.v.x * a + p.v.y + p.v.z * b) * l; if (n < 0) { p.v.x -= 1.35 * n * a * l; p.v.y -= 1.35 * n * l; p.v.z -= 1.35 * n * b * l; } const k = 0.72; p.v.x *= k; p.v.z *= k; } else { p.v.y = Math.max(0, p.v.y); const k = Math.exp(-dt * 3.5); p.v.x *= k; p.v.z *= k; }
      p.spin.x += (p.v.z / p.s - p.spin.x) * 0.5; p.spin.z = (p.spin.z || 0) + (-p.v.x / p.s - (p.spin.z || 0)) * 0.5; p.spin.y *= 0.6; } p.r.x += p.spin.x * dt; p.r.y += p.spin.y * dt; p.r.z += p.spin.z * dt; } const s = u < 1 ? p.s * Math.min(1, (1 - u) * 4) * (this.eye ? Math.min(1, Math.max(0, (p.at.distanceTo(this.eye) - 3) / 11)) : 1) : 0; this.mesh.setMatrixAt(i, this.M.compose(p.at, this.Q.setFromEuler(p.r), this.S.set(s, s * (p.long || 1), s * 0.8))); }); this.mesh.count = any ? this.n : 0; this.mesh.instanceMatrix.needsUpdate = true; this.live = any; }
}

// broken ground: a dark hole with cracks, and slabs standing up round it
export class Craters {
  constructor(scene, n = 8, tone = '#9a8f86') {
    // plates of a Voronoi pattern, thrown up and tilted away from the hole
    const k = new Kit(), Q = new THREE.Quaternion(); plates().forEach(({ g, x, z, d, a }, i) => { const u = (d - 0.62) / 0.72, lift = 0.05 + 0.16 * (1 - u) * (0.5 + (i * 7 % 5) / 5); k.add(g, ['#e8e0d8', '#cfc5bb', '#b9aea5'][i % 3], new THREE.Matrix4().compose(V(x * 1.02, lift, z * 1.02), Q.setFromAxisAngle(V(Math.cos(a), 0, -Math.sin(a)), -(0.62 - 0.45 * u) * (0.6 + (i * 5 % 4) * 0.2)), V(0.96, 1, 0.96))); });
    const slabs = k.geometry(), hole = new THREE.CircleGeometry(1.9, 40).rotateX(-Math.PI / 2), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: {}, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;vec2 h(vec2 i){return fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5453);}
      // cracks run where two cells of the pattern meet, and the cells grow towards the rim
      void main(){float r=length(p);vec2 q=p/(.35+.30*r),n=floor(q),f=q-n;vec2 mr;float m=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),d=g+h(n+g)-f;float l=dot(d,d);if(l<m){m=l;mr=d;}}float e=9.;for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){vec2 g=vec2(i,j),d=g+h(n+g)-f;if(dot(d-mr,d-mr)>1e-4)e=min(e,dot(.5*(mr+d),normalize(d-mr)));}
        float reach=1.15+.65*h(n+3.).x,w=.055*(1.-smoothstep(.6,1.8,r)),c=step(r,reach)*(1.-smoothstep(w,w+.035,e));float k=max(c*.85,(1.-smoothstep(.45,.80,r))*.62);gl_FragColor=vec4(vec3(.055,.04,.06),k*smoothstep(1.9,1.2,r));}` });
    this.i = 0; this.list = Array.from({ length: n }, () => { const g = new THREE.Group(), m = propMaterial(); m.color = new THREE.Color(tone); const s = new THREE.Mesh(slabs, m), d = new THREE.Mesh(hole, mat); s.receiveShadow = true; g.add(d, s); d.position.y = 0.035; d.renderOrder = 1; g.visible = false; g.userData = { t: 0, size: 1 }; scene.add(g); return g; });
  }
  add(at, size, tone, life = 1e9) { const g = this.list[this.i++ % this.list.length]; g.visible = true; g.position.copy(at); g.rotation.set(0, Math.random() * TAU, 0); g.userData = { t: 0, size, life }; if (tone) g.children[1].material.color.set(tone); this.live = true; return g; }
  step(dt) { if (!this.live) return; for (const g of this.list) { if (!g.visible) continue; const u = g.userData; u.t += dt; if (u.t > u.life) { g.visible = false; continue; } g.scale.setScalar(u.size * (1 - 0.6 * Math.exp(-u.t * 22))); if (u.life - u.t < 1.5) g.scale.y *= Math.max(0.01, (u.life - u.t) / 1.5); } }
  clear() { for (const g of this.list) g.visible = false; this.live = false; }
}

// what stands round a ring in each kind of place: [first pair, second pair, third pair], stone colours, wood, leaves
const LOOKS = {
  canyon: { kinds: ['rock', 'wall', 'rock'], rock: '#b5502f', wood: '#8a5636', leaf: '#8fae4e', ground: '#a9532f' }, forest: { kinds: ['tree', 'wall', 'rock'], rock: '#8f9684', wood: '#6b4630', leaf: '#4f9f45', ground: '#b9a88c' }, snow: { kinds: ['pine', 'rock', 'wall'], rock: '#9fb0cc', wood: '#5a3d30', leaf: '#cfe2ee', ground: '#b9bcc6' }, desert: { kinds: ['rock', 'wall', 'pillar'], rock: '#d6a55f', wood: '#a06a3e', leaf: '#5caa62', ground: '#c9b48f' },
  ash: { kinds: ['rock', 'pillar', 'rock'], rock: '#5c414a', wood: '#3a2a34', leaf: '#3a2a34', ground: '#8f7a78' }, blossom: { kinds: ['tree', 'wall', 'pillar'], rock: '#a8a0a4', wood: '#6b4630', leaf: '#f59cbf', ground: '#c9b48f' }, crystal: { kinds: ['shard', 'rock', 'shard'], rock: '#5d5496', wood: '#5d5496', leaf: '#b79bff', ground: '#a79cc0' },
  dojo: { kinds: ['dummy', 'dummy', 'dummy'], rock: '#ecd08a', wood: '#7a4f38', leaf: '#c8362f', ground: '#c9bd7c' },
};
export const lookOf = biome => ['forest', 'forest', 'forest', 'canyon', 'desert', 'snow', 'ash', 'forest', 'blossom', 'crystal', 'forest'][biome] || 'forest';
const MAKE = {
  rock: (k, L) => { k.add(new THREE.DodecahedronGeometry(0.85, 0), L.rock, xf(0, 0.55, 0, 0.4, [1.1, 0.95, 1]), { top: '#ffffff' }); k.add(new THREE.DodecahedronGeometry(0.42, 0), L.rock, xf(0.75, 0.2, 0.4, 1.1)); return [0.95, 1.4]; },
  wall: (k, L) => { for (let i = -2; i <= 2; i++) k.add(new THREE.CylinderGeometry(0.17, 0.19, 1.7 + (i % 2 ? 0.18 : 0), 7).translate(0, 0.85, 0), L.wood, xf(i * 0.36, 0, 0)); for (const y of [0.5, 1.2]) k.box(1.9, 0.14, 0.12, '#3a2630', 0, y, 0.18); return [0.95, 1.8]; },
  pillar: (k, L) => { k.cyl(0.62, 0.7, 0.28, 8, L.rock); k.cyl(0.40, 0.46, 1.7, 8, L.rock, 0, 0.28, 0, { top: '#fff4e0' }); k.cyl(0.6, 0.5, 0.26, 8, L.rock, 0, 1.98, 0); return [0.62, 2.2]; },
  tree: (k, L) => { k.tube([[0, -0.1, 0], [0.08, 1.2, 0], [-0.04, 2.5, 0.05]], 0.24, 0.12, 7, L.wood); for (const [x, y, z, r] of [[0, 3.2, 0, 1.05], [0.75, 2.7, 0.2, 0.72], [-0.7, 2.75, -0.25, 0.7]]) k.ball(r, L.leaf, x, y, z, { top: '#ffffff' }); return [0.42, 4]; },
  pine: (k, L) => { k.cyl(0.14, 0.22, 1.4, 6, L.wood); for (const [r, y, h] of [[1.05, 0.9, 1.7], [0.8, 1.8, 1.5], [0.5, 2.7, 1.4]]) k.add(new THREE.ConeGeometry(r, h, 7).translate(0, h / 2, 0), '#5f8f86', xf(0, y, 0, y), { top: L.leaf }); return [0.42, 4]; },
  shard: (k, L) => { for (const [x, z, h, a, b] of [[0, 0, 2.5, 0.1, 0.1], [0.45, 0.15, 1.6, -0.4, 0.3], [-0.4, 0.25, 1.4, 0.3, -0.5]]) k.add(new THREE.CylinderGeometry(0, 0.34, h, 5).translate(0, h / 2, 0), '#7c5fe6', xf(x, -0.1, z, a, 1, a, b), { top: '#e9dcff', tint: -1 }); return [0.6, 2.2]; },
};
MAKE.dummy = (k, L) => { k.cyl(0.6, 0.7, 0.24, 12, '#3a2630'); k.cyl(0.13, 0.15, 2, 8, L.wood); k.cyl(0.36, 0.42, 1.05, 10, '#d9b36a', 0, 0.62, 0, { top: L.rock }); for (const h of [0.72, 1.1, 1.5]) k.cyl(0.44, 0.44, 0.07, 10, L.leaf, 0, h); k.ball(0.27, L.rock, 0, 1.95, 0); k.add(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 7).rotateZ(Math.PI / 2), L.wood, xf(0, 1.42, 0)); return [0.5, 2.2]; };      // straw dummies of a dojo
// how each of them falls to pieces: [body, size, colour inside]
const SPLIT = { rock: ['rock', [1.9, 1.35, 1.7]], wall: ['wall', [1.85, 1.75, 0.34], '#c79a66'], pillar: ['column', [1.0, 2.2, 1.0]], tree: ['splinter', [0.46, 2.6, 0.46], '#d9b27c'], pine: ['splinter', [0.42, 1.6, 0.42], '#d9b27c'], shard: ['column', [0.9, 2.1, 0.8], '#e9dcff'], dummy: ['splinter', [0.8, 2.0, 0.8], '#e8d49a'] };
const SPOTS = [[6.7, -3.3], [-5.9, -4.6], [7.4, 1.3]];

export function makeWreck({ scene, fx, sound }) {
  const pieces = new Pieces(scene, 130), craters = new Craters(scene, 9), crack = new Shatter(scene, 7, {}), mat = propMaterial(), made = {}, props = []; let look = LOOKS.canyon; const line = V(), v = V();
  const clear = () => { for (const p of props) scene.remove(p.o); props.length = 0; craters.clear(); crack.clear(); };
  const model = (name, kind) => made[name + kind] ||= (() => { const k = new Kit(), [r, h] = MAKE[kind](k, LOOKS[name]); return { g: k.geometry(), r, h }; })();
  const tones = p => p.kind === 'tree' ? [look.wood, look.leaf, look.leaf] : p.kind === 'pine' ? [look.wood, look.leaf, '#5f8f86'] : p.kind === 'wall' ? [look.wood, look.wood, '#3a2630'] : p.kind === 'dummy' ? [look.rock, look.leaf, look.wood] : p.kind === 'shard' ? ['#b79bff', '#7c5fe6'] : [look.rock, '#fff4e0', look.rock];
  const api = {
    props, scar: null, air: false, get ground() { return look.ground; },
    set(name) { clear(); look = LOOKS[name] || LOOKS.canyon; look.kinds.forEach((kind, i) => { for (const s of [1, -1]) { const { g, r, h } = model(LOOKS[name] ? name : 'canyon', kind), o = new THREE.Mesh(g, mat), [x, z] = SPOTS[i]; o.position.set(x * s, 0, z * s); o.rotation.y = Math.atan2(x * s, z * s); o.castShadow = o.receiveShadow = true; scene.add(o); props.push({ o, r, h, kind, at: o.position }); } }); },
    clear,
    break(p, dir = null, loud = true) {
      const i = props.indexOf(p); if (i < 0) return; props.splice(i, 1); scene.remove(p.o); const at = p.at.clone(), T = tones(p), real = gfx.level > 0 && SPLIT[p.kind]; if (real) crack.go(at, { shape: real[0], scale: real[1], tones: [T[0], T[0] === look.rock ? '#fff4e0' : T[0], real[2]], dir, speed: real[0] === 'splinter' ? 3.2 : 4.2, up: 2.6 + p.h * 0.5, from: dir ? V(-dir.x * p.r, 1, -dir.z * p.r) : null, yaw: p.o.rotation.y, hot: p.kind === 'shard' ? '#8a5cff' : null }); at.y = 0.3; pieces.burst(at, tones(p), { n: real ? 9 : 20, size: 0.16 + p.h * 0.03, speed: 4.5, up: 4 + p.h, dir }); if (p.h > 3) pieces.burst(at.clone().setY(2.4), tones(p).slice(1), { n: 14, size: 0.24, speed: 3.5, up: 2, dir });
      fx.dust(p.at.clone().setY(0.1), 1.8); fx.ring(p.at.clone().setY(0.06), '#fff3d0', { size: 2.2, life: 0.35 }); if (loud) sound?.play('crash');
    },
    mind(f) {
      if (api.air) return null; const ov = f.rubble ||= V(); crack.push(f.pos, v.copy(f.pos).sub(ov).multiplyScalar(60)); ov.copy(f.pos);
      const at = f.pos; let hit = null; for (const p of [...props]) { v.copy(at).sub(p.at).setY(0); const d = v.length(), m = p.r + 0.42; if (d >= m) continue;
        if (f.down && !(f.n.current === 'GetUp')) { if (d < m - 0.1) { v.negate().normalize(); api.break(p, v.clone()); hit = p; } } else if (!f.away) at.copy(p.at).addScaledVector(d > 1e-3 ? v.divideScalar(d) : v.set(1, 0, 0), m).setY(0); } return hit;
    },
    blast(at, r) { let n = 0; if (api.air) return n; crack.blast(at, r * 1.4, 8); for (const p of [...props]) if (Math.hypot(p.at.x - at.x, p.at.z - at.z) < r + p.r) { v.copy(p.at).sub(at).setY(0).normalize(); api.break(p, v.clone(), !n++); } return n; },
    swipe(at, dir) { if (api.air) return null; const p = props.find(p => Math.hypot(p.at.x - at.x, p.at.z - at.z) < p.r + 0.45); if (p) api.break(p, dir); return p; },
    crater(at, size) { if (api.air) return; v.copy(at).setY(0); if (Math.hypot(v.x, v.z) > 9.2) return; craters.add(v, size, look.ground); pieces.burst(v.clone(), [look.ground, look.rock], { n: Math.round(6 + size * 8), size: 0.07 + size * 0.05, speed: 3 + size * 2, up: 3 + size * 2, life: 1.1 }); },
    // a thing between the camera and the hero is not drawn
    step(dt, cam, hero) { pieces.step(dt); crack.step(dt); craters.step(dt); if (!cam) return; line.copy(hero).sub(cam).setY(0); const L = line.length() || 1; line.divideScalar(L); for (const p of props) { v.copy(p.at).sub(cam).setY(0); const u = v.dot(line), off = Math.abs(v.x * line.z - v.z * line.x); p.o.visible = !(u > -1.2 && u < L - 0.3 && off < p.r + 0.7); } },
  };
  return api;
}
