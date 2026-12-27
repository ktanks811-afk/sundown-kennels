// Things that break the way stone does: cut into cells around random points inside (a Voronoi pattern in three dimensions), so that all pieces fit together at the first moment and then fly apart.
//   const crack = new Shatter(scene, 8);
//   crack.go(at, { shape: 'rock', scale: [1, 1, 1], tones: [outside, top, inside], dir, speed, up, life, from, floor, hot, yaw })
//        shape: rock, wall, column, splinter (wood, along y).  from: where the blow landed, from the middle of the thing's foot; cracks run out from there.  floor: height of the ground there, or null in the air
//   crack.step(dt)  crack.clear()
//   new Shatter(scene, 8, { ground, water })     with real bodies (rigid.js): the pieces land on their corners, tip over, knock into each other, roll downhill and can be kicked. crack.rigid is null without them
//   crack.push(pos, vel, r)  crack.blast(at, r, force)     somebody walks through them, something goes off among them
//   plates()                 broken ground: flat cells round a hole, for craters
//   cells(planes, n, seed)   the cutting itself
import * as THREE from 'three';
import { Rigid } from './rigid.js';
import { gfx } from './gfx.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const seeded = n => { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// what is left of a convex body on the near side of the plane n * p = d. The cut gets a face of its own
function clip(body, n, d, inner) {
  const out = [], rim = []; let cut = false;
  for (const f of body) { const p = f.p, q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = dot(a, n) - d, v = dot(b, n) - d; if (u <= 1e-7) q.push(a); if (u > 1e-7 !== v > 1e-7) { const c = mix(a, b, u / (u - v)); q.push(c); rim.push(c); cut = true; } } if (q.length > 2) out.push({ p: q, inner: f.inner }); }
  if (!cut) return out; const pts = []; for (const r of rim) if (!pts.some(p => Math.abs(p[0] - r[0]) + Math.abs(p[1] - r[1]) + Math.abs(p[2] - r[2]) < 1e-5)) pts.push(r); if (pts.length < 3) return out;
  const m = pts.reduce((s, p) => s.map((v, i) => v + p[i] / pts.length), [0, 0, 0]), x = unit(sub(pts[0], m)), y = cross(n, x); pts.sort((a, b) => Math.atan2(dot(sub(a, m), y), dot(sub(a, m), x)) - Math.atan2(dot(sub(b, m), y), dot(sub(b, m), x))); out.push({ p: pts, inner }); return out;
}
const bigBox = () => { const s = 9, c = (x, y, z) => [x * s, y * s, z * s]; return [[c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), c(1, -1, 1)], [c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1), c(-1, -1, -1)], [c(-1, 1, -1), c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1)], [c(-1, -1, 1), c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1)], [c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], [c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1)]].map(p => ({ p, inner: false })); };
export function cells(planes, n, seed, place) {
  const r = seeded(seed), whole = planes.reduce((b, [m, d]) => clip(b, m, d, false), bigBox()), all = whole.flatMap(f => f.p), lo = [0, 1, 2].map(i => Math.min(...all.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...all.map(p => p[i]))), sites = []; let tries = 0;
  while (sites.length < n && tries++ < 4000) { const p = place ? place(r) : lo.map((v, i) => v + (hi[i] - v) * r()); if (planes.every(([m, d]) => dot(p, m) < d)) sites.push(p); }
  return sites.map((s, i) => { let b = whole; for (let j = 0; j < sites.length && b.length; j++) if (j !== i) { const q = sites[j], m = sub(q, s), l = Math.hypot(...m); b = clip(b, m.map(v => v / l), dot(mix(s, q, 0.5), m) / l, true); } return b; }).filter(b => b.length > 3);
}
const heart = b => { const P = b.flatMap(f => f.p); return P.reduce((s, p) => s.map((v, i) => v + p[i] / P.length), [0, 0, 0]); };

