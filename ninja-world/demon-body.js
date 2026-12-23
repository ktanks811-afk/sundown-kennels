// What the inner demon does to a body: black flesh creeping over it, a mouth across the chest, a face that is all grin, eyes, claws, and arms out of the back.
//   const body = new DemonBody(ninja, scene);   body.dress({ stage, souls, own })     stage 1 to 5 says how much of it there is; souls: colours, one eye each; own: the ninja's colour
//   body.want = { flesh, maw, arms, eyes, gear }   0 to 1 each, where every part is going;  body.tame = 1   the head stays free and the veins take the ninja's own colour
//   body.say(seconds)         both mouths move;  body.swing(side)   the arms on the back strike along;  body.jump()   everything is where it should be at once
//   body.step(dt)             after ninja.update();  body.off() takes it all away at once
import * as THREE from 'three';
import { Skin, shade } from './ninja-techfx.js';
import { Traits, horn, strands } from './race-gear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), { clamp, lerp } = THREE.MathUtils, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, R = Math.random, TAU = Math.PI * 2;
export const BONE = '#efe4c8', FLESH = '#0b0812', INK = '#05030a';
const NOISE = `float dh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)*17.);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1.,0.,0.)),f.x),mix(dh(i+vec3(0.,1.,0.)),dh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(dh(i+vec3(0.,0.,1.)),dh(i+vec3(1.,0.,1.)),f.x),mix(dh(i+vec3(0.,1.,1.)),dh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float cover(vec3 P){float d=length((P-vec3(0.,1.26,.08))*vec3(1.05,.92,1.));return k*1.9-d-.26*dn(P*9.)-.10*dn(P*27.)-tame*3.*smoothstep(1.43,1.53,P.y);}
`;

// ---------- the flesh: the body's own shape again, a little thicker, wet and black, growing outwards from the heart
class Flesh extends Skin {
  constructor(n) { super(n); this.kind = 'demon'; }
  mat() {
    return this.mats.demon ||= (() => {
      const u = { t: { value: 0 }, k: { value: 0 }, tame: { value: 0 }, beat: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, m = new THREE.MeshBasicMaterial({ fog: false }); m.userData.u = u; m.customProgramCacheKey = () => 'demon-flesh';
      m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
        s.vertexShader = 'uniform float t,k,tame;varying vec3 P,vN,vE;\n' + NOISE + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nP=position;float th=clamp(cover(P)*4.,0.,1.);transformed+=normalize(normal)*(.004+th*(.010+.020*dn(P*vec3(22.,9.,22.)+vec3(0.,t*.5,0.))));').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 on=normal;\n#ifdef USE_SKINNING\nmat4 sm=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;on=vec4(sm*vec4(on,0.)).xyz;\n#endif\nvN=normalize(normalMatrix*on);vE=normalize(-mvPosition.xyz);');
        s.fragmentShader = 'uniform float t,k,tame,beat;uniform vec3 a,b;varying vec3 P,vN,vE;\n' + NOISE + s.fragmentShader.replace('#include <opaque_fragment>', `float c=cover(P);if(c<0.)discard;vec3 N=normalize(vN),E=normalize(vE);float fib=dn(P*vec3(34.,7.,34.)+vec3(0.,0.,t*.15));N=normalize(N+(fib-.5)*.55);
float rim=pow(1.-abs(dot(N,E)),2.4),wet=smoothstep(.93,.965,dot(N,normalize(vec3(-.35,.75,.62)))),lit=smoothstep(.30,.36,dot(N,normalize(vec3(-.4,.7,.5))));
float w=dn(P*vec3(8.,6.,8.)+vec3(0.,-t*.12,0.));float vein=smoothstep(.045,.0,abs(w-.5))*smoothstep(.35,.6,dn(P*4.+5.));float go=.45+.55*sin(t*5.-P.y*7.)*.5+.6*beat;
vec3 hue=mix(a,b,smoothstep(.4,.6,dn(P*3.+9.)));vec3 o=mix(vec3(.0035,.002,.008),vec3(.020,.014,.034),lit)*(.6+.8*fib);o+=vec3(.20,.18,.30)*wet*.6;o=mix(o,hue,vein*clamp(go,0.,1.)*.95);o+=hue*rim*(.30+.35*beat);o=mix(mix(hue,vec3(1.),.35),o,smoothstep(0.,.055,c));
outgoingLight=o;diffuseColor.a=1.;
#include <opaque_fragment>`); }; return m; })();
  }
  creep(k, tame, beat, dt) { if (k > 0.004) this.fit(); this.t += dt; const u = this.mat().userData.u; u.t.value = this.t; u.k.value = k; u.tame.value = tame; u.beat.value = beat; for (const p of this.parts) { p.visible = k > 0.004; p.material = this.mat(); } }
}

