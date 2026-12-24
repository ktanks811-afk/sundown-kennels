// What a race form grows: tails, ears, horns, claws, wings, spider legs, stone, masks, an energy cloak over the body and a giant spirit behind it.
//   buildGear(form.gear, attach, ctx)     attach(bone, x, y, z, object, tick) hangs a piece on a bone; ctx: { time, flow, colors }
//   new Shell(meshes, form, giant)        a second skin of energy that moves with the body; giant draws it many times bigger, as a spirit
//   new Traits(bones, object)             the small signs of a race and of body evolution that stay on outside a form
//   MARKS, markUniforms()                 glowing marks that spread over the body, used by the clothes shaders
// Tails are one mesh whatever their number: the graphics chip bends them, so nine cost about as much as one.
import * as THREE from 'three';
import { trioGear, trioIdol } from './final-gear.js';
import { fuseGear } from './blend-gear.js';
import { relic } from './relics.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, INK = '#0d0b1f';
const ramp = new THREE.DataTexture(new Uint8Array([112, 112, 190, 255, 255, 255]), 6, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toon = (color, more = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...more });
export const glow = (color, opacity = 1, add = true) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
export const lit = color => new THREE.MeshBasicMaterial({ color });
const inkMat = w => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position+normalize(normal)*${w.toFixed(5)};`); }; m.customProgramCacheKey = () => 'ink' + w.toFixed(5); return m; };
// a solid piece with the game's ink line round it
export const inked = (geo, color, w = 0.006, more) => { const g = new THREE.Group(); if (!geo.attributes.normal) geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, toon(color, more)), new THREE.Mesh(geo, inkMat(w))); return g; };
export function horn(points, r, seg = 14, sides = 8, power = 1.3) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), g = new THREE.TubeGeometry(curve, seg, 1, sides, false), P = g.attributes.position, c = V(), v = V(), n = sides + 1;
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const w = r * (1 - (i / seg) ** power) + 0.0008; for (let j = 0; j < n; j++) { const k = i * n + j; v.fromBufferAttribute(P, k).sub(c).multiplyScalar(w).add(c); P.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return g;
}
const join = list => { const pos = [], nor = [], col = [], idx = []; let o = 0; for (const [g, c, M] of list) { const h = g.index ? g : g.clone().setIndex([...Array(g.attributes.position.count).keys()]); if (M) h.applyMatrix4(M); h.computeVertexNormals(); const P = h.attributes.position, N = h.attributes.normal, C = new THREE.Color(c); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(C.r, C.g, C.b); } for (const i of h.index.array) idx.push(o + i); o += P.count; g.dispose(); } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx); return out; };

// ---------- tails, arms, chains and wisps
const KIND = { fluff: 0, scale: 1, arm: 2, thorn: 3, feather: 4, bolt: 5, light: 6, wisp: 6, chain: 7, blend: 8 };
const BEND = `attribute vec4 sA;attribute vec2 sB;attribute float sD;varying float vD;uniform float sTime,sLen,sRad,sFan,sLift,sCurl,sWave,sSpeed,sFlow;uniform vec3 sLag;varying float vU,vA;
vec3 sDir(float v,vec4 a,vec2 b){float t=sTime*sSpeed,w=sWave*(1.-.35*sFlow);float p=(sLift+b.x)*(1.-sFlow*.8)+sCurl*(1.-sFlow*.85)*v+w*sin(t-v*4.2+a.w*6.283)*(.12+v)+.05*sin(t*.31+a.w*9.);
  float y=sFan*(1.-.55*sFlow)*a.x+w*.75*sin(t*.77-v*3.4+a.w*17.)*(.1+v)-a.x*.35*sin(t*.4+a.w*5.)*v;return vec3(sin(y)*cos(p),sin(p),-cos(y)*cos(p));}
void strand(out vec3 P,out vec3 N){float u=sA.y,h=u/10.;P=vec3(a_off(sA.x),0.,0.);for(int i=0;i<10;i++)P+=sDir((float(i)+.5)*h,sA,sB)*h*sLen*sB.y;P+=sLag*u*u*sLen;
  vec3 T=normalize(sDir(u,sA,sB)+sLag*u*.8),S=normalize(cross(T,vec3(.02,1.,.05))),U=cross(S,T);float c=cos(sA.z),s=sin(sA.z),r;vec2 e=vec2(1.);
#if KIND==0
  r=sRad*(.30+1.05*pow(sin(3.1416*min(1.,pow(u,.82)*.955+.03)),.75))*smoothstep(1.02,.86,u)*(1.+.05*sin(sA.z*5.+u*22.));
#elif KIND==1
  r=sRad*(1.-pow(u,1.5))+.002;r*=1.+1.1*pow(max(0.,s),14.)*(1.-fract(u*13.))*step(.04,u);
#elif KIND==2
  r=sRad*(1.05-.92*pow(u,.8))+.003;r*=1.-.18*max(0.,-s);
#elif KIND==3
  r=sRad*(1.-pow(u,1.8))+.0015;float th=floor(u*13.);r*=1.+2.4*pow(max(0.,cos(sA.z-th*2.4)),10.)*(1.-abs(fract(u*13.)-.5)*2.);
#elif KIND==4
  r=sRad*sin(3.1416*pow(u,.6)*.97+.05);e=vec2(1.15,.14);
#elif KIND==5
  r=sRad*(1.-u)+.001;float q=floor(sTime*13.);vec2 j=vec2(fract(sin((floor(u*7.)+q)*12.9+a_id(sA.x)*78.)*43758.),fract(sin((floor(u*7.)+q)*39.3+a_id(sA.x)*11.)*24634.))-.5;P+=(S*j.x+U*j.y)*.24*sLen*smoothstep(0.,.2,u);
#elif KIND==7
  float l=fract(u*15.),odd=mod(floor(u*15.),2.);r=sRad*(.35+.85*sin(3.1416*l));e=odd<.5?vec2(1.25,.45):vec2(.45,1.25);
#elif KIND==8
  float m[7];for(int i=0;i<7;i++)m[i]=sMix[i];float th=floor(u*13.),bead=fract(u*14.),f0=(.30+1.05*pow(sin(3.1416*min(1.,pow(u,.82)*.955+.03)),.75))*smoothstep(1.02,.86,u)*(1.+.06*sin(sA.z*5.+u*22.)),f4=sin(3.1416*pow(u,.6)*.97+.05);
  r=m[0]*f0+m[1]*(1.-pow(u,1.5))+m[2]*(1.05-.92*pow(u,.8))+m[3]*(1.-pow(u,1.8))*.8+m[4]*f4+m[5]*(1.-pow(u,1.2))*.9+m[6]*(.35+.75*sin(3.1416*bead));
  r*=1.+1.3*sqrt(m[1])*pow(max(0.,s),12.)*(1.-fract(u*13.))*step(.04,u)+1.7*sqrt(m[3])*pow(max(0.,cos(sA.z-th*2.4)),10.)*(1.-abs(fract(u*13.)-.5)*2.);
  float tip=smoothstep(.86,.95,u)*(1.-smoothstep(.95,1.,u))*step(.12,m[3]);r=sRad*r+.002+tip*sRad*.9*m[3];float flat_=smoothstep(.15,.85,m[4]+.7*tip);e=mix(vec2(1.),vec2(1.2,.16),flat_);
#else
  r=sRad*(1.-pow(u,1.2))*(.55+.45*sin(min(1.,u*5.)*1.57))+.001;
#endif
  N=normalize(S*c*e.y+U*s*e.x);P+=(S*c*e.x+U*s*e.y)*r;vU=u;vA=sA.z;vD=sD;}