// every body stands on y = 0, is 1 high and about 1 wide
const ring = (k, r, top = r) => Array.from({ length: k }, (_, i) => { const a = i / k * Math.PI * 2 + 0.2; return [unit([Math.cos(a), r - top, Math.sin(a)]), r / Math.hypot(1, r - top)]; }), FOOT = [[0, -1, 0], 0], LID = [[0, 1, 0], 1], PHI = (1 + Math.sqrt(5)) / 2;
const ROCK = [[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI], [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]].map(unit).map(m => [m, 0.5 + m[1] * 0.5]);
const SHAPES = { rock: [ROCK, 17], wall: [[[[1, 0, 0], 0.5], [[-1, 0, 0], 0.5], [[0, 0, 1], 0.5], [[0, 0, -1], 0.5], FOOT, LID], 18], column: [[...ring(8, 0.5, 0.42), FOOT, LID], 18], splinter: [[...ring(7, 0.5, 0.36), FOOT, LID], 16] };
const made = {}, model = (shape, v) => made[shape + v] ||= (() => {
  const [planes, n] = SHAPES[shape], at = [], nor = [], seat = [], more = [], parts = [];
  // wood splits along the grain: its points lie close together across the trunk and far apart along it
  cells(planes, n, 71 + v * 13 + shape.length).forEach((b, id) => { const c = heart(b); parts.push({ c, pts: corners(b, c) }); const size = Math.max(...b.flatMap(f => f.p.map(p => Math.hypot(...sub(p, c))))); for (const f of b) for (let i = 1; i < f.p.length - 1; i++) { const t = [f.p[0], f.p[i], f.p[i + 1]], m = unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))); for (const p of t) { at.push(...p); nor.push(...m); seat.push(...c); more.push(id / n, f.inner ? 1 : 0, size); } } });
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', at], ['normal', nor], ['seat', seat], ['more', more]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.userData.parts = parts; return g;
})();
// the corners that matter most when a piece lands: up to twelve, as far from each other as can be, measured from its middle
const corners = (b, c) => { const all = []; for (const f of b) for (const p of f.p) if (!all.some(q => Math.hypot(...sub(p, q)) < 1e-3)) all.push(p); const out = [all.reduce((m, p) => Math.hypot(...sub(p, c)) > Math.hypot(...sub(m, c)) ? p : m)]; while (out.length < Math.min(12, all.length)) { let best = null, far = -1; for (const p of all) { const d = Math.min(...out.map(q => Math.hypot(...sub(p, q)))); if (d > far) { far = d; best = p; } } out.push(best); } return out.map(p => sub(p, c)); };

