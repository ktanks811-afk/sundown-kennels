// The 300 power-up forms. Each one is described by plain data (FORMS) and drawn by FormFX.
// A form has its own name, colours, hairstyle, aura, effects and gear, and its own four-part transformation:
// Gather, Strain, Burst, Finish. Ten of each exist and no two forms share more than two of their four parts.
import * as THREE from 'three';
import { raceForm, isRaceId, readId } from './races.js';
import { buildGear, Shell, idol } from './race-gear.js';
import { regalia } from './rare-gear.js';
import { dressClan } from './clans.js';

const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 15 elements, 20 forms each. aura: 0 flame 1 lightning 2 waves 3 facets 4 spiral 5 blocks 6 smoke 7 scales
// bits: particle shape 0 dot 1 spark 2 petal 3 star 4 shard 5 ring. move: 0 rise 1 orbit 2 spiral 3 fall 4 drift 5 sink
const ELEMENTS = [
  { name: 'Ember',   hue: [0, 0.055], hair: ['#8c1f12', '#ff9a2e'], glow: ['#ff6a1f', '#ffd060'], cloth: ['#3a1f2b', '#e8622a', '#ffc04a'], aura: 0, bits: 0, move: 0, horn: 'curved', wing: 'feather', orb: 'sphere' },
  { name: 'Storm',   hue: [-0.03, 0.03], hair: ['#4d3a00', '#fff27a'], glow: ['#ffe11f', '#ffffff'], cloth: ['#26304f', '#f2c81e', '#f4f1d8'], aura: 1, bits: 1, move: 4, horn: 'bolt',   wing: 'blade',   orb: 'star' },
  { name: 'Tide',    hair: ['#0c3a86', '#5fd0ff'], glow: ['#1f8cff', '#8fe9ff'], cloth: ['#123a6b', '#f2f6ff', '#6fd2e8'], aura: 2, bits: 5, move: 2, horn: 'fin',    wing: 'fin',     orb: 'sphere' },
  { name: 'Frost',   hair: ['#8fb8e6', '#f7fdff'], glow: ['#9fe4ff', '#ffffff'], cloth: ['#50719f', '#dff2ff', '#c9d8ec'], aura: 3, bits: 3, move: 3, horn: 'spike',  wing: 'blade',   orb: 'shard' },
  { name: 'Gale',    hair: ['#1c6b52', '#c8ffd9'], glow: ['#54f0a8', '#eafff2'], cloth: ['#1f4d48', '#eafbe9', '#a6e0b0'], aura: 4, bits: 1, move: 2, horn: 'curved', wing: 'feather', orb: 'ring' },
  { name: 'Stone',   hair: ['#4b382c', '#d9a86c'], glow: ['#e08a3c', '#ffd9a0'], cloth: ['#4a4038', '#9a5b34', '#c9b59a'], aura: 5, bits: 4, move: 0, horn: 'ram',    wing: 'blade',   orb: 'cube' },
  { name: 'Venom',   hair: ['#2b4a08', '#c6ff2e'], glow: ['#8dff1f', '#e9ff8a'], cloth: ['#2e2145', '#8ac926', '#d7e85a'], aura: 7, bits: 0, move: 4, horn: 'spike',  wing: 'dragon',  orb: 'sphere' },
  { name: 'Blossom', hair: ['#b03a72', '#ffd3e4'], glow: ['#ff7db4', '#fff0f6'], cloth: ['#5b2a55', '#ff9cc2', '#ffe3b8'], aura: 4, bits: 2, move: 3, horn: 'antler', wing: 'petal',   orb: 'petal' },
  { name: 'Lunar',   hair: ['#6f7ba8', '#f2f4ff'], glow: ['#b9c6ff', '#ffffff'], cloth: ['#272c52', '#aeb8e8', '#e6e9f7'], aura: 2, bits: 3, move: 1, horn: 'fin',    wing: 'feather', orb: 'ring' },
  { name: 'Solar',   hue: [-0.03, 0.03], hair: ['#e08a00', '#fffbd0'], glow: ['#ffb81f', '#fffbe0'], cloth: ['#7a2f16', '#fff0c8', '#ffd23f'], aura: 0, bits: 3, move: 1, horn: 'spike',  wing: 'feather', orb: 'sphere' },
  { name: 'Void',    hair: ['#0d0914', '#8a3cff'], glow: ['#7a2cff', '#e3b8ff'], cloth: ['#17121f', '#5a22b0', '#8f7fb8'], aura: 6, bits: 4, move: 5, horn: 'ram',    wing: 'dragon',  orb: 'cube' },
  { name: 'Crystal', hair: ['#c23ad6', '#a8fff4'], glow: ['#ff6ef0', '#8ffff2'], cloth: ['#3d2f73', '#7df0e4', '#f3b8ff'], aura: 3, bits: 4, move: 1, horn: 'spike',  wing: 'blade',   orb: 'shard' },
  { name: 'Crimson', hue: [-0.035, 0.012], hair: ['#2a0308', '#ff2342'], glow: ['#ff1f3d', '#ff9aa6'], cloth: ['#1d1014', '#c40f2c', '#b98a4a'], aura: 7, bits: 2, move: 0, horn: 'ram',    wing: 'dragon',  orb: 'star' },
  { name: 'Spirit',  hair: ['#1b7f86', '#e6fffb'], glow: ['#3ff5e0', '#ffffff'], cloth: ['#f0f4f5', '#2aa6a0', '#d9c58a'], aura: 6, bits: 5, move: 0, horn: 'antler', wing: 'petal',   orb: 'ring' },
  { name: 'Dragon',  hair: ['#0f5a3c', '#ffe27a'], glow: ['#25e08a', '#ffe066'], cloth: ['#123c33', '#e0a92e', '#fff0b0'], aura: 7, bits: 1, move: 2, horn: 'antler', wing: 'dragon',  orb: 'star' },
];
// How each element leans: [power, speed, toughness]
const LEAN = { Ember: [1.12, 1, 0.94], Storm: [1.02, 1.10, 0.92], Tide: [0.98, 1.02, 1.06], Frost: [1.04, 0.97, 1.05], Gale: [0.94, 1.14, 0.97], Stone: [1.08, 0.90, 1.18], Venom: [1.06, 1.04, 0.95], Blossom: [0.96, 1.08, 1.02], Lunar: [1.02, 1.05, 0.99], Solar: [1.14, 0.97, 0.96], Void: [1.12, 0.96, 1.00], Crystal: [1.00, 0.98, 1.12], Crimson: [1.16, 1.04, 0.88], Spirit: [0.98, 1.04, 1.06], Dragon: [1.08, 1.02, 1.04] };
const RANKS = ['Spark', 'Fang', 'Claw', 'Fist', 'Edge', 'Howl', 'Veil', 'Talon', 'Surge', 'Shade', 'Crest', 'Fury', 'Wing', 'Halo', 'Warden', 'Titan', 'Crown', 'Sovereign', 'Ascendant', 'Eternal'];
const HAIR = ['PowerUp', 'Wild', 'Swept', 'Mane', 'Flame', 'Crown'];
const shiftHue = (hex, h, s, l) => '#' + new THREE.Color(hex).offsetHSL(h, s, l).getHexString();

