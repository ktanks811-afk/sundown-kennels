// The skeleton inside every fighter, seen only in an x-ray hit (xray.js). No model file: every bone is built here, once, around the joints of the rig that all ninjas share.
//   const bones = new Bones(ninja);       bones.show(true);  bones.show(false)          the parts hang on the ninja's own joints, so they move along
//   const hit = bones.pick(a, b, last, lying)  the group of bones closest to the line from a to b (the weapon), in world coordinates: { key, label, at }
//   bones.crack(hit.key, at, dir, clean)  gets them ready to break at that point; clean: a blade, a flat cut. Otherwise the break is jagged
//   bones.bend(key, k)                    0 is whole, 1 is broken through. The caller decides how fast
//   bones.mend()
import * as THREE from 'three';
import { SWING } from './cloth.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, lerp = THREE.MathUtils.lerp, UP = V(0, 1, 0), M4 = () => new THREE.Matrix4();
const BONE = '#fff3d6', SHADE = '#dcc9a6', HOLE = '#1b0f3a', TOOTH = '#ffffff', MARROW = '#c21b34';

// ---------- the looks: bones drawn in three flat steps, and the body as a sheet of blue light around them
export const heat = { hit: { value: V() }, heat: { value: 0 }, reach: { value: 0.34 }, scan: { value: -9 }, k: { value: 1 } };
const HEAT = 'uniform vec3 hit;uniform float heat,reach,scan,k;varying vec3 vN,vP,vE;float near(){float d=distance(vP,hit)/reach;return heat*smoothstep(1.,.12,d);}float line(){return smoothstep(.10,.0,abs(vP.y-scan));}';
const out = 'vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vE=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;';
const boneMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: heat, vertexShader: `varying vec3 vN,vP,vE,vC;attribute vec3 color;void main(){vec3 p=position,n=normal;vC=color;
  #ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz;n=mat3(instanceMatrix)*n;
  #endif
  vN=normalize(mat3(modelMatrix)*n);${out}}`,