`.replace(/a_off\(sA\.x\)/, 'sA.x*sSpread').replace(/a_id\(sA\.x\)/g, '(sA.x+sB.x)').replace('uniform vec3 sLag;', 'uniform vec3 sLag;uniform float sSpread;\n#if KIND==8\nuniform float sMix[7];\n#endif\n');
const SKINC = `varying float vU,vA,vD;uniform vec3 cA,cB,cC,cD;\n#if KIND==8\nuniform float sMix[7],sBands;uniform vec3 cE,cF;\n#endif\n`, PAINT = [
  'float z=.70-.07*abs(fract(vA*.955)*2.-1.);diffuseColor.rgb=mix(cA*(.82+.18*smoothstep(0.,.3,vU)),cB,smoothstep(z-.008,z+.008,vU));',
  'float s=sin(vA);diffuseColor.rgb=mix(cA,cB,max(smoothstep(-.55,-.7,s),smoothstep(.93,.97,s)));diffuseColor.rgb*=.86+.14*step(.5,fract(vU*22.+.5*step(.5,fract(vA*1.27))));',
  'float s=-sin(vA);diffuseColor.rgb=mix(cA,cB,smoothstep(.45,.55,s)*.75);vec2 q=vec2(vA*2.2,vU*17.);float d=length(vec2(abs(vA+1.5708)-.42,(fract(vU*17.)-.5)*.75));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),smoothstep(.30,.26,d)*step(.5,s)*.85);',
  'diffuseColor.rgb=mix(cA,cB,smoothstep(.55,1.,vU));', 'diffuseColor.rgb=mix(cA,cB,smoothstep(.72,.78,vU)*.8);', '', '', 'diffuseColor.rgb=mix(cA,cB,.35*vU);',
  // the skins of all bloods in one coat: fur tips, scales, suckers, glow, and a jagged band for each blood
  'float jag=.05*abs(fract(vA*.955)*2.-1.),z=.74-jag*(.4+1.4*sMix[0]);diffuseColor.rgb=mix(cA*(.80+.20*smoothstep(0.,.3,vU)),cB,smoothstep(z-.008,z+.008,vU));if(sBands>1.5){float q=abs(vU+jag-.50);diffuseColor.rgb=mix(diffuseColor.rgb,cE,smoothstep(.045,.037,q));}if(sBands>2.5){float q=abs(vU+jag-.33);diffuseColor.rgb=mix(diffuseColor.rgb,cF,smoothstep(.030,.022,q));}diffuseColor.rgb*=1.-.20*sqrt(sMix[1])*step(.5,fract(vU*22.+.5*step(.5,fract(vA*1.27))));vec2 k=vec2(abs(vA+1.5708)-.42,(fract(vU*17.)-.5)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),smoothstep(.30,.26,length(k))*step(.5,-sin(vA))*.85*smoothstep(.12,.35,sMix[2]));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),sMix[5]*smoothstep(.45,1.,vU)*.8);'];
// ctx.unit: how big the wearer is drawn, 1 for a ninja; o.fine: more pieces along a tail that is seen from close by
export function strands(o, ctx) {
  const kind = KIND[o.kind], shiny = kind === 5 || kind === 6, rows = Math.round((kind === 7 ? 46 : kind === 3 || kind === 8 ? 40 : kind === 1 ? 30 : 17) * (o.fine || 1)), sides = kind === 1 || kind === 8 ? 14 : kind === 3 ? 9 : shiny ? 6 : o.fine ? 14 : 10, n = Math.max(1, o.count), A = [], B = [], D = [], idx = [];
  for (let s = 0; s < n; s++) { const x = n > 1 ? s / (n - 1) * 2 - 1 : 0, back = n > 5 && s % 2, base = A.length / 4; for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) { D.push(s % 2); A.push(x, i / rows, j / sides * TAU - Math.PI, (s * 0.618) % 1); B.push(back ? 0.38 : n > 2 ? 0.16 * (1 - x * x) : 0, back ? 0.86 : 1 - 0.08 * Math.abs(x)); } for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) { const p = base + i * (sides + 1) + j, q = p + sides + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A.length / 4 * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(A.length / 4 * 3).fill(0.577), 3)); g.setAttribute('sA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('sB', new THREE.Float32BufferAttribute(B, 2)); g.setAttribute('sD', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(idx);
  const u = { sTime: { value: 0 }, sLen: { value: o.len }, sRad: { value: o.rad }, sFan: { value: o.fan }, sLift: { value: o.lift }, sCurl: { value: o.curl }, sWave: { value: o.wave }, sSpeed: { value: o.speed }, sFlow: { value: 0 }, sLag: { value: V() }, sSpread: { value: o.spread ?? Math.min(0.10, 0.016 * n) }, cA: { value: new THREE.Color(o.c[0]) }, cB: { value: new THREE.Color(o.c[1]) }, cC: { value: new THREE.Color((o.duo || o.c)[0]) }, cD: { value: new THREE.Color((o.duo || o.c)[1]) } }; if (kind === 8) Object.assign(u, { sMix: { value: o.mix }, sBands: { value: o.bands }, cE: { value: new THREE.Color(o.band[0]) }, cF: { value: new THREE.Color(o.band[1]) } });
  const bend = (m, w = 0) => { m.defines = { ...(m.defines || {}), KIND: kind }; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); const lights = s.vertexShader.includes('#include <beginnormal_vertex>') && m.isMeshToonMaterial; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND);
    if (lights) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 sP,sN;strand(sP,sN);vec3 objectNormal=sN;').replace('#include <begin_vertex>', 'vec3 transformed=sP;'); else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 sP,sN;strand(sP,sN);vec3 transformed=sP+sN*${w.toFixed(5)};`);
    if (w === 0) s.fragmentShader = SKINC + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 kA=vD>.5?cC:cA,kB=vD>.5?cD:cB;\n#define cA kA\n#define cB kB\n${shiny ? 'diffuseColor.rgb=mix(cA,cB,smoothstep(.55,.0,vU)*.8);diffuseColor.a*=(1.-vU*vU)*smoothstep(0.,.08,vU);' : PAINT[kind]}\n#undef cA\n#undef cB\n}`); };
    m.customProgramCacheKey = () => `strand${kind}/${w}`; return m; };
  const out = new THREE.Group(), body = new THREE.Mesh(g, bend(shiny ? glow('#ffffff', o.kind === 'wisp' ? 0.8 : 0.95) : toon('#ffffff'))); body.frustumCulled = false; out.add(body); if (!shiny) { const line = new THREE.Mesh(g, bend(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), 0.0065)); line.frustumCulled = false; out.add(line); } else body.renderOrder = 6;
  const at = V(), lag = V(), vel = V(), d = V(), q = new THREE.Quaternion(); let first = true;
  return [out, (t, dt) => {                                     // the ends trail behind when the body moves
    u.sTime.value = t + 3; u.sFlow.value += ((ctx.flow || 0) - u.sFlow.value) * (1 - Math.exp(-dt * 5)); out.getWorldPosition(at).divideScalar(ctx.unit || 1); if (first || at.distanceToSquared(lag) > 4) { lag.copy(at); vel.set(0, 0, 0); first = false; }
    for (let i = 0, h = Math.min(dt, 0.05) / 3; i < 3; i++) { d.copy(at).sub(lag).multiplyScalar(95).addScaledVector(vel, -9.5); vel.addScaledVector(d, h); lag.addScaledVector(vel, h); }
    u.sLag.value.copy(lag).sub(at).clampLength(0, 0.75).multiplyScalar(1.3).applyQuaternion(out.getWorldQuaternion(q).invert());
  }];
}