// What a form does in a fight. might runs from 0 to 1.
export const statsFor = (element, might) => ({ power: +((1.12 + 1.15 * might) * LEAN[element][0]).toFixed(2), speed: +((1.04 + 0.30 * might) * LEAN[element][1]).toFixed(2), tough: +((1.08 + 0.75 * might) * LEAN[element][2]).toFixed(2), drain: +(1.0 + 3.2 * might).toFixed(2) });

function makeForm(level) {
  const i = level - 1, e = Math.floor(i / 20), t = i % 20, E = ELEMENTS[e], r = random(level * 7919 + 13);
  // Move recipe: a code in which any two forms differ in at least two of the four parts, and neighbours in all four.
  const a = i % 10, u = Math.floor(i / 10) % 10, v = Math.floor(i / 100), b = (3 * a + u) % 10, c = (7 * a + u + 4 * v) % 10, d = (a + b + c) % 10;
  const [h0, h1] = E.hue || [-0.045, 0.045], h = h0 + (h1 - h0) * t / 19, l = (t % 4 - 1.5) * 0.022, might = level / 300, rise = t + e * 0.7;      // rise unlocks gear within an element
  const main = HAIR[(e + t) % 6], second = HAIR[(e + t + 1 + Math.floor(t / 6) % 5) % 6], mix = [0, 0.25, 0.45, 0.6][Math.floor(t / 5) % 4 ];
  const hairShape = { [main]: 1 - mix * 0.6 }; if (mix && second !== main) hairShape[second] = mix;
  return {
    level, name: `${E.name} ${RANKS[t]}`, element: E.name, rank: t + 1,
    phases: [`Gather${a}`, `Strain${b}`, `Burst${c}`, `Finish${d}`], pace: +(0.9 + ((i * 7) % 13) / 13 * 0.35).toFixed(3),
    // Multipliers a game can use. Higher forms are stronger, faster and tougher, and drain more energy per second.
    stats: statsFor(E.name, might),
    hair: E.hair.map(x => shiftHue(x, h, 0, l)), hairShape, glow: E.glow.map(x => shiftHue(x, h, 0, 0)), cloth: E.cloth.map((x, k) => shiftHue(x, h * (k ? 1 : 2), 0, k ? l : l * 1.4)),
    aura: { kind: t % 5 === 4 ? (E.aura + 3 + e) % 6 : E.aura, width: 0.78 + 0.35 * r() + 0.2 * might, height: 0.85 + 0.3 * r() + 0.25 * might, speed: 0.7 + 0.8 * r(), detail: 0.7 + 0.9 * r(), twist: (r() - 0.5) * 3, layers: 1 + (rise > 6) + (rise > 16), strength: 0.55 + 0.35 * might },
    bits: { shape: t % 7 === 6 ? (E.bits + 2) % 6 : E.bits, move: t % 3 === 2 ? (E.move + 1 + e % 3) % 6 : E.move, count: Math.round(26 + 74 * might + 20 * r()), size: 0.5 + 0.7 * r(), speed: 0.6 + 0.8 * r() },
    bolts: E.name === 'Storm' ? 2 + (t >> 2) : (rise > 9 && t % 3 === 1 ? 1 + Math.round(3 * might) : 0),
    sigil: { sides: 3 + (i * 5) % 9, step: 1 + (i % 3), rings: 1 + (i % 4), spin: (i % 2 ? 1 : -1) * (0.3 + 0.7 * r()), size: 0.9 + 0.5 * might + 0.25 * r() },
    burst: [i % 6, (i % 6 + 1 + Math.floor(i / 6) % 5) % 6],                                                   // two of: ring, dome, pillar, rays, cross, spiral
    horns: rise > 7 && t % 4 !== 3 ? { kind: E.horn, pairs: 1 + (t > 14) + (e > 10 && t > 17), size: 0.6 + 0.035 * t + 0.25 * might } : null,
    orbit: rise > 3 && t % 5 !== 0 ? { kind: E.orb, count: 2 + (i * 3) % 7 + (e > 7 ? 2 : 0), radius: 0.62 + 0.35 * r(), tilt: (r() - 0.5) * 1.1, speed: (i % 2 ? 1 : -1) * (0.7 + 1.1 * r()), size: 0.7 + 0.7 * r() } : null,
    halo: rise > 10 && t % 3 !== 1 ? { kind: (e * 2 + t) % 5, size: 0.24 + 0.012 * t + 0.08 * might, spikes: 5 + (i % 9), behind: t % 2 === 0 } : null,
    wings: rise > 13 && t % 4 !== 2 ? { kind: E.wing, pairs: 1 + (t > 15) + (e > 11 && t > 18), span: 0.75 + 0.018 * t + 0.4 * might, blades: 4 + (i % 4) } : null,
    serpent: (E.name === 'Dragon' && t > 4) || (level > 120 && t === 19) ? { length: 40 + t, loops: 1.4 + (i % 4) * 0.35 } : null,
  };
}
export const FORMS = Array.from({ length: 300 }, (_, i) => makeForm(i + 1));
// Any form by its number: 1 to 300 are the element forms, from 1000 on they are race forms (races.js).
const raceForms = new Map();
export function formOf(id) {
  if (!isRaceId(id)) return FORMS[Math.min(FORMS.length, Math.max(1, Math.round(id) || 1)) - 1];
  if (!raceForms.has(id)) { const { el, line } = readId(id), f = raceForm(id, FORMS[el * 20 + 7]); if (raceForms.size > 900) raceForms.clear(); raceForms.set(id, line ? dressClan(f, line) : f); } return raceForms.get(id);
}

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
const VIEW = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);';

