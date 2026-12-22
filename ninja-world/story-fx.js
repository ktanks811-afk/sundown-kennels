// What happens in the sky and the air of the story mode. All of it lives in the stage's own scene, next to the fighters.
//   const show = new SkyShow(scene, calm)     show.step(dt, camera)   show.clear()
//   show.lamp(at, size, color)                a bright star that hangs in the sky; lamp.out(seconds, into) draws it into somebody's hand, lamp.gone
//   show.comet(from, to, seconds, color)      a falling star with a long tail; returns { at } for the camera to follow
//   show.rise(from, color)                    a star going home: up out of a broken shard into the sky
//   show.blackSun(at, size)                   the hole Zaon opens in the sky; .grow(k) from 0 to 1
//   show.drift(kind, on)                      'ember', 'petal', 'ash' or 'light' floating through the air round the camera
import * as THREE from 'three';
import { shade } from './ninja-techfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, Z = V(0, 0, 1), one = V(), two = V();
const QUAD = new THREE.PlaneGeometry(2, 2);
// a star with four long points, as it is drawn in a comic
const STAR = 'vec2 q=u*2.-1.;float r=length(q);float s=.030/(abs(q.x*q.y)*9.+r*r*1.1+.012);s*=smoothstep(1.,.15,r);float core=smoothstep(.16,.03,r);float d=.016/(abs((q.x+q.y)*(q.x-q.y))*7.+r*r*2.4+.03)*smoothstep(.6,.0,r);vec3 c=mix(a,b,clamp(s*.8+core,0.,1.));gl_FragColor=vec4(c*(s*.75+core*1.3+d)*k*(.92+.08*sin(t*23.)),1.);';
// a black disc eating the light round it: a bright broken rim, long rays bent into a spiral, and dust falling in
const HOLE = 'vec2 q=(u*2.-1.)*1.6;float r=length(q),g=atan(q.y,q.x);float w=g+1.7/(r+.28)-t*.22;vec2 e=vec2(cos(w),sin(w));float n=fb(e*(1.5+r*1.4)+t*.04,9.);float n2=fb(e*(3.4+r*3.)-t*.06,30.);float R=.44;float rim=smoothstep(R-.012,R+.004,r)*exp(-(r-R)*17.);float rays=smoothstep(.42,.86,n+.22*n2)*exp(-(r-R)*2.7)*step(R,r)*smoothstep(1.6,.9,r);float disc=smoothstep(R+.004,R-.006,r);vec3 c=mix(a,b,clamp(rim*1.1+rays*.35,0.,1.))*(rim*2.1+rays*.9);float dark=max(disc,.72*smoothstep(1.55,.45,r)*(.6+.4*n));gl_FragColor=vec4(c*k,max(dark*k,clamp(rim+rays,0.,1.)*k));';
const TAIL = 'float x=abs(u.x*2.-1.),y=u.y;float w=y;float f=smoothstep(w,w*.1,x)*pow(y,1.6);float n=.6+.4*fb(vec2(u.x*7.,y*4.+t*5.),40.);float core=smoothstep(w*.35,0.,x)*pow(y,3.);gl_FragColor=vec4((a*f*n+b*core)*k,1.);';