// ---------- pieces
const ink = w => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position+normalize(normal)*${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'demon-ink' + w.toFixed(4); return m; };
const ramp = new THREE.DataTexture(new Uint8Array([90, 90, 180, 255, 255, 255]), 6, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const painted = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, fog: false });
// several shapes in one, each in its own colour: one draw
const join = list => { const P = [], N = [], C = [], I = []; let o = 0; for (const [g, c, M] of list) { if (M) g.applyMatrix4(M); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, q = new THREE.Color(c); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(q.r, q.g, q.b); } for (let i = 0, L = g.index; i < (L ? L.count : p.count); i++) I.push(o + (L ? L.getX(i) : i)); o += p.count; g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };
const lined = (geo, w = 0.007) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, painted()), new THREE.Mesh(geo, ink(w))); for (const m of g.children) m.castShadow = false; return g; };

// The mouth across the chest. w: half its width. Teeth and lips are moved here, so it can open, bite and speak
function makeMaw(w, glow) {
  const g = new THREE.Group(), N = 11, bend = x => -1.5 * x * x, arc = x => Math.sqrt(Math.max(0, 1 - (x / w) ** 2)), tooth = join([[new THREE.ConeGeometry(0.014, 0.075, 6).translate(0, 0.0375, 0), BONE]]), T = new THREE.InstancedMesh(tooth, painted(), N * 2), L = new THREE.InstancedMesh(tooth, ink(0.0045), N * 2), M = new THREE.Object3D(), last = V();
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, 2, 18, 8), shade('float r=length(vec2((u.x-.5)*2.,(u.y-.5)*2.));if(r>1.)discard;float deep=smoothstep(1.,.15,r),q=fb(vec2(u.x*7.,u.y*5.-t*1.6),64.);vec3 c=mix(vec3(.20,.01,.05),vec3(.02,.0,.03),deep);c=mix(c,a,smoothstep(.55,.0,r)*(.35+.65*k)*smoothstep(.30,.62,q));gl_FragColor=vec4(c,1.);', { a: glow }, { add: false, depthWrite: true, vert: `float X=(uv.x-.5)*${(2 * w).toFixed(3)};q.z+=-1.5*X*X;` })); inside.material.transparent = false; inside.renderOrder = 2;
  const ring = new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(u, o = V()) { const x = Math.cos(u * TAU) * w * 1.03; return o.set(x, Math.sin(u * TAU), bend(x)); } })(), 40, 0.018, 6, true), gum = new THREE.Mesh(ring, new THREE.MeshToonMaterial({ color: '#5a0f24', gradientMap: ramp, fog: false })), GP = ring.attributes.position, base = GP.array.slice(), GN = ring.attributes.normal;
  // the ring is made as high as wide, so its thickness has to be put back after it is squashed
  const lips = open => { const H = 0.012 + 0.125 * open; for (let i = 0; i < GP.count; i++) { const x0 = base[i * 3], y0 = base[i * 3 + 1], n = GN.getY(i), c = clamp(y0 - n * 0.018, -1, 1); GP.setY(i, c * H + n * 0.018); GP.setX(i, x0); } GP.needsUpdate = true; return H; };
  T.frustumCulled = L.frustumCulled = gum.frustumCulled = false; g.add(inside, gum, T, L);
  const [tongue, lick] = strands({ kind: 'scale', count: 1, len: 0.46, rad: 0.030, fan: 0, lift: -0.55, curl: 0.9, wave: 0.7, speed: 3.6, c: ['#8a1534', '#c2314f'] }, { flow: 0 }); tongue.rotation.y = Math.PI; tongue.position.set(0.02, -0.01, -0.02); g.add(tongue);
  return { g, set(open, t, dt) { const H = lips(open); inside.scale.y = H; inside.material.uniforms.t.value = t; inside.material.uniforms.k.value = open; const show = smooth(open * 1.6 - 0.5); tongue.scale.setScalar(Math.max(0.001, show)); tongue.visible = show > 0.05; lick(t, dt);
    for (let i = 0; i < N * 2; i++) { const top = i < N, j = i % N, x = (j / (N - 1) - 0.5) * 1.84 * w, a = arc(x), len = (0.55 + 0.75 * a) * (j % 2 ? 0.72 : 1.08) * (top ? 1 : 0.86); M.position.set(x, (top ? 1 : -1) * (H * a - 0.004), bend(x) + 0.010 + (j % 2 ? 0.004 : 0)); M.rotation.set(top ? Math.PI - 0.25 : -0.25 * -1, 0, (top ? -1 : 1) * x * 1.6); M.scale.set(1, len, 1); M.updateMatrix(); T.setMatrixAt(i, M.matrix); L.setMatrixAt(i, M.matrix); } T.instanceMatrix.needsUpdate = L.instanceMatrix.needsUpdate = true; last.set(0, 0, 0); } };
}

