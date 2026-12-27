// Thousands of small things that the graphics chip moves all by itself. JavaScript only says once where each one starts; where it is now follows from the time (GPU particles).
//   const m = new Motes(parent, cap)     glowing sparks and embers: m.burst(at, colors, { n, speed, life, size, gravity, up, dir, drag, swirl, floor, late })
//   const a = new Arcs(parent, cap)      lightning: a.strike(from, to, color, { life, width, jag, forks, detail, times, grow })
//        times: how often it jumps to a new way while it lives; same: it only flickers and keeps its way
//   both: x.step(dt) every frame, x.clear(). They hang in `parent` and may be moved while they are alive (sky.js moves the origin of a fight)
//   branches(from, to, opts)             the lightning itself: every line is broken in the middle again and again, each time by less, and grows smaller copies of itself (a fractal)
//   makeDrift(world, scene, small)       what hangs in the air of each region: pollen, petals, embers, snow, fireflies at night. drift.step(dt, camera, on)
import * as THREE from 'three';
import { gfx } from './gfx.js';
import { HEAT } from './blackbody.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, C = new THREE.Color();

export class Ring {
  constructor(parent, cap, parts, base, index, material, order) {
    this.cap = cap; this.i = 0; this.time = 0; this.last = -1; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(base, 3)); g.setIndex(index); g.instanceCount = 0; this.high = 0; this.a = {};
    for (const [n, k] of Object.entries(parts)) { const a = this.a[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.visible = false; parent.add(this.mesh);
  }
  // the next free place. until: when what goes there is over
  take(until) { const i = this.i; this.i = (i + 1) % this.cap; this.high = Math.max(this.high, i + 1); this.last = Math.max(this.last, until); return i; }
  sent(from, n) { const L = Object.values(this.a), ranges = from + n <= this.cap ? [[from, n]] : [[from, this.cap - from], [0, from + n - this.cap]]; for (const a of L) { for (const [f, k] of ranges) a.addUpdateRange(f * a.itemSize, k * a.itemSize); a.needsUpdate = true; } this.mesh.geometry.instanceCount = this.high; this.mesh.visible = true; }
  step(dt) { if (!this.mesh.visible) return; this.time += dt; this.mesh.material.uniforms.t.value = this.time; if (this.time > this.last) this.rest(); }
  rest() { this.mesh.visible = false; this.time = 0; this.last = -1; this.i = this.high = 0; this.mesh.position.set(0, 0, 0); this.mesh.material.uniforms.t.value = 0; for (const a of Object.values(this.a)) a.clearUpdateRanges(); }
  clear() { if (this.mesh.visible) this.rest(); }
}
const GLOW = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };

export class Motes extends Ring {
  constructor(parent, cap = 2200) {
    super(parent, cap, { from: 4, go: 4, ink: 4, how: 4 }, [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], [0, 1, 2, 1, 3, 2], new THREE.ShaderMaterial({ ...GLOW, uniforms: { t: { value: 0 } },
      // how: gravity, drag, swirl, floor
      vertexShader: HEAT + `uniform float t;attribute vec4 from,go,ink,how;varying vec2 v;varying vec4 c;
        vec3 at(float s,out vec3 vel){float k=how.y,e=exp(-k*s);vec3 g=vec3(0.,-how.x,0.);vel=(go.xyz-g/k)*e+g/k;vec3 p=from.xyz+(go.xyz-g/k)*(1.-e)/k+g/k*s;float w=how.z*min(1.,s*1.5);p+=w*vec3(sin(s*5.1+from.x*9.+go.y*3.)+.5*sin(s*11.+go.x*5.),.6*sin(s*6.3+go.z*7.),cos(s*4.7+from.z*9.+go.x*3.)+.5*cos(s*9.+go.z*4.));float u=how.w-p.y;if(u>0.){p.y=how.w+.32*u*exp(-u*1.6);vel.y*=-.2;}return p;}
        void main(){float s=t-from.w,u=s/go.w;if(s<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 vel,p=at(s,vel);vec4 a=viewMatrix*modelMatrix*vec4(p,1.);vec3 d=mat3(viewMatrix)*vel;float l=length(d.xy),z=ink.w*(1.-u*u)*(1.+.35*sin(s*31.+go.x*9.));vec2 way=l>.05?d.xy/l:vec2(0.,1.);z=max(z,-a.z*.0011);
          a.xy+=way*position.y*(z*1.9+min(l*.030,z*9.))+vec2(-way.y,way.x)*position.x*z*1.9;v=position.xy;/* red and orange ones are hot things that cool down: white, yellow, orange, and dark red at the end */float warm=smoothstep(.25,.7,ink.r-ink.b)*smoothstep(-.02,.12,ink.r-ink.g)*.8;c=vec4(mix(mix(vec3(1.),ink.rgb,smoothstep(0.,.12,u)),heat(mix(4600.,1250.,pow(u,.55))),warm),1.-u*u);gl_Position=projectionMatrix*a;}`,
      fragmentShader: `varying vec2 v;varying vec4 c;void main(){float r=dot(v,v);if(r>1.)discard;float h=1.-r,core=smoothstep(.62,.92,h);gl_FragColor=vec4(mix(c.rgb,vec3(1.),core*.5),(h*h*h*.75+core)*c.a);
        #include <colorspace_fragment>
        }` }), 7);
  }
  burst(at, colors, { n = 40, speed = 5, life = 0.8, size = 0.045, gravity = 6, up = 0.4, dir = null, drag = 2.4, swirl = 0, floor = 0.02, late = 0, wide = 0 } = {}) {
    n = Math.min(n, this.cap >> 1); const { from, go, ink, how } = this.a, first = this.i, inks = colors.map(c => C.set(c).toArray()), o = this.mesh.position;
    for (let k = 0; k < n; k++) { const T = this.time + R() * late, L = life * (0.55 + R() * 0.75), i = this.take(T + L); let x = R() * 2 - 1, y = R() * 2 - 1 + up, z = R() * 2 - 1; const l = speed * (0.35 + R() * 0.95) / (Math.hypot(x, y, z) || 1); x *= l; y *= l; z *= l; if (dir) { x += dir.x * speed; y += dir.y * speed; z += dir.z * speed; }
      from.setXYZW(i, at.x - o.x + (R() - 0.5) * wide, at.y - o.y + (R() - 0.5) * wide * 0.6, at.z - o.z + (R() - 0.5) * wide, T); go.setXYZW(i, x, y, z, L); const c = inks[k % inks.length]; ink.setXYZW(i, c[0], c[1], c[2], size * (0.55 + R() * 0.9)); how.setXYZW(i, gravity, drag, swirl, floor - o.y); }
    this.sent(first, n);
  }
}

