// What a fight does to a body for good or for a while: the half a demon has taken, blood, cracks, a hole where the heart was, a missing arm and the one that grows back, broken horns, and scars.
//   const body = bodyOf(ninja)         one for each ninja, made when it is first needed. It keeps itself up to date from ninja.update()
//   body.want = { turn, blood, crack, hole, wild }   0 to 1 each, where every part is going;  body.jump()  at once;  body.reset()  a whole body again, only the scars stay
//   body.scars('acd')                  which of the SCARS are on it, one letter each
//   body.lose() / body.regrow(race)    the left arm comes off (returns it as a loose piece), and grows back the way that race does it;  body.arm: 'whole', 'gone', 'grown'
//   body.snap(kind)                    'horn', 'wing' or 'tusk' (the horns of the demon half): takes them off, returns the loose pieces;  body.mend(k)  0 to 1 they are growing back
//   husk(ninja)                        the shape of the whole body as it stands, as two loose halves
// All of it is one more skin over the body, drawn by one shader, plus a few pieces on the bones.
import * as THREE from 'three';
import { horn, inked, leaf, lit } from './race-gear.js';
import { raceOf } from './races.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils, R = Math.random, OUT = { L: V(0.77, -0.64, 0).normalize(), R: V(-0.77, -0.64, 0).normalize() }, BONE = '#efe4c8', MEAT = '#8a1026';

// where a scar can be: from one point of the body to another, as it stands with its arms held out. The first ones are on the face, where they are seen
export const SCARS = [[[0.062, 1.770, 0.13], [0.022, 1.670, 0.13]], [[-0.075, 1.680, 0.11], [-0.028, 1.652, 0.13]], [[0.018, 1.735, 0.14], [-0.024, 1.720, 0.14]], [[-0.050, 1.800, 0.12], [-0.036, 1.708, 0.13]], [[0.10, 1.40, 0.12], [-0.09, 1.24, 0.14]], [[0.030, 1.640, 0.13], [0.066, 1.680, 0.11]], [[-0.50, 1.10, 0.05], [-0.40, 1.14, 0.05]], [[-0.10, 1.16, 0.13], [0.07, 1.05, 0.13]], [[-0.010, 1.815, 0.13], [0.040, 1.780, 0.13]], [[0.33, 1.22, 0.05], [0.42, 1.13, 0.05]], [[0.06, 1.33, 0.13], [0.10, 1.10, 0.12]], [[-0.27, 1.28, 0.06], [-0.35, 1.19, 0.06]]];
// how each race grows an arm back: the look of its skin, its colours, and what stands out of it
const KIND = { onikai: 0, kitsora: 1, ryuuka: 2, tengari: 3, volfen: 4, gorum: 5, abyssan: 6, kumora: 7, novan: 8, yureth: 9 };
export const ARMS = {
  onikai: { name: 'Demon claw', c: ['#3a0610', '#ff1f3d'], claw: 1.5, spikes: 4, tip: BONE }, kitsora: { name: 'Foxfire arm', c: ['#b8400c', '#ffd070'], claw: 1.1, spikes: 0, tip: '#fff1d0' }, ryuuka: { name: 'Dragon arm', c: ['#0b5a40', '#7dffb8'], claw: 1.35, spikes: 3, tip: '#ffe37a' }, tengari: { name: 'Crow talon', c: ['#17152a', '#8d80ff'], claw: 1.4, spikes: 0, leaves: 5, tip: '#2a2638' }, volfen: { name: 'Lightning arm', c: ['#1c57b0', '#dff6ff'], claw: 1.2, spikes: 2, tip: '#ffffff' },
  gorum: { name: 'Stone fist', c: ['#5a4a40', '#ff9a2e'], claw: 0, rocks: 5, tip: '#7d6858' }, abyssan: { name: 'Deep sea arm', c: ['#0b3a78', '#5fe6ff'], claw: 0.9, spikes: 0, leaves: 4, tip: '#ff9ad0' }, kumora: { name: 'Spider arm', c: ['#1c1226', '#c04dff'], claw: 1.6, spikes: 5, tip: '#3a2748' }, novan: { name: 'Star arm', c: ['#35206e', '#fff2a8'], claw: 1.0, spikes: 3, tip: '#ffffff' }, yureth: { name: 'Ghost arm', c: ['#0c5a48', '#c8fff0'], claw: 1.2, spikes: 0, tip: '#eafff8' },
};
export const armOf = race => ARMS[race] || ARMS.onikai;