// The face: nothing but two burning slits and a grin from ear to ear, lying close round the head
function makeFace(glow) {
  const geo = new THREE.PlaneGeometry(1, 1, 24, 18), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i) * 2.9, y = -0.090 + (P.getY(i) + 0.5) * 0.205, w = Math.sqrt(Math.max(0.12, 1 - ((y - 0.012) / 0.152) ** 2)) * (y < -0.02 ? 1 + 1.6 * (y + 0.02) : 1); P.setXYZ(i, Math.sin(a) * 0.121 * w, y, Math.cos(a) * 0.150 * w); }
  const m = new THREE.Mesh(geo, shade(`vec2 q=vec2((u.x-.5)*2.9,u.y);float s=abs(q.x);vec4 o=vec4(.018,.012,.03,smoothstep(1.42,1.25,s)*smoothstep(1.,.93,q.y));
    float y0=.24+.17*pow(s/1.05,2.),h=(.050+.085*open)*sqrt(max(0.,1.-pow(s/1.08,2.)));float d=(q.y-y0)/max(h,.001);if(abs(d)<1.&&s<1.08){float f=fract(q.x*8.5+.25*step(0.,d)),z=1.-abs(f-.5)*2.;float gap=open*.55*z;float bite=step(gap,abs(d));vec3 bone=mix(vec3(.94,.89,.78),vec3(.55,.42,.36),smoothstep(.4,1.,abs(d)));float cut=smoothstep(.06,.12,min(f,1.-f));o.rgb=mix(vec3(.10,.0,.03)+a*.25*(1.-abs(d)),bone*cut,bite);}
    vec2 e=vec2(s-.36,q.y-.64-.32*(s-.36));float slit=length(e*vec2(1.,3.3+2.2*step(0.,e.y)));o.rgb=mix(o.rgb,a,smoothstep(.40,.16,slit)*.55*blink);o.rgb=mix(o.rgb,mix(a,vec3(1.),.75),smoothstep(.205,.180,slit)*blink);if(slit<.055)o.rgb=mix(o.rgb,vec3(0.),.9*blink);
    o.a*=k;if(o.a<.02)discard;gl_FragColor=o;`, { a: glow, open: 0.1, blink: 1 }, { add: false, side: THREE.FrontSide })); m.renderOrder = 4; m.frustumCulled = false; return m;
}