// ---------- pieces for the head and the limbs
export const leaf = (len, w, fold = 0.25) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, len * 0.45, 0, len); s.quadraticCurveTo(-w, len * 0.45, 0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1, curveSegments: 8 }), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) - fold * Math.abs(P.getX(i)) * 1.5); g.computeVertexNormals(); return g; };
const ear = (kind, z, c) => { const g = new THREE.Group(), L = (kind === 'fox' ? 0.20 : 0.165) * z, W = (kind === 'fox' ? 0.085 : 0.088) * z; g.add(inked(leaf(L, W), c[0])); const inner = new THREE.Mesh(leaf(L * 0.72, W * 0.62), toon(c[1])); inner.position.set(0, L * 0.07, 0.010); const tip = new THREE.Mesh(leaf(L * 0.34, W * 0.40), toon(kind === 'fox' ? '#231318' : c[1])); tip.position.set(0, L * 0.68, 0.003); g.add(inner, tip); return g; };
const HORN = { oni: [[0, 0, 0], [0.030, 0.085, 0.030], [0.045, 0.19, 0.015], [0.022, 0.30, -0.035]], ram: [[0, 0, 0], [0.09, 0.05, -0.04], [0.15, -0.02, -0.08], [0.13, -0.12, 0], [0.09, -0.12, 0.09], [0.10, -0.07, 0.14]], spike: [[0, 0, 0], [0.04, 0.10, -0.01], [0.07, 0.25, -0.05]] };
// feathers in layers, each with a dark edge, folding at the elbow
function crowWing(o) {
  const L = o.span, n = o.blades, sheet = (len, w, a, x, y, z, c, edge) => { const mk = (l, v) => { const s = new THREE.Shape(); s.moveTo(0, -v * 0.3); s.quadraticCurveTo(l * 0.5, v, l, v * 0.12); s.quadraticCurveTo(l * 0.55, -v * 0.95, 0, -v * 0.3); return new THREE.ShapeGeometry(s, 5); }, M = d => new THREE.Matrix4().makeRotationZ(a).setPosition(x, y, z + d), back = mk(len, w); return [[mk(len + 0.022, w + 0.011).translate(-0.006, 0, 0), edge, M(0)], [back, c, M(0.0035)], [mk(len, w), c, M(-0.0035)]]; };
  const dark = o.c[0], hi = '#' + new THREE.Color(o.c[0]).lerp(new THREE.Color(o.c[1]), 0.42).getHexString(), mid = '#' + new THREE.Color(o.c[0]).lerp(new THREE.Color(o.c[1]), 0.18).getHexString(), inner = [], outer = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1); outer.push(...sheet(L * (0.98 - 0.42 * u), L * 0.075, 0.95 - u * 1.75, L * 0.05 * (1 - u), -L * 0.03 * u, -0.006 * i, i % 2 ? dark : mid, INK)); } for (let i = 0; i < n - 2; i++) { const u = i / (n - 3); outer.push(...sheet(L * (0.58 - 0.24 * u), L * 0.062, 0.92 - u * 1.65, 0, 0, 0.012 - 0.004 * i, hi, INK)); }
  for (let i = 0; i < 6; i++) { const u = i / 5; inner.push(...sheet(L * (0.52 - 0.10 * u), L * 0.085, -0.75 - 0.45 * u, L * 0.40 * (1 - u), L * 0.24 * (1 - u), -0.005 * i, i % 2 ? dark : mid, INK), ...sheet(L * 0.26, L * 0.060, -0.65 - 0.4 * u, L * 0.40 * (1 - u), L * 0.245 * (1 - u), 0.014 - 0.003 * i, hi, INK)); }
  const mat = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide }), side = new THREE.Group(), out = new THREE.Group(); side.add(new THREE.Mesh(join(inner), mat()), inked(horn([[0, 0, 0.01], [L * 0.2, L * 0.17, 0.015], [L * 0.42, L * 0.25, 0.01]], 0.030, 10, 7, 3), dark, 0.005)); out.position.set(L * 0.42, L * 0.25, 0); out.add(new THREE.Mesh(join(outer), mat())); side.add(out); return { side, out };
}
function hideWing(o) {
  const L = o.span, tips = [1.15, 0.62, 0.05, -0.55, -1.15].map((a, i) => [Math.cos(a) * L * (1 - 0.09 * i), Math.sin(a) * L * (1 - 0.09 * i)]), s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(...tips[0]); for (let i = 1; i < 5; i++) s.quadraticCurveTo((tips[i - 1][0] + tips[i][0]) * 0.35, (tips[i - 1][1] + tips[i][1]) * 0.35, ...tips[i]); s.lineTo(0, 0);
  const g = new THREE.ShapeGeometry(s, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, -0.10 * L * Math.sin(Math.min(1, Math.hypot(x, y) / L) * 3.14) * (0.5 + 0.5 * Math.cos(Math.atan2(y, x) * 9))); } g.computeVertexNormals(); const side = new THREE.Group(), out = new THREE.Group(); out.add(new THREE.Mesh(g, toon(o.c[1], { side: THREE.DoubleSide })));
  for (const [x, y] of tips) out.add(inked(horn([[0, 0, 0], [x * 0.5 + 0.02, y * 0.5 + 0.05 * L, 0.01], [x, y, 0]], 0.022, 10, 7), o.c[0], 0.005)); side.add(out); return { side, out };
}
const patch = (half, low, high) => new THREE.SphereGeometry(1, 22, 16, half ? 0.02 : -0.62 * Math.PI / 1.24 + Math.PI / 2 - 0.62, half ? 1.42 : 2.36, low, high - low).scale(-1, 1, 1);