const NOISE = `float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)*17.);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float hn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1.,0.,0.)),f.x),mix(hh(i+vec3(0.,1.,0.)),hh(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(hh(i+vec3(0.,0.,1.)),hh(i+vec3(1.,0.,1.)),f.x),mix(hh(i+vec3(0.,1.,1.)),hh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
uniform float t,turn,blood,crack,hole,wild,armK;uniform int kind;uniform vec3 elbow,eye;
float half_(vec3 P){if(turn<.004)return -1.;float c=turn*1.75-length((P-vec3(-.07,1.47,.03))*vec3(1.,.82,1.))-.20*hn(P*9.)-.08*hn(P*27.);return min(c,.004+.05*step(.97,turn)*step(P.y,1.5)-P.x+(hn(P*vec3(26.,18.,26.))-.5)*.055);}
vec2 armAt(vec3 P){vec3 d=vec3(.7690,-.6392,0.),r=P-elbow;float a=dot(r,d);return vec2(a,length(r-a*d));}
float graft(vec3 P){if(armK<.004||P.x<.12)return -1.;vec2 q=armAt(P);if(q.y>.17)return -1.;return min(q.x+.035+(hn(P*30.)-.5)*.06,armK*.62-q.x);}
`;
// the skin of a new arm. p: along and around it, s: noise. Leaves the colour in c
const SKINS = `vec3 grow(int k,vec3 P,vec3 a,vec3 b,float L,float rim){vec2 q=armAt(P);float f=hn(P*vec3(60.,24.,60.)),w=abs(hn(P*22.+vec3(0.,t*.4,0.))-.5);vec3 c=a*(.45+.75*L);
if(k==0){c=mix(c*(.6+.8*f),b,smoothstep(.05,.0,w)*(.55+.45*sin(t*5.-q.x*22.)));}
else if(k==1){float g=hn(vec3(P.xz*40.,q.x*16.-t*2.4));c=mix(c,b,smoothstep(.42,.72,g+q.x*.5));c+=b*rim*.7;}
else if(k==2||k==7){vec2 s=vec2(atan(P.z,dot(P-elbow,vec3(.64,.77,0.)))*3.2,q.x*(k==2?34.:15.));s.x+=.5*mod(floor(s.y),2.);float d=length(fract(s)-vec2(.5,.2));c*=mix(.55,1.35,smoothstep(.75,.2,d));c=mix(c,b,k==2?smoothstep(.62,.70,d)*.35:smoothstep(.10,.03,fract(q.x*15.))*.8);}
else if(k==3){float s=fract(q.x*17.+.35*sin(atan(P.z,P.y-elbow.y)*7.));c=mix(c,b*.75,smoothstep(.78,.95,s));}
else if(k==4){float z=abs(hn(P*vec3(26.,14.,26.)+floor(t*14.)*3.1)-.5);c=mix(c,b*1.25,smoothstep(.07,.0,z));c+=b*rim*.6;}
else if(k==5){float s=smoothstep(.10,.0,abs(hn(P*15.)-.5));c=mix(a*(.5+.7*L)*(.8+.4*step(.5,f)),b*(1.+.3*sin(t*3.)),s);}
else if(k==6){float s=sin(q.x*46.-t*7.+6.*hn(P*13.));c=mix(c,b,smoothstep(.55,.95,s)*.8);c+=b*rim*.6;}
else if(k==8){float s=step(.93,hh(floor(P*150.)));c=mix(c,b,s*(.5+.5*sin(t*6.+f*40.)));c+=b*rim*.9;}
else{float s=hn(vec3(P.xz*18.,q.x*9.-t*1.3));c=mix(c,b,s*.75);c+=b*rim;}return c;}`;