// A crooked line from a to b as pieces [from, to, width, how far along], with branches that are crooked lines themselves
export function branches(a, b, { jag = 0.35, detail = 5, forks = 5, width = 1, depth = 2, from = 0, to = 1 } = {}, out = []) {
  let pts = [a.clone(), b.clone()]; const d = V().subVectors(b, a), L = d.length() || 1e-3, side = V(), up = V(); d.divideScalar(L); side.crossVectors(d, Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).normalize(); up.crossVectors(side, d); let sway = L * jag * 0.42;
  for (let n = 0; n < detail; n++) { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const w = R() * 6.283, r = sway * (0.35 + R() * 0.75); q.push(pts[i - 1].clone().lerp(pts[i], 0.42 + R() * 0.16).addScaledVector(side, Math.cos(w) * r).addScaledVector(up, Math.sin(w) * r), pts[i]); } pts = q; sway *= 0.52; }
  const n = pts.length - 1; for (let i = 0; i < n; i++) out.push([pts[i], pts[i + 1], width * (1 - 0.55 * i / n), from + (to - from) * i / n]);
  if (depth > 0) for (let k = 0; k < forks; k++) { const i = 1 + Math.floor((0.08 + 0.80 * (k + R()) / forks) * (n - 1)), p = pts[i], u = i / n, len = L * (1 - u * 0.6) * (0.16 + R() * 0.26), w = R() * 6.283, e = d.clone().multiplyScalar(0.75).addScaledVector(side, Math.cos(w) * (0.5 + R() * 0.5)).addScaledVector(up, Math.sin(w) * (0.5 + R() * 0.5)).normalize(); branches(p, p.clone().addScaledVector(e, len), { jag: jag * 1.15, detail: Math.max(2, detail - 2), forks: Math.max(1, forks >> 1), width: width * 0.48, depth: depth - 1, from: from + (to - from) * u, to: from + (to - from) * Math.min(1, u + 0.4) }, out); }
  return out;
}
export class Arcs extends Ring {
  constructor(parent, cap = 1400, order = 8) {
    super(parent, cap, { a: 4, b: 4, ink: 3, how: 4 }, [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], [0, 1, 2, 1, 3, 2], new THREE.ShaderMaterial({ ...GLOW, uniforms: { t: { value: 0 } },
      // a: start and width, b: end and place along the line, how: birth, life, seconds the first flash takes to run down, strength
      vertexShader: `uniform float t;attribute vec4 a,b,how;attribute vec3 ink;varying vec2 v;varying vec4 c;void main(){float s=t-how.x,u=s/how.y;if(s<0.||u>=1.||s<b.w*how.z){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 p=viewMatrix*modelMatrix*vec4(a.xyz,1.),q=viewMatrix*modelMatrix*vec4(b.xyz,1.);vec3 d=normalize(q.xyz-p.xyz+1e-6);float w=max(a.w,-mix(p.z,q.z,.5)*.0016)*(1.-.45*u);p.xyz-=d*w*.8;q.xyz+=d*w*.8;vec3 m=mix(p.xyz,q.xyz,position.y),n=normalize(cross(d,-normalize(m))+1e-6);m+=n*position.x*w*5.;
        float tip=how.z>0.?1.+1.5*exp(-abs(s-b.w*how.z)*40.):1.;v=vec2(position.x,position.y);c=vec4(ink,how.w*tip*(1.-u*u)*(.72+.28*sin(t*97.+how.x*31.)));gl_Position=projectionMatrix*vec4(m,1.);}`,
      fragmentShader: `varying vec2 v;varying vec4 c;void main(){float x=abs(v.x),core=smoothstep(.27,.12,x),h=1.-x;gl_FragColor=vec4(mix(c.rgb,vec3(1.),core*.92),min(1.,(core+h*h*h*.38)*c.a));
        #include <colorspace_fragment>
        }` }), order);
  }
  strike(a, b, color, { life = 0.22, width = 0.03, jag = 0.35, forks = 4, detail = 5, times = 1, grow = 0, depth = 2, strength = 1, late = 0, same = false } = {}) {
    const { a: A, b: B, ink, how } = this.a, o = this.mesh.position, first = this.i, each = life / times; let n = 0, L = null; C.set(color);
    for (let k = 0; k < times; k++) { L = same && L || branches(a, b, { jag, forks, detail, depth }); const born = this.time + late + k * each; if (n + L.length > this.cap) break; for (const [p, q, w, u] of L) { const i = this.take(born + each * 1.25); n++; A.setXYZW(i, p.x - o.x, p.y - o.y, p.z - o.z, w * width); B.setXYZW(i, q.x - o.x, q.y - o.y, q.z - o.z, u); ink.setXYZ(i, C.r, C.g, C.b); how.setXYZW(i, born, each * 1.25, k ? 0 : grow, strength * (1 - 0.35 * k / times)); } }
    this.sent(first, n); return n;
  }
}