export function buildGear(g, attach, ctx) {
  if (g.trio) return trioGear(g, attach, ctx);      // a final form, see final-gear.js
  const both = f => { f(1); f(-1); }, holdS = s => { const h = new THREE.Group(); h.scale.x = s; return h; }, mirror = (s, o) => { const h = new THREE.Group(), i = new THREE.Group(); i.scale.x = s; i.add(o); h.add(i); if (s < 0) o.traverse(m => { if (m.material?.side === THREE.BackSide) return; }); return h; };
  for (const s of [...(g.strands || []), ...(g.ruff ? [{ bone: 'Chest', at: [0, 0.25, -0.02], count: 9, len: 0.23 * g.ruff.size, rad: 0.062 * g.ruff.size, kind: 'fluff', fan: 2.35, lift: 0.15, curl: -0.5, wave: 0.12, speed: 3, c: g.ruff.c }] : [])]) { const [o, tick] = strands(s, ctx); attach(s.bone, ...s.at, o, tick); }
  if (g.relic) relic(g.relic, attach, ctx);      // the body of one of the new races, see relics.js
  if (g.fuse) fuseGear(g.fuse, attach, ctx);      // horns, ears and wings of a blended blood, see blend-gear.js
  if (g.ears) both(s => { const e = ear(g.ears.kind, g.ears.size, g.ears.c); attach('Head', s * 0.070, 0.225, 0.005, e, t => { const twitch = Math.max(0, Math.sin(t * 1.7 + s) - 0.93) * 3; e.rotation.set(-0.08 - 0.5 * (ctx.flow || 0), s * 0.35, -s * (0.30 + 0.35 * twitch + 0.03 * Math.sin(t * 2.2 + s))); }); });
  if (g.horns) { const H = g.horns, z = H.size; for (let p = 0; p < H.pairs; p++) (H.single ? [0] : [1, -1]).forEach(s => {
    const o = new THREE.Group(), k = z * (1 - 0.34 * p), i = new THREE.Group(); i.scale.set((s || 1) * k, k, k); o.add(i);
    if (H.kind === 'antler') { i.add(inked(horn([[0, 0, 0], [0.05, 0.09, -0.05], [0.09, 0.20, -0.10], [0.07, 0.34, -0.11]], 0.024), H.c[0]), inked(horn([[0.06, 0.11, -0.06], [0.13, 0.16, -0.03], [0.15, 0.24, -0.01]], 0.015, 8), H.c[0], 0.005), inked(horn([[0.09, 0.21, -0.10], [0.16, 0.26, -0.13], [0.19, 0.35, -0.13]], 0.012, 8), H.c[0], 0.005)); }
    else { i.add(inked(horn(HORN[H.kind], H.kind === 'ram' ? 0.040 : 0.030, 18), H.c[0])); for (let q = 1; q < 4; q++) { const c = new THREE.CatmullRomCurve3(HORN[H.kind].map(v => V(...v))), u = q * 0.13, ring = new THREE.Mesh(new THREE.TorusGeometry((H.kind === 'ram' ? 0.040 : 0.030) * (1 - u ** 1.3) + 0.002, 0.0035, 5, 14), lit(H.c[1])); ring.position.copy(c.getPointAt(u)); ring.lookAt(c.getPointAt(u + 0.05)); i.add(ring); } }
    o.userData.snap = 'horn'; attach('Head', s * (0.060 + 0.026 * p), H.kind === 'ram' ? 0.17 : 0.215 - 0.035 * p, H.kind === 'ram' ? 0 : 0.062 - 0.055 * p, o); }); }
  if (g.whiskers) both(s => { for (let i = 0; i < 3; i++) { const o = new THREE.Group(), m = new THREE.Mesh(horn([[0, 0, 0], [s * 0.022, 0.003 - i * 0.004, -0.014], [s * 0.040, 0.004 - i * 0.008, -0.040]], 0.0032, 6, 5), lit('#3a1210')); o.add(m); attach('Head', s * 0.058, 0.092 - i * 0.017, 0.094 - i * 0.004, o); } });
  if (g.fangs) both(s => { const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.ConeGeometry(0.0065, 0.026, 6).rotateX(Math.PI), lit('#ffffff'))); attach('Head', s * 0.018, 0.048, 0.106, o); });
  if (g.claws) both(s => { const o = new THREE.Group(), d = V(s * 0.77, -0.64, 0), z = g.claws; for (let i = 0; i < 4; i++) { const c = new THREE.Group(); c.add(inked(horn([[0, 0, 0], [0.004, 0.06, 0.012], [-0.006, 0.13, 0.03]], 0.013, 8, 6), '#fbf4ea', 0.004), new THREE.Mesh(horn([[0, 0.03, 0.006], [0.004, 0.08, 0.02], [-0.006, 0.17, 0.045]], 0.012, 8, 5), glow(ctx.colors[0], 0.55))); c.scale.setScalar(z); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); c.position.copy(d).multiplyScalar(0.125).add(V(0, 0, (i - 1.5) * 0.026)); o.add(c); } attach(s > 0 ? 'LeftHand' : 'RightHand', 0, 0, 0, o); });
  if (g.wings) for (let p = 0; p < g.wings.pairs; p++) both(s => {
    const W = g.wings, w = (W.kind === 'crow' ? crowWing : hideWing)({ ...W, span: W.span * (1 - 0.24 * p), blades: W.blades || 7 }), h = new THREE.Group(), i = new THREE.Group(); i.add(w.side); i.scale.x = s; h.add(i); h.userData.snap = 'wing';
    attach('Chest', s * 0.055, 0.17 - 0.13 * p, -0.15 - 0.03 * p, h, (t, dt, go) => { const f = ctx.flow || 0, b = Math.sin(t * (2.0 + 4 * f) - p * 0.7), open = 0.55 * go; i.rotation.set(0, s * (0.55 + 0.20 * b + 0.8 * go - 0.15 * f), s * (0.05 - 0.55 * p + 0.10 * b * (1 + 2 * f))); w.out.rotation.set(0, 0.25 * Math.sin(t * (2.0 + 4 * f) - 0.9 - p * 0.7) + open, 0.10 * b); });
  });
  if (g.legs) for (let i = 0; i < g.legs.count; i++) { const s = i % 2 ? -1 : 1, r = Math.floor(i / 2), z = g.legs.size, up = [0.55, 0.15, 0.95, -0.25][r], h = new THREE.Group(), q = new THREE.Group(), leg = new THREE.Group(); leg.scale.set(s * z, z, z); leg.add(inked(horn([[0, 0, 0], [0.18, 0.22, -0.10], [0.42, 0.36, -0.08]], 0.040, 10, 7, 4), g.legs.c[0]), inked(horn([[0.42, 0.36, -0.08], [0.66, 0.22, 0.02], [0.80, -0.10, 0.14], [0.86, -0.42, 0.24]], 0.032, 14, 7, 1.5), g.legs.c[0]), new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8).translate(0.42, 0.36, -0.08), lit(g.legs.c[1])), new THREE.Mesh(horn([[0.80, -0.10, 0.145], [0.84, -0.28, 0.20], [0.862, -0.44, 0.25]], 0.022, 8, 5), glow(g.legs.c[1], 0.7))); q.add(leg); h.add(q);
    attach('Chest', s * 0.04, 0.08 - 0.045 * r, -0.13, h, (t, dt, go) => { const tap = Math.max(0, Math.sin(t * 2.3 + i * 1.9)) ** 6; q.rotation.set(0.05 * Math.sin(t * 1.4 + i) - 0.4 * (ctx.flow || 0), s * (0.10 + 0.22 * r + 0.06 * Math.sin(t * 1.1 + i * 2)), s * (up - 0.35 + 0.18 * tap + 1.0 * go)); }); }
  if (g.rocks) { const R = g.rocks, stone = (r, x, y, z, sx = 1, sy = 1, sz = 1, seed = 0) => { const d = new THREE.DodecahedronGeometry(r).rotateX(seed).rotateY(seed * 2.3).scale(sx, sy, sz).translate(x, y, z); return inked(d, R.c[0], 0.006); };
    both(s => { const d = V(s * 0.77, -0.64, 0), S = s > 0 ? 'Left' : 'Right', a = new THREE.Group(), z = R.arms; for (let i = 0; i < 4; i++) { const p = d.clone().multiplyScalar(0.05 + i * 0.055), b = stone(0.062 * z * (1 + 0.12 * i), p.x, p.y, p.z + (i % 2 ? 0.022 : -0.022), 1.05, 1.0, 1.1, i + s); a.add(b); } const v = new THREE.Mesh(new THREE.TorusGeometry(0.072 * z, 0.008, 5, 9), lit(R.c[1])); v.position.copy(d).multiplyScalar(0.135); v.lookAt(d.clone().multiplyScalar(3)); a.add(v); attach(S + 'LowerArm', 0, 0, 0, a); const f = new THREE.Group(), c = d.clone().multiplyScalar(0.085); f.add(stone(0.082 * z, c.x, c.y, c.z, 1.1, 1.05, 1.15, 2 + s)); for (let i = 0; i < 3; i++) { const k = d.clone().multiplyScalar(0.15); f.add(stone(0.034 * z, k.x, k.y, (i - 1) * 0.046 * z, 1.1, 1, 1, i)); } attach(S + 'Hand', 0, 0, 0, f);
      if (R.shoulders) { const o = new THREE.Group(), q = R.shoulders; o.add(stone(0.095 * q, s * 0.035, 0.045, 0, 1.2, 1, 1.25, 1), stone(0.070 * q, s * 0.10, 0.0, 0.03, 1, 1, 1, 3), stone(0.055 * q, s * 0.02, 0.12, -0.03, 0.8, 1.5, 0.8, 5)); attach(S + 'UpperArm', 0, 0, 0, o); }
      if (R.legs) { const o = new THREE.Group(); o.add(stone(0.066, 0, -0.10, 0.045, 1, 1.5, 1, 1), stone(0.058, s * 0.02, -0.22, 0.035, 1, 1.4, 1, 4)); attach(S + 'LowerLeg', 0, 0, 0, o); } });
    for (let i = 0; i < R.spine; i++) { const o = new THREE.Group(), x = (i % 3 - 1) * 0.11, y = 0.20 - Math.floor(i / 3) * 0.13; o.add(inked(new THREE.ConeGeometry(0.036, 0.28 + 0.04 * (i % 2), 5).translate(0, 0.13, 0).rotateX(-1.05).rotateZ(-x * 3), R.c[1], 0.006, { emissive: R.c[1], emissiveIntensity: 0.35 })); attach('Chest', x, y, -0.13, o); } }
  if (g.fins) { const F = g.fins, fan = (n, len, w, a0, a1) => { const o = new THREE.Group(); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1), L = len * (1 - 0.18 * Math.abs(i / (n - 1) - 0.35)), m = inked(leaf(L, w, 0.1), i % 2 ? F.c[1] : F.c[0], 0.0045); m.rotation.z = a; m.position.z = -0.004 * i; o.add(m); } return o; };
    both(s => { const o = fan(4, 0.155 * F.size, 0.034 * F.size, s * -0.55, s * -1.75), h = new THREE.Group(); h.add(o); attach('Head', s * 0.100, 0.110, -0.005, h, t => { o.rotation.y = s * (0.75 + 0.12 * Math.sin(t * 2.4 + s)); }); if (F.arms) { const d = V(s * 0.77, -0.64, 0), q = fan(3, 0.17 * F.size, 0.040, s * -0.6, s * -1.5), k = new THREE.Group(); q.position.copy(d).multiplyScalar(0.10); q.rotation.y = s * 1.1; k.add(q); attach(s > 0 ? 'LeftLowerArm' : 'RightLowerArm', 0, 0, -0.03, k); } }); }
  if (g.coral) for (let i = 0; i < g.coral.n; i++) { const a = (i / (g.coral.n - 1 || 1) - 0.5) * 2.3, o = new THREE.Group(), z = g.coral.size * (1 - 0.2 * Math.abs(a)); o.add(inked(horn([[0, 0, 0], [Math.sin(a) * 0.03, 0.07, 0], [Math.sin(a) * 0.05, 0.15 + 0.03 * (i % 2), -0.02]], 0.014), g.coral.c[0], 0.005), inked(horn([[Math.sin(a) * 0.03, 0.07, 0], [Math.sin(a) * 0.03 + 0.035, 0.11, 0.01]], 0.009, 6), g.coral.c[0], 0.004), new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6).translate(Math.sin(a) * 0.05, 0.155 + 0.03 * (i % 2), -0.02), lit(g.coral.c[1]))); o.children.forEach(c => c.scale.setScalar(z)); attach('Head', Math.sin(a) * 0.098, 0.215 - 0.02 * Math.abs(a), 0.02 + Math.cos(a) * 0.05, o); }
  if (g.crest) for (let i = 0; i < g.crest.n; i++) { const a = (i / (g.crest.n - 1) - 0.5) * 1.5, o = new THREE.Group(), m = inked(leaf(g.crest.size * (1.6 - 0.6 * Math.abs(a)), 0.030), i % 2 ? g.crest.c[1] : g.crest.c[0], 0.0045); o.add(m); attach('Head', Math.sin(a) * 0.075, 0.235, -0.06, o, t => { m.rotation.set(-0.85 + 0.06 * Math.sin(t * 2.6 + i), 0, -a * 0.9, 'ZXY'); }); }
  if (g.spikes) both(s => { for (let i = 0; i < g.spikes.n; i++) { const o = new THREE.Group(); o.add(inked(horn([[0, 0, 0], [s * 0.03, g.spikes.size * 0.6, -0.01], [s * 0.07, g.spikes.size, -0.04]], 0.024, 9), g.spikes.c, 0.005)); attach(s > 0 ? 'LeftUpperArm' : 'RightUpperArm', s * (0.0 + 0.045 * i), 0.055 - 0.028 * i, -0.01, o); } });
  if (g.eyes) for (let i = 0; i < g.eyes.n; i++) { const s = i % 2 ? -1 : 1, r = Math.floor(i / 2), o = new THREE.Group(), z = 0.0125 - 0.0018 * r; o.add(new THREE.Mesh(new THREE.SphereGeometry(z, 10, 8), lit(g.eyes.c)), new THREE.Mesh(new THREE.SphereGeometry(z * 1.35, 10, 8), inkMat(0.001)), new THREE.Mesh(new THREE.SphereGeometry(z * 2, 10, 8), glow(g.eyes.c, 0.35))); attach('Head', s * (0.016 + 0.022 * r), 0.178 + 0.017 * r, 0.112 - 0.010 * r, o); }
  if (g.crown) { const o = new THREE.Group(), n = g.crown.n; for (let i = 0; i < n; i++) { const a = i / n * TAU, L = (i % 2 ? 0.10 : 0.17) * g.crown.size, m = new THREE.Mesh(new THREE.OctahedronGeometry(1).scale(0.016, L, 0.010).translate(0, L * 0.6, 0), lit(i % 2 ? g.crown.c[1] : '#ffffff')), h = new THREE.Mesh(new THREE.OctahedronGeometry(1).scale(0.034, L * 1.35, 0.024).translate(0, L * 0.6, 0), glow(g.crown.c[0], 0.5)); for (const q of [m, h]) { q.position.set(Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15); q.rotation.set(0.45, a, 0, 'YXZ'); o.add(q); } } attach('Head', 0, 0.30, -0.01, o, t => { o.rotation.y = t * 0.7; o.position.y = 0.015 * Math.sin(t * 2.2); }); }
  if (g.mask) {
    const K = g.mask, o = new THREE.Group(), skin = (x0, x1, y0, y1) => { const G = new THREE.PlaneGeometry(1, 1, 14, 14), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const a = x0 + (P.getX(i) + 0.5) * (x1 - x0), y = y0 + (P.getY(i) + 0.5) * (y1 - y0), w = Math.sqrt(Math.max(0.12, 1 - ((y - 0.012) / 0.150) ** 2)) * (y < -0.02 ? 1 + 1.6 * (y + 0.02) : 1); P.setXYZ(i, Math.sin(a) * 0.107 * w, y, Math.cos(a) * 0.137 * w); } G.computeVertexNormals(); return G; };
    const hole = (s, y, z, c) => { const h = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(0.023, 16).scale(1.15, 0.80, 1), lit('#140c14')), e = new THREE.Mesh(new THREE.CircleGeometry(0.010, 12), lit(c)), f = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), glow(c, 0.5)); d.rotation.z = s * 0.35; e.position.z = 0.002; f.position.z = 0.003; h.add(d, e, f); h.position.set(s * 0.040, y, z); h.rotation.y = s * 0.32; return h; };
    if (K.kind === 'half') { o.add(inked(skin(0.0, 1.5, -0.085, 0.105), K.c[0], 0.004, { side: THREE.DoubleSide }), hole(1, 0.0, 0.134, K.c[1])); for (let i = 0; i < 3; i++) o.add(new THREE.Mesh(horn([[0.03 + i * 0.016, -0.028, 0.133 - i * 0.004], [0.033 + i * 0.017, -0.055, 0.126 - i * 0.004]], 0.0028, 5, 5), lit('#3a2a33'))); }
    if (K.kind === 'skull') { o.add(inked(skin(-1.35, 1.35, -0.040, 0.110), K.c[0], 0.004, { side: THREE.DoubleSide }), hole(1, 0.002, 0.134, K.c[1]), hole(-1, 0.002, 0.134, K.c[1])); for (let i = 0; i < 6; i++) o.add(inked(new THREE.ConeGeometry(0.008, 0.026, 5).rotateX(Math.PI).translate((i - 2.5) * 0.016, -0.050, 0.128 - Math.abs(i - 2.5) * 0.004), K.c[0], 0.0025)); }
    if (K.kind === 'beak') { o.add(inked(skin(-1.2, 1.2, -0.095, -0.022), K.c[0], 0.004, { side: THREE.DoubleSide }), inked(horn([[0, -0.030, 0.105], [0, -0.036, 0.19], [0, -0.075, 0.245]], 0.036, 12), K.c[0], 0.005), new THREE.Mesh(horn([[0, -0.012, 0.13], [0, -0.012, 0.19], [0, -0.052, 0.24]], 0.010, 9, 5), lit(K.c[1]))); }
    attach('Head', 0, 0.128, -0.004, o);
  }
  if (g.web) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(ctx.colors[1]) } }, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t;uniform vec3 c;void main(){float r=length(p),a=atan(p.y,p.x)/6.28318*12.+t*.12,f=fract(a)-.5,sag=.13*(1.-4.*f*f);float w=fwidth(r)*1.3+.004;float ray=smoothstep(w*1.4,0.,abs(abs(f)-.5)*r*.52);float ring=abs(fract((r+sag*r)*6.)-.5);ring=smoothstep(w*7.,0.,.5-ring);float s=max(ray,ring)*step(r,1.-sag*.8)*smoothstep(.02,.2,r);gl_FragColor=vec4(c,s*(.55+.3*sin(t*2.+r*9.)));}' })), o = new THREE.Group(); m.scale.setScalar(g.web * 0.72); m.renderOrder = 2; o.add(m); attach('Chest', 0, 0.12, -0.26, o, t => { m.material.uniforms.t.value = t; }); }
  if (g.hands) for (let i = 0; i < g.hands; i++) { const s = i % 2 ? -1 : 1, r = i >> 1, o = new THREE.Group(), h = new THREE.Group(), mat = () => glow(ctx.colors[0], 0.55), bone = p => { h.add(new THREE.Mesh(p, mat()), new THREE.Mesh(p, new THREE.MeshBasicMaterial({ color: ctx.colors[1], transparent: true, opacity: 0.30, depthWrite: false }))); }; bone(new THREE.SphereGeometry(0.105, 14, 10).scale(1, 1.1, 0.42)); for (let f = 0; f < 4; f++) bone(horn([[(f - 1.5) * 0.050, 0.08, 0], [(f - 1.5) * 0.066, 0.18, 0.02], [(f - 1.5) * 0.072, 0.27 - 0.02 * Math.abs(f - 1.4), 0.08]], 0.026, 8, 7, 2)); bone(horn([[0.09, -0.02, 0], [0.15, 0.06, 0.03], [0.15, 0.14, 0.06]], 0.028, 8, 7, 2)); h.scale.set(-s, 1, 1); o.add(h);
    attach('Chest', 0, 0, 0, o, t => { h.position.set(s * (0.62 + 0.10 * r + 0.03 * Math.sin(t * 1.3 + i)), 0.10 + 0.42 * r + 0.06 * Math.sin(t * 1.7 + i * 2), 0.10 - 0.18 * r); h.rotation.set(0.15 * Math.sin(t * 1.1 + i), 0, s * (0.35 + 0.12 * Math.sin(t * 1.5 + i))); }); }
}