class Layer {
  constructor(n) { this.n = n; this.mats = []; this.u = { t: { value: 0 }, turn: { value: 0 }, blood: { value: 0 }, crack: { value: 0 }, hole: { value: 0 }, wild: { value: 0 }, armK: { value: 0 }, kind: { value: 0 }, elbow: { value: V() }, eye: { value: V(0.0437, 1.7174, 0) }, a: { value: new THREE.Color('#ff2a2a') }, b: { value: new THREE.Color('#ffe9a0') }, ga: { value: new THREE.Color() }, gb: { value: new THREE.Color() }, bc: { value: new THREE.Color('#a30a1e') }, sA: { value: SCARS.map(s => V(...s[0])) }, sB: { value: SCARS.map(s => V(...s[1])) }, sK: { value: SCARS.map(() => 0) } }; }
  mat(zoned) {
    const m = new THREE.MeshBasicMaterial({ fog: false, side: THREE.FrontSide }); m.customProgramCacheKey = () => 'horror' + +zoned;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u);
      s.vertexShader = (zoned ? 'attribute float zone;' : '') + 'varying float vZ;varying vec3 P,vN,vE;\n' + NOISE + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
P=position;vZ=${zoned ? 'zone' : '8.'};float out_=.0036;if(half_(P)>0.)out_+=.004+.007*hn(P*vec3(40.,14.,40.));float gr=graft(P);if(gr>0.){float z=hn(P*(kind==5?26.:kind==1?60.:34.)+vec3(0.,kind==1||kind==9?-t*1.6:0.,0.));out_+=smoothstep(0.,.04,gr)*(kind==5?.022+.024*step(.45,z):kind==0?.014+.012*z:kind==1||kind==9?.010+.030*z:.012+.006*z);}transformed+=normalize(normal)*out_;`).replace('#include <project_vertex>', '#include <project_vertex>\nvec3 on=normal;\n#ifdef USE_SKINNING\nmat4 sm=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;on=vec4(sm*vec4(on,0.)).xyz;\n#endif\nvN=normalize(normalMatrix*on);vE=normalize(-mvPosition.xyz);');
      s.fragmentShader = `uniform vec3 a,b,ga,gb,bc,sA[${SCARS.length}],sB[${SCARS.length}];uniform float sK[${SCARS.length}];varying float vZ;varying vec3 P,vN,vE;\n` + NOISE + SKINS + s.fragmentShader.replace('#include <opaque_fragment>', `vec3 N=normalize(vN),E=normalize(vE);float L=smoothstep(.28,.36,dot(N,normalize(vec3(-.4,.7,.5)))),wet=smoothstep(.90,.95,dot(N,normalize(vec3(-.35,.75,.62)))),rim=pow(1.-abs(dot(N,E)),2.2);vec4 o=vec4(0.);
bool skin=abs(vZ-8.)<.5;if(skin)for(int i=0;i<${SCARS.length};i++){if(sK[i]<.01)continue;vec3 d=sB[i]-sA[i],r=P-sA[i];float l=length(d);d/=l;float u=dot(r,d)/l;if(u<0.||u>1.||r.z<-.11)continue;vec3 n=normalize(cross(d,vec3(0.,0.,1.)));float e=abs(dot(r,n)+.0035*sin(u*17.+float(i)))/(.0052*sK[i]*sqrt(max(.02,1.-pow(2.*u-1.,2.))));float st=step(abs(fract(u*5.)-.5),.10)*step(e,3.);if(e<1.||st>.5)o=vec4(mix(vec3(.93,.60,.52),vec3(.42,.10,.12),smoothstep(.35,.8,e)*(1.-st)+st*.75)*(.62+.38*L),1.);}
if(blood>.01){float n=hn(P*7.+3.)*.55+hn(P*19.)*.30+hn(vec3(P.x*42.,P.y*9.,P.z*42.))*.25;float near=.16*smoothstep(.42,.60,abs(P.x))+.01*smoothstep(1.52,1.60,P.y)-.35*smoothstep(1.9,.8,length(vec2(abs(P.x)-eye.x,P.y-eye.y)/vec2(.038,.026)))+.08*smoothstep(.2,.0,length(P.xy-vec2(0.,1.28)));float c=n+near*(.35+.4*blood)-(1.02-.36*blood);if(c>0.)o=vec4(mix(bc*.42,bc,smoothstep(0.,.035,c))*(.55+.45*L)+wet*.35,1.);}
float h=half_(P);if(h>0.){float fib=hn(P*vec3(90.,26.,90.));vec3 c=mix(vec3(.008,.004,.014),vec3(.055,.022,.055),fib)*(.6+.9*L);float w=abs(hn(P*20.+4.)-.5);c=mix(c,a,smoothstep(.045,.0,w)*(.55+.45*sin(t*4.-P.y*40.)));c+=a*rim*.35+wet*vec3(.16,.13,.2);c=mix(a*1.25,c,smoothstep(0.,.006,h));
if(P.z>.02&&P.y>eye.y-.05){vec2 e=vec2(P.x+eye.x,P.y-eye.y);e.y-=-.18*e.x;e/=vec2(.030,.0165);float r=length(e);c=mix(c,a*.8,smoothstep(2.6,1.,r)*.75);if(r<1.)c=mix(mix(a,b,smoothstep(.95,.35,r)),vec3(.02,0.,.01),smoothstep(.20,.11,abs(e.x))*step(abs(e.y),.86));}o=vec4(c,1.);}
float g=graft(P);if(g>0.){vec3 c=grow(kind,P,ga,gb,L,rim)+wet*.12;c=mix(mix(gb,vec3(1.),.4),c,smoothstep(0.,.018,g));o=vec4(c,1.);}
if(wild>.01&&P.z>.04){vec2 e=vec2(abs(P.x)-eye.x,P.y-eye.y)/vec2(.030,.017);float r=length(e);if(r<wild)o=vec4(mix(vec3(1.,.05,.08),vec3(1.,.9,.75),smoothstep(.45,.2,r)),1.);}
if(hole>.01&&P.z>0.){float r=length((P.xy-vec2(.030,1.285))*vec2(1.,.9))+(hn(P*50.)-.5)*.022;float H=.062*hole;if(r<H*1.35)o=vec4(mix(vec3(.02,0.,.01),vec3(.55,.02,.07)*(.6+.6*L),smoothstep(.75,1.,r/H)),1.);}
if(crack>.01){float w=min(abs(hn(P*vec3(13.,9.,13.))-.5),abs(hn(P*vec3(29.,21.,29.)+7.)-.5)*1.7),k=.034*crack;if(w<k)o=vec4(mix(vec3(1.),gb,smoothstep(.0,.55,w/k)),1.);else if(w<k*1.9)o=vec4(.02,.012,.03,1.);}
if(o.a<.5)discard;outgoingLight=o.rgb;diffuseColor.a=1.;
#include <opaque_fragment>`); }; return m;
  }
  fit() { const src = this.n.aura.skins()[0]; if (src === this.src && this.mesh?.parent) return; this.src = src; this.drop(); const m = this.mesh = new THREE.SkinnedMesh(src.geometry, this.mat(!!src.geometry.attributes.zone)); m.userData.layer = true; m.bind(src.skeleton, src.bindMatrix); m.frustumCulled = false; m.renderOrder = 1; src.parent.add(m); }
  drop() { this.mesh?.removeFromParent(); this.mesh?.material.dispose(); this.mesh = null; }
}