fragmentShader: `${HEAT}varying vec3 vC;void main(){vec3 n=normalize(vN),e=normalize(vE);float s=dot(n,normalize(vec3(.35,.8,.45)))*.5+.5,l=s>.62?1.:s>.36?.74:.5,rim=pow(1.-abs(dot(n,e)),3.);vec3 c=vC*mix(vec3(.42,.62,1.),vec3(1.),l);
  if(!gl_FrontFacing)c=vec3(${new THREE.Color(MARROW).toArray().map(x => x.toFixed(3))})*1.1;else c+=vec3(.15,.75,1.)*rim*.7;float h=near();c=mix(c,vec3(1.,.13,.10)+vec3(.0,.55,.35)*smoothstep(.6,1.,h),h*.72);c+=vec3(.5,.95,1.)*line();gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
const inkMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: heat, vertexShader: `varying vec3 vN,vP,vE;void main(){vec3 p=position+normal*.0034;vN=normal;${out}}`, fragmentShader: 'void main(){gl_FragColor=vec4(.012,.02,.09,1.);\n#include <colorspace_fragment>\n}' });
const shellMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: heat,
  vertexShader: `varying vec3 vN,vP,vE;
  #include <common>
  #include <skinning_pars_vertex>
  void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec3 p=transformed;vN=normalize(mat3(modelMatrix)*objectNormal);${out}}`,
  fragmentShader: `${HEAT}void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vE))),1.9),h=near();vec3 c=mix(vec3(.02,.10,.42),vec3(.22,.85,1.),f);c=mix(c,vec3(1.,.12,.16),h*.65);float l=line();gl_FragColor=vec4(c+vec3(.6,1.,1.)*l,clamp(.10+.62*f+.18*h+.7*l,0.,1.)*k);
  #include <colorspace_fragment>
  }` });
// loose cloth has to swing here just as it does on the ninja
const looseShell = u => { const m = shellMat.clone(); m.uniforms = { ...heat, ...u }; m.vertexShader = SWING + shellMat.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  transformed=swing(transformed);'); return m; };

// ---------- building. A part is a flat list of triangles, so that it can be cut anywhere
const hue = {}, rgb = c => hue[c] ||= new THREE.Color(c);
class Part {
  constructor() { this.p = []; this.n = []; this.c = []; }
  geo(g, color, m = null) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const k = rgb(color); this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) this.c.push(k.r, k.g, k.b); g.dispose(); return this; }
  ball(at, s, color = BONE, turn = null, fine = 10) { const q = new THREE.Quaternion(); if (turn) q.setFromEuler(new THREE.Euler(...turn)); return this.geo(new THREE.SphereGeometry(1, fine, Math.ceil(fine * 0.7)), color, M4().compose(at, q, s.isVector3 ? s : V(s, s, s))); }
  // a long bone from a to b: thin in the middle, with a knob at each end. knob: the size of both ends
  long(a, b, r, knob = [r * 1.75, r * 1.7], { bow = null, two = true } = {}) {
    const L = a.distanceTo(b), n = 15, prof = []; for (let i = 0; i <= n; i++) { const u = i / n, e0 = Math.exp(-u * 11), e1 = Math.exp(-(1 - u) * 11), cap = Math.sqrt(Math.min(1, Math.min(u, 1 - u) * 26)); prof.push(new THREE.Vector2(Math.max(1e-4, cap * (r + (knob[0] - r) * e0 + (knob[1] - r) * e1)), u * L)); }
    const d = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d), g = new THREE.LatheGeometry(prof, 8); g.applyMatrix4(M4().compose(a, q, V(1, 1, 1)));
    if (bow) { const P = g.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const u = THREE.MathUtils.clamp(v.clone().sub(a).dot(d) / L, 0, 1); v.addScaledVector(bow, Math.sin(u * Math.PI)); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    this.geo(g, BONE); if (two) { const s = V(0, 0, 1).cross(d).normalize(); for (const k of [-1, 1]) this.ball(b.clone().addScaledVector(s, k * knob[1] * 0.55), knob[1] * 0.78, BONE, null, 7); } return this;
  }
  tube(pts, r, color = BONE, n = 16, sides = 5) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, sides), color).ball(pts[0], r, color, null, 6).ball(pts.at(-1), r, color, null, 6); }
  mesh() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), 3)); return g; }
  // the part of it on one side of f(v) = 0; triangles across the line are cut
  side(f, s) {
    const o = new Part(), g = [[], [], []], at = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    for (let i = 0; i < this.p.length / 3; i += 3) {
      const T = [0, 1, 2].map(j => { const p = at(this.p, i + j); return { p, n: at(this.n, i + j), c: at(this.c, i + j), f: f(p) * s }; }), poly = [];
      for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3]; if (a.f >= 0) poly.push(a); if (a.f >= 0 !== b.f >= 0) { const t = a.f / (a.f - b.f); poly.push({ p: mix(a.p, b.p, t), n: mix(a.n, b.n, t), c: mix(a.c, b.c, t) }); } }
      for (let j = 1; j + 1 < poly.length; j++) for (const v of [poly[0], poly[j], poly[j + 1]]) { o.p.push(...v.p); o.n.push(...v.n); o.c.push(...v.c); }
    } return o;
  }
}
const joined = L => { const o = new Part(); for (const q of L) for (const k of ['p', 'n', 'c']) for (const x of q[k]) o[k].push(x); return o; };

// Everything measured in the pose the rig was made in: arms out and down, facing +Z, two metres tall
// { bone, key, part, ends }   ends: from where to where it runs, for the direction of the break
function build() {
  const L = [], add = (bone, key, part, a, b) => L.push({ bone, key, part, a, b }), P = () => new Part();
  // skull, with the jaw by itself
  { const S = P().ball(V(0, 1.742, -0.008), V(0.092, 0.098, 0.112), BONE, null, 22).ball(V(0, 1.690, 0.040), V(0.072, 0.066, 0.072), BONE, null, 16).ball(V(0, 1.640, 0.058), V(0.046, 0.034, 0.050), BONE, null, 12);
    for (const s of [-1, 1]) { S.ball(V(s * 0.056, 1.668, 0.066), V(0.024, 0.017, 0.030), BONE, [0, s * 0.5, s * 0.35]); S.ball(V(s * 0.036, 1.702, 0.092), V(0.025, 0.024, 0.026), HOLE, [0.1, s * 0.25, s * -0.25], 14); S.tube([V(s * 0.008, 1.722, 0.118), V(s * 0.036, 1.734, 0.114), V(s * 0.068, 1.716, 0.086)], 0.0085); S.ball(V(s * 0.082, 1.672, 0.0), V(0.012, 0.018, 0.028)); S.ball(V(s * 0.0075, 1.662, 0.1115), V(0.0075, 0.014, 0.010), HOLE, [0, 0, s * 0.25], 8); }
    for (let i = 0; i < 8; i++) { const w = (i - 3.5) * 0.30; S.ball(V(Math.sin(w) * 0.040, 1.612, 0.052 + Math.cos(w) * 0.052), V(0.0072, 0.013, 0.006), TOOTH, [0, w, 0], 7); } add('Head', 'skull', S, V(0, 1.6, 0), V(0, 1.84, 0));
    const J = P().tube([V(-0.076, 1.668, 0.004), V(-0.070, 1.612, 0.018), V(-0.048, 1.576, 0.066), V(0, 1.566, 0.102), V(0.048, 1.576, 0.066), V(0.070, 1.612, 0.018), V(0.076, 1.668, 0.004)], 0.0135, BONE, 30, 8).ball(V(0, 1.566, 0.100), V(0.024, 0.015, 0.012)); for (let i = 0; i < 8; i++) { const w = (i - 3.5) * 0.29; J.ball(V(Math.sin(w) * 0.038, 1.589, 0.049 + Math.cos(w) * 0.050), V(0.0068, 0.011, 0.0055), TOOTH, [0, w, 0], 7); } add('Head', 'jaw', J, V(-0.07, 1.62, 0.02), V(0.07, 1.62, 0.02)); }
  // the column
  for (let y = 1.0, i = 0; y < 1.575; y += 0.0345, i++) { const z = -0.052 + 0.022 * Math.sin((y - 1) * 9) - 0.012 * (y > 1.4), k = y > 1.47 ? 0.72 : 1, q = P().geo(new THREE.CylinderGeometry(0.0235 * k, 0.0245 * k, 0.0235, 12, 1), i % 2 ? BONE : SHADE, M4().makeTranslation(0, y, z)).ball(V(0, y - 0.008, z - 0.034 * k), V(0.007, 0.010, 0.022 * k), BONE, [-0.5, 0, 0], 8); for (const s of [-1, 1]) q.ball(V(s * 0.028 * k, y, z - 0.012), V(0.016 * k, 0.006, 0.007), BONE, null, 8); add(y < 1.06 ? 'Hips' : y < 1.2 ? 'Spine' : y < 1.49 ? 'Chest' : 'Neck', 'spine', q, V(0, y - 0.017, z), V(0, y + 0.017, z)); }
  // ribs, breastbone, shoulder blades and collar bones
  const W = [0.072, 0.098, 0.116, 0.128, 0.136, 0.140, 0.141, 0.138, 0.128, 0.110]; for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const y = 1.462 - i * 0.0315, w = W[i], drop = 0.030 + i * 0.0065, pts = [V(s * 0.018, y, -0.058), V(s * w * 0.52, y + 0.004, -0.098), V(s * w * 0.93, y - drop * 0.35, -0.062), V(s * w, y - drop * 0.8, 0.0)]; if (i < 8) pts.push(V(s * w * 0.80, y - drop * 1.15, 0.062), V(s * w * 0.42, y - drop * 1.1, 0.092), V(s * 0.016, y - drop * 0.75 + i * 0.004, 0.096)); else pts.push(V(s * w * 0.90, y - drop * 1.05, 0.040)); add('Chest', s > 0 ? 'ribsL' : 'ribsR', P().tube(pts, 0.0086, BONE, 20, 6), pts[1], pts.at(-1)); }
  add('Chest', 'sternum', P().ball(V(0, 1.425, 0.092), V(0.024, 0.026, 0.010)).ball(V(0, 1.350, 0.098), V(0.016, 0.066, 0.009), BONE, [-0.08, 0, 0]).ball(V(0, 1.272, 0.096), V(0.007, 0.018, 0.005)), V(0, 1.27, 0.09), V(0, 1.44, 0.09));
  for (const s of [-1, 1]) {
    const N = s > 0 ? 'Left' : 'Right', k = s > 0 ? 'L' : 'R', X = (x, y, z) => V(s * x, y, z);
    add(N + 'Shoulder', 'collar' + k, P().long(X(0.022, 1.468, 0.080), X(0.178, 1.482, 0.004), 0.0085, [0.014, 0.013], { bow: V(0, 0.008, 0.014), two: false }), X(0.022, 1.468, 0.08), X(0.178, 1.482, 0.004)); add('Chest', 'blade' + k, P().ball(X(0.105, 1.392, -0.112), V(0.044, 0.066, 0.008), BONE, [0.10, s * -0.35, s * -0.25]).tube([X(0.066, 1.412, -0.118), X(0.12, 1.440, -0.108), X(0.176, 1.462, -0.045)], 0.008), X(0.1, 1.33, -0.11), X(0.1, 1.45, -0.11));
    // arm
    add(N + 'UpperArm', 'upperarm' + k, P().ball(X(0.203, 1.440, -0.004), 0.030).long(X(0.212, 1.434, -0.005), X(0.408, 1.269, -0.005), 0.0155, [0.027, 0.023]), X(0.205, 1.44, -0.005), X(0.41, 1.267, -0.005));
    { const o = V(s * 0.62, 0.78, 0).multiplyScalar(0.0135); add(N + 'LowerArm', 'forearm' + k, P().long(X(0.424, 1.256, 0.002).add(o), X(0.602, 1.106, 0.010).add(o), 0.0098, [0.013, 0.018], { bow: o.clone().multiplyScalar(0.7), two: false }), X(0.42, 1.26, 0), X(0.605, 1.104, 0)); add(N + 'LowerArm', 'forearm' + k, P().long(X(0.416, 1.263, -0.014).sub(o), X(0.602, 1.106, -0.016).sub(o), 0.0095, [0.020, 0.012], { bow: o.clone().multiplyScalar(-0.5), two: false }), X(0.42, 1.26, 0), X(0.605, 1.104, 0)); }
    const H = P(), F1 = P(), F2 = P(); for (let i = 0; i < 5; i++) H.ball(X(0.622 + 0.008 * (i % 2), 1.090 - 0.007 * (i % 2), -0.024 + i * 0.011), 0.0095, i % 2 ? SHADE : BONE, null, 7); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.0195 - 0.005; H.long(X(0.632, 1.082, z * 0.75 - 0.001), X(0.681, 1.041, z), 0.0055, [0.0078, 0.009], { two: false }); F1.long(X(0.685, 1.037, z), X(0.711, 1.009, z), 0.0052, [0.008, 0.0075], { two: false }); F2.long(X(0.714, 1.005, z), X(0.732, 0.984, z), 0.0048, [0.0072, 0.0066], { two: false }).ball(X(0.741, 0.973, z), V(0.005, 0.009, 0.005), BONE, null, 7); } add(N + 'Hand', 'hand' + k, H, X(0.61, 1.1, 0), X(0.68, 1.04, 0)); add(N + 'Fingers1', 'hand' + k, F1, X(0.68, 1.04, 0), X(0.71, 1.01, 0)); add(N + 'Fingers2', 'hand' + k, F2, X(0.71, 1.01, 0), X(0.74, 0.97, 0)); add(N + 'Thumb', 'hand' + k, P().long(X(0.637, 1.064, 0.040), X(0.664, 1.036, 0.054), 0.006, [0.009, 0.008], { two: false }).long(X(0.667, 1.033, 0.056), X(0.684, 1.012, 0.062), 0.0052, [0.0078, 0.0065], { two: false }), X(0.64, 1.06, 0.04), X(0.68, 1.01, 0.06));
    // hip and leg
    add('Hips', 'pelvis', P().ball(X(0.066, 1.006, -0.030), V(0.064, 0.060, 0.017), BONE, [0.12, s * -0.75, s * -0.35], 14).tube([X(0.030, 1.050, -0.075), X(0.085, 1.066, -0.050), X(0.122, 1.038, 0.006), X(0.116, 1.000, 0.034)], 0.0115).tube([X(0.114, 1.000, 0.032), X(0.096, 0.945, 0.020), X(0.060, 0.905, 0.030), X(0.012, 0.915, 0.056)], 0.0125).tube([X(0.098, 0.945, -0.010), X(0.078, 0.880, -0.030), X(0.050, 0.872, -0.004), X(0.014, 0.905, 0.050)], 0.0115), X(0.03, 0.9, 0), X(0.11, 1.05, 0));
    add(N + 'UpperLeg', 'thigh' + k, P().ball(X(0.094, 0.932, -0.006), 0.027).long(X(0.096, 0.930, -0.006), X(0.136, 0.900, -0.010), 0.0165, [0.018, 0.024], { two: false }).long(X(0.136, 0.908, -0.010), X(0.142, 0.522, 0.002), 0.0200, [0.026, 0.030], { bow: V(s * 0.006, 0, 0.014) }), X(0.13, 0.91, -0.008), X(0.142, 0.52, 0));
    add(N + 'LowerLeg', 'shin' + k, P().ball(X(0.142, 0.512, 0.046), V(0.021, 0.024, 0.012)).long(X(0.140, 0.486, 0.008), X(0.152, 0.098, -0.014), 0.0165, [0.033, 0.021], { bow: V(0, 0, 0.007), two: false }), X(0.142, 0.49, 0), X(0.153, 0.095, -0.016)); add(N + 'LowerLeg', 'shin' + k, P().long(X(0.172, 0.462, -0.018), X(0.179, 0.092, -0.022), 0.0082, [0.0135, 0.0135], { two: false }), X(0.142, 0.49, 0), X(0.153, 0.095, -0.016));
    const F = P().ball(X(0.153, 0.036, -0.058), V(0.021, 0.026, 0.034)).ball(X(0.156, 0.068, -0.018), V(0.023, 0.018, 0.028)).ball(X(0.158, 0.052, 0.018), V(0.026, 0.015, 0.022)), T = P(); for (let i = 0; i < 5; i++) { const x = 0.132 + i * 0.0145, l = 0.012 - Math.abs(i - 1.5) * 0.007; F.long(X(0.146 + i * 0.006, 0.048 - i * 0.003, 0.034), X(x, 0.024, 0.098 + l), 0.0062, [0.008, 0.0095], { two: false }); T.long(X(x, 0.021, 0.104 + l), X(x, 0.015, 0.150 + l * 2), i ? 0.0056 : 0.0082, [0.0075, 0.0075], { two: false }); } add(N + 'Foot', 'foot' + k, F, X(0.155, 0.08, -0.02), X(0.165, 0.03, 0.095)); add(N + 'Toes', 'foot' + k, T, X(0.165, 0.03, 0.1), X(0.165, 0.02, 0.17));
  }
  return L;
}
let parts = null; const PARTS = () => parts ||= build(), whole = {};
// What can break, what it is called, and where its middle is. few: how many of its pieces break at once
const GROUPS = { skull: ['Skull cracked!', V(0, 1.72, 0)], jaw: ['Jaw broken!', V(0, 1.6, 0.06)], spine: ['Spine snapped!', V(0, 1.2, -0.05), 3], ribsL: ['Ribs broken!', V(0.10, 1.33, 0.03), 5], ribsR: ['Ribs broken!', V(-0.10, 1.33, 0.03), 5], sternum: null, pelvis: ['Hip broken!', V(0, 0.97, 0), 1] };
for (const [k, s] of [['L', 1], ['R', -1]]) Object.assign(GROUPS, { ['collar' + k]: ['Collar bone broken!', V(s * 0.10, 1.475, 0.04)], ['upperarm' + k]: ['Arm broken!', V(s * 0.31, 1.35, -0.005)], ['forearm' + k]: ['Arm broken!', V(s * 0.51, 1.18, -0.005)], ['thigh' + k]: ['Leg broken!', V(s * 0.14, 0.71, 0)], ['shin' + k]: ['Shin broken!', V(s * 0.15, 0.30, 0)] });
// how eagerly a place is chosen when several are about as close
const LIKE = { ribsL: 0.17, ribsR: 0.17, skull: 0.12, jaw: 0.13, spine: 0.10, forearmL: -0.10, forearmR: -0.10, collarL: -0.04, collarR: -0.04, pelvis: 0 };

// somebody who lies in the air has the feet towards the weapon: they would always be the closest
const LYING = { ribsL: 0.45, ribsR: 0.45, spine: 0.30, pelvis: 0.25, thighL: 0.15, thighR: 0.15, shinL: -0.5, shinR: -0.5, forearmL: -0.3, forearmR: -0.3 };

export class Bones {
  constructor(ninja) {
    this.n = ninja; this.on = false; let skin; ninja.model.traverse(o => { if (!skin && o.isSkinnedMesh && o.skeleton.bones.some(b => b.name === 'Hips')) skin = o; }); const S = skin.skeleton; this.joints = {}; S.bones.forEach((b, i) => { this.joints[b.name] = { b, inv: S.boneInverses[i].clone().multiply(skin.bindMatrix) }; });
    this.list = PARTS(); this.meshes = {}; this.broken = []; this.swapped = [];
    for (const name of new Set(this.list.map(p => p.bone))) { const J = this.joints[name], g = whole[name] ||= joined(this.list.filter(p => p.bone === name).map(p => p.part)).mesh(); this.meshes[name] = this.hang(g, J); }
  }
  hang(g, J) { const o = new THREE.Group(), m = new THREE.Mesh(g, boneMat), l = new THREE.Mesh(g, inkMat); m.frustumCulled = l.frustumCulled = false; o.add(m, l); o.matrixAutoUpdate = false; o.matrix.copy(J.inv); o.visible = this.on; J.b.add(o); return o; }
  // the clothes, the hair and the body turn to glass; weapons stay as they are
  show(on) {
    if (on === this.on) return; this.on = on; for (const k in this.meshes) this.meshes[k].visible = on;
    // the real ones only leave the camera's layer, because other code keeps using them; a copy of light stands in for each
    if (!on) { for (const [o, mask, copy] of this.swapped) { o.layers.mask = mask; copy?.removeFromParent(); } this.swapped = []; this.mend(); return; }
    const A = this.n.arms, held = new Set([A?.R, A?.L, A?.C, ...Object.values(this.meshes)].filter(Boolean)), found = [], walk = o => { if (held.has(o)) return; if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) found.push(o); o.children.forEach(walk); }; walk(this.n.object);
    for (const o of found) { const m = Array.isArray(o.material) ? o.material[0] : o.material; let copy = null; if (o.isMesh && !o.isInstancedMesh && !m.transparent && m.side !== THREE.BackSide) { if (o.isSkinnedMesh) { copy = new THREE.SkinnedMesh(o.geometry, o.geometry.attributes.drape && this.n.drape ? this.loose ||= looseShell(this.n.drape.u) : shellMat); copy.bind(o.skeleton, o.bindMatrix); } else copy = new THREE.Mesh(o.geometry, shellMat); copy.frustumCulled = false; o.add(copy); } this.swapped.push([o, o.layers.mask, copy]); o.layers.set(31); }
  }
  // a point of the pose the bones were made in, where it is now, and back
  world(key, v, out = V()) { const p = this.list.find(q => q.key === key), J = this.joints[p.bone]; return out.copy(v).applyMatrix4(J.inv).applyMatrix4(J.b.matrixWorld); }
  pick(a, b, last = null, lying = false) {
    this.n.object.updateWorldMatrix(true, true); const seg = new THREE.Line3(a, b), q = V(), c = V(); let best = null, far = 1e9;
    for (const key in GROUPS) { const G = GROUPS[key]; if (!G) continue; this.world(key, G[1], c); seg.closestPointToPoint(c, true, q); const d = q.distanceTo(c) - ((lying ? LYING : LIKE)[key] || 0) + (key === last ? 0.10 : 0); if (d < far) { far = d; best = { key, label: G[0], at: c.clone(), touch: q.clone(), d }; } }
    return best;
  }
  middle(key, out) { return this.world(key, GROUPS[key][1], out); }
  crack(key, at, dir, clean) {
    const G = GROUPS[key], here = this.list.filter(p => p.key === key), J0 = this.joints[here[0].bone], back = M4().multiplyMatrices(J0.b.matrixWorld, J0.inv).invert(), h = at.clone().applyMatrix4(back), d = dir.clone().transformDirection(back);
    // only the pieces nearest to the blow
    const dist = p => new THREE.Line3(p.a, p.b).closestPointToPoint(h, true, V()).distanceTo(h), hurt = here.map(p => [dist(p), p]).sort((x, y) => x[0] - y[0]).slice(0, G[2] || 9).map(x => x[1]), bits = [];
    for (const p of hurt) {
      const axis = p.b.clone().sub(p.a), L = axis.length(); axis.normalize(); const u = THREE.MathUtils.clamp(h.clone().sub(p.a).dot(axis) / L, 0.28, 0.72), c = p.a.clone().addScaledVector(axis, u * L), n = axis.clone(); if (clean) n.addScaledVector(d, 0.45).normalize();
      if (key === 'skull') { n.set(0.35, 0.9, 0.2).normalize(); c.set(0, 1.765, 0); } const s = Math.random() * 9, R = key === 'skull' ? 60 : 210, wild = clean ? 0 : key === 'skull' ? 0.010 : 0.012;
      const f = v => (v[0] - c.x) * n.x + (v[1] - c.y) * n.y + (v[2] - c.z) * n.z + wild * (Math.sin(v[0] * R + s) + Math.sin(v[2] * R * 1.3 + v[1] * R * 0.4 + s * 2));
      const turn = V().crossVectors(axis, d); if (turn.lengthSq() < 1e-3) turn.set(1, 0, 0); turn.normalize(); const J = this.joints[p.bone], rib = key.startsWith('ribs');
      for (const w of [1, -1]) { const g = p.part.side(f, w).mesh(); if (!g.attributes.position.count) continue; const m = this.hang(g, J); bits.push({ m, J, w, pivot: w > 0 ? p.b : p.a, turn, push: d.clone().multiplyScalar(rib ? 0.046 + 0.030 * Math.random() : 0.024).addScaledVector(axis, w * (clean ? 0.022 : 0.016)), angle: (key === 'skull' ? 0.10 : key === 'jaw' ? 0.35 : key === 'spine' ? 0.5 : rib ? 0.50 + 0.45 * Math.random() : 0.40) * w }); }
    }
    // the bone they were part of, without them
    for (const name of new Set(hurt.map(p => p.bone))) { const gone = new Set([...this.broken.flatMap(b => b.hurt), ...hurt]), was = this.meshes[name], g = joined(this.list.filter(p => p.bone === name && !gone.has(p)).map(p => p.part)).mesh(); for (const o of was.children) { if (o.geometry !== whole[name]) o.geometry.dispose(); o.geometry = g; } }
    this.broken.push({ key, hurt, bits }); this.bend(key, 0);
  }
  bend(key, k) { const q = new THREE.Quaternion(), T = M4(), B = this.broken.find(b => b.key === key); if (B) for (const b of B.bits) { q.setFromAxisAngle(b.turn, b.angle * k); T.makeTranslation(b.pivot.x + b.push.x * k, b.pivot.y + b.push.y * k, b.pivot.z + b.push.z * k).multiply(M4().makeRotationFromQuaternion(q)).multiply(M4().makeTranslation(-b.pivot.x, -b.pivot.y, -b.pivot.z)); b.m.matrix.copy(b.J.inv).multiply(T); b.m.matrixWorldNeedsUpdate = true; } }
  mend() { for (const { bits } of this.broken) for (const { m } of bits) { m.removeFromParent(); m.children[0].geometry.dispose(); } if (this.broken.length) for (const name in this.meshes) for (const o of this.meshes[name].children) if (o.geometry !== whole[name]) { o.geometry.dispose(); o.geometry = whole[name]; } this.broken = []; }
  dispose() { this.show(false); this.loose?.dispose(); for (const k in this.meshes) this.meshes[k].removeFromParent(); }
}
// Splinters that fly off a break. They use the same look as the bones.
export function splinters(n) {
  const P = new Part().geo(new THREE.TetrahedronGeometry(1).scale(0.5, 1.7, 0.42), BONE), m = new THREE.InstancedMesh(P.mesh(), boneMat, n); m.frustumCulled = false; return m;
}