const DRIFT = {
  ember: { n: 90, c: ['#ffb13d', '#ff5a1f'], v: [0.5, 1.5, 0.2], size: 0.045, add: true, turn: 0 }, light: { n: 80, c: ['#fff6cf', '#ffd45a'], v: [0.05, 0.7, 0], size: 0.05, add: true, turn: 0 },
  petal: { n: 110, c: ['#ffc4dc', '#ff8fbd'], v: [2.6, -0.9, 0.6], size: 0.085, add: false, turn: 1 }, ash: { n: 90, c: ['#8a84a0', '#2a2438'], v: [0.6, 0.25, 0.3], size: 0.055, add: false, turn: 1 },
};
function makeDrift(kind) {
  const D = DRIFT[kind], g = new THREE.BufferGeometry(), a = new Float32Array(D.n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: D.add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, eye: { value: V() }, v: { value: V(...D.v) }, tall: { value: 700 }, size: { value: D.size }, a: { value: new THREE.Color(D.c[0]) }, b: { value: new THREE.Color(D.c[1]) }, turn: { value: D.turn } },
    vertexShader: 'uniform float t,tall,size;uniform vec3 eye,v;varying float f,s,sp;void main(){vec3 B=vec3(15.,8.,15.);s=fract(position.x*37.3);vec3 q=position*B+v*t*(.55+.9*s)+vec3(sin(t*1.1+s*40.),cos(t*.9+s*21.)*.6,cos(t*.8+s*33.))*.45;q=mod(q-eye+B*.5,B)-B*.5+eye;vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;f=smoothstep(.9,2.2,-p.z)*smoothstep(8.,5.,distance(q,eye));sp=t*(1.5+3.*s)+s*50.;gl_PointSize=size*(.55+s)*tall*projectionMatrix[1][1]*.5/max(.6,-p.z);}',
    fragmentShader: `uniform vec3 a,b;uniform float k,turn;varying float f,s,sp;void main(){vec2 q=gl_PointCoord*2.-1.;float o;vec3 c=mix(a,b,s);if(turn>.5){float C=cos(sp),S=sin(sp);q=mat2(C,S,-S,C)*q;q.y/=.35+.5*abs(sin(sp*.7));o=smoothstep(1.,.88,length(vec2(q.x,q.y*1.5))+.25*q.x);c*=.85+.15*sin(sp);}else{float r=abs(q.x)+abs(q.y);o=smoothstep(1.,.0,r);c=mix(c,vec3(1.),smoothstep(.5,.0,r));}if(o<.02)discard;gl_FragColor=vec4(c*${D.add ? 'k' : '1.'},o*f*k);\n#include <colorspace_fragment>\n}` }));
  m.frustumCulled = false; m.renderOrder = 7; return m;
}