// ---------- loose pieces: a copy of the body, or a part of it, as it stands at this moment
const plain = src => { const m = new THREE.MeshToonMaterial({ gradientMap: src.material.gradientMap, side: THREE.DoubleSide }); if (src.geometry.attributes.zone) m.vertexColors = true; else m.map = src.material.map; return m; };
// keep(P, i): which points to take, by their place in the resting body
function copy(src, keep) {
  const G = src.geometry, P = G.attributes.position, I = G.index.array, map = new Int32Array(P.count).fill(-1), pos = [], uv = [], col = [], idx = [], v = V(), take = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) take[i] = keep(v.fromBufferAttribute(P, i), i) ? 1 : 0; src.updateWorldMatrix(true, false); src.skeleton.update();
  for (let i = 0; i < I.length; i += 3) { if (!(take[I[i]] && take[I[i + 1]] && take[I[i + 2]])) continue; for (let j = 0; j < 3; j++) { const k = I[i + j]; if (map[k] < 0) { map[k] = pos.length / 3; src.getVertexPosition(k, v).applyMatrix4(src.matrixWorld); pos.push(v.x, v.y, v.z); if (G.attributes.uv) uv.push(G.attributes.uv.getX(k), G.attributes.uv.getY(k)); if (G.attributes.color) col.push(G.attributes.color.getX(k), G.attributes.color.getY(k), G.attributes.color.getZ(k)); } idx.push(map[k]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const settle = (g, at) => { g.computeBoundingBox(); g.boundingBox.getCenter(at); g.translate(-at.x, -at.y, -at.z); return g; };
export const husk = n => { const [suit] = n.aura.skins(); return [1, -1].map(s => { const g = copy(suit, p => p.x * s > -0.022), Q = g.attributes.position, M = g.attributes.normal; for (let i = 0; i < Q.count; i++) Q.setXYZ(i, Q.getX(i) + M.getX(i) * 0.012, Q.getY(i) + M.getY(i) * 0.012, Q.getZ(i) + M.getZ(i) * 0.012); const at = n.object.getWorldPosition(V()); g.translate(-at.x, -at.y, -at.z); const m = plain(suit); m.color.set('#a39a94'); return { s, geo: g, mat: m, at }; }); };

// a copy of a thing on the body that can fall by itself
export const loosen = o => { o.updateWorldMatrix(true, true); const c = new THREE.Group(), at = V(), box = new THREE.Box3(); o.traverse(m => { if (!m.isMesh || m.material.isShaderMaterial) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld); g.computeBoundingBox(); box.union(g.boundingBox); const q = new THREE.Mesh(g, m.material.clone()); q.material.onBeforeCompile = m.material.onBeforeCompile; q.material.customProgramCacheKey = m.material.customProgramCacheKey; q.frustumCulled = false; c.add(q); }); box.getCenter(at); for (const q of c.children) q.geometry.translate(-at.x, -at.y, -at.z); return { o: c, at };
};

const free = o => { o.removeFromParent(); o.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); };
export class HorrorBody {
  constructor(n) {
    this.n = n; this.layer = new Layer(n); this.now = { turn: 0, blood: 0, crack: 0, hole: 0, wild: 0 }; this.want = { ...this.now }; this.rate = { turn: 0.9, blood: 1.4, crack: 1.6, hole: 9, wild: 6 }; this.arm = 'whole'; this.armK = 0; this.t = R() * 9; this.marks = ''; this.tusk = 1; this.broken = []; this.parts = {};
    this.sk = n.aura.skins()[0].skeleton; this.bone = name => this.sk.bones.find(b => b.name === name); this.layer.u.elbow.value.copy(this.rest('LeftLowerArm'));
  }
  rest(name, o = V()) { const i = this.sk.bones.findIndex(b => b.name === name); return o.setFromMatrixPosition(this.sk.boneInverses[i].clone().invert()); }
  // hangs something on a bone, described in the space of the resting body
  hang(name, o) { const i = this.sk.bones.findIndex(b => b.name === name), h = new THREE.Group(); this.sk.boneInverses[i].decompose(h.position, h.quaternion, h.scale); this.sk.bones[i].add(h); h.add(o); return h; }
  claws(side, size, color, glow) {
    const d = OUT[side], g = new THREE.Group(); for (let i = 0; i < 4; i++) { const c = inked(horn([[0, 0, 0], [0.006, 0.050, 0.020], [-0.004, 0.125, 0.010 + (i - 1.5) * 0.016]], 0.015, 8, 6), color, 0.0035); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().setZ((i - 1.5) * 0.22).normalize()); c.position.copy(d).multiplyScalar(0.12).add(V(0, 0, (i - 1.5) * 0.027)); c.scale.setScalar(size); g.add(c); }
    g.position.copy(this.rest(side === 'L' ? 'LeftHand' : 'RightHand')); return g;
  }
  part(id, make) { return this.parts[id] ||= make(); }
  show(id, k) { const p = this.parts[id]; if (!p) return; p.visible = k > 0.01; if (p.visible) p.children[0].children.forEach(c => c.scale.setScalar((c.userData.z ||= c.scale.x) * Math.max(0.001, k))); }
  get tusks() { return this.part('tusks', () => { const y = 1.711, g = new THREE.Group(); [[[-0.052, y, 0.066], [-0.090, y + 0.055, 0.092], [-0.118, y + 0.135, 0.070], [-0.096, y + 0.225, 0.020]], [[-0.078, y - 0.010, 0.030], [-0.120, y + 0.030, 0.034], [-0.146, y + 0.085, 0.008]], [[-0.030, y + 0.020, 0.070], [-0.036, y + 0.055, 0.094], [-0.034, y + 0.095, 0.098]]].forEach((p, i) => { const o = p[0], h = inked(horn(p.map(q => q.map((x, j) => x - o[j])), [0.028, 0.018, 0.013][i], 14, 8), i ? '#3a1c22' : '#5a2a2e', 0.004); h.position.set(...o); g.add(h); }); return this.hang('Head', g); }); }
  get half() { return this.part('half', () => { const g = this.claws('R', 1, '#2a1218'); return this.hang('RightHand', g); }); }
  get spurs() { return this.part('spurs', () => { const g = new THREE.Group(), e = this.rest('RightLowerArm'); for (let i = 0; i < 3; i++) { const c = inked(horn([[0, 0, 0], [-0.02, 0.055, -0.03], [-0.03, 0.10, -0.075]], 0.020, 8, 6), '#3a1c22', 0.004); c.position.copy(OUT.R).multiplyScalar(0.02 + i * 0.075).add(V(-0.01, 0.025, -0.015)).add(e); c.scale.setScalar(1.15 - 0.2 * i); g.add(c); } return this.hang('RightLowerArm', g); }); }
  get wilds() { return this.part('wilds', () => this.hang('LeftHand', this.claws('L', 1, BONE))); }
  get wilds2() { return this.part('wilds2', () => this.hang('RightHand', this.claws('R', 1, BONE))); }
  // the end of an arm that is not there any more
  get stump() { return this.part('stump', () => { const g = new THREE.Group(), d = OUT.L, o = new THREE.Group(); o.quaternion.setFromUnitVectors(V(0, 1, 0), d); o.position.copy(this.rest('LeftLowerArm')); o.add(inked(new THREE.IcosahedronGeometry(0.050, 2).scale(1, 0.55, 1), MEAT, 0.004), inked(new THREE.CylinderGeometry(0.013, 0.016, 0.075, 8).translate(0, 0.045, 0), BONE, 0.003)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, c = Math.cos(a), s = Math.sin(a); o.add(inked(horn([[c * 0.044, 0, s * 0.044], [c * 0.050, 0.032, s * 0.050], [c * 0.036, 0.050 + 0.022 * (i % 3), s * 0.036]], 0.013, 6, 5), i % 2 ? '#b0182f' : MEAT, 0.003)); } g.add(o); return this.hang('LeftUpperArm', g); }); }

  scars(s) { this.marks = s; this.layer.u.sK.value = SCARS.map((_, i) => { const n = s.split(String.fromCharCode(97 + i)).length - 1; return n ? 1 + 0.35 * Math.min(2, n - 1) : 0; }); return this; }
  tint({ demon, blood }) { const u = this.layer.u; if (demon) { u.a.value.set(demon[0]); u.b.value.set(demon[1]); } if (blood) u.bc.value.set(blood); return this; }
  glow(c) { this.layer.u.gb.value.set(c); }
  jump() { Object.assign(this.now, this.want); }
  lose() {
    const [suit] = this.n.aura.skins(), names = suit.skeleton.bones.map(b => /^Left(LowerArm|Hand|Fingers|Thumb)/.test(b.name)), J = suit.geometry.attributes.skinIndex, W = suit.geometry.attributes.skinWeight, at = V(), geo = settle(copy(suit, (p, i) => { let k = 0; for (let j = 0; j < 4; j++) if (names[J.getComponent(i, j)]) k += W.getComponent(i, j); return k > 0.5; }), at);
    this.arm = 'gone'; this.armK = 0; this.bone('LeftLowerArm').scale.setScalar(0.001); this.stump.visible = true; return { geo, mat: plain(suit), at };
  }
  regrow(race) {
    const A = armOf(race), u = this.layer.u; this.arm = 'grown'; this.armK = 0.001; this.bone('LeftLowerArm').scale.setScalar(1); this.stump.visible = false; u.kind.value = KIND[race] || 0; u.ga.value.set(A.c[0]); u.gb.value.set(A.c[1]); for (const k of ['newclaw', 'newarm']) if (this.parts[k]) { free(this.parts[k]); delete this.parts[k]; }
    if (A.claw) this.part('newclaw', () => this.hang('LeftHand', this.claws('L', A.claw, A.tip))).visible = false; const g = new THREE.Group(), e = this.rest('LeftLowerArm'), d = OUT.L, put = (o, k, more) => { o.position.copy(d).multiplyScalar(k).add(e).add(more); g.add(o); };
    for (let i = 0; i < (A.spikes || 0); i++) put(inked(horn([[0, 0, 0], [0.025, 0.055, -0.03], [0.02, 0.12 - 0.012 * i, -0.085]], 0.020, 8, 6), A.tip, 0.004), 0.01 + i * 0.055, V(0.015, 0.03, -0.012)); for (let i = 0; i < (A.leaves || 0); i++) { const l = inked(leaf(0.20 - 0.015 * i, 0.040), i % 2 ? A.c[1] : A.c[0], 0.004); l.rotation.set(-0.5, 0, 0.5 - 0.10 * i); put(l, 0.0 + i * 0.045, V(0.01, 0.03, -0.03)); }
    for (let i = 0; i < (A.rocks || 0); i++) put(inked(new THREE.DodecahedronGeometry(0.062 + 0.012 * (i % 3)).rotateX(i).rotateY(i * 2.3), i % 2 ? '#5f5046' : A.tip, 0.006), 0.05 + i * 0.068, V(0.012 * (i % 2), 0.018 * (i % 2 ? 1 : -1), 0.022 * (i % 2 ? 1 : -1)));
    if (g.children.length) this.part('newarm', () => this.hang('LeftLowerArm', g)).visible = false; return A;
  }
  // horns and wings of the form it is in, or of its race. Everything marked with userData.snap by those who build them
  gear(kind) { const out = [], F = this.n.aura, T = this.n.traits; for (const g of F.gear) if (g.inner.userData.snap === kind && g.obj.visible) out.push(g.inner); if (!this.n.form?.race) for (const p of T.list) if (p.obj.userData.snap === kind && p.h.visible) out.push(p.obj); return out; }
  has(kind) { return kind === 'tusk' ? this.now.turn > 0.35 && this.tusk > 0.9 : !this.broken.length && this.gear(kind).length > 0; }
  snap(kind) {
    const L = kind === 'tusk' ? this.tusks.children[0].children.slice(0, 2) : this.gear(kind), loose = L.map(loosen);
    if (kind === 'tusk') this.tusk = 0; else { this.broken = L.map(o => ({ o, kids: o.children.map(c => [c, c.scale.clone()]) })); this.mend(0); } return loose;
  }
  mend(k) { if (this.tusk < 1) this.tusk = Math.max(this.tusk, k); for (const { kids } of this.broken) for (const [c, z] of kids) { c.visible = k > 0.02; c.scale.copy(z).multiplyScalar(Math.max(0.001, k)); } if (k >= 1) this.broken = []; }
  reset() { this.mend(1); this.tusk = 1; this.want = { turn: 0, blood: 0, crack: 0, hole: 0, wild: 0 }; this.jump(); this.arm = 'whole'; this.armK = 0; this.bone('LeftLowerArm').scale.setScalar(1); for (const k in this.parts) this.parts[k].visible = false; return this; }
  step(dt) {
    const N = this.now, W = this.want, u = this.layer.u; this.t += dt; for (const k in N) { const d = W[k] - N[k]; N[k] += Math.sign(d) * Math.min(Math.abs(d), dt * this.rate[k]); u[k].value = N[k]; } if (this.arm === 'grown') this.armK = Math.min(1, this.armK + dt * 1.15); u.armK.value = this.armK; u.t.value = this.t;
    const on = this.marks && !this.covered?.() || this.armK > 0 || Object.values(N).some(v => v > 0.004); if (on) { this.layer.fit(); this.layer.mesh.visible = true; } else if (this.layer.mesh) this.layer.mesh.visible = false;
    if (N.turn > 0.02) { this.tusks; this.half; this.spurs; } if (N.wild > 0.02) { this.wilds; this.wilds2; } const h = clamp((N.turn - 0.22) * 2.2, 0, 1), pop = k => k * (1 + 0.5 * Math.sin(k * Math.PI)); this.show('tusks', pop(h) * this.tusk); this.show('half', clamp((N.turn - 0.45) * 4, 0, 1)); this.show('spurs', clamp((N.turn - 0.4) * 4, 0, 1)); const g = pop(clamp((this.armK - 0.55) * 2.4, 0, 1)); this.show('newarm', pop(clamp(this.armK * 1.6 - 0.3, 0, 1))); this.show('newclaw', g); this.show('wilds', this.arm === 'whole' ? N.wild * 1.25 : 0); this.show('wilds2', N.turn > 0.45 ? 0 : N.wild * 1.25);
  }
}
// asking for the body of a ninja twice gives the same one; it is brought up to date with every frame of that ninja
export const bodyOf = n => n.layer ||= new HorrorBody(n);
// scars as they are kept and sent: a letter for each place, the same letter again for a deeper one
export const readScars = s => String(typeof s === 'string' ? s : '').replace(/[^a-l]/g, '').slice(0, 24);
export const scarred = (n, s) => { s = readScars(s); if (s || n.layer) bodyOf(n).scars(s); };