// An eye that opens in the skin and looks round by itself
const eyeGeo = new THREE.SphereGeometry(1, 14, 10);
const makeEye = c => { const m = new THREE.Mesh(eyeGeo, shade('vec3 d=normalize(p);vec2 q=d.xy-look*.45;float r=length(q);float z=step(0.,d.z);vec3 o=mix(vec3(.96,.93,.84),vec3(.75,.25,.25),smoothstep(.6,1.,length(d.xy))*.7);o=mix(o,a*.35,step(r,.58)*z);o=mix(o,mix(a,vec3(1.),.25*step(.25,q.y+q.x)),step(r,.50)*z);o=mix(o,vec3(.01),step(abs(q.x),.11*sqrt(max(0.,1.-pow(q.y/.46,2.))))*step(abs(q.y),.46)*z);o=mix(o,vec3(1.),step(length(q-vec2(-.18,.2)),.10)*z);float lid=abs(p.y);if(lid>k)o=vec3(.02,.012,.035);gl_FragColor=vec4(o,1.);', { a: c, look: V() }, { add: false, side: THREE.FrontSide, depthWrite: true })); m.material.transparent = false; m.material.fragmentShader = m.material.fragmentShader.replaceAll('look*.45', 'look.xy*.45'); return m; };
const ARM = { L: V(0.77, -0.64, 0), R: V(-0.77, -0.64, 0) };
const SPOTS = [['LeftUpperArm', ARM.L, 0.03, 0.082, 0.040], ['Chest', V(-0.105, 0.165, 0.128), 0, 0, 0.030], ['Head', V(0, 0.196, 0.118), 0, 0, 0.024], ['RightLowerArm', ARM.R, 0.08, 0.066, 0.030], ['Hips', V(0.085, 0.00, 0.125), 0, 0, 0.034], ['RightUpperArm', ARM.R, 0.10, 0.080, 0.034], ['Chest', V(0.125, 0.19, 0.112), 0, 0, 0.024], ['LeftLowerArm', ARM.L, 0.12, 0.062, 0.028], ['LeftLowerLeg', V(0.01, -0.10, 0.078), 0, 0, 0.032], ['RightLowerLeg', V(-0.01, -0.12, 0.075), 0, 0, 0.028]];

