// What makes each region of the open world its own: the colours of its sky and sun, how thick its air is, the mist that lies on its ground and how the finished picture is graded. What drifts through the air: makeDrift in swarm.js.
//   MOOD[biome]                       see below. biome numbers as in world.js
//   MIST                              shader code: misted(c, w, eye, d), the mist between the eye and a point w. Switched on with lK.z, like all light of the world
//   airMap(biomeAt, size)             a small picture of the whole land: the colour of the mist of every spot, and how much of it
//   const mood = makeMood(biomeAt);   mood.at(x, z, k)  mixes what lies around that spot, so that one walks from one region into the next without a line
import * as THREE from 'three';
import { LU } from './light.js';
// sky: horizon, middle, top. sun: its colour. haze: how thick the air is far away, 1 = clear day. light, shade: how strong sun and sky are. mist: colour and strength of what lies on the ground
// grade: tint, how colourful, what the dark parts lean to, contrast
const M = (sky, sun, haze, light, shade, mist, tint, rich, dark, contrast) => ({ sky: sky.map(c => new THREE.Color(c)), sun: new THREE.Color(sun), haze, light, shade, mist: [new THREE.Color(mist[0]), mist[1]], tint, rich, dark, contrast });
export const MOOD = [
  M(['#bfe8f6', '#58b4ec', '#1c69cc', ], '#fff4e2', 1, 1, 1, ['#cfeefa', 0.10], [0.98, 1.0, 1.03], 1.05, [-0.010, 0.004, 0.022], 0.03),                       // the sea: clear and blue
  M(['#d8eff2', '#66bdf2', '#2272d8'], '#fff0d0', 0.9, 1.06, 1, ['#e4f4e4', 0.12], [1.02, 1.01, 0.97], 1.08, [0.0, 0.006, 0.012], 0.07),                 // plains: a bright summer day
  M(['#b9dfc6', '#63b4b8', '#216f9c'], '#ffe9b0', 1.5, 1.02, 1.02, ['#9ccfae', 0.44], [0.98, 1.02, 0.95], 1.02, [-0.012, 0.012, 0.010], 0.09),           // whisperwood: green shade, mist between the trunks
  M(['#ffbd7c', '#ea7d52', '#7a3f7c'], '#ffce94', 1.7, 1.10, 1.04, ['#f0955e', 0.40], [1.05, 0.98, 0.92], 1.08, [0.022, -0.004, 0.014], 0.11),             // badlands: dust and a red sky
  M(['#ffe2a0', '#a9d4e2', '#3c8fd8'], '#ffe6ae', 1.6, 1.16, 1.02, ['#ffdc98', 0.42], [1.05, 1.01, 0.90], 0.98, [0.024, 0.010, -0.010], 0.06),              // desert: white heat, the distance swims
  M(['#eaf3fd', '#9cc4f2', '#3f74cc'], '#eef3ff', 1.9, 0.98, 1.06, ['#e2eefc', 0.44], [0.96, 1.0, 1.06], 0.90, [-0.008, 0.008, 0.040], 0.08),               // frostfang: cold blue shade, white air
  M(['#c4523a', '#5a2838', '#180f24'], '#ffa878', 2.0, 1.12, 1.22, ['#a8443a', 0.46], [1.06, 0.95, 0.90], 0.98, [0.034, -0.006, 0.006], 0.13),            // cinderlands: smoke lit from below
  M(['#d2f6d8', '#6fdcc4', '#1f90ac'], '#faffd4', 1.7, 1.0, 1.0, ['#bdeed8', 0.50], [0.96, 1.03, 1.0], 1.0, [-0.010, 0.014, 0.018], 0.07),                 // jade highlands: needles of rock standing in morning mist
  M(['#ffdce8', '#f3aed4', '#8488e4'], '#ffeae0', 1.3, 1.06, 1.12, ['#ffd2e2', 0.34], [1.04, 0.98, 1.01], 1.02, [0.018, -0.002, 0.020], 0.03),                  // blossom vale: soft and pink; its petals are in places.js
  M(['#c3a6ff', '#6a4bd0', '#1c1460'], '#e6d6ff', 1.9, 0.86, 0.92, ['#8f74e4', 0.48], [0.98, 0.95, 1.08], 1.08, [0.006, -0.010, 0.044], 0.11),            // violet hollows: a dusk that never ends
  M(['#cdeebc', '#6ac4ae', '#1c7690'], '#fff2b4', 2.0, 1.06, 1.06, ['#a2d6a0', 0.52], [0.99, 1.03, 0.92], 1.06, [-0.010, 0.014, 0.004], 0.10),             // drowned jungle: wet, green, hard to see far
];
const thinAir = new THREE.DataTexture(new Uint8Array(4), 1, 1); thinAir.needsUpdate = true;
Object.assign(LU, { airT: { value: thinAir }, mistK: { value: new THREE.Vector4() }, mistC: { value: new THREE.Color(1, 1, 1) } });      // mistK: how much, how fast it closes in with distance, how high it reaches
export const MIST = `uniform sampler2D airT;uniform vec4 mistK;uniform vec3 mistC;
    vec3 misted(vec3 c,vec3 w,vec3 eye,float d){if(mistK.x<=0.||d<6.)return c;vec4 a=textureLod(airT,w.xz/12288.+.5,0.);float up=max(w.y-eye.y-8.,0.);return mix(c,a.rgb*a.rgb*mistC,a.a*mistK.x*(1.-exp(-d*mistK.y))*exp(-up*mistK.z));}
    `;