function auraMaterial(f, layer) {
  const A = f.aura.kinds ? { ...f.aura, kind: f.aura.kinds[layer % 2] } : f.aura, smoke = A.kind === 6;
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: smoke && layer === 0 ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, power: { value: 0 }, c1: { value: new THREE.Color(smoke && layer === 0 ? f.hair[0] : f.glow[0]) }, c2: { value: new THREE.Color(f.glow[1]) }, c3: { value: new THREE.Color(f.trio?.[2] || f.glow[1]) }, c4: { value: new THREE.Color(f.trio?.[1] || f.glow[1]) }, seed: { value: f.level % 1009 * 1.37 + layer * 7.3 }, strength: { value: A.strength * [1, 0.55, 0.4][layer] }, detail: { value: A.detail }, twist: { value: A.twist } },
    defines: { KIND: A.kind, DUO: f.trio ? 3 : f.duo ? 1 : 0 },
    vertexShader: `uniform float time,seed,power;varying vec2 vUv;varying vec3 vN,vV;${NOISE}
      void main(){vUv=uv;float a=uv.x*6.28318;vec2 c=vec2(cos(a),sin(a))*1.6+seed;
      #if KIND==3||KIND==5
        c=floor(c*2.2)/2.2;
      #endif
      float w=noise(vec2(c.x*1.4+c.y,uv.y*4.-time*3.));vec3 p=position;p.xz*=(.74+.5*w)*(.55+.45*power);p.y*=(.7+.3*power)*(1.+.2*noise(c*2.+time*2.)*uv.y);
      vec4 m=modelViewMatrix*vec4(p,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float time,power,seed,strength,detail,twist;uniform vec3 c1,c2,c3,c4;varying vec2 vUv;varying vec3 vN,vV;${NOISE}
      void main(){vec3 k1=c1,k2=c2;
#define c1 k1
#define c2 k2
float rim=1.-abs(dot(normalize(vN),normalize(vV)));float a=vUv.x*6.28318+twist*vUv.y*2.;
      #if DUO==1
        c1=mix(c1,c2,smoothstep(-.12,.12,sin(vUv.x*12.56636+vUv.y*7.-time*2.5)));c2=mix(c1,vec3(1.),.55);
      #elif DUO==3
        float w3=fract(vUv.x*3.+vUv.y*1.1-time*.4)*3.;c1=mix(c1,c4,smoothstep(.95,1.05,w3));c1=mix(c1,c3,smoothstep(1.95,2.05,w3));c2=mix(c1,vec3(1.),.55);
      #endif
      vec2 c=vec2(cos(a),sin(a))*2.2+seed;float y=vUv.y,k=detail;
      float n=noise(vec2(c.x*2.+c.y*1.3,y*7.*k-time*5.))*.65+noise(vec2(c.y*4.-c.x*2.,y*15.*k-time*9.))*.35;float f;
      #if KIND==0
        f=smoothstep(.30,.95,rim+n*.45-.22);f=f*.4+step(.5,f)*.35;
      #elif KIND==1
        float z=noise(vec2(c.x*3.*k+c.y*2.,y*9.-floor(time*9.)*1.7));f=smoothstep(.10,.0,abs(z-.5))*.9+smoothstep(.55,1.,rim)*.35;
      #elif KIND==2
        float z=sin(y*26.*k-time*5.+sin(a*3.+time)*1.6);f=smoothstep(.25,1.,z)*(.25+.55*rim)+smoothstep(.6,1.,rim)*.35;
      #elif KIND==3
        vec2 q=vec2(a*2.2*k,y*8.*k-time*.9);q.x+=mod(floor(q.y),2.)*.5;float z=hash(floor(q)+seed);vec2 g=abs(fract(q)-.5);f=step(.45,z)*(1.-smoothstep(.30,.48,g.x+g.y*.6))*(.2+.8*rim)*(.5+.5*sin(time*3.+z*40.));
      #elif KIND==4
        float z=sin(a*floor(2.+2.*k)+y*16.-time*8.);f=smoothstep(.45,.95,z+n*.4-.1)*(.35+.6*rim);
      #elif KIND==5
        vec2 q=vec2(a*2.5*k,y*7.*k-time*1.6);float z=hash(floor(q)+seed);vec2 g=abs(fract(q)-.5);f=step(.62,z)*step(max(g.x,g.y),.40)*(.25+.7*rim)+smoothstep(.7,1.,rim)*.2;
      #elif KIND==6
        f=smoothstep(.25,.9,n+rim*.55-.2)*.85;
      #else
        vec2 q=vec2(a*3.*k,y*13.*k-time*1.8);q.x+=mod(floor(q.y),2.)*.5;vec2 g=fract(q)-vec2(.5,0.);float z=length(g*vec2(1.,.9));f=smoothstep(.09,.0,abs(z-.48))*(.07+.95*rim*rim)+smoothstep(.65,1.,rim)*.3;
      #endif
      f*=smoothstep(1.,.5,y+n*.25)*smoothstep(0.,.06,y);gl_FragColor=vec4(mix(c1,c2,clamp(f*1.1-.25,0.,1.)),clamp(f*power*strength,0.,1.));}`,
  });
}
// a blend of many bloods (soul.js) shows three colours at a time, and other ones on every layer of the aura
const tint = (f, k) => { const n = f.many?.length || 0; return n < 3 || f.trio ? f : { ...f, trio: [0, 1, 2].map(i => f.many[(i + 2 * k) % n]), glow: [f.many[2 * k % n], f.glow[1]] }; };
function bitsMaterial(f) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: f.element === 'Void' ? THREE.NormalBlending : THREE.AdditiveBlending, defines: { SHAPE: f.bits.shape, MOVE: f.bits.move, DUO: f.trio ? 3 : f.duo ? 1 : 0 },
    uniforms: { time: { value: 0 }, amount: { value: 0 }, pull: { value: 0 }, size: { value: f.bits.size }, scale: { value: 600 }, c1: { value: new THREE.Color(f.glow[0]) }, c2: { value: new THREE.Color(f.glow[1]) }, c3: { value: new THREE.Color(f.trio?.[2] || f.glow[1]) }, c4: { value: new THREE.Color(f.trio?.[1] || f.glow[1]) } },
    vertexShader: `attribute vec4 r;uniform float time,amount,pull,size,scale;varying float vA,vR;varying float vT;
      void main(){float t=fract(time*(.18+.22*r.z)+r.w);float a=r.x*6.28318,d=.45+.75*r.y,y;
      #if MOVE==0
        y=t*2.6;a+=t*.8;
      #elif MOVE==1
        y=.2+r.w*2.+.12*sin(time*2.+r.x*20.);a+=time*(.6+r.z);
      #elif MOVE==2
        y=t*2.5;a+=t*9.;d*=1.-.45*t;
      #elif MOVE==3
        y=2.8-t*2.8;a+=sin(t*8.+r.x*9.)*.35;d*=1.25;
      #elif MOVE==4
        y=r.w*2.3+.25*sin(time*1.3+r.z*30.);d+=.25*sin(time*1.9+r.x*30.);
      #else
        y=.2+r.w*2.2;d*=1.5*(1.-t)+.12;a+=t*3.;
      #endif
      float g=mix(1.,fract(1.-time*.9-r.w),pull);d*=mix(1.,g*1.9,pull);y=mix(y,1.+(y-1.)*g*1.3,pull);
      vec4 m=modelViewMatrix*vec4(cos(a)*d,y,sin(a)*d,1.);gl_Position=projectionMatrix*m;
      float s=sin(3.14159*t);
      #if MOVE==1||MOVE==4
        s=.6+.4*sin(time*4.+r.z*30.);
      #endif
      vA=mix(s,1.-g*.6,pull)*step(r.w*.999,amount);vR=r.x*6.28+time*(r.z-.5)*4.;vT=r.z;gl_PointSize=size*(.045+.05*r.z)*scale/-m.z;}`,
    fragmentShader: `uniform vec3 c1,c2,c3,c4;varying float vA,vR,vT;void main(){vec2 p=gl_PointCoord*2.-1.;float f;
      #if SHAPE!=1
        p=mat2(cos(vR),-sin(vR),sin(vR),cos(vR))*p;
      #endif
      float d=length(p);
      #if SHAPE==0
        f=smoothstep(1.,.0,d);f*=f*1.6;
      #elif SHAPE==1
        f=smoothstep(.16,.0,abs(p.x))*smoothstep(1.,.2,abs(p.y));
      #elif SHAPE==2
        f=1.-smoothstep(.55,.65,length(vec2(p.x*(1.7-.7*p.y),p.y)));
      #elif SHAPE==3
        f=smoothstep(.22,.0,abs(p.x*p.y)*4.)*smoothstep(1.,.3,d);
      #elif SHAPE==4
        f=step(abs(p.x)*1.9+abs(p.y),.95)*(.55+.45*step(p.x,0.));
      #else
        f=smoothstep(.14,.0,abs(d-.72));
      #endif
      gl_FragColor=vec4(DUO==3?(vT<.33?c1:vT<.66?c4:c3):mix(c1,c2,DUO==1?step(.5,vT):vT),min(1.,f*vA));}`,
  });
}
const sigilMaterial = f => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, 
  uniforms: { sides: { value: f.sigil.sides }, hop: { value: f.sigil.step }, rings: { value: f.sigil.rings }, time: { value: 0 }, show: { value: 0 }, spin: { value: f.sigil.spin }, c1: { value: new THREE.Color(f.glow[0]) }, c2: { value: new THREE.Color(f.glow[1]) } },
  vertexShader: `varying vec2 p;void main(){p=uv*2.-1.;${VIEW}}`,
  fragmentShader: `varying vec2 p;uniform float time,show,spin,sides,hop,rings;uniform vec3 c1,c2;const float T=6.28318;
    float seg(vec2 q,vec2 a,vec2 b){vec2 x=q-a,y=b-a;return length(x-y*clamp(dot(x,y)/dot(y,y),0.,1.));}
    void main(){float d=length(p),w=fwidth(d)*1.2+.004,m=9.;float t=time*spin;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*p;
      for(int i=0;i<4;i++)if(float(i)<rings)m=min(m,abs(d-(.95-float(i)*.11)));
      float R=.95-(rings-1.)*.11;for(int i=0;i<12;i++)if(float(i)<sides){float a=float(i)*T/sides,b=(float(i)+hop)*T/sides;m=min(m,seg(q,vec2(cos(a),sin(a))*R,vec2(cos(b),sin(b))*R));}
      float a=atan(p.y,p.x);float sweep=step(fract(a/T+.5),show*1.02);float f=smoothstep(w*2.2,0.,m)+.10*smoothstep(1.,.2,d);
      gl_FragColor=vec4(mix(c1,c2,smoothstep(w,0.,m)*.6),f*sweep*min(1.,show*1.4)*step(d,1.));}`,
});

