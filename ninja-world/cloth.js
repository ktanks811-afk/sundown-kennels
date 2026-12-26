// How clothes look and move. ninja-wardrobe.js builds the pieces and ninja-fighter.js wears them.
//   detail(piece, reach)       how loose each point hangs and how far it is from a colour edge, worked out once per piece
//   new Drape(model)           lets coat tails, skirts and wide sleeves lag, swirl and settle; its `u` goes into every material that draws them
//                              what hangs from the hips is a net of points (a cloth simulation) that also feels the wind and the legs; sleeves follow a spring
//   SWING, swung(shader, u)    the same movement in a vertex shader, so the cloth and its ink line stay together
//   LOOK, FOLDS, SHINE         creases, stitches, weave and metal, drawn in the pixel shader from the place on the body
import * as THREE from 'three';
import { GLEAM } from './gleam.js';
import { gfx } from './gfx.js';

// which pieces crease like cloth: 0 is hard armour, 1 is a loose shirt
const SOFT = { top: 1, legs: 1, belt: .8, neck: .7, arms: .4, feet: .35 };
export const softness = it => it.s === 'shoulder' ? /mantle|collar|Poncho|shawl/i.test(it.n) ? .8 : 0 : it.s === 'back' ? it.cape ? .9 : 0 : it.s === 'head' || it.s === 'face' ? /hood|scarf|bandana|wrap|cloth|cowl/i.test(it.n) ? .5 : 0 : it.soft ?? SOFT[it.s] ?? 0;

// Distance to the nearest edge between two colours of cloth, for stitches: 1 is far away.
export function seams(p, zone, idx) {
  const n = p.length / 3, d = new Float32Array(n).fill(1), at = new Map(), edge = [], key = i => `${Math.round(p[i * 3] * 5000)},${Math.round(p[i * 3 + 1] * 5000)},${Math.round(p[i * 3 + 2] * 5000)}`;
  for (let i = 0; i < n; i++) { const k = key(i), z = at.get(k); if (z === undefined) at.set(k, zone[i]); else if (z !== zone[i]) at.set(k, -1); }
  const cell = .04, grid = new Map(), id = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + z + 64;
  for (const [k, z] of at) if (z === -1) { const q = k.split(',').map(v => v / 5000), c = id(...q.map(v => Math.floor(v / cell))); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(q); edge.push(q); }
  if (!edge.length) return d;
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell); let m = cell * cell;
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) for (const q of grid.get(id(a + u, b + v, c + w)) || []) m = Math.min(m, (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2);
    d[i] = Math.sqrt(m);
  }
  return d;
}