// what the ground of a region is made of, for the near ground of the land shader. soilMap: r sand, g cracked rock, b forest floor, a crystal
const SOILS = { 4: [1, 0, 0, 0], 3: [0.25, 1, 0, 0], 6: [0, 1, 0, 0], 2: [0, 0, 1, 0], 10: [0, 0, 0.9, 0], 8: [0, 0, 0.35, 0], 9: [0, 0, 0, 1], 5: [0.55, 0, 0, 0] };
export function soilMap(biomeAt, size) {
  const N = 384, d = new Uint8Array(N * N * 4), C = size / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = SOILS[biomeAt((i + 0.5) * C - size / 2, (j + 0.5) * C - size / 2)]; if (q) for (let c = 0; c < 4; c++) d[(j * N + i) * 4 + c] = q[c] * 255; }
  const t = new THREE.DataTexture(d, N, N); Object.assign(t, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true }); return t;
}
// ripples the wind has drawn in sand, dry cracks in rock, fallen leaves and patches of moss under trees, veins of light in crystal ground. gn bends the normal
export const SOIL = `vec4 so=texture2D(soilT,uv);float k1=(1.-smoothstep(90.,240.,d))*flat_,k2=(1.-smoothstep(30.,110.,d))*flat_;
        if(so.r*k1>.02){float wv=ns(w.xz*.035)*7.+ns(w.xz*.16)*1.6,ph=dot(w.xz,vec2(.93,.37))*1.15+wv,s=sin(ph);c*=1.+so.r*k1*(.085*s-.05*smoothstep(.55,.95,s));gn+=vec2(.93,.37)*cos(ph)*.17*so.r*k1;}
        if(so.g*k1>.02){vec2 p=w.xz*.21+(vec2(ns(w.xz*.33),ns(w.zx*.31))-.5)*1.7,i=floor(p),f=p-i;float m1=9.,m2=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=g+vec2(hs(i+g+.5),hs(i+g+9.3))*.86-f;float e=dot(o,o);if(e<m1){m2=m1;m1=e;id=hs(i+g+3.1);}else if(e<m2)m2=e;}float ed=sqrt(m2)-sqrt(m1),ln=1.-smoothstep(.02,.075+.02*d/40.,ed);c*=1.+so.g*k1*((id-.5)*.15-.42*ln*smoothstep(.35,.6,ns(w.xz*.05)+.12));}
        if(so.b*k2>.02){float a1=ns(w.xz*.55),a2=ns(w.xz*3.1+7.),a3=ns(w.zx*5.3);c=mix(c,c*vec3(1.16,.92,.60),so.b*k2*.55*smoothstep(.48,.72,a1));c=mix(c,vec3(.34,.20,.07)*(.6+.8*a3),so.b*k2*.45*smoothstep(.70,.76,a2)*smoothstep(.35,.6,a1));c*=1.-so.b*k2*.12*smoothstep(.62,.7,a3);}
        if(so.a*k1>.02){float v1=abs(ns(w.xz*.12+ns(w.xz*.3)*.8)-.5),v2=abs(ns(w.zx*.31+3.)-.5);float ln=smoothstep(.030,.0,v1)+.5*smoothstep(.028,.0,v2)*smoothstep(.5,.7,ns(w.xz*.04));c+=vec3(.42,.20,1.)*ln*so.a*k1*(.30+.14*sin(time*1.4+w.x*.12));}`;