// colour, second colour, size, [wind across, up], swirl, how many (0 to 1), glows, flutters like a leaf
const AIR = { 1: ['#fff6c8', '#ffffff', 0.045, [1.6, 0.15], 0.9, 0.5, 0, 0], 2: ['#e8f5b0', '#b9e08a', 0.05, [0.8, -0.35], 0.8, 0.5, 0, 0.5], 3: ['#e8a878', '#ffd2a8', 0.045, [4.5, 0.2], 0.6, 0.6, 0, 0], 4: ['#ffe2a6', '#fff2cf', 0.045, [7, 0.1], 0.5, 0.8, 0, 0], 5: ['#ffffff', '#e6f2ff', 0.06, [1.6, -1.7], 0.7, 1, 0, 0], 6: ['#ff7a2a', '#ffd070', 0.06, [1.2, 2.2], 1.0, 0.9, 1, 0], 7: ['#a8e6a0', '#e6ffd8', 0.07, [1.6, -0.6], 1.1, 0.5, 0, 1], 8: ['#ff9cc4', '#ffe0ec', 0.10, [2.0, -0.9], 1.2, 1, 0, 1], 9: ['#c79bff', '#ff9bf0', 0.055, [0.3, 0.7], 0.7, 0.8, 1, 0], 10: ['#d8f0a0', '#ffffff', 0.05, [0.6, 0.25], 0.9, 0.6, 0, 0] }, FLIES = ['#d8ff6a', '#8dffb0', 0.15, [0.3, 0.1], 1.7, 1, 1, 0];
export function makeDrift(world, scene, small) {
  const N = small ? 300 : 520, B = [48, 22, 48], g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(N * 4).map(() => R()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = 0;
  const u = { time: world.uniforms.time, eye: { value: V() }, k: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, go: { value: V() }, how: { value: new THREE.Vector4() }, dim: { value: 1 } }, vs = `uniform float time;uniform vec3 eye,go,c1,c2;uniform vec4 how;attribute vec4 seed;varying vec2 v;varying vec4 c;void main(){vec3 b=vec3(${B.map(q => q.toFixed(1)).join()}),q=seed.xyz*b+go*time*(.6+.8*seed.w);q+=how.y*vec3(sin(time*.9+seed.x*40.),.7*sin(time*1.3+seed.y*40.),cos(time*.8+seed.z*40.));q=mod(q-eye,b)-b*.5+eye;float d=distance(q,eye),a=smoothstep(1.2,4.,d)*(1.-smoothstep(15.,23.,d));
      vec4 p=viewMatrix*vec4(q,1.);float w=time*(1.5+2.*seed.w)+seed.x*60.;vec2 f=position.xy;f.y*=mix(1.,.25+.65*abs(sin(w*1.3)),how.w);f=mat2(cos(w),-sin(w),sin(w),cos(w))*f;p.xy+=f*how.x*(.6+.8*seed.y);v=position.xy;c=vec4(mix(c1,c2,seed.z),a*mix(1.,.25+.75*smoothstep(.1,.8,sin(time*2.2+seed.w*50.)),how.z));gl_Position=projectionMatrix*p;}`;
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: `uniform float k,dim;uniform vec4 how;varying vec2 v;varying vec4 c;void main(){vec2 q=v;q.x*=1.+.9*how.w*(.5+.5*v.y);float r=length(q);if(r>1.)discard;float h=1.-r,a=mix(smoothstep(0.,.35,h)*.85,h*h+smoothstep(.65,.8,h),how.z);gl_FragColor=vec4(mix(c.rgb*dim,c.rgb,how.z),a*c.a*k);
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; scene.add(mesh); let now = null, much = 0;
  return { mesh, get kind() { return now; }, step(dt, camera, on = true) {
    const p = camera.position, b = world.biomeAt(p.x, p.z), near = p.y - Math.max(0, world.heightAt(p.x, p.z)) < 60, flies = world.light.night > 0.6 && [1, 2, 7, 10].includes(b), want = on && near ? flies ? FLIES : AIR[b] || null : null;
    if (want !== now) { u.k.value -= dt * 1.5; if (u.k.value <= 0 || !now) { u.k.value = 0; now = want; if (now) { const [a, c, s, w, sw, n, glow, leaf] = now; u.c1.value.set(a); u.c2.value.set(c); u.how.value.set(s, sw, glow, leaf); u.go.value.set(w[0], w[1], w[0] * 0.5); much = n; mat.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending; } } } else if (now) u.k.value = Math.min(1, u.k.value + dt);
    g.instanceCount = Math.round(N * much * gfx.pick(0, 0.35, 0.8, 1)); mesh.visible = !!now && u.k.value > 0.01 && g.instanceCount > 0; u.eye.value.copy(p); u.dim.value = 0.35 + 0.65 * world.uniforms.amb.value;
  } };
}