// ---------- movement. Three places can swing: the hips (0), the left arm (1) and the right arm (2).
const COLS = 10, ROWS = [.30, .72], PLACES = [['Hips', 95, 7.5], ['LeftLowerArm', 170, 11], ['RightLowerArm', 170, 11]];
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
const turned = (a, out) => { if (a.w < 0) a.set(-a.x, -a.y, -a.z, -a.w); const s = Math.hypot(a.x, a.y, a.z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, a.w) / s; return out.set(a.x * k, a.y * k, a.z * k); };
export class Drape {
  constructor(model) {
    const three = () => [0, 1, 2].map(() => new THREE.Vector3()); this.model = model;
    this.u = { swAt: { value: three() }, swMove: { value: three() }, swTurn: { value: three() }, swAir: { value: new THREE.Vector4() }, swRing: { value: Array.from({ length: COLS * 2 }, () => new THREE.Vector3()) } };   // swAir: time, flutter, flare, ripple
    this.parts = PLACES.map(([n, k, c]) => { const bone = model.getObjectByName(n), bind = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(model.getWorldQuaternion(new THREE.Quaternion()).invert()).invert(); return { bone, k, c, bind, at: new THREE.Vector3(), q: new THREE.Quaternion(), x: new THREE.Vector3(), xv: new THREE.Vector3(), r: new THREE.Vector3(), rv: new THREE.Vector3() }; });
    this.ring = Array.from({ length: COLS * 2 }, (_, i) => { const a = i % COLS / COLS * Math.PI * 2, row = i < COLS ? 0 : 1, r = row ? .27 : .20; return { rest: new THREE.Vector3(Math.sin(a) * r, -ROWS[row], Math.cos(a) * r), p: new THREE.Vector3(), o: new THREE.Vector3(), g: new THREE.Vector3() }; });
    this.fresh = true; this.flare = 0; this.stir = 0; this.time = 0;
  }
  shift(d) { for (const p of this.parts) p.at.add(d); for (const c of this.ring) { c.p.add(d); c.o.add(d); } }
  // Everything that hangs from the hips is a real net of cloth: twenty points round the body in two rows, each held by the hips, its neighbours and the row above, pushed by the wind, and stopped by the legs.
  // The shader gets how far each point is from where the skeleton alone would have it, and bends the cloth between them.
  hem(dt, n, size, mq, wind, forward, legs) {
    const U = this.u, H = this.parts[0], R = this.ring, out = U.swRing.value;
    if (!gfx.level) { for (const [i, c] of R.entries()) out[i].copy(U.swMove.value[0]).add(v.copy(U.swTurn.value[0]).cross(c.rest)); this.netted = false; return; }
    q.copy(H.q).multiply(H.bind); const from = this.fresh || !this.netted; this.netted = true;
    const legged = (p, o) => { for (let k = 2; k < 6; k++) { const c = legs[k]; if (!c) break; const L = w.copy(c.b).sub(c.a), t = Math.min(1, Math.max(0, v.copy(p).sub(c.a).dot(L) / L.lengthSq())); v.copy(c.a).addScaledVector(L, t).sub(p).negate(); const r = (c.r + .03) * size, d = v.length(); if (d < r && d > 1e-4) { p.addScaledVector(v, (r - d) / d); if (o) o.lerp(p, .5); } } };
    for (const c of R) { c.g.copy(c.rest).multiplyScalar(size).applyQuaternion(q).add(H.at); legged(c.g); if (from || c.p.distanceTo(c.g) > 1.2 * size) { c.p.copy(c.g); c.o.copy(c.g); } }
    const m = Math.min(4, Math.max(1, Math.ceil(n / 2))), h = dt / m, blow = forward ? .8 * wind : 0;
    for (let s = 0; s < m; s++) {
      for (let i = 0; i < R.length; i++) { const c = R[i], low = i >= COLS; w.copy(c.p).sub(c.o).multiplyScalar(Math.exp(-(low ? 4.2 : 6.5) * h)).clampLength(0, .12 * size); c.o.copy(c.p); c.p.add(w); c.p.addScaledVector(v.copy(c.g).sub(c.p), Math.min(.6, (low ? 62 : 120) * h * h)); if (blow) c.p.addScaledVector(forward, -blow * (low ? 1 : .5) * (.7 + .5 * Math.sin(this.time * 3.1 + i * .9)) * h * h); }
      // neighbours keep their distance, and so do the two rows
      for (let i = 0; i < R.length; i++) { const a = R[i], b = i < COLS ? R[i + COLS] : null, c = R[i - i % COLS + (i + 1) % COLS]; for (const e of b ? [b, c] : [c]) { const L = a.g.distanceTo(e.g); v.copy(e.p).sub(a.p); const d = v.length() || 1e-4, far = Math.min(1.12, Math.max(.80, d / L)) * L; if (far === d) continue; v.multiplyScalar((d - far) / d * (e === b ? .8 : .45)); if (e === b) e.p.sub(v); else { a.p.add(v); e.p.sub(v); } } }
      for (const c of R) legged(c.p, c.o);
    }
    for (const [i, c] of R.entries()) out[i].copy(c.p).sub(c.g).applyQuaternion(mq).divideScalar(size).clampLength(0, .36);
  }
  // the skeleton must be up to date. power: 0 to 1 and a bit, the strength of a form
  update(dt, power, wind, forward = null, legs = []) {
    if (dt <= 0 && !this.fresh) return; dt = Math.max(dt, 1e-3); this.time += dt; const U = this.u, mq = this.model.getWorldQuaternion(q2).invert(), size = this.model.matrixWorld.getMaxScaleOnAxis(), n = Math.ceil(dt * 120), h = dt / n; let spin = 0, rise = 0;
    for (const [i, p] of this.parts.entries()) {
      p.bone.getWorldPosition(v); p.bone.getWorldQuaternion(q);
      if (this.fresh || v.distanceTo(p.at) > 1.2) { p.at.copy(v); p.q.copy(q); for (const s of [p.x, p.xv, p.r, p.rv]) s.set(0, 0, 0); }
      const move = p.at.sub(v), turn = turned(p.q.invert().premultiply(q), w).negate(); p.x.addScaledVector(move, 1); if (!i) spin = turn.y / dt; p.r.add(turn);
      for (let j = 0; j < n; j++) { p.xv.addScaledVector(p.x, -p.k * h).multiplyScalar(Math.exp(-p.c * h)); p.x.addScaledVector(p.xv, h); p.rv.addScaledVector(p.r, -p.k * h).multiplyScalar(Math.exp(-p.c * h)); p.r.addScaledVector(p.rv, h); }
      p.x.clampLength(0, .32); p.r.clampLength(0, 1.1); p.at.copy(v); p.q.copy(q); if (!i) rise = p.x.y;
      this.model.worldToLocal(U.swAt.value[i].copy(v)); U.swMove.value[i].copy(p.x).applyQuaternion(mq).divideScalar(size); U.swTurn.value[i].copy(p.r).applyQuaternion(mq);
      if (i) U.swMove.value[i].addScaledVector(v.copy(DOWN).applyQuaternion(p.bind).applyQuaternion(q).applyQuaternion(mq).sub(DOWN), -.075);      // a wide sleeve hangs down, however the arm is held
    }
    this.hem(dt, n, size, mq, wind, forward, legs);
    const want = Math.min(.17, Math.abs(spin) * .011 + Math.max(0, rise) * .55 + .05 * power), e = 1 - Math.exp(-dt * (want > this.flare ? 14 : 4)); this.flare += (want - this.flare) * e;
    const busy = Math.min(1, this.parts[0].x.length() * 6 + this.parts[0].r.length() * .8); this.stir += (busy - this.stir) * (1 - Math.exp(-dt * (busy > this.stir ? 12 : 2.5)));
    U.swAir.value.set(this.time % 1000, .010 * wind + .022 * this.stir + .020 * power, this.flare, (U.swAir.value.w + dt * (.25 + 3 * this.stir + 2.2 * power)) % 1000); this.fresh = false;
  }
}