// ---------- the energy cloak and the giant spirit: the body drawn once more, in light
export class Shell {
  constructor(meshes, f, giant, strength) {
    this.giant = giant; this.k = 0; this.strength = strength; this.u = { t: { value: 0 }, k: { value: 0 }, big: { value: giant ? 2.35 : 1 }, c1: { value: new THREE.Color(f.glow[0]) }, c2: { value: new THREE.Color(f.glow[1]) }, c3: { value: new THREE.Color((f.trio || f.glow)[2] || '#ffffff') }, c4: { value: new THREE.Color((f.trio || f.glow)[1]) }, burst: { value: 0 } }; const dark = f.path === 2 && f.rank === 30;
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: giant, side: giant ? THREE.FrontSide : THREE.DoubleSide, blending: giant ? THREE.NormalBlending : THREE.AdditiveBlending, defines: { GIANT: giant ? 1 : 0, DUO: f.trio ? 3 : f.duo ? 1 : 0, DARK: dark ? 1 : 0 },
      vertexShader: `#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float t,k,big,burst;varying vec3 vN,vV,vP;varying float vH;
float n3(vec3 p){return sin(p.x*7.+t*3.)*sin(p.y*6.-t*7.)*sin(p.z*8.+t*2.);}
void main(){
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
vec3 n=normalize(objectNormal);vP=transformed;vH=transformed.y;
#if GIANT==1
transformed+=n*(.020+.012*n3(position*1.3));transformed=(transformed-vec3(0.,.25,0.))*big*(.72+.28*k)*(1.+.06*burst)+vec3(0.,.05,-.62);
#else
float up=n3(position*1.7+vec3(0.,0.,2.))*.5+.5;transformed+=n*(.018+.030*up*k+.05*burst);transformed.y+=.045*up*up*k;
#endif
vec4 m=modelViewMatrix*vec4(transformed,1.);vN=normalMatrix*n;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform float t,k,burst;uniform vec3 c1,c2,c3,c4;varying vec3 vN,vV,vP;varying float vH;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 k1=c1,k2=c2;
#define c1 k1
#define c2 k2
#if DUO==1
c1=mix(c1,c2,smoothstep(-.02,.02,vP.x+.05*sin(vP.y*8.-t*2.5)));c2=mix(c1,vec3(1.),.5);
#elif DUO==3
float w3=vP.x+.05*sin(vP.y*8.-t*2.5);c1=mix(c1,c4,smoothstep(.10,.14,w3));c1=mix(c1,c3,smoothstep(-.10,-.14,w3));c2=mix(c1,vec3(1.),.5);
#endif
float rim=1.-abs(dot(normalize(vN),normalize(vV)));float n=n2(vec2(vP.x*9.+vP.z*7.,vP.y*7.-t*4.))*.6+n2(vec2(vP.z*17.-vP.x*13.,vP.y*15.-t*7.))*.4;
#if GIANT==1
float low=smoothstep(.45,1.20,vH+n*.25)*smoothstep(2.6,5.2,vV.z),edge=smoothstep(.52,.60,rim+n*.22);float f=.30+.16*n+.62*edge;
#if DARK==1
gl_FragColor=vec4(mix(vec3(.05,.01,.07),c1,smoothstep(.55,1.,rim)),clamp((f+.25)*low*k*.85,0.,1.));return;
#else
gl_FragColor=vec4(mix(c1*(.55+.35*n),mix(c1,c2,.75),edge),clamp(f*low*k*.85,0.,1.));return;
#endif
#else
float f=smoothstep(.30,.92,rim+n*.55-.28);f=f*.45+step(.48,f)*.40;f+=burst*.5;
#endif
gl_FragColor=vec4(mix(c1,c2,clamp(f*1.3-.35,0.,1.)),clamp(f*k,0.,1.));}` });
    this.meshes = meshes.map(m => { const o = new THREE.SkinnedMesh(m.geometry, this.mat); o.bind(m.skeleton, m.bindMatrix); o.morphTargetInfluences = m.morphTargetInfluences; o.morphTargetDictionary = m.morphTargetDictionary; o.frustumCulled = false; o.renderOrder = giant ? 2 : 4; m.parent.add(o); return o; });
  }
  update(dt, want, burst, dim) { this.k += (want - this.k) * (1 - Math.exp(-dt * (want > this.k ? 7 : 3.5))); this.u.t.value += dt; this.u.k.value = this.k * this.strength * dim; this.u.burst.value = burst; for (const m of this.meshes) m.visible = this.k > 0.015; }
  drop() { for (const m of this.meshes) m.removeFromParent(); this.mat.dispose(); }
}
// the spirit's own head: burning eyes, and the ears or horns of its race. It follows the ninja's head, many times bigger
export function idol(f) {
  if (f.gear.trio) return trioIdol(f);
  const g = new THREE.Group(), c = f.glow, G = f.gear, add = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; }, m = (geo, o = 0.6) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0]).lerp(new THREE.Color(c[1]), 0.4), transparent: true, opacity: o + 0.15, depthWrite: false, side: THREE.DoubleSide }));
  for (const s of [1, -1]) { const e = new THREE.Shape(); e.moveTo(-0.030, -0.004); e.quadraticCurveTo(0, 0.022, 0.034, 0.018); e.quadraticCurveTo(0.012, -0.014, -0.030, -0.004); const q = add(new THREE.Mesh(new THREE.ShapeGeometry(e).scale(s * 1.15, 1.25, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true })), s * 0.040, 0.128, 0.135); q.rotation.y = s * 0.3; const h = add(new THREE.Mesh(new THREE.ShapeGeometry(e).scale(s * 1.9, 2.3, 1), glow(c[0], 0.8)), s * 0.041, 0.127, 0.139); h.rotation.y = s * 0.3;
    if (G.ears || G.fuse?.ears) { const w = add(m(leaf(0.24, 0.10), 0.5), s * 0.075, 0.20, 0); w.rotation.z = -s * 0.3; } if (G.horns || G.fuse?.horns || f.race === 'onikai') { const k = G.fuse?.horns?.points || HORN[G.horns?.kind] || HORN.oni, w = add(m(horn(k, 0.036), 0.6), s * 0.062, 0.20, 0.05); w.scale.set(s, 1, 1); } if (G.crown || G.crest) for (let i = 0; i < 3; i++) { const w = add(m(leaf(0.24 - 0.03 * i, 0.035), 0.55), s * 0.03 * (i + 0.5), 0.23, -0.02); w.rotation.z = -s * 0.28 * (i + 0.4); } if (G.fins) { const w = add(m(leaf(0.24, 0.07), 0.5), s * 0.10, 0.12, -0.02); w.rotation.z = -s * 1.1; }
    if (G.eyes) for (let i = 0; i < 2; i++) add(new THREE.Mesh(new THREE.CircleGeometry(0.010, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })), s * (0.020 + 0.024 * i), 0.182 + 0.018 * i, 0.128); if (/onikai|volfen|kitsora|ryuuka/.test(f.race)) add(new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.045, 6).rotateX(Math.PI), glow('#ffffff', 0.9)), s * 0.026, 0.030, 0.125); }
  g.traverse(o => { if (o.material) { o.renderOrder = 3; o.frustumCulled = false; o.userData.o = o.material.opacity; } }); return g;
}