// An arm out of the back: two long bones and a hand of blades, in one frame, so it can reach for a point
const A1 = 0.50, A2 = 0.58;
function makeArm(glow) {
  const up = lined(join([[horn([[0, 0, 0], [0.03, A1 * 0.4, -0.02], [0, A1, 0]], 0.052, 10, 7, 6), FLESH], [new THREE.IcosahedronGeometry(0.055, 1).translate(0, A1, 0), FLESH], [horn([[0, A1, -0.03], [0, A1 + 0.05, -0.09], [0, A1 + 0.13, -0.13]], 0.026, 6, 5), BONE]])), low = lined(join([[horn([[0, 0, 0], [-0.03, A2 * 0.45, 0.02], [0, A2, 0]], 0.044, 10, 7, 5), FLESH], ...[0.25, 0.5, 0.72].map(u => [horn([[0, A2 * u, -0.03], [0, A2 * u + 0.03, -0.07], [0, A2 * u + 0.08, -0.10]], 0.014, 5, 5), BONE])]));
  const hand = lined(join([[new THREE.IcosahedronGeometry(0.052, 1).scale(1.1, 1, 0.7), FLESH], ...[-1.5, -0.5, 0.5, 1.5].map(i => [horn([[i * 0.024, 0.02, 0], [i * 0.050, 0.13, 0.035], [i * 0.046, 0.25, -0.01], [i * 0.034, 0.34 - 0.03 * Math.abs(i), -0.09]], 0.019, 12, 6, 1.6), BONE]), [horn([[0.05, 0, 0], [0.11, 0.05, -0.02], [0.10, 0.15, -0.07]], 0.017, 8, 6, 1.6), BONE]]));
  const g = new THREE.Group(), vein = new THREE.Mesh(horn([[0.045, 0.05, 0.03], [0.07, A1 * 0.45, 0.02], [0.04, A1 * 0.9, 0.035]], 0.009, 10, 4, 6), new THREE.MeshBasicMaterial({ color: glow, fog: false })); up.add(vein); g.add(up, low, hand); g.traverse(o => { o.frustumCulled = false; });
  const at = V(), goal = V(), way = V(), dir = V(), pole = V(), elbow = V(), wrist = V(), q = new THREE.Quaternion(), f = V(); let first = true;
  return { g, vein, reach(to, out, point, dt, k) { goal.copy(to); if (first) { at.copy(goal); first = false; } at.lerp(goal, 1 - Math.exp(-dt * k)); const d = clamp(at.length(), 0.12, (A1 + A2) * 0.99); dir.copy(at).normalize(); const c = clamp((A1 * A1 + d * d - A2 * A2) / (2 * A1 * d), -1, 1); pole.copy(out).addScaledVector(dir, -out.dot(dir)).normalize(); elbow.copy(dir).multiplyScalar(c * A1).addScaledVector(pole, Math.sqrt(1 - c * c) * A1); wrist.copy(dir).multiplyScalar(d); up.quaternion.setFromUnitVectors(Y, f.copy(elbow).normalize()); low.position.copy(elbow); low.quaternion.setFromUnitVectors(Y, f.copy(wrist).sub(elbow).normalize()); hand.position.copy(wrist); way.copy(point).normalize(); hand.quaternion.slerp(q.setFromUnitVectors(Y, way), 1 - Math.exp(-dt * k)); } };
}