// ---------- small builders for horns, wings, halos and orbiting pieces
const glowMat = (c, o = 1, add = false) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1 || add, opacity: o, side: THREE.DoubleSide, depthWrite: !(o < 1 || add), blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
function taper(points, r, seg = 14) {                              // a tapering, curved horn
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, 7, false), P = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const w = r * (1 - (i / seg) ** 1.4) + 0.0012; for (let j = 0; j <= 7; j++) { const k = i * 8 + j; v.fromBufferAttribute(P, k).sub(c).multiplyScalar(w).add(c); P.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
const HORNS = {
  curved: [[0, 0, 0], [0.05, 0.05, 0.01], [0.07, 0.13, 0], [0.03, 0.21, 0.02]], spike: [[0, 0, 0], [0.03, 0.09, -0.01], [0.055, 0.22, -0.03]],
  ram: [[0, 0, 0], [0.07, 0.05, -0.03], [0.12, -0.01, -0.06], [0.10, -0.09, 0], [0.06, -0.08, 0.07]], fin: [[0, 0, 0], [0.05, 0.03, -0.06], [0.08, 0.10, -0.17]], bolt: [[0, 0, 0], [0.07, 0.06, 0], [0.04, 0.10, 0], [0.11, 0.22, -0.02]],
};
function kite(len, w, bend = 0) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(len * 0.35, w + bend, len, bend * 2); s.quadraticCurveTo(len * 0.45, -w * 0.4 + bend * 0.4, 0, 0); return new THREE.ShapeGeometry(s, 5); }
function wingSide(kind, span, blades, c1, c2) {
  const g = new THREE.Group();
  if (kind === 'dragon') {
    const tips = Array.from({ length: blades }, (_, i) => { const a = 1.05 - i * 1.75 / (blades - 1), l = span * (1 - 0.10 * i); return [Math.cos(a) * l, Math.sin(a) * l]; }), s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(...tips[0]);
    for (let i = 1; i < blades; i++) { const m = [(tips[i - 1][0] + tips[i][0]) * 0.36, (tips[i - 1][1] + tips[i][1]) * 0.36]; s.quadraticCurveTo(...m, ...tips[i]); } s.lineTo(0, 0);
    g.add(new THREE.Mesh(new THREE.ShapeGeometry(s, 6), glowMat(c1, 0.5)));
    for (const t of tips) g.add(new THREE.Mesh(taper([[0, 0, 0.004], [t[0] * 0.5 + 0.02, t[1] * 0.5 + 0.03, 0.004], [t[0], t[1], 0.004]], 0.016, 8), glowMat(c2)));
  } else for (let i = 0; i < blades + (kind === 'feather' ? 3 : 0); i++) {
    const n = blades + (kind === 'feather' ? 3 : 0), u = i / (n - 1), a = 1.15 - u * (kind === 'fin' ? 1.3 : 1.9), l = span * (kind === 'petal' ? 0.72 : 1) * (1 - 0.45 * Math.abs(u - 0.25) - 0.15 * u);
    const m = new THREE.Mesh(kite(l, l * { feather: 0.085, blade: 0.06, fin: 0.16, petal: 0.26 }[kind], kind === 'feather' ? 0.05 * l : 0), glowMat(i % 2 ? c1 : c2, kind === 'blade' ? 0.95 : 0.72)); m.rotation.z = a; m.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.004 * i); g.add(m);
  }
  return g;
}
const ORBS = {
  sphere: () => new THREE.SphereGeometry(0.045, 12, 8), cube: () => new THREE.BoxGeometry(0.07, 0.07, 0.07), shard: () => new THREE.OctahedronGeometry(0.05).scale(0.6, 1.7, 0.6), ring: () => new THREE.TorusGeometry(0.05, 0.012, 6, 18),
  petal: () => kite(0.13, 0.05, 0.01), star: () => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.022 : 0.08; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); },
};
function haloMesh(H, c1, c2) {
  const g = new THREE.Group(), R = H.size, add = (geo, c, o) => { const m = new THREE.Mesh(geo, glowMat(c, o)); g.add(m); return m; };
  if (H.kind === 0) { add(new THREE.TorusGeometry(R, 0.010, 6, 48), c2); add(new THREE.TorusGeometry(R * 1.18, 0.005, 6, 48), c1); }
  else if (H.kind === 1) { add(new THREE.TorusGeometry(R, 0.008, 6, 40), c2); for (let i = 0; i < H.spikes; i++) { const m = add(kite(R * 0.55, 0.02), c1); m.rotation.z = i / H.spikes * 6.2832; m.position.set(Math.cos(m.rotation.z) * R * 1.05, Math.sin(m.rotation.z) * R * 1.05, 0); } }
  else if (H.kind === 2) { add(new THREE.TorusGeometry(R, 0.012, 4, 3 + H.spikes % 5), c1); const m = add(new THREE.TorusGeometry(R, 0.007, 4, 3 + H.spikes % 5), c2); m.rotation.z = Math.PI / (3 + H.spikes % 5); }
  else if (H.kind === 3) for (let i = 0; i < 3; i++) { const m = add(new THREE.TorusGeometry(R * (0.8 + 0.22 * i), 0.009, 6, 30, 4.2 - i * 0.7), i % 2 ? c1 : c2); m.rotation.z = i * 2.1; }
  else for (let i = 0; i < H.spikes; i++) { const a = i / H.spikes * 6.2832, m = add(new THREE.CircleGeometry(0.022, 12), i % 2 ? c1 : c2); m.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); }
  return g;
}
const ease = t => 1 - (1 - t) ** 3, pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