export class SkyShow {
  constructor(scene, calm) { this.root = new THREE.Group(); scene.add(this.root); this.calm = calm; this.list = []; this.air = {}; this.t = 0; this.tall = 700; }
  put(geo, mat, order = 5) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; this.root.add(m); return m; }
  drop(o) { for (const m of o.parts) { m.removeFromParent(); if (m.geometry !== QUAD) m.geometry.dispose(); m.material.dispose(); } o.gone = true; }
  clear() { for (const o of this.list) this.drop(o); this.list.length = 0; for (const k in this.air) { this.air[k].m.removeFromParent(); this.air[k].m.geometry.dispose(); this.air[k].m.material.dispose(); } this.air = {}; this.sun = null; }
  add(parts, tick) { const o = { parts, tick, age: 0, gone: false }; this.list.push(o); return o; }
  lamp(at, size = 6, c = '#fff1c4', c2 = '#ffffff') {
    const m = this.put(QUAD, shade(STAR, { a: c, b: c2 }), 4), pos = at.clone(), o = this.add([m], (dt, cam) => { let s = size * (1 + 0.06 * Math.sin(o.age * 5)), k = 1; if (o.end) { const u = o.age2 = (o.age2 || 0) + dt / o.end; if (u < 0.35) { k = Math.random() < 0.5 ? 0.25 : 1.1; s *= 1 + u; } else if (o.into) { const w = smooth((u - 0.35) / 0.55); m.position.copy(pos).lerp(o.into(one), w * w); s = size * (1 - 0.985 * w) + 0.3 * w; k = 1.2; } else { s *= Math.max(0, 1 - (u - 0.35) * 2.2); } if (u >= 1) return true; } m.quaternion.copy(cam.quaternion); m.scale.setScalar(Math.max(0.001, s)); m.material.uniforms.k.value = k; m.material.uniforms.t.value = this.t; });
    m.position.copy(pos); o.at = m.position; o.out = (seconds = 1.6, into = null) => { o.end = seconds; o.into = into; }; return o;
  }
  comet(from, to, seconds, c = '#ffd98a', { size = 5, tail = 60, land = null } = {}) {
    const h = this.put(QUAD, shade(STAR, { a: c, b: '#ffffff' }), 5), w = this.put(QUAD, shade(TAIL, { a: c, b: '#ffffff' }), 4), dir = to.clone().sub(from), long = dir.length(); dir.normalize(); const at = h.position;
    const o = this.add([h, w], (dt, cam) => { const u = clamp(o.age / seconds); at.copy(from).addScaledVector(dir, long * u * (0.55 + 0.45 * u)); h.quaternion.copy(cam.quaternion); h.scale.setScalar(size); one.copy(cam.position).sub(at).normalize(); two.crossVectors(dir, one).normalize(); one.crossVectors(two, dir); w.matrixAutoUpdate = false; const l = tail * smooth(u * 4); w.matrix.makeBasis(two.clone().multiplyScalar(size * 0.34), dir.clone().multiplyScalar(l / 2 + 0.01), one).setPosition(at.x - dir.x * l / 2, at.y - dir.y * l / 2, at.z - dir.z * l / 2); for (const m of [h, w]) m.material.uniforms.t.value = this.t; if (u >= 1) { land?.(at.clone()); return true; } });
    o.at = at; at.copy(from); return o;
  }
  rise(from, c = '#ffe9a8', seconds = 2.6) { const to = from.clone().add(V((Math.random() - 0.5) * 60, 150, (Math.random() - 0.5) * 60 + 40)); const h = this.put(QUAD, shade(STAR, { a: c, b: '#ffffff' }), 8), w = this.put(QUAD, shade(TAIL, { a: c, b: '#ffffff' }), 7), p = V(), q = V(), path = (u, out) => { const e = u * u * u, a = u * 9, r = 0.7 * Math.sin(Math.min(1, u * 1.6) * Math.PI); return out.copy(from).lerp(to, e).add(one.set(Math.cos(a) * r, 0.6 * smooth(u * 3), Math.sin(a) * r)); }, dir = V();
    const o = this.add([h, w], (dt, cam) => { const u = o.age / seconds; if (u >= 1) return true; path(u, p); path(Math.max(0, u - 0.04), q); dir.copy(p).sub(q); const l = Math.max(0.05, dir.length()) * 3; dir.normalize(); h.position.copy(p); h.quaternion.copy(cam.quaternion); h.scale.setScalar(0.45 + 3 * u * u); one.copy(cam.position).sub(p).normalize(); two.crossVectors(dir, one).normalize(); one.crossVectors(two, dir); w.matrixAutoUpdate = false; w.matrix.makeBasis(two.clone().multiplyScalar(0.10 + u * 0.9), dir.clone().multiplyScalar(l / 2), one.clone()).setPosition(p.x - dir.x * l / 2, p.y - dir.y * l / 2, p.z - dir.z * l / 2); for (const m of [h, w]) { m.material.uniforms.t.value = this.t; m.material.uniforms.k.value = Math.min(1, (1 - u) * 4); } }); o.at = h.position; h.position.copy(from); return o; }
  blackSun(at, size, k = 1) { const m = this.put(QUAD, shade(HOLE, { a: '#7a5cff', b: '#f4eeff' }, { add: false }), -8); m.material.depthTest = true; m.position.copy(at); const o = this.add([m], (dt, cam) => { o.k += (o.want - o.k) * (1 - Math.exp(-dt * o.rate)); m.quaternion.copy(cam.quaternion); m.scale.setScalar(size * (0.35 + 0.65 * smooth(o.k)) * (1 + 0.012 * Math.sin(this.t * 2.3))); m.material.uniforms.t.value = this.t; m.material.uniforms.k.value = smooth(o.k * 1.5); m.visible = o.k > 0.01; }); o.k = o.want = k; o.rate = 1.4; o.at = m.position; o.grow = (to, rate = 1.4) => { o.want = to; o.rate = rate; return o; }; return this.sun = o; }
  drift(kind, on = 1) { const A = this.air[kind] ||= (() => { const m = makeDrift(kind); this.root.add(m); return { m, k: 0 }; })(); A.want = +on; }
  step(dt, cam) {
    this.t += dt; for (let i = this.list.length - 1; i >= 0; i--) { const o = this.list[i]; o.age += dt; if (o.tick(dt, cam)) { this.drop(o); this.list.splice(i, 1); } }
    for (const n in this.air) { const A = this.air[n], u = A.m.material.uniforms; A.k += (A.want - A.k) * (1 - Math.exp(-dt * 1.6)); u.t.value = this.t; u.k.value = A.k; u.eye.value.copy(cam.position); u.tall.value = this.tall; A.m.visible = A.k > 0.01; }
  }
}