const LOOSE = /^(Idle|Walk|Strafe|Run|Fly)/, turn = new THREE.Quaternion(), wq = new THREE.Quaternion(), ax = V(), pq = new THREE.Quaternion();
export class DemonBody {
  constructor(n, scene) {
    this.n = n; this.t = R() * 9; this.scene = scene; this.flesh = new Flesh(n); this.gear = new Traits(n.aura.bones, n.object); this.now = { flesh: 0, maw: 0, arms: 0, eyes: 0, gear: 0 }; this.want = { ...this.now }; this.tame = 0; this.tameK = 0; this.parts = []; this.eyes = []; this.back = []; this.talk = 0; this.talkT = 0; this.bent = 0; this.crick = 0; this.crickT = 1; this.beat = 0; this.chew = 0; this.stage = 0; this.on = false;
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40).rotateX(-Math.PI / 2).translate(0, 0.045, 0), shade('vec2 q=u*2.-1.;float r=length(q),g=atan(q.y,q.x);float n=fb(vec2(g/6.2832*12.+12.,r*3.-t*.7),12.);float arm=smoothstep(.0,.25,.62+.42*n-r);float A=arm*k;vec3 c=mix(vec3(.01,.005,.02),a,smoothstep(.20,.02,abs(.62+.42*n-r-.03))*.8);gl_FragColor=vec4(c,A*.92);', { a: '#ffffff' }, { add: false })); this.pool.renderOrder = 2; this.pool.visible = false; scene.add(this.pool);
  }
  hang(bone, v, o) { const B = this.n.aura.bones[bone], h = new THREE.Group(); h.quaternion.copy(B.bind).invert(); h.position.copy(v).applyQuaternion(h.quaternion); h.add(o); B.bone.add(h); this.parts.push(h); return h; }
  strip() { for (const h of this.parts) { h.removeFromParent(); h.traverse(o => { if (o.geometry !== eyeGeo) o.geometry?.dispose(); o.material?.dispose?.(); }); } this.parts = []; this.eyes = []; this.back = []; this.gear.set(null); }
  dress({ stage, souls, own }) {
    this.stage = stage; const C = souls.length ? souls : [own], c = i => C[i % C.length], key = [stage, own, ...C].join(); this.glow = [c(0), c(1)]; this.own = own; const u = this.flesh.mat().userData.u; u.a.value.set(c(0)); u.b.value.set(c(1)); this.pool.material.uniforms.a.value.set(c(0)); if (this.key === key && this.parts.length) return; this.key = key; this.strip();
    this.maw = makeMaw(0.150 + 0.008 * stage, c(0)); this.maw.g.rotation.set(0.10, 0, -0.20); this.mawAt = this.hang('Chest', V(0.004, 0.146, 0.212), this.maw.g); this.face = makeFace(c(0)); this.face.scale.set(1.2, 1.2, 1.36); this.faceAt = this.hang('Head', V(0, 0.122, 0.006), this.face);
    for (let i = 0, N = Math.min(SPOTS.length, 1 + stage * 2); i < N; i++) { const [bone, v, far, out, z] = SPOTS[i], m = makeEye(c(i)), at = far || out ? v.clone().multiplyScalar(far).add(V(0, out * 0.35, out)) : v; m.scale.setScalar(z); this.hang(bone, at, m); this.eyes.push({ m, z, t: R() * 3, open: 0, look: V(), to: V() }); }
    for (let i = 0, N = stage >= 4 ? 4 : stage >= 2 ? 2 : 0; i < N; i++) { const s = i % 2 ? -1 : 1, low = i > 1, A = makeArm(c(i)); this.hang('Chest', V(s * 0.075, low ? 0.02 : 0.15, -0.125), A.g); this.back.push({ ...A, s, low, hit: 9, o: R() * 6 }); }
    this.gear.set({ claws: 1.35 + 0.08 * stage, horns: { kind: stage > 3 ? 'ram' : 'spike', pairs: stage > 2 ? 2 : 1, size: 0.75 + 0.12 * stage, c: [BONE, c(1)] }, spikes: { n: Math.min(3, stage), size: 0.10 + 0.02 * stage, c: BONE }, ...(stage > 2 ? { strands: [{ bone: 'Hips', at: [0, 0.02, -0.11], count: stage > 4 ? 3 : 1, fan: stage > 4 ? 0.9 : 0, len: 0.95, rad: 0.055, kind: 'thorn', lift: -0.1, curl: 0.9, wave: 0.6, speed: 3.2, c: [FLESH, BONE] }] } : {}) }, [c(0), c(1)]);
  }
  say(s) { this.talkT = Math.max(this.talkT, s); }
  swing(side = 0) { for (const a of this.back) if (!side || a.s === side || a.low) a.hit = a.low ? -0.08 : 0; }
  bite() { this.chew = 1; }
  jump() { Object.assign(this.now, this.want); this.tameK = this.tame; }
  get gone() { return Object.values(this.now).every(v => v < 0.01) && Object.values(this.want).every(v => !v); }
  step(dt) {
    const N = this.now, W = this.want, n = this.n; this.t += dt; const t = this.t; for (const k in N) { const d = W[k] - N[k]; N[k] += Math.sign(d) * Math.min(Math.abs(d), dt * (k === 'flesh' ? 0.75 : k === 'maw' ? 5 : 3.4) * (W[k] ? 1 : 1.6)); } this.tameK += (this.tame - this.tameK) * (1 - Math.exp(-dt * 5)); this.on = !this.gone; const seen = this.on && n.model.visible;
    this.pool.visible = seen && N.flesh > 0.3 && Math.abs(n.object.position.y) < 0.4; if (!this.on) { if (this.was) this.flesh.creep(0, 0, 0, dt); this.was = false; for (const h of this.parts) h.visible = false; this.gear.update(dt, false); return; } this.was = true;
    const b = t * 1.35 % 1; this.beat = Math.exp(-b * 7) + 0.6 * Math.exp(-Math.max(0, b - 0.22) * 8) * (b > 0.22); this.flesh.creep(N.flesh, this.tameK, this.beat, dt);
    { const u = this.flesh.mat().userData.u; if (this.tameK > 0.5 !== this.hued) { this.hued = this.tameK > 0.5; u.a.value.set(this.hued ? this.own : this.glow[0]); u.b.value.set(this.hued ? '#ffffff' : this.glow[1]); } }
    this.pool.position.copy(n.object.position).setY(0); this.pool.material.uniforms.t.value = t; this.pool.material.uniforms.k.value = smooth(N.flesh * 1.5 - 0.5);
    this.talkT = Math.max(0, this.talkT - dt); const chat = this.talkT > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3 + 1)) : 0; this.talk += (chat - this.talk) * (1 - Math.exp(-dt * 28)); this.chew = Math.max(0, this.chew - dt * 2.6);
    const wide = clamp(N.maw * (0.30 + 0.05 * Math.sin(t * 2.1) + 0.55 * this.talk + this.gape) , 0, 1.15), snap = this.chew > 0 ? this.chew > 0.62 ? 1.2 : 0.02 + (0.62 - this.chew) * 0.4 : wide; this.maw.set(snap * smooth(N.maw * 2), t, dt); this.mawAt.visible = N.maw > 0.02; this.mawAt.scale.setScalar(0.4 + 0.6 * smooth(N.maw));
    const F = this.face.material.uniforms; this.faceAt.visible = N.flesh > 0.9 && this.tameK < 0.6; F.k.value = smooth((N.flesh - 0.9) * 12) * (1 - this.tameK); F.open.value = 0.12 + 0.7 * Math.max(this.talk, this.gape * 0.9, this.chew); F.t.value = t; F.blink.value = t % 3.7 < 0.09 ? 0 : 1; F.a.value.set(this.glow[0]);
    for (const [i, E] of this.eyes.entries()) { if ((E.t -= dt) < 0) { E.t = 0.25 + R() * 1.6; E.to.set(R() * 1.6 - 0.8, R() * 1.4 - 0.7, 0); if (R() < 0.3) E.shut = 0.1; } E.shut = Math.max(0, (E.shut || 0) - dt); const go = clamp(N.eyes * (this.eyes.length + 1) - i, 0, 1); E.open += ((E.shut ? 0 : go) - E.open) * (1 - Math.exp(-dt * 26)); E.look.lerp(E.to, 1 - Math.exp(-dt * 22)); const u = E.m.material.uniforms; u.k.value = E.open * 0.82; u.look.value.copy(E.look); E.m.parent.visible = go > 0.02; E.m.scale.setScalar(E.z * (0.5 + 0.5 * smooth(go))); }
    const run = n.current === 'Run' || n.current === 'Fly', to = this._to ||= V(), out = this._out ||= V(), pt = this._pt ||= V(); this.back.forEach((A, i) => { A.hit += dt; const s = A.s, k = smooth(N.arms), h = A.hit, o = A.o; A.g.parent.visible = k > 0.02; A.g.scale.setScalar(Math.max(0.01, k)); let speed = 7;
      if (h < 0) { to.set(s * 0.60, 0.75, -0.25); pt.set(-s * 0.1, 0.9, 0.4); speed = 26; } else if (h < 0.10) { to.set(s * 0.55, 0.82, -0.05); pt.set(0, 1, 0.1); speed = 30; } else if (h < 0.24) { to.set(-s * 0.16, -0.08, 1.02); pt.set(-s * 0.3, -0.6, 0.8); speed = 34; } else if (h < 0.42) { to.set(-s * 0.34, -0.42, 0.72); pt.set(-s * 0.4, -0.9, 0.3); speed = 16; }
      else if (this.grab > 0) { to.set(s * 0.30, 0.05, 0.92); pt.set(-s * 0.7, -0.1, 0.5); speed = 20; } else if (run) { to.set(s * 0.72, 0.34 + 0.1 * Math.sin(t * 11 + o), -0.40); pt.set(s * 0.6, 0.1, -0.8); } else if (A.low) { to.set(s * (0.74 + 0.05 * Math.sin(t * 1.7 + o)), -0.20 + 0.06 * Math.sin(t * 2.3 + o), 0.34); pt.set(s * 0.1, -0.5, 0.8); } else { to.set(s * (0.70 + 0.06 * Math.sin(t * 1.3 + o)), 0.52 + 0.07 * Math.sin(t * 2.1 + o * 2), 0.26 + 0.06 * Math.sin(t * 1.1 + o)); pt.set(-s * 0.15, -0.35 + 0.3 * Math.sin(t * 3 + o), 0.9); }
      if (k < 0.98 && W.arms) { to.set(s * 0.95, 0.62, -0.10); pt.set(s, 0.5, 0.1); speed = 30; } out.set(s * 0.9, A.low ? 0.4 : 1, -0.5); A.reach(to, out, pt, dt, speed); }); this.grab = Math.max(0, (this.grab || 0) - dt);
    this.gear.update(dt * 1.4, N.gear > 0.5); this.gear.ctx.flow = run ? 0.7 : 0; this.stoop(dt);
  }
  gape = 0;
  // standing and walking, the ninja's own moves are bent over, with the head up and now and then cricking to one side
  stoop(dt) {
    const n = this.n, go = LOOSE.test(n.current) && !n.transforming ? this.now.flesh * (this.now.flesh > 0.6) * (1 - 0.62 * this.tameK) : 0; this.bent += (go - this.bent) * (1 - Math.exp(-dt * 9)); if (this.bent < 0.01) return; if ((this.crickT -= dt) < 0) { this.crickT = 0.7 + R() * 2.2; this.crickTo = R() < 0.35 ? 0 : (R() < 0.5 ? -1 : 1) * (0.35 + 0.45 * R()); } this.crick += ((this.crickTo || 0) * (1 - this.tameK) - this.crick) * (1 - Math.exp(-dt * 34)); const B = this.bent, sway = 0.05 * Math.sin(this.t * 1.9);
    n.object.updateWorldMatrix(true, true); ax.set(1, 0, 0).applyQuaternion(n.object.quaternion); const bend = (name, x, z = 0) => { const b = n.aura.bones[name]?.bone || n.model.getObjectByName(name); if (!b) return; b.parent.getWorldQuaternion(pq); turn.setFromAxisAngle(ax, x); if (z) turn.multiply(wq.setFromAxisAngle(out3.set(0, 0, 1).applyQuaternion(n.object.quaternion), z)); b.quaternion.premultiply(pq.clone().invert().multiply(turn).multiply(pq)); b.updateWorldMatrix(false, true); };
    bend('Spine', 0.24 * B + sway * B); bend('Chest', 0.24 * B); bend('Neck', -0.16 * B); bend('Head', -0.30 * B, this.crick * B); bend('LeftUpperArm', 0.10 * B, 0.22 * B); bend('RightUpperArm', 0.10 * B, -0.22 * B);
  }
  off() { this.want = { flesh: 0, maw: 0, arms: 0, eyes: 0, gear: 0 }; this.jump(); this.tame = this.tameK = 0; this.gape = this.chew = this.talk = this.talkT = 0; this.flesh.creep(0, 0, 0, 0); this.gear.k = 0; this.step(0); }
  drop() { this.off(); this.strip(); this.flesh.bare(); }
}
const out3 = V();