// drape: how loose (0 to 1), place + softness, distance to a seam, how far it is drawn behind the layers above it
export const SWING = `attribute vec4 drape;uniform vec3 swAt[3],swMove[3],swTurn[3],swRing[20];uniform vec4 swAir;
vec3 hem(vec3 q){float a=atan(q.x,q.z)*1.5915494;if(a<0.)a+=10.;int j=int(a)%10,k=(j+1)%10;float t=fract(a),y=max(0.,-q.y);vec3 r=mix(swRing[j],swRing[k],t);return y<.30?r*mix(.3,1.,y/.30):mix(r,mix(swRing[j+10],swRing[k+10],t),min(1.4,(y-.30)/.42));}
vec3 swing(vec3 p){if(drape.x<.004)return p;int i=int(drape.y+.01);vec3 at=i==0?swAt[0]:i==1?swAt[1]:swAt[2],mv=i==0?swMove[0]:i==1?swMove[1]:swMove[2],tn=i==0?swTurn[0]:i==1?swTurn[1]:swTurn[2],q=p-at,o=mv+cross(tn,q);
  float f=swAir.y*(sin(swAir.x*8.3+p.y*11.+p.x*7.)+.6*sin(swAir.x*13.1-p.y*17.+p.z*9.));
  if(i==0){o=hem(q);vec2 r=normalize(q.xz+vec2(1e-4));float d=dot(o.xz,r);if(d<0.)o.xz-=r*d*.7;o.xz+=r*(swAir.z+f);o.y+=dot(o.xz,o.xz)*1.1;}else o+=vec3(f,0.,f)*.6;
  float l=length(o);o*=min(1.,.30/max(l,1e-4));return p+o*drape.x;}
`;
// cloth lies over what it covers, also when a knee or an elbow pushes against it
const BEHIND = `{vec4 bk=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-drape.w,1.);gl_Position.z=bk.z/bk.w*gl_Position.w;}`;
export function swung(s, u) {
  Object.assign(s.uniforms, u);
  s.vertexShader = SWING + s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed=swing(transformed);').replace('#include <project_vertex>', `#include <project_vertex>\n${BEHIND}`);
}