export function airMap(biomeAt, size) {
  const N = 192, raw = new Float32Array(N * N * 4), out = new Uint8Array(N * N * 4), C = size / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = MOOD[biomeAt((i + 0.5) * C - size / 2, (j + 0.5) * C - size / 2)].mist, o = (j * N + i) * 4; raw[o] = m[0].r; raw[o + 1] = m[0].g; raw[o + 2] = m[0].b; raw[o + 3] = m[1]; }
  // blurred, one way and then the other: about 200 steps from one region's air to the next
  const tmp = new Float32Array(raw.length), R = 4; for (const [from, to, sx, sy] of [[raw, tmp, 1, 0], [tmp, raw, 0, 1]]) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (let c = 0; c < 4; c++) { let s = 0; for (let q = -R; q <= R; q++) s += from[(Math.min(N - 1, Math.max(0, j + q * sy)) * N + Math.min(N - 1, Math.max(0, i + q * sx))) * 4 + c]; to[(j * N + i) * 4 + c] = s / (2 * R + 1); }
  for (let i = 0; i < raw.length; i++) out[i] = (i % 4 === 3 ? raw[i] : Math.sqrt(raw[i])) * 255; const t = new THREE.DataTexture(out, N, N); Object.assign(t, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true }); LU.airT.value = t; return t;
}

export function makeMood(biomeAt) {
  const zero = () => ({ sky: [0, 1, 2].map(() => new THREE.Color(0, 0, 0)), sun: new THREE.Color(0, 0, 0), haze: 0, light: 0, shade: 0, rich: 0, contrast: 0, tint: [0, 0, 0], dark: [0, 0, 0] }), want = zero(), now = zero(), spots = [[0, 0, 3]]; for (let i = 0; i < 12; i++) { const r = i % 2 ? 110 : 230; spots.push([Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r, i % 2 ? 1.5 : 1]); } const all = spots.reduce((s, q) => s + q[2], 0); let fresh = true;
  const add = (o, m, w) => { for (let i = 0; i < 3; i++) { o.sky[i].r += m.sky[i].r * w; o.sky[i].g += m.sky[i].g * w; o.sky[i].b += m.sky[i].b * w; o.tint[i] += m.tint[i] * w; o.dark[i] += m.dark[i] * w; } o.sun.r += m.sun.r * w; o.sun.g += m.sun.g * w; o.sun.b += m.sun.b * w; for (const n of ['haze', 'light', 'shade', 'rich', 'contrast']) o[n] += m[n] * w; }, scale = (o, k) => { for (let i = 0; i < 3; i++) { o.sky[i].multiplyScalar(k); o.tint[i] *= k; o.dark[i] *= k; } o.sun.multiplyScalar(k); for (const n of ['haze', 'light', 'shade', 'rich', 'contrast']) o[n] *= k; };
  return { now, reset() { fresh = true; }, at(x, z, k) { scale(want, 0); for (const [dx, dz, w] of spots) add(want, MOOD[biomeAt(x + dx, z + dz)], w / all); if (fresh) k = 1; fresh = false; scale(now, 1 - k); add(now, want, k); return now; } };
}

// ---------- in the air: a few hundred specks in a box round the camera, moved on the graphics chip. fall: speed in x, y, z. wag: how much they swing. size, long: how big, and how stretched. low: they stay near the ground
