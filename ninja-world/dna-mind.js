// The place inside a ninja where a bitten soul is fought: a ring of giant DNA standing in dark water. The strands show who is winning.
//   const place = makeDnaMind(scene, calm)     place.dress([own colour, colour of the soul])
//   place.set({ k, own, close }, dt, [a, b])    k: how much of it is there; own: how much of the DNA is the player's, 0 to 1; close: how far the ring has come in, 0 to 1; a and b: where the two stand
//   place.radius                                how far from the middle there is room to fight
import * as THREE from 'three';
import { shade } from './ninja-techfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const RING = 9.6, HIGH = 15, COUNT = 11, FAR = 6.4, NEAR = 4.3;

// all columns in one mesh. uv.x: 0 the own strand, 1 the strand of the soul, 2 to 3 along a rung; uv.y: how high up
function columns() {
  const P = [], N = [], U = [], X = [], p = V(), q = V(), dir = V(), s = V(), up = V(), n = V();
  const tube = (at, steps, sides, r, uv) => { const o = P.length / 3; for (let i = 0; i <= steps; i++) { at(i / steps, p); at(Math.min(1, i / steps + 0.004), q); if (i === steps) at(i / steps - 0.004, q), dir.copy(p).sub(q); else dir.copy(q).sub(p); dir.normalize(); s.crossVectors(dir, Math.abs(dir.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0)).normalize(); up.crossVectors(s, dir); for (let j = 0; j < sides; j++) { const w = j / sides * TAU; n.copy(s).multiplyScalar(Math.cos(w)).addScaledVector(up, Math.sin(w)); P.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); N.push(n.x, n.y, n.z); U.push(uv(i / steps), p.y / HIGH); } }
    for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) { const a = o + i * sides + j, b = o + i * sides + (j + 1) % sides; X.push(a, b, a + sides, b, b + sides, a + sides); } };
  for (let c = 0; c < COUNT; c++) {
    const w = (c + 0.5) / COUNT * TAU, cx = Math.sin(w) * RING, cz = Math.cos(w) * RING, R = 0.95 + 0.25 * Math.sin(c * 2.3), turns = 2.6, on = side => (u, o) => { const a = u * turns * TAU + c * 1.7 + side * Math.PI; return o.set(cx + Math.cos(a) * R, u * HIGH, cz + Math.sin(a) * R); };
    tube(on(0), 72, 7, 0.21, () => 0); tube(on(1), 72, 7, 0.21, () => 1);
    for (let i = 1; i < 26; i++) { const a = on(0)(i / 26, V()), b = on(1)(i / 26, V()); tube((u, o) => o.copy(a).lerp(b, u), 2, 5, 0.075, u => 2 + u); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); return g;
}
const SKY = 'float h=p.y/17.;float w=24.;float f=fb(vec2(u.x*w,h*5.-t*.07),w);float s=u.x*6.28318*3.;float y=h*9.-t*.10;float a1=smoothstep(.10,.0,abs(sin(s+y)-.25*sin(y*2.))),a2=smoothstep(.10,.0,abs(sin(s-y)+.25*sin(y*2.)));float far=smoothstep(-.02,.25,h)*smoothstep(1.,.5,h);vec3 c=mix(vec3(.012,.008,.030),vec3(.050,.020,.085),smoothstep(.35,.75,f));c+=(a*a1*own+b*a2*(1.-own*.6))*.20*far*(.6+.4*sin(t*3.+u.x*40.));c+=mix(b,a,own)*.30*smoothstep(.22,.0,abs(h));gl_FragColor=vec4(c,k);';
const FLOOR = 'vec2 q=p.xz;float r=length(q),g=atan(q.y,q.x);float x=sin(length(q-m1.xz)*7.-t*7.)*exp(-length(q-m1.xz)*.8)+sin(length(q-m2.xz)*6.-t*6.)*exp(-length(q-m2.xz)*.55);float arm=sin(g*2.+r*1.15-t*.8+x*.6);float line=smoothstep(.16,.03,abs(arm))*smoothstep(1.,3.,r);vec3 hue=mix(b,a,step(0.,cos(g*2.+r*1.15-t*.8)));float edge=smoothstep(.22,.0,abs(r-rim));vec3 c=vec3(.016,.010,.036)+hue*(line*.34+smoothstep(.5,1.,x)*.45)+mix(b,a,own)*edge*.9;gl_FragColor=vec4(c,k);';
const DNA = 'float me=u.x<.5?1.:u.x<1.5?0.:u.x-2.;float edge=.5+(own-.5)*1.05;float mine=u.x<.5?step(1.-u.y,own*2.):u.x<1.5?step(u.y,own*2.-1.):step(.5,mix(step(1.-u.y,own*2.),step(u.y,own*2.-1.),step(.5,me)));vec3 c=mix(b,a,mine);float hot=u.x<.5?smoothstep(.05,.0,abs(1.-u.y-own*2.)):u.x<1.5?smoothstep(.05,.0,abs(u.y-own*2.+1.)):0.;float l=dot(n,normalize(vec3(-.4,.7,.6)));float s=.30+.34*step(.0,l)+.36*step(.55,l);float rm=pow(1.-abs(dot(n,e)),2.5);c=c*s+c*rm*.6+vec3(1.)*hot;c=mix(c,c*.25,smoothstep(.45,1.,u.y));gl_FragColor=vec4(c,k);';

export function makeDnaMind(scene, calm) {
  const g = new THREE.Group(), more = { own: 0.5, rim: FAR }, floor = new THREE.Mesh(new THREE.CircleGeometry(17, 72).rotateX(-Math.PI / 2), shade(FLOOR, { ...more, m1: V(), m2: V() }, { add: false })), sky = new THREE.Mesh(new THREE.SphereGeometry(17, 48, 28), shade(SKY, more, { add: false, side: THREE.BackSide })), dna = new THREE.Mesh(columns(), shade(DNA, more, { add: false, side: THREE.FrontSide, depthWrite: true })), all = [sky, floor, dna];
  floor.position.y = 0.03; sky.renderOrder = -6; floor.renderOrder = -5; dna.renderOrder = -4; for (const m of all) { m.frustumCulled = false; g.add(m); } g.visible = false; scene.add(g); let t = 0; const now = { k: 0, own: 0.5, close: 0 };
  return {
    g, now, get radius() { return FAR + (NEAR - FAR) * now.close; }, dress([a, b]) { for (const m of all) { m.material.uniforms.a.value.set(a); m.material.uniforms.b.value.set(b); } },
    set(want, dt, who) {
      Object.assign(now, want); g.visible = now.k > 0.01; if (!g.visible) return; t += calm ? dt * 0.3 : dt; for (const m of all) { const u = m.material.uniforms; u.t.value = t; u.k.value = now.k; u.own.value = now.own; u.rim.value = this.radius + 0.7; }
      if (who) { floor.material.uniforms.m1.value.copy(who[0]); floor.material.uniforms.m2.value.copy(who[1]); } const s = 1 - 0.26 * smooth(now.close); dna.scale.set(s, 1, s); dna.position.y = -HIGH * (1 - smooth(now.k)); dna.rotation.y = t * 0.03;
    },
  };
}