// ---------- marks that spread from the chest over skin and clothes
export const markUniforms = () => ({ markK: { value: 0 }, markT: { value: 0 }, markKind: { value: 0 }, markC: { value: new THREE.Color() }, tintK: { value: 0 }, tintC: { value: new THREE.Color() } });
export const MARKS = `uniform float markK,markT,markKind,tintK;uniform vec3 markC,tintC;
float mh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}
float mark1(vec2 q,float kind){float r;
  if(kind<.5){r=abs(mn(q*vec2(6.,4.)+vec2(mn(q*5.)*1.6,0.))-.5)*2.;r=smoothstep(.13,.07,r);}
  else if(kind<1.5){float a=abs(sin(q.y*30.+mn(q*vec2(9.,5.))*7.+q.x*14.));r=smoothstep(.26,.18,a)*smoothstep(.35,.5,mn(q*6.+4.));}
  else if(kind<2.5){vec2 g=q*vec2(24.,30.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-vec2(.5,0.);r=smoothstep(.10,.04,abs(length(f)-.5))*smoothstep(.38,.55,mn(q*5.));}
  else if(kind<3.5){float a=fract(q.x*8.+q.y*5.);r=smoothstep(.10,.05,abs(a-.5))*step(.45,mn(vec2(floor(q.x*8.+q.y*5.),q.y*4.)));}
  else if(kind<4.5){float z=abs(fract(q.y*7.)-.5)*.35;r=smoothstep(.055,.03,abs(fract(q.x*5.+z)-.5))*step(.35,mn(vec2(floor(q.x*5.+z),floor(q.y*3.))));}
  else if(kind<5.5){float e=9.,b=9.;vec2 g=q*8.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(float(i),float(j)),c=floor(g)+o,w=c+vec2(mh(c),mh(c+7.7))-g;float l=dot(w,w);if(l<e){b=e;e=l;}else if(l<b)b=l;}r=smoothstep(.09,.03,sqrt(b)-sqrt(e));}
  else if(kind<6.5){float a=sin(q.y*26.+sin(q.x*18.+q.y*6.)*1.4);r=smoothstep(.90,.97,a)*smoothstep(.3,.5,mn(q*4.));}
  else{vec2 g=q*vec2(5.,5.);float a=atan(fract(g.y)-.5,fract(g.x)-.5),l=length(fract(g)-.5);r=max(smoothstep(.05,.02,abs(sin(a*4.))*l),smoothstep(.035,.015,abs(fract(l*5.+.12*abs(sin(a*4.)))-.5)*.2));r*=step(l,.48);}
  return r;}
float marks(vec3 at,vec3 n){if(markK<.01)return 0.;vec3 an=abs(n);vec2 q=vec2(an.z>=an.x?abs(at.x):at.z+3.,at.y);float d=length((at-vec3(0.,1.32,0.))*vec3(1.05,.95,1.))*1.0+.10*mn(q*9.),on=smoothstep(markK*1.15,markK*1.15-.16,d),r;
  // from 10 on two patterns grow through each other, those of a blended blood
  if(markKind<9.5)r=mark1(q,markKind);else{float w=smoothstep(.40,.60,mn(q*4.3+3.));r=max(mark1(q,mod(markKind,10.))*(1.-w),mark1(q*1.12,floor(markKind/10.)-1.)*w);}
  return r*on*(.72+.28*sin(markT*4.-d*9.));}
`;