const NONE = new THREE.DataTexture(new Float32Array(8), 2, 1, THREE.RGBAFormat, THREE.FloatType); NONE.needsUpdate = true;
const material = bodies => {
  const m = new THREE.MeshLambertMaterial(), u = m.userData.u = { t: { value: 0 }, size: { value: new THREE.Vector3(1, 1, 1) }, from: { value: new THREE.Vector3() }, push: { value: new THREE.Vector3() }, pace: { value: new THREE.Vector4() }, low: { value: 0 }, outC: { value: new THREE.Color() }, topC: { value: new THREE.Color() }, inC: { value: new THREE.Color() }, hot: { value: new THREE.Color(0) }, bodies: { value: bodies || NONE }, row: { value: -1 }, count: { value: 1 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    // pace: speed, up, life, spin. A piece flies, lands, hops once, slides to rest and at last sinks away
    s.vertexShader = `attribute vec3 seat,more;uniform highp sampler2D bodies;uniform float t,low,row,count;uniform vec3 size,from,push,outC,topC,inC;uniform vec4 pace;varying vec3 vInk;varying float vHot;
      vec3 rnd3(float n){return fract(sin(vec3(n*91.7+1.3,n*47.3+5.1,n*73.9+9.7))*43758.5453);}vec3 turnBy(vec3 v,vec3 a,float w){float c=cos(w),s=sin(w);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
      ` + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 r=rnd3(more.x+.013),c0=seat*size,away=c0-from;float far_=length(away),big=more.z*pow(size.x*size.y*size.z,.33333),s=max(0.,t-far_*.018),G=17.;
      vec3 v0=normalize(away+vec3(0.,.001,0.))*pace.x*(.35+.8*r.x)/(1.+far_*.25)+push*(.45+.75*r.y);v0.y+=pace.y*(.25+.9*r.z);float fl=low+big*.38,y0=max(c0.y,fl+.001),t1=(v0.y+sqrt(v0.y*v0.y+2.*G*(y0-fl)))/G,e=max(0.,s-t1),vb=(G*t1-v0.y)*.30,slide=(1.-exp(-3.2*e))*.17,go=min(s,t1);
      vec3 hop=c0;hop.xz+=v0.xz*(go+slide);hop.y=s<t1?c0.y+v0.y*s-.5*G*s*s:fl+max(0.,vb*e-.5*G*e*e);if(s<=0.)hop=c0;float end=smoothstep(pace.z*.72,pace.z,t),turn_=pace.w*(.4+r.y)*(go+(1.-exp(-4.*e))*.25);vec3 axis=normalize(r-.5);
      vec4 bp=vec4(0.),bq=vec4(0.,0.,0.,1.);if(row>=0.){int id=int(more.x*count+.5);bp=texelFetch(bodies,ivec2(id*2,int(row)),0);bq=texelFetch(bodies,ivec2(id*2+1,int(row)),0);hop=bp.xyz;end=1.-bp.w;}
      vec3 nn=normalize(normal/size),objectNormal=row>=0.?nn+2.*cross(bq.xyz,cross(bq.xyz,nn)+bq.w*nn):turnBy(nn,axis,turn_);vInk=mix(mix(outC,topC,smoothstep(.45,1.,position.y)*step(.2,normal.y)),inC,more.y)*(.86+.28*r.x);vHot=more.y*exp(-t*2.6);`).replace('#include <begin_vertex>', 'vec3 off=(position-seat)*size;vec3 transformed=hop+(row>=0.?off+2.*cross(bq.xyz,cross(bq.xyz,off)+bq.w*off):turnBy(off,axis,turn_))*(1.-end);transformed.y-=end*big*.5;');
    s.fragmentShader = 'uniform vec3 hot;varying vec3 vInk;varying float vHot;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vInk;').replace('#include <opaque_fragment>', 'outgoingLight+=hot*vHot;\n#include <opaque_fragment>\ngl_FragColor.a=1.-min(.8,max(hot.r,max(hot.g,hot.b))*vHot);'); };
  m.customProgramCacheKey = () => 'cells'; return m;
};
const A = new THREE.Color(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const Q = new THREE.Quaternion(), W = new THREE.Vector3(), MOST = 18;
export class Shatter {
  constructor(scene, n = 8, real = null) {
    this.scene = scene; this.n = n; this.i = 0; this.list = []; this.live = 0; this.rigid = real && new Rigid({ cap: n * MOST, ...real });
    if (real) { this.data = new Float32Array(n * MOST * 8); this.tex = new THREE.DataTexture(this.data, MOST * 2, n, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; }
  }
  go(at, { shape = 'rock', scale = [1, 1, 1], tones = ['#8f8a86'], dir = null, speed = 5, up = 4, life = 3.2, from = null, floor = 0, hot = null, yaw = Math.random() * 6.28, spin = 5 } = {}) {
    let m = this.list.find(o => !o.visible); if (!m) { if (this.list.length < this.n) { m = new THREE.Mesh(model('rock', 0), material(this.tex)); m.userData.row = this.list.length; m.userData.ids = []; m.frustumCulled = false; this.list.push(m); this.scene.add(m); } else m = this.list[this.i++ % this.n]; } this.free(m);
    m.geometry = model(shape, Math.floor(Math.random() * 3)); m.visible = true; m.position.copy(at); m.rotation.y = yaw; const u = m.material.userData.u; u.t.value = 0; u.size.value.set(...scale); u.pace.value.set(speed, up, life, spin); u.low.value = floor === null ? -1e6 : floor - at.y; u.row.value = -1;
    if (dir) u.push.value.copy(D.copy(dir).applyAxisAngle(Y, -yaw)).multiplyScalar(speed); else u.push.value.set(0, 0, 0); if (from) u.from.value.copy(from).applyAxisAngle(Y, -yaw); else u.from.value.set(0, scale[1] * 0.45, 0);
    const c = tones; u.outC.value.set(c[0]); u.topC.value.set(c[1] || c[0]); if (c[2]) u.inC.value.set(c[2]); else u.inC.value.copy(A.set(c[0])).multiplyScalar(0.62); u.hot.value.set(hot || '#000'); this.live++; if (this.rigid && floor !== null && gfx.level > 0) this.embody(m, at, scale, dir, speed, up, life, yaw, spin, shape); return m;
  }
  // every piece becomes a body: thrown away from where the blow landed, just as the painted flight above does it
  embody(m, at, scale, dir, speed, up, life, yaw, spin, shape) {
    const parts = m.geometry.userData.parts, u = m.material.userData.u, R = this.rigid, f = u.from.value, rnd = Math.random; Q.setFromAxisAngle(Y, yaw); m.rotation.y = 0; u.row.value = m.userData.row; u.count.value = parts.length; u.pace.value.z = life = life * 1.5 + gfx.pick(0, 2, 5, 8);
    for (const { c, pts } of parts) {
      const P = new Float32Array(pts.length * 3), lo = [9, 9, 9], hi = [-9, -9, -9]; pts.forEach((p, k) => { for (let a = 0; a < 3; a++) { const v = P[k * 3 + a] = p[a] * scale[a]; lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); } }); const x = c[0] * scale[0], y = c[1] * scale[1], z = c[2] * scale[2], dx = x - f.x, dy = y - f.y, dz = z - f.z, far = Math.hypot(dx, dy, dz) || 1, k = speed * (0.35 + 0.8 * rnd()) / (1 + far * 0.25);
      D.set(dx / far * k, dy / far * k + up * (0.25 + 0.9 * rnd()), dz / far * k).applyQuaternion(Q); if (dir) D.addScaledVector(dir, speed * (0.45 + 0.75 * rnd())); W.set(x, y, z).applyQuaternion(Q); const s = () => (rnd() - 0.5) * spin * 1.6;
      m.userData.ids.push(R.add({ x: at.x + W.x, y: at.y + W.y, z: at.z + W.z, v: [D.x, D.y, D.z], w: [s(), s(), s()], size: [0, 1, 2].map(a => Math.max(0.02, (hi[a] - lo[a]) * 0.36)), pts: P, turn: [Q.x, Q.y, Q.z, Q.w], wood: shape === 'splinter' })); }
    this.write(m); this.tex.needsUpdate = true;
  }
  free(m) { for (const i of m.userData.ids) if (i >= 0) this.rigid.drop(i); m.userData.ids.length = 0; }
  write(m) { const u = m.material.userData.u, t = u.t.value, L = u.pace.value.z, { p, q } = this.rigid, d = this.data, o = m.position; m.userData.ids.forEach((i, k) => { const a = (m.userData.row * MOST + k) * 8; if (i < 0) { d[a + 3] = 0; return; } const end = Math.max(0, Math.min(1, (t - L + 1.1 + (k % 5) * 0.12) / 0.6)); d[a] = p[i * 3] - o.x; d[a + 1] = p[i * 3 + 1] - o.y; d[a + 2] = p[i * 3 + 2] - o.z; d[a + 3] = 1 - end * end * (3 - 2 * end); for (let j = 0; j < 4; j++) d[a + 4 + j] = q[i * 4 + j]; }); }
  push(pos, vel, r = 0.45, tall = 1.9) { if (this.rigid?.live) this.rigid.push(pos.x, pos.y, pos.z, r, tall, vel?.x || 0, vel?.y || 0, vel?.z || 0); }
  blast(at, r, force) { return this.rigid?.live ? this.rigid.blast(at.x, at.y, at.z, r, force) : 0; }
  // for the motion blur (smear.js): every piece that flies right now
  flying(add) { const R = this.rigid; if (!R?.awake) return; for (let i = 0; i < R.cap; i++) if (R.on[i] === 1) { const k = i * 3, v = R.v; if (v[k] ** 2 + v[k + 1] ** 2 + v[k + 2] ** 2 > 4) add(R.p[k], R.p[k + 1], R.p[k + 2], R.r[i] * 1.3, v[k], v[k + 1], v[k + 2]); } }
  step(dt) { if (!this.live) return; let n = 0, moved = false; if (this.rigid?.live) { this.rigid.step(dt); moved = true; } for (const m of this.list) if (m.visible) { const u = m.material.userData.u; u.t.value += dt; if (u.t.value >= u.pace.value.z) { m.visible = false; this.free(m); } else { n++; if (m.userData.ids.length) this.write(m); } } this.live = n; if (moved) this.tex.needsUpdate = true; }
  clear() { for (const m of this.list) { m.visible = false; this.free(m); } this.live = 0; }
}

let slabs = null; export function plates() {
  return slabs ||= cells([[[0, 1, 0], 0.09], [[0, -1, 0], 0.09], ...ring(12, 1.42)], 34, 5, r => { const a = r() * 6.283, d = 0.35 + 1.05 * r(); return [Math.cos(a) * d, (r() - 0.5) * 0.02, Math.sin(a) * d]; }).map(b => { const c = heart(b), d = Math.hypot(c[0], c[2]), p = []; for (const f of b) for (let i = 1; i < f.p.length - 1; i++) p.push(...sub(f.p[0], c), ...sub(f.p[i], c), ...sub(f.p[i + 1], c)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return { g, x: c[0], z: c[2], d, a: Math.atan2(c[0], c[2]) }; }).filter(q => q.d > 0.62 && q.d < 1.34);
}