// ---------- the look. `softK` is how much a pixel creases and `metalK` how much it shines; the colour part of each shader sets them.
export const LOOK = GLEAM + `float softK=0.,metalK=0.,sheenK=0.;vec3 crease=vec3(0.);
float nh(vec3 p){p=fract(p*vec3(.1031,.1137,.0973));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
vec4 folds(vec3 x){vec3 i=floor(x),f=fract(x),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=nh(i),b=nh(i+vec3(1,0,0)),c=nh(i+vec3(0,1,0)),e=nh(i+vec3(1,1,0)),g=nh(i+vec3(0,0,1)),h=nh(i+vec3(1,0,1)),j=nh(i+vec3(0,1,1)),k=nh(i+vec3(1));
  float k1=b-a,k2=c-a,k3=g-a,k4=a-b-c+e,k5=a-c-g+j,k6=a-b-g+h,k7=b+c+g-a-e-h-j+k;return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
// where cloth creases: round the elbow and knee, across the waist, and down the length of anything that hangs
vec4 creases(vec3 p,float hang,out vec3 c,out float amp){float X=abs(p.x),u=(X-.205)*.766-(p.y-1.44)*.643,n=(X-.205)*.643+(p.y-1.44)*.766,arm=smoothstep(.0,.07,u)*(1.-smoothstep(.13,.2,abs(n)))*(1.-hang),leg=(1.-smoothstep(.84,.94,p.y))*(1.-hang)*(1.-arm);
  // one direction in each place, fading out where two of them meet
  if(hang>.5){c=vec3(p.x*23.,p.y*3.6,p.z*23.);amp=1.25;}
  else if(arm>.5){c=vec3(u*25.,n*8.+u*7.,p.z*8.);amp=(.6+.85*(1.-smoothstep(.02,.12,abs(u-.27))))*smoothstep(.5,.8,arm);}
  else if(leg>.5){c=vec3(p.x*9.,p.y*23.+X*8.,p.z*9.);amp=(.5+.8*(1.-smoothstep(.03,.13,abs(p.y-.47)))+.6*(1.-smoothstep(.12,.24,p.y)))*smoothstep(.5,.8,leg);}
  else{c=vec3(p.x*9.+p.y*5.*sign(p.x),p.y*17.+X*11.,p.z*10.);amp=(.65+.6*(1.-smoothstep(.0,.13,abs(p.y-1.06)))+.35*smoothstep(1.28,1.42,p.y)*smoothstep(.08,.17,X))*(1.-smoothstep(.2,.5,max(arm,leg)));}
  return folds(c);}
`;
// colour part: p place at rest, hang 0 or 1, seam distance in metres, trim 1 for the third colour
export const TEXTILE = `vec3 textile(vec3 c,vec3 p,float hang,float ripple,float seam,float trim,float soft){vec3 k;float amp;vec4 f=creases(vec3(p.x,p.y+ripple,p.z),hang,k,amp);softK=soft*amp;crease=vec3(dot(f.yzw,dFdx(k)),dot(f.yzw,dFdy(k)),f.x);
  float px=length(fwidth(p));c*=1.-.24*softK*(1.-smoothstep(.27,.27+max(fwidth(f.x),.02),f.x));
  float near=1.-smoothstep(.0009,.0030,px);if(near>.01){vec2 w=vec2(p.x+p.z,p.y)*900.;c*=1.+soft*near*(.085*sin(w.x+w.y)*sin(w.x-w.y));}
  float far=1.-smoothstep(.003,.0075,px);if(far>.01){c*=1.+trim*far*.20*smoothstep(-.2,.2,sin((p.x+p.z)*330.+p.y*330.))-trim*far*.08;
    c*=1.-.26*soft*far*(1.-smoothstep(.0015,.0055,seam));float slope=fwidth(seam)/max(px,1e-6);float st=step(.42,slope)*step(slope,1.7)*(1.-smoothstep(.0008,.0008+px,abs(seam-.0105)))*step(.0,sin((p.x+p.z)*520.+p.y*470.))*step(seam,.5);c=mix(c,mix(c*1.9+.05,vec3(.9,.86,.78),.25),st*far*soft*(1.-trim));}
  return c;}
`;
// after the normal is known: creases catch the light like real relief
export const FOLDS = `if(softK>.01){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(crease.x*r1+crease.y*r2);normal=normalize(abs(dt)*normal-min(.050*softK,.085)*g);}`;
// last: a hard anime glint on metal, a soft one on silk trim, and light along the upper edge
export const SHINE = `{vec3 V=normalize(vViewPosition);float hi=dot(normal,normalize(V+vec3(-.45,.85,.25))),e=1.-max(0.,dot(normal,V));
  float glint=smoothstep(.955,.965,hi)+.42*smoothstep(.80,.815,hi)*(1.-smoothstep(.885,.90,hi));if(metalK>.01){vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz),W=normalize((vec4(V,0.)*viewMatrix).xyz);outgoingLight=outgoingLight*(1.-.55*metalK)+metalK*1.15*shineOf(N,W,diffuseColor.rgb*.85+.10,1.,.30,1.);}
  outgoingLight+=metalK*.6*glint*(diffuseColor.rgb*.8+.25)+sheenK*smoothstep(.90,.93,hi)*(diffuseColor.rgb*.45+.04);
  outgoingLight+=softK*.30*(diffuseColor.rgb*.7+.03)*gHi*pow(e,3.)*smoothstep(-.5,.6,normal.y);
  outgoingLight+=diffuseColor.rgb*.55*smoothstep(.60,.66,e)*smoothstep(.05,.45,normal.y*.8-normal.x*.5);}`;