// ---------- what stays outside a form
export class Traits {
  constructor(bones, object) { this.bones = bones; this.root = new THREE.Group(); object.add(this.root); this.list = []; this.k = 0; this.t = 0; this.ctx = { flow: 0, colors: ['#ffffff', '#ffffff'] }; }
  attach(bone, x, y, z, obj, tick) { const B = this.bones[bone], h = new THREE.Group(); h.quaternion.copy(B.bind).invert(); h.position.copy(V(x, y, z).applyQuaternion(h.quaternion)); h.add(obj); B.bone.add(h); this.list.push({ h, obj, tick }); }
  clear() { for (const p of this.list) { p.h.removeFromParent(); p.h.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } this.list = []; }
  set(gear, colors) { this.clear(); this.ctx.colors = colors || ['#ffffff', '#ffffff']; if (gear) buildGear(gear, (...a) => this.attach(...a), this.ctx); this.k = 0; }
  update(dt, on) { if (!this.list.length) return; this.t += dt; this.k = THREE.MathUtils.clamp(this.k + (on ? dt : -dt) * 3.2, 0, 1); const s = this.k * this.k * (3 - 2 * this.k); for (const p of this.list) { p.h.visible = s > 0.01; if (!p.h.visible) continue; p.obj.scale.setScalar(Math.max(s, 1e-3)); p.tick?.(this.t, dt, 1 - s); } }
}
// the small signs of a race: they grow a little with body evolution (0 to 4)
export function traitGear(race, evo, c) {
  const z = 1.55 + 0.09 * evo, tail = more => ({ bone: 'Hips', at: [0, 0.02, -0.11], count: 1, fan: 0, wave: 0.38, speed: 2, ...more }), G = {
    kitsora: { ears: { kind: 'fox', size: z, c }, whiskers: true, strands: [tail({ len: 0.62 + 0.07 * evo, rad: 0.095, kind: 'fluff', lift: 0, curl: 0.9, c })] }, volfen: { ears: { kind: 'wolf', size: z, c }, fangs: true, strands: [tail({ len: 0.52 + 0.06 * evo, rad: 0.085, kind: 'fluff', lift: -0.2, curl: 0.6, c })] },
    onikai: { horns: { kind: 'oni', pairs: 1, size: 0.72 + 0.09 * evo, c: ['#f2e6d0', c[1]] }, fangs: true }, ryuuka: { horns: { kind: 'antler', pairs: 1, size: 0.86 + 0.08 * evo, c: [c[1], c[1]] }, strands: [tail({ len: 0.7 + 0.08 * evo, rad: 0.062, kind: 'scale', lift: -0.35, curl: 0.95, wave: 0.5, c })] },
    tengari: { crest: { n: 3, size: 0.14 + 0.012 * evo, c: ['#15131f', c[1]] }, strands: [{ bone: 'Hips', at: [0, 0.03, -0.11], count: 3, len: 0.36 + 0.03 * evo, rad: 0.06, kind: 'feather', fan: 0.5, lift: -0.7, curl: 0.3, wave: 0.12, speed: 2, c: ['#15131f', c[1]] }], ...(evo > 0 ? { wings: { kind: 'crow', pairs: 1, span: 0.30 + 0.05 * evo, blades: 6, c: ['#15131f', c[1]] } } : {}) },
    gorum: { rocks: { arms: 0, shoulders: 0.78 + 0.07 * evo, legs: 0, spine: 0, c: ['#6d5a4e', c[1]] } }, abyssan: { fins: { size: 0.9 + 0.08 * evo, c, arms: true }, coral: { n: 2, size: 0.8 + 0.06 * evo, c: ['#ff7ab8', c[1]] } }, kumora: { eyes: { n: 4 + 2 * (evo > 2), c: c[1] }, ...(evo > 0 ? { legs: { count: 2, size: 0.40 + 0.05 * evo, c: ['#1f1529', c[1]] } } : {}) },
    novan: { crown: { n: 6 + evo, size: 0.75 + 0.06 * evo, c } }, yureth: { strands: [{ bone: 'Chest', at: [0, 0.18, -0.12], count: 2 + evo, len: 0.5 + 0.06 * evo, rad: 0.05, kind: 'wisp', fan: 1, lift: 0.9, curl: 0.3, wave: 0.6, speed: 2, c: [c[0], '#ffffff'] }] },
  }[race]; if (G?.rocks) G.rocks.arms = 0.001; return G || null;
}