// The quiet glow of an evolved ninja who is not powered up: one thin layer of flame, strength 0 to 1
export function calmAura(glow, strength) {
  const pts = Array.from({ length: 23 }, (_, i) => { const t = i / 22; return new THREE.Vector2((0.30 + 0.30 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.2))) * (1 - t ** 2.6) + 0.002, t * 2.25); }), m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), auraMaterial({ level: 3, hair: glow, glow, aura: { kind: 0, strength: 0.42 * strength, detail: 1, twist: 0.6 } }, 0));
  m.position.y = -0.04; m.frustumCulled = false; m.renderOrder = 3; return m;
}

// Everything drawn around the body for the current form. The body itself is recoloured by ninja-fighter.js.
export class FormFX {
  constructor(object, bones) {
    this.root = new THREE.Group(); object.add(this.root); this.bones = bones; this.form = null; this.gear = []; this.waves = []; this.time = 0; this.dim = 1; this.shells = []; this.skins = null; this.flow = 0; this.punch = 0;        // dim below 1 thins the aura so it does not hide a fight
    const n = 130, r = new Float32Array(n * 4), rnd = random(5); for (let i = 0; i < n * 4; i++) r[i] = rnd(); for (let i = 0; i < n; i++) r[i * 4 + 3] = (i + 0.5) / n;
    this.bitsGeo = new THREE.BufferGeometry(); this.bitsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.bitsGeo.setAttribute('r', new THREE.BufferAttribute(r, 4));
    this.max = n; this.level = { aura: 0, sigil: 0, pull: 0, bits: 0, gear: 0 }; this.want = { aura: 0, sigil: 0, pull: 0, bits: 0, gear: 0 };
  }
  clear() {
    for (const g of this.gear) { g.obj.removeFromParent(); g.obj.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } this.gear = []; this.unshell();
    this.root.traverse(o => { if (o !== this.root) { if (o.geometry !== this.bitsGeo) o.geometry?.dispose(); o.material?.dispose(); } }); this.root.clear(); this.waves = []; this.auras = []; this.bits = this.sigil = this.bolts = null;
  }
  // the energy cloak and the giant spirit of a race form. Built again when the clothes change
  unshell() { for (const s of this.shells) s.drop(); this.shells = []; if (this.idol) { this.idol.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.idol.g.removeFromParent(); this.idol = null; } }
  reskin() {
    this.unshell(); const G = this.form?.gear, meshes = this.skins?.(); if (!G || !meshes) return; const object = this.root.parent;
    if (G.cloak) this.shells.push(new Shell(meshes, this.form, false, Math.min(1, G.cloak))); if (!G.giant) return;
    this.shells.push(new Shell(meshes, this.form, true, Math.min(1, G.giant))); const g = idol(this.form); g.matrixAutoUpdate = false; object.add(g); const H = this.bones.Head, at = new THREE.Matrix4(); this.idol = { g, H, at, fix: new THREE.Matrix4().makeRotationFromQuaternion(H.bind.clone().invert()) };
  }
  // Gear is built hidden, so it can grow in at the burst.
  load(f) {
    this.clear(); this.form = f; Object.assign(this.level, { aura: 0, sigil: 0, pull: 0, bits: 0, gear: 0 }); const [c1, c2] = f.glow;
    for (let k = 0; k < f.aura.layers; k++) {
      const pts = [], s = [0.86, 1.10, 1.32][k]; for (let i = 0; i <= 28; i++) { const t = i / 28; pts.push(new THREE.Vector2((0.34 + 0.46 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.2))) * (1 - t ** 2.6) * s * f.aura.width + 0.002, t * 2.72 * f.aura.height * (0.92 + 0.08 * s))); }
      const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), auraMaterial(tint(f, k), k)); m.position.y = -0.04; m.userData.strength = m.material.uniforms.strength.value; m.frustumCulled = false; m.renderOrder = 3 + k; this.auras.push(m); this.root.add(m);
    }
    this.bits = new THREE.Points(this.bitsGeo, bitsMaterial(tint(f, 1))); this.bits.frustumCulled = false; this.bits.renderOrder = 7; this.root.add(this.bits);
    this.bits.onBeforeRender = r => { this.bits.material.uniforms.scale.value = r.domElement.height * 1.6; };
    this.sigil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), sigilMaterial(f)); this.sigil.position.y = 0.012; this.sigil.scale.setScalar(f.sigil.size); this.sigil.renderOrder = 1; this.root.add(this.sigil);
    if (f.bolts) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.bolts * 8 * 18), 3)); this.bolts = new THREE.Mesh(g, glowMat(c2, 0.95)); this.bolts.frustumCulled = false; this.bolts.renderOrder = 8; this.bolts.userData = { next: 0 }; this.root.add(this.bolts); }
    const at = (bone, x, y, z, obj, tick) => { const B = this.bones[bone], h = new THREE.Group(); h.quaternion.copy(B.bind).invert(); h.position.copy(new THREE.Vector3(x, y, z).applyQuaternion(h.quaternion)); h.add(obj); B.bone.add(h); obj.scale.setScalar(1e-3); this.gear.push({ obj: h, inner: obj, tick }); };
    this.ctx = { flow: this.flow, colors: f.glow }; if (f.gear) buildGear(f.gear, at, this.ctx); this.reskin();
    if (f.horns) for (let p = 0; p < f.horns.pairs; p++) for (const s of [1, -1]) {
      const g = new THREE.Group(), z = f.horns.size * (1 - 0.28 * p), mats = [glowMat(f.cloth[2]), glowMat(c1)];
      if (f.horns.kind === 'antler') { g.add(new THREE.Mesh(taper([[0, 0, 0], [0.05, 0.08, -0.03], [0.07, 0.18, -0.05], [0.05, 0.30, -0.04]], 0.015), mats[0])); g.add(new THREE.Mesh(taper([[0.055, 0.09, -0.03], [0.12, 0.13, 0], [0.13, 0.20, 0.01]], 0.010, 8), mats[1])); g.add(new THREE.Mesh(taper([[0.07, 0.18, -0.05], [0.13, 0.22, -0.07], [0.15, 0.29, -0.06]], 0.008, 8), mats[1])); }
      else g.add(new THREE.Mesh(taper(HORNS[f.horns.kind], 0.021), mats[p % 2]));
      const hold = new THREE.Group(); g.scale.set(s * z, z, z); hold.add(g); hold.userData.snap = 'horn'; at('Head', s * (0.075 + 0.022 * p), 0.185 - 0.045 * p, 0.045 - 0.05 * p, hold);
    }
    if (f.regalia) regalia(f.regalia, at, f.glow);
    if (f.halo) { const h = haloMesh(f.halo, c1, c2), w = new THREE.Group(); w.add(h); if (!f.halo.behind) w.rotation.x = -1.35; at('Head', 0, f.halo.behind ? 0.20 : 0.50, f.halo.behind ? -0.24 : -0.02, w, t => { h.rotation.z = t * 0.5; h.position.z = 0.012 * Math.sin(t * 2); }); }
    if (f.wings) for (let p = 0; p < f.wings.pairs; p++) for (const s of [1, -1]) {
      const w = wingSide(f.wings.kind, f.wings.span * (1 - 0.22 * p), f.wings.blades, c1, c2), side = new THREE.Group(), hold = new THREE.Group(); side.add(w); side.scale.x = s; hold.add(side); hold.userData.snap = 'wing';
      at('Chest', s * 0.07, 0.17 - 0.12 * p, -0.17 - 0.03 * p, hold, (t, dt, go) => { const beat = Math.sin(t * 2.1 - p * 0.5) * 0.16 + 0.5 * go; side.rotation.set(0, s * (0.42 + beat), s * (-0.10 - 0.55 * p + 0.06 * Math.sin(t * 2.1 - 0.6))); });
    }
    if (f.orbit) {
      const O = f.orbit, m = new THREE.InstancedMesh(ORBS[O.kind](), glowMat(f.many ? '#ffffff' : c2), O.count), h = new THREE.Group(), M = new THREE.Object3D(); m.frustumCulled = false; if (f.many) for (let i = 0; i < O.count; i++) m.setColorAt(i, new THREE.Color(f.many[i % f.many.length])); h.add(m); h.rotation.set(O.tilt, 0, O.tilt * 0.6); h.position.y = 1.15; this.root.add(h);
      this.gear.push({ obj: h, inner: h, tick: t => { for (let i = 0; i < O.count; i++) { const a = i / O.count * 6.2832 + t * O.speed; M.position.set(Math.cos(a) * O.radius, 0.12 * Math.sin(t * 1.7 + i * 1.9), Math.sin(a) * O.radius); M.rotation.set(O.kind === 'star' ? 1.57 : t * 1.3 + i, -a, t * 3 * Math.sign(O.speed)); M.scale.setScalar(O.size); M.updateMatrix(); m.setMatrixAt(i, M.matrix); } m.instanceMatrix.needsUpdate = true; } });
    }
    if (f.serpent) {                                               // a spirit dragon coiling around the fighter
      const n = f.serpent.length, m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06, 1), glowMat('#ffffff', 0.9), n), h = new THREE.Group(), M = new THREE.Object3D(), A = new THREE.Color(c1), B = new THREE.Color(c2), v = new THREE.Vector3(); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, f.many ? new THREE.Color(f.many[Math.floor(i / 3) % f.many.length]) : i % 3 ? A : B);
      const head = new THREE.Group(); head.add(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6).rotateX(Math.PI / 2), glowMat(c1))); for (const s of [1, -1]) { const k = new THREE.Mesh(taper([[0, 0, 0], [0.03, 0.05, -0.05], [0.04, 0.07, -0.16]], 0.013, 8), glowMat(c2)); k.scale.x = s; k.position.set(s * 0.03, 0.04, -0.04); head.add(k); const e = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), glowMat('#ffffff')); e.position.set(s * 0.04, 0.03, 0.03); head.add(e); }
      h.add(m, head); this.root.add(h); const pos = (u, t, o) => { const a = u * f.serpent.loops * 6.2832 + t * 1.1, r = 0.72 - 0.16 * Math.sin(u * 3.1); return o.set(Math.cos(a) * r, 0.25 + 1.85 * u + 0.07 * Math.sin(t * 2 + u * 9), Math.sin(a) * r); };
      this.gear.push({ obj: h, inner: h, tick: t => { for (let i = 0; i < n; i++) { const u = i / n; pos(u, t, M.position); pos(u + 1 / n, t, v); const gap = v.distanceTo(M.position), w = 0.3 + 0.95 * Math.sin(Math.PI * Math.min(1, u * 0.75 + 0.12)); M.up.set(0, 1, 0); M.lookAt(v); M.scale.set(w, w, gap / 0.06 * 0.85); M.updateMatrix(); m.setMatrixAt(i, M.matrix); } m.instanceMatrix.needsUpdate = true; pos(1.02, t, head.position); h.updateWorldMatrix(true, false); head.lookAt(h.localToWorld(pos(1.06, t, v))); } });
    }
  }
  wave(kind, delay = 0) {
    const [c1, c2] = this.form.glow, g = new THREE.Group(); let tick;
    const M = (geo, c, o) => { const m = new THREE.Mesh(geo, glowMat(c, o, true)); m.renderOrder = 6; g.add(m); return m; };
    if (kind === 0) { for (let i = 0; i < 2; i++) M(new THREE.TorusGeometry(1, 0.035 - 0.015 * i, 6, 56).rotateX(Math.PI / 2), i ? c2 : c1, 0.9).position.y = 0.08 + i * 0.5; tick = u => g.scale.set(0.3 + 3.2 * ease(u), 1, 0.3 + 3.2 * ease(u)); }
    if (kind === 1) { M(new THREE.SphereGeometry(1, 28, 16), c1, 0.35); M(new THREE.IcosahedronGeometry(1.02, 2), c2, 0.35).material.wireframe = true; g.position.y = 1; tick = u => g.scale.setScalar(0.3 + 1.9 * ease(u)); }
    if (kind === 2) { M(new THREE.CylinderGeometry(0.5, 0.5, 9, 28, 1, true).translate(0, 4.5, 0), c1, 0.28); M(new THREE.CylinderGeometry(0.3, 0.3, 9, 24, 1, true).translate(0, 4.5, 0), c2, 0.28); tick = u => g.scale.set(0.3 + 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.1)), ease(Math.min(1, u * 2.5)), 0.3 + 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.1))); }
    if (kind === 3) { for (let i = 0; i < 14; i++) { const m = M(kite(1.6 + (i * 7 % 5) * 0.25, 0.05), i % 2 ? c1 : c2, 0.8); m.rotation.set(0, (i * 2.4) % 6.28, (i * 1.7) % 6.28); } g.position.y = 1.1; tick = u => g.scale.setScalar(0.25 + 1.5 * ease(u)); }
    if (kind === 4) { for (let i = 0; i < 4; i++) { const m = M(new THREE.PlaneGeometry(3, 0.10).translate(1.5, 0, 0), i % 2 ? c2 : c1, 0.85); m.rotation.set(-Math.PI / 2, 0, i * Math.PI / 2 + 0.78); m.position.y = 0.03; const n = M(kite(0.9, 0.12), c2, 0.7); n.position.set(Math.cos(i * 1.5708 + 0.78) * 0.9, 0, -Math.sin(i * 1.5708 + 0.78) * 0.9); n.rotation.z = Math.PI / 2; } tick = u => g.scale.set(0.2 + 1.3 * ease(u), 0.3 + ease(u) * 1.1, 0.2 + 1.3 * ease(u)); }
    if (kind === 5) { for (let i = 0; i < 3; i++) { const p = Array.from({ length: 20 }, (_, k) => { const a = k * 0.42 + i * 2.094, r = 0.35 + k * 0.045; return [Math.cos(a) * r, 0.05 + k * 0.10, Math.sin(a) * r]; }); M(taper(p, 0.035, 40), i % 2 ? c2 : c1, 0.9); } tick = u => { g.scale.setScalar(0.35 + 1.15 * ease(u)); g.rotation.y = -u * 5; }; }
    g.visible = false; this.root.add(g); this.waves.push({ g, tick, t: -delay, base: g.children.map(m => m.material.opacity) });
  }
  // stage 0 gather, 1 strain, 2 burst, 3 finish or holding the form
  stage(s) {
    const w = this.want;
    if (s === 0) Object.assign(w, { aura: 0.12, sigil: 1, pull: 1, bits: 0.6, gear: 0 });
    if (s === 1) Object.assign(w, { aura: 0.55, sigil: 1, pull: 0.55, bits: 1, gear: 0 });
    if (s === 2) { this.punch = 1; Object.assign(w, { aura: 1.25, sigil: 1, pull: 0, bits: 1, gear: 1 }); this.wave(this.form.burst[0], 0.10); this.wave(this.form.burst[1], 0.20); }
    if (s === 3) Object.assign(w, { aura: 1, sigil: 0, pull: 0, bits: 1, gear: 1 });
    if (s < 0) Object.assign(w, { aura: 0, sigil: 0, pull: 0, bits: 0, gear: 0 });
  }
  update(dt, pace = 1) {
    if (!this.form) return; const f = this.form, L = this.level, w = this.want; this.time += dt; const t = this.time;
    const go = (k, r) => { L[k] += (w[k] - L[k]) * (1 - Math.exp(-dt * r * pace)); }; go('aura', w.aura > 1 ? 16 : 4); go('sigil', 2.4); go('pull', 6); go('bits', 4); L.gear = THREE.MathUtils.clamp(L.gear + Math.sign(w.gear - L.gear) * dt * 2.1, 0, 1);
    for (const m of this.auras) { const u = m.material.uniforms; u.time.value = t * f.aura.speed; u.strength.value = m.userData.strength * this.dim; u.power.value = L.aura * (0.94 + 0.06 * Math.sin(t * 29)); m.visible = L.aura > 0.01; }
    const b = this.bits.material.uniforms; b.time.value = t * f.bits.speed; b.amount.value = L.bits * f.bits.count / this.max; b.pull.value = L.pull; this.bits.visible = L.bits > 0.02;
    const s = this.sigil.material.uniforms; s.time.value = t; s.show.value = L.sigil; this.sigil.visible = L.sigil > 0.01;
    this.punch *= Math.exp(-dt * 3.2); if (this.ctx) this.ctx.flow += (this.flow - this.ctx.flow) * (1 - Math.exp(-dt * 6));
    for (const s of this.shells) s.update(dt, Math.min(1, (s.giant ? L.gear * 0.9 : L.gear * 0.8 + L.aura * 0.2)) * (0.35 + 0.65 * L.gear), this.punch, s.giant ? 0.55 + 0.45 * this.dim : 0.5 + 0.5 * this.dim);
    if (this.idol) {                                               // the spirit's face rides on the ninja's own head, as big as the spirit
      const { g, H, at, fix } = this.idol, S = this.shells.find(s => s.giant), k = S.k, z = S.u.big.value * (0.72 + 0.28 * k) * (1 + 0.06 * this.punch), o = this.root.parent; g.visible = k > 0.02;
      if (g.visible) { H.bone.updateWorldMatrix(true, false); at.copy(o.matrixWorld).invert().multiply(H.bone.matrixWorld).multiply(fix); g.matrix.makeTranslation(0, 0.05 - 0.25 * z, -0.62).scale(new THREE.Vector3(z, z, z)).multiply(at); g.matrixWorldNeedsUpdate = true; g.traverse(m => { if (m.material) m.material.opacity = m.userData.o * k * S.strength * (0.55 + 0.45 * this.dim); }); }
    }
    this.gear.forEach((g, i) => { const k = pop(L.gear * 1.6 - Math.min(0.6, i * 0.07)); g.obj.visible = k > 0.002; if (!g.obj.visible) return; g.inner.scale.setScalar(Math.max(k, 1e-3)); g.tick?.(t, dt, 1 - Math.min(1, L.gear)); });
    if (this.bolts) {
      this.bolts.visible = L.aura > 0.3; const u = this.bolts.userData; u.next -= dt;
      if (u.next < 0) {
        u.next = 0.11 + 0.10 * Math.random(); const P = this.bolts.geometry.attributes.position; let k = 0; const a = new THREE.Vector3(), b2 = new THREE.Vector3(), n = new THREE.Vector3();
        for (let q = 0; q < f.bolts; q++) { const h = Math.random() * 6.28, R = 0.35 + 0.3 * Math.random(); a.set(Math.cos(h) * R, 0.1 + 0.9 * Math.random(), Math.sin(h) * R); const len = 6; for (let j = 0; j < 8; j++) { b2.copy(a); if (j < len) b2.add(n.set((Math.random() - 0.5) * 0.30, 0.10 + Math.random() * 0.14, (Math.random() - 0.5) * 0.30)); const z = 0.012 * (1 - j / 9); for (const [p, x] of [[a, -z], [a, z], [b2, z], [a, -z], [b2, z], [b2, -z]]) P.setXYZ(k++, p.x + x, p.y, p.z + x); a.copy(b2); } }
        P.needsUpdate = true;
      }
    }
    this.waves = this.waves.filter(v => { v.t += dt * pace; const u = v.t / 0.75; v.g.visible = u > 0 && u < 1; if (v.g.visible) { v.tick(u); v.g.children.forEach((m, i) => { m.material.opacity = v.base[i] * (1 - u) ** 1.3; }); } if (u < 1) return true; v.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); v.g.removeFromParent(); return false; });
  }
}
