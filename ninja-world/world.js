// The land, sea, sky, clouds and plants. Everything is generated from height.png, ground.jpg and world.json.
//   const world = await loadWorld();  scene.add(world.group);
//   world.heightAt(x, z)            ground height in metres (sea level is 0, the ninja is about 2 tall)
//   world.floorAt(x, z, y)          the surface under a point, counting rooftops, rock towers and floating islands
//   world.pushOut(pos, radius)      keeps a point out of walls, towers and trunks
//   world.footing / world.shove     the same two, counting the boulders around the camera as well
//   world.biomeAt(x, z)             0 sea, 1 plains, 2 forest, 3 badlands, 4 desert, 5 snow, 6 volcano, 7 jade, 8 blossom, 9 crystal, 10 jungle
//   world.update(dt, camera)        every frame
//   world.land                      the raw height map, plants and giants, for scars.js, which changes them
import * as THREE from 'three';
import { Kit, matFor, propMaterial, rng, xf } from './kit.js';
import { newGrade } from './film.js';
import { Shape, Roofs } from './surface.js';
import { LU, LIGHT, NOISE } from './light.js';
import { GU, GLEAM } from './gleam.js';
import { SU, SWELL, SIDES } from './swell.js';
import { RU, RIPPLE } from './ripple.js';
import { makeMeadow } from './meadow.js';
import { tile, TILE, FINE, SLOPE } from './relief.js';
import { flora } from './flora.js';
import { loadShade } from './shade.js';
import { HEAT } from './blackbody.js';
import { STRATA } from './stuff.js';
import { MIST, airMap, soilMap, SOIL, makeMood, MOOD } from './region.js';
import { gfx } from './gfx.js';
import { Nearby } from './nearby.js';
import { Sight, behind } from './sight.js';

const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load ' + src)); i.src = src; });
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const BIOMES = ['The Open Sea', 'Windmeadow Plains', 'Whisperwood', 'Rustfang Badlands', 'Sunscar Desert', 'Frostfang Range', 'The Cinderlands', 'Jade Highlands', 'Blossom Vale', 'Violet Hollows', 'Drowned Jungle'];

export async function loadWorld(onProgress = () => {}) {
  const info = await (await fetch('world.json')).json(), S = info.size, HALF = S / 2;
  const [hi, gi] = await Promise.all([image('height.png'), image('ground.jpg'), loadShade()]); onProgress('Raising the mountains');
  const N = hi.width, CELL = S / N, H = new Float32Array(N * N), B = new Uint8Array(N * N);
  { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(hi, 0, 0); const d = x.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) { H[i] = info.lo + (d[i * 4] * 256 + d[i * 4 + 1]) / 65535 * (info.hi - info.lo); B[i] = d[i * 4 + 2]; } }
  // red and green hold the slope, blue how burnt the ground is, alpha holds the depth of the water
  const nd = new Uint8Array(N * N * 4), SL = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, gx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) / (2 * CELL), gz = (H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (2 * CELL), l = 1 / Math.hypot(gx, 1, gz); SL[k] = Math.hypot(gx, gz); nd[k * 4] = (-gx * l * 0.5 + 0.5) * 255; nd[k * 4 + 1] = (-gz * l * 0.5 + 0.5) * 255; nd[k * 4 + 3] = clamp((H[k] + 40) / 50, 0, 1) * 255; }
  const hTex = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); hTex.needsUpdate = true;
  const nTex = new THREE.DataTexture(nd, N, N); Object.assign(nTex, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  const gTex = new THREE.Texture(gi); Object.assign(gTex, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });

  // small bumps from relief.js: how high they are at each spot (0 until everything in the world has found its place), times one repeating square of noise
  const rough = new Uint8Array(N * N), fine = tile(), rTex = new THREE.DataTexture(rough, N, N, THREE.RedFormat), fTex = new THREE.DataTexture(fine, 256, 256); Object.assign(rTex, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true }); Object.assign(fTex, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  const roughAt = (x, z) => { const u = clamp((x + HALF) / CELL - 0.5, 0, N - 1.001), v = clamp((z + HALF) / CELL - 0.5, 0, N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * N + i; return ((rough[n] * (1 - f) + rough[n + 1] * f) * (1 - g) + (rough[n + N] * (1 - f) + rough[n + N + 1] * f) * g) / 255 * FINE; };
  const fineAt = (x, z) => { const u = x / TILE * 256 - 0.5, v = z / TILE * 256 - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => fine[((j + b & 255) * 256 + (i + a & 255)) * 4]; return ((q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g) / 127.5 - 1; };
  const bumps = (x, z) => Math.sin(x * 0.093 + Math.sin(z * 0.061) * 1.7) * Math.sin(z * 0.087 + Math.sin(x * 0.053) * 1.9);
  const texel = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)], cellOf = v => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
  const heightAt = (x, z) => {
    const u = (x + HALF) / CELL - 0.5, v = (z + HALF) / CELL - 0.5, i = Math.round(u), j = Math.round(v), f = u - i, g = v - j;
    const a = 0.5 * (0.5 - f) ** 2, b = 0.75 - f * f, c = 0.5 * (0.5 + f) ** 2; let h = 0;
    for (let k = -1; k < 2; k++) h += (k < 0 ? 0.5 * (0.5 - g) ** 2 : k ? 0.5 * (0.5 + g) ** 2 : 0.75 - g * g) * (a * texel(i - 1, j + k) + b * texel(i, j + k) + c * texel(i + 1, j + k));
    const r = roughAt(x, z); return h + 0.5 * bumps(x, z) * clamp((h - 3) / 12, 0, 1) + (r && r * fineAt(x, z));
  };
  const rawBiome = (x, z) => B[cellOf(z) * N + cellOf(x)], biomeAt = (x, z) => Math.abs(x) > HALF || Math.abs(z) > HALF ? 0 : rawBiome(x, z) & 15, slopeAt = (x, z) => SL[cellOf(z) * N + cellOf(x)], burntAt = (x, z) => nd[(cellOf(z) * N + cellOf(x)) * 4 + 2] / 255;

  // ---------- solid things, stored in a coarse grid: upright cylinders, or with a shape (surface.js) exactly what is drawn. A shape's r is only its rough size, for those who keep a distance
  const solids = new Map(), G = 128, key = (a, b) => a * 4096 + b;
  const solid = (x, z, r0, y0, y1, more) => { const s = { x, z, r: r0, y0, y1, ...more }, r = Math.max(r0, more?.reach || 0); for (let a = Math.floor((x - r) / G); a <= Math.floor((x + r) / G); a++) for (let b = Math.floor((z - r) / G); b <= Math.floor((z + r) / G); b++) { const k = key(a, b); if (!solids.has(k)) solids.set(k, []); solids.get(k).push(s); } return s; }, unsolid = s => { for (const L of solids.values()) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } };
  const near = (x, z) => solids.get(key(Math.floor(x / G), Math.floor(z / G))) || [];
  let bump = null;   // extra ground somewhere for a while, like the rim of a crater
  const STEP = 2.2, roofs = new Roofs();   // how high one steps up; roofs of landmarks need less of a step, so nobody pops up through them from below
  const topOf = (s, x, z, y) => s.shape.top(s.m, x, z, y + (s.hollow ? 1.2 : STEP));
  const floorAt = (x, z, y = 1e5) => { let f = heightAt(x, z); if (bump) f += bump(x, z); for (const s of near(x, z)) { if (s.shape) f = Math.max(f, topOf(s, x, z, y)); if ((!s.shape || s.hollow) && y >= s.y1 - STEP && s.y1 > f && (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r) f = s.y1; } return Math.max(f, roofs.top(x, z, y + 1.2)); };
  const pushOut = (p, r = 0.5) => { let hit = false; for (const s of near(p.x, p.z)) { if (s.shape && !s.hollow) { if (s.shape.push(s.m, p, p.y + STEP, r)) hit = true; continue; } if (p.y >= s.y1 - 2.2 || p.y + 1.8 < s.y0) continue; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r; if (d < m) { const k = m / (d || 1); p.x = s.x + dx * k; p.z = s.z + dz * k; hit = true; } } return hit; };
  const inside = (s, x, y, z) => s.shape && !s.hollow ? s.shape.inside(s.m, x, y + 0.3, z) : y > s.y0 && y < s.y1 && (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r;
  // the top of a rock tower or a great tree at that spot, if somebody at height y could stand on it
  const towerAt = (x, z, y) => { let f = -Infinity; for (const s of near(x, z)) if (s.giant) f = Math.max(f, topOf(s, x, z, y)); return f; };
  // boulders come and go with the plants around the camera, so they count only for those who are near it: footing and shove are floorAt and pushOut with boulders
  const BM = new THREE.Matrix4(), boulders = (x, z, f) => { const c = plants.cell, R = boulder.R * 4.3; for (let a = Math.floor((x - R) / c); a <= Math.floor((x + R) / c); a++) for (let b = Math.floor((z - R) / c); b <= Math.floor((z + R) / c); b++) { const q = plants.cache.get(key(a, b))?.rock; if (!q) continue; for (let m = q.m, i = 0; i < m.length; i += 16) if (m[i + 5] && (m[i + 12] - x) ** 2 + (m[i + 14] - z) ** 2 < (boulder.R * m[i + 5] + 1) ** 2) f(BM.fromArray(m, i)); } };
  const footing = (x, z, y = 1e5) => { let f = floorAt(x, z, y); boulders(x, z, m => { f = Math.max(f, boulder.top(m, x, z, y + STEP)); }); return f; };
  const shove = (p, r = 0.5) => { let hit = pushOut(p, r); boulders(p.x, p.z, m => { if (boulder.push(m, p, p.y + STEP, r)) hit = true; }); return hit; };

  // ---------- shared shading
  const sunDir = new THREE.Vector3(...info.sun), group = new THREE.Group();
  LU.sunDir.value = sunDir; const U = { ...LU, ...GU, ...SU, ...RU, mirror: { value: null }, mirM: { value: new THREE.Matrix4() }, mirK: { value: 0 }, hor: { value: MOOD[1].sky[0].clone() }, mid: { value: MOOD[1].sky[1].clone() }, top: { value: MOOD[1].sky[2].clone() }, haze: { value: 0.000165 }, hMap: { value: hTex }, nMap: { value: nTex }, gMap: { value: gTex }, rMap: { value: rTex }, fMap: { value: fTex }, eye: { value: 100 }, shade: { value: new THREE.Vector4(0, 0, 1, 0) }, amb: { value: 1 }, night: { value: 0 }, stars: { value: 1 }, omen: { value: new THREE.Vector4(1, 1, 1, 0) }, waves: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    // the newest scars still glow: from (x, z) to (x, z), then width and strength, then colour. part: a strip of sea pushed aside, from, to, and its half width
    hot: { value: [0, 1, 2].map(() => new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) }, hotK: { value: [0, 1, 2].map(() => new THREE.Vector2(1, 0)) }, hotC: { value: [0, 1, 2].map(() => new THREE.Color('#ff7a2c')) }, part: { value: new THREE.Vector4(1e6, 1e6, 1e6, 1e6) }, partW: { value: 0 } };
  const common = `precision highp float;precision highp sampler2D;uniform float time,haze,eye,amb,night,stars;uniform vec3 sunDir,hor,mid,top,sunCol;uniform sampler2D nMap,gMap;uniform vec4 shade;const float S=${S.toFixed(1)};
    ${NOISE}
    float toSeg(vec2 p,vec4 s){vec2 a=p-s.xy,b=s.zw-s.xy;return length(a-b*clamp(dot(a,b)/max(dot(b,b),.001),0.,1.));}
    ${MIST}
    vec3 fogged(vec3 c,float d){float f=d*haze;return mix(c,hor,1.-exp(-f*f));}
    // with the mist of the region the point w lies in
    vec3 fogged(vec3 c,float d,vec3 w){return fogged(misted(c,w,cameraPosition,d),d);}`; airMap(biomeAt, S); U.soilT = { value: soilMap(biomeAt, S) };

  // ---------- land: one small grid, drawn many times, finer near the camera, with each size blending into the next
  const LEAF = 96, LEVELS = 8, Q = 32, range = Array.from({ length: LEVELS }, (_, l) => LEAF * 2 ** l * 2.7);
  const patch = new THREE.InstancedBufferGeometry(), pv = [], pi = [], MAXP = 700; for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) pv.push(i, 0, j);
  for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const a = j * (Q + 1) + i, b = a + 1, c = a + Q + 1, d = c + 1; pi.push(a, c, b, b, c, d); }
  patch.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); patch.setIndex(pi); const pa = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4); pa.setUsage(THREE.DynamicDrawUsage); patch.setAttribute('at', pa);
  const shape = `
      float tx(ivec2 p){return texelFetch(hMap,clamp(p,ivec2(0),ivec2(${N - 1})),0).r;}
      float land(vec2 p){vec2 u=(p+${HALF.toFixed(1)})/${CELL.toFixed(4)}-.5,i=floor(u+.5),f=u-i;ivec2 c=ivec2(i);vec3 a=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)),b=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
        float h=b.x*dot(a,vec3(tx(c+ivec2(-1,-1)),tx(c+ivec2(0,-1)),tx(c+ivec2(1,-1))))+b.y*dot(a,vec3(tx(c+ivec2(-1,0)),tx(c),tx(c+ivec2(1,0))))+b.z*dot(a,vec3(tx(c+ivec2(-1,1)),tx(c+ivec2(0,1)),tx(c+ivec2(1,1))));
        return h+.5*sin(p.x*.093+sin(p.y*.061)*1.7)*sin(p.y*.087+sin(p.x*.053)*1.9)*clamp((h-3.)/12.,0.,1.);}
      // far away the bumps are read from a smaller copy of the tile, as the grid there is too wide for them. It hangs on the distance alone, so neighbouring squares agree
      float bump(vec2 p){float d=length(vec3(p-cameraPosition.xz,eye));return textureLod(rMap,p/${S.toFixed(1)}+.5,0.).r*${FINE.toFixed(1)}*(textureLod(fMap,p/${TILE.toFixed(1)},max(0.,log2(max(d,1.)/190.))).r*2.-1.);}`;
  const landMat = new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `precision highp float;precision highp sampler2D;uniform sampler2D hMap,rMap,fMap;uniform float eye;attribute vec4 at;varying vec3 w;
      ${shape}
      void main(){vec2 g=position.xz;float s=at.z/${Q.toFixed(1)};vec2 p=at.xy+g*s;float d=length(vec3(p-cameraPosition.xz,eye)),k=clamp((d-at.w*.72)/(at.w*.26),0.,1.);
        g-=fract(g*.5)*2.*k;p=at.xy+g*s;w=vec3(p.x,land(p)+bump(p),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: common + LIGHT + GLEAM + HEAT + STRATA + `uniform sampler2D rMap,fMap,soilT;uniform vec4 hot[3];uniform vec2 hotK[3];uniform vec3 hotC[3];varying vec3 w;void main(){vec2 uv=w.xz/S+.5;vec3 c=texture2D(gMap,uv).rgb,gr=c;vec4 q=texture2D(nMap,uv);vec3 n;n.xz=q.rg*2.-1.;n.y=sqrt(max(.02,1.-dot(n.xz,n.xz)));
      float d=distance(w,cameraPosition),near=1.-smoothstep(60.,420.,d),close=1.-smoothstep(12.,90.,d),flat_=smoothstep(.72,.86,n.y);
      // every noise only where it can be seen: this runs for half of all dots on the screen
      if(near*flat_>0.){float a=ns(w.xz*.11)+.5*ns(w.xz*.31);c*=1.+near*flat_*(.16*smoothstep(.72,.78,a)-.13*smoothstep(.52,.46,a));if(close>0.){float b=ns(w.xz*1.7+a*3.);c*=1.+close*flat_*(.13*step(.70,b)-.10*step(b,.26));}}
      float cliff=(1.-smoothstep(.62,.80,n.y))*(1.-smoothstep(400.,2200.,d));if(cliff>0.){float snowy=smoothstep(.55,.78,min(c.r,min(c.g,c.b)));c*=mix(vec3(1.),strata(w,.03+d*.0011),cliff*(1.-.7*snowy));}
      vec2 gn=vec2(0.);if(d<240.){${SOIL}}
      // broken ground: torn-up earth with a ragged edge and cracks, and embers in the cracks while it is fresh
      float ember=0.;vec3 emberC=vec3(0.);if(q.b>.03){float e1=ns(w.xz*.09),e2=ns(w.xz*.42),bk=q.b+(e1-.5)*.34+(e2-.5)*.16,torn=smoothstep(.20,.34,bk),burnt=smoothstep(.48,.66,bk),deep=smoothstep(.80,.99,q.b+(e1-.5)*.12);
        vec3 g=vec3(dot(c,vec3(.4,.45,.15)));c=mix(c,mix(c,g,.35)*vec3(.80,.62,.50),torn);c=mix(c,vec3(.125,.088,.092)+g*.15,burnt*.88);c*=1.-.42*deep;c*=1.+.35*smoothstep(.30,.36,bk)*(1.-smoothstep(.42,.50,bk));c*=1.-torn*(1.-burnt)*.22*step(.62,e2);
        float cr=abs(ns(w.xz*.13+e1*2.)-.5),c2=abs(ns(w.xz*.55+e2*1.6)-.5),fine=1.-smoothstep(90.,320.,d);float line=max(smoothstep(.045,.012,cr),smoothstep(.06,.015,c2)*fine*.8)*torn;c*=1.-.62*line;
        for(int i=0;i<3;i++){float k=hotK[i].y;if(k>.005){float f=(1.-smoothstep(.35,1.05,toSeg(w.xz,hot[i])/hotK[i].x))*k;float g2=line*f*(.75+.25*sin(time*3.+w.x*.2+w.z*.13))+deep*f*f*.22*smoothstep(.45,.8,e2);emberC+=mix(hotC[i],blaze(950.+2700.*f*f),.35+.65*line*f)*g2;ember+=g2;}}}
      // the noise of relief.js: big patches of warmer and cooler ground, and light and shade on the small bumps
      float ro=texture2D(rMap,uv).r*${FINE.toFixed(1)},p1=texture2D(fMap,w.xz/2900.+.37).a,p2=texture2D(fMap,w.zx/610.).a,pt=p1*.55+p2*.45+(ns(w.xz*.05)-.5)*.05,on=smoothstep(0.,.45,ro),hi=max(c.r,max(c.g,c.b)),sat=smoothstep(.12,.45,1.-min(c.r,min(c.g,c.b))/max(hi,.01));c*=1.+on*(mix(vec3(-.05,-.02,.02),vec3(.24,.10,-.12),sat)*(.5*smoothstep(.53,.55,pt)+.5*smoothstep(.60,.62,pt))-vec3(.24,.12,.06)*(.5*smoothstep(.47,.45,pt)+.5*smoothstep(.40,.38,pt)));
      vec2 g1=texture2D(fMap,w.xz/${TILE.toFixed(1)}).gb*2.-1.,g2=texture2D(fMap,w.zx/137.).bg*2.-1.;n.xz-=(g1+g2*.4*near)*1.3*ro*${SLOPE.toFixed(2)};n.xz+=gn;n=normalize(n);
      // rock is folded into ridges, each with smaller ridges on it (a ridged fractal, read from the same tile): a sharp bright edge, a dark crack below it
      float rk=max(smoothstep(.90,.72,n.y)*.8,smoothstep(1.3,1.9,ro)*smoothstep(.97,.88,n.y))*(1.-smoothstep(600.,2400.,d));if(rk>.02){float f2=1.-smoothstep(70.,420.,d);vec4 r1=texture2D(fMap,w.xz/310.+vec2(.13,.71)+w.y*.0006),r2=texture2D(fMap,w.zx/71.+w.y*.0021);vec2 k=vec2(r1.r,r2.r)*2.-1.,e=1.-abs(k);
        float h=e.x*e.x*.65+e.y*e.y*e.x*.5*f2;n.xz+=rk*((r1.gb*2.-1.)*sign(k.x)*e.x*.62+(r2.gb*2.-1.).yx*sign(k.y)*e.y*e.x*.42*f2);n=normalize(n);c*=1.+rk*(.20*smoothstep(.62,.95,h)-.26*smoothstep(.34,.10,h));}
      float l=dot(n,sunDir),r=.34*smoothstep(-.02,.06,l)+.36*smoothstep(.30,.38,l)+.24*smoothstep(.62,.72,l);
      vec4 ld=landAt(w);float sun_=sunOn(w,ld,false,l);
      vec3 lit=mix(1.,ld.g,lK.z)*mix(vec3(.50,.50,.62),mix(vec3(1.),hor,.25),.35)*.62*amb*mix(vec3(1.),vec3(.72,.86,1.35),night)+sunCol*r*.74*sun_;if(lampP[0].w>0.)lit+=lampOn(w,n)*.9;c*=lit;
      float sd=length(w.xz-shade.xy)/shade.z;c*=1.-shade.w*(1.-.55*lK.y*(1.-night))*(1.-smoothstep(mix(.75,.25,lK.y),1.,sd));c+=(c*.8+.05)*sunCol*dance(w,n.y,1.,d)*(.25+.75*sun_)*1.5;
      // wet sand along the water and wet ground in the rain darken and shine; snow glitters
      if(d<700.){vec3 V=(cameraPosition-w)/d;float nr=1.-smoothstep(250.,700.,d),shore=smoothstep(2.3,.7,w.y+.6*ns(w.xz*.21))*smoothstep(-.6,.1,w.y),pud=gWet*(1.-smoothstep(30.,150.,d))*smoothstep(.80,.97,n.y)*(.35+.65*smoothstep(.50,.62,ns(w.xz*.16)*.7+ns(w.xz*.7)*.3)),wt=max(shore,pud)*nr;
        if(wt>.01){vec3 g=shineOf(normalize(mix(n,vec3(0.,1.,0.),.6)),V,vec3(0.),0.,mix(.55,.16,wt),sun_);c=c*(1.-.42*wt)+g*wt*1.25;}
        float snow=smoothstep(.62,.80,min(gr.r,min(gr.g,gr.b)))*(1.-smoothstep(20.,85.,d));if(snow>.01){vec2 k=floor(w.xz*9.);float h=hs(mod(k,811.)),tw=smoothstep(.94,1.,sin(h*400.+dot(V.xz,vec2(37.,51.))*3.));c+=snow*step(.93,h)*tw*sunCol*sun_*.8;}}
      c=deep(c,w,cameraPosition);c=mix(c,vec3(0.),min(.8,ember))+emberC*1.25;
      gl_FragColor=vec4(fogged(c,d,w),1.-.8*min(1.,ember));
      #include <colorspace_fragment>
      }` });
  const land = new THREE.Mesh(patch, landMat); land.frustumCulled = false; land.renderOrder = 2; group.add(land);      // after what stands on it, and the sky after that: what is hidden is not painted
  // lowest and highest ground in every square, so hidden squares can be skipped
  const bounds = []; for (let l = 0; l < LEVELS; l++) { const n = 128 >> l, a = new Float32Array(n * n * 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let lo = 1e9, up = -1e9; if (!l) { const k = N / n; for (let b = -1; b <= k; b++) for (let c = -1; c <= k; c++) { const h = texel(i * k + c, j * k + b); lo = Math.min(lo, h); up = Math.max(up, h); } } else for (const o of [0, 1, n * 2, n * 2 + 1]) { const q = ((j * 2) * n * 2 + i * 2 + o) * 2; lo = Math.min(lo, bounds[l - 1][q]); up = Math.max(up, bounds[l - 1][q + 1]); } a[(j * n + i) * 2] = lo; a[(j * n + i) * 2 + 1] = up; } bounds.push(a); }
  const frustum = new THREE.Frustum(), box = new THREE.Box3(), pm = new THREE.Matrix4(); let count = 0, cx = 0, cz = 0, ey = 0;
  // half: for the mirror in the sea, coarser and without what lies under water
  let half = false, wet = false, put_ = pa.array; const pick = (i, j, l) => {
    const size = LEAF * 2 ** l, x = i * size - HALF, z = j * size - HALF, n = 128 >> l, q = (j * n + i) * 2; box.min.set(x, bounds[l][q] - 1, z); box.max.set(x + size, bounds[l][q + 1] + 1, z + size); if (!frustum.intersectsBox(box)) return;
    if (half ? bounds[l][q + 1] < 0 : bounds[l][q + 1] < -45) { if (!half && Math.hypot(Math.max(x - cx, 0, cx - x - size), Math.max(z - cz, 0, cz - z - size)) < 700 + ey * 25) wet = true; return; }                       // deep sea floor is never seen
    const dx = Math.max(x - cx, 0, cx - x - size), dz = Math.max(z - cz, 0, cz - z - size), d = Math.hypot(dx, dz, ey);
    if (!half && !wet && l < 3 && bounds[l][q] < 0 && d < 420 + ey * 25) wet = true;      // water so near, or seen from so high up, that a mirror in it shows
    const z_ = half ? 0.4 : 1; if (l === 0 || d > range[l - 1] * z_) { if (count < MAXP) { put_.set([x, z, size, range[l] * z_], count * 4); count++; } return; }
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) pick(i * 2 + a, j * 2 + b, l - 1);
  };

  // the land in the mirror is a drawing of its own, with its own squares
  const patch2 = new THREE.InstancedBufferGeometry(), pa2 = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4); pa2.setUsage(THREE.DynamicDrawUsage); patch2.setAttribute('position', patch.attributes.position); patch2.setIndex(patch.index); patch2.setAttribute('at', pa2); const land2 = new THREE.Mesh(patch2, landMat); land2.frustumCulled = false; land2.visible = false; land2.renderOrder = 2; group.add(land2);
  const mirrored = (camera, on) => { land.visible = !on; land2.visible = on; const V_ = result.vapor; if (V_) { if (on) { V_.userData.was = V_.visible; V_.visible = false; } else V_.visible = V_.userData.was; } sky.position.set(0, 0, 0); if (!on) return; const c = count; frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); count = 0; half = true; put_ = pa2.array; pick(0, 0, LEVELS - 1); patch2.instanceCount = count; pa2.clearUpdateRanges(); pa2.addUpdateRange(0, count * 4); pa2.needsUpdate = true; count = c; half = false; put_ = pa.array; };

  // ---------- sea, rivers and lakes share one sheet at height 0
  // rings of corners, close together near the camera and wide apart far away, so that the waves (swell.js) have a shape there and not only a shade
  const water = () => { const R = 58, T = 96, p = [0, 0, 0], ix = []; for (let i = 0; i < R; i++) { const r = 1.6 * (26000 / 1.6) ** (i / (R - 1)); for (let j = 0; j < T; j++) { const a = (j + (i & 1) * 0.5) / T * Math.PI * 2; p.push(Math.sin(a) * r, 0, Math.cos(a) * r); } }
    const at = (i, j) => 1 + i * T + j % T; for (let j = 0; j < T; j++) ix.push(0, at(0, j), at(0, j + 1)); for (let i = 0; i < R - 1; i++) for (let j = 0; j < T; j++) { const o = i & 1, a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1); if (o) ix.push(a, d, b, a, c, d); else ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  const DEEP = 'float depthAt(vec2 uv){return max(abs(uv.x-.5),abs(uv.y-.5))>.499?40.:40.-textureLod(nMap,uv,0.).a*50.;}';
  const sea = new THREE.Mesh(water(), new THREE.ShaderMaterial({ uniforms: U, transparent: true,
    vertexShader: `precision highp float;precision highp sampler2D;uniform sampler2D nMap;uniform vec4 shade;varying vec3 w;varying float hi;const float S=${S.toFixed(1)};${SWELL}${DEEP}
      void main(){w=(modelMatrix*vec4(position,1.)).xyz;hi=0.;float r=length(position.xz);if(swK>0.&&r<1500.){float gap=r*.11,open=smoothstep(2.,17.,depthAt(w.xz/S+.5));
          hi=(textureLod(swA,w.xz/${SIDES[0].toFixed(1)},max(0.,log2(gap/${(SIDES[0] / 128).toFixed(3)}))).r+textureLod(swB,swR*w.xz/${SIDES[1].toFixed(1)},max(0.,log2(gap/${(SIDES[1] / 128).toFixed(3)}))).r)*swK*open*(1.-smoothstep(700.,1500.,r));
          // water stays flat where somebody stands on it
          hi*=smoothstep(2.,14.,distance(w.xz,shade.xy));w.y+=hi;}
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: common + LIGHT + SWELL + RIPPLE + DEEP + `uniform sampler2D mirror;uniform highp mat4 mirM;uniform float mirK;uniform vec4 part,omen,waves[4];uniform float partW;varying vec3 w;varying float hi;void main(){float gap=partW>.1?toSeg(w.xz,part)-partW*(.86+.28*ns(w.xz*.08+time*.5)):1e3;if(gap<0.)discard;vec2 uv=w.xz/S+.5;float dep=max(abs(uv.x-.5),abs(uv.y-.5))>.499?40.:40.-texture2D(nMap,uv).a*50.;float d=distance(w,cameraPosition);
      vec2 p=w.xz;float t=time,n1=ns(p*.045+t*.12),n2=ns(p*.11-t*.17+n1*2.);
      // the slope of the water here: long waves only where it is deep, short ones everywhere, and ripples close by
      float open=smoothstep(1.,16.,dep),near=1.-smoothstep(40.,260.,d);vec4 qa=texture2D(swA,p/${SIDES[0].toFixed(1)}),qb=texture2D(swB,swR*p/${SIDES[1].toFixed(1)}),qc=texture2D(swB,(p*swR*3.7+vec2(3.,7.))/${SIDES[1].toFixed(1)});
      vec2 big=(qa.yz*open+(qb.yz*swR)*mix(.30,1.,open))*swK,sl=big+(swR*qc.yz)*(.55*near+.25)*swK;vec3 ri3=rippled(p);sl+=ri3.xy*2.6;vec3 n=normalize(vec3(-sl.x*1.25,1.,-sl.y*1.25)),v=normalize(cameraPosition-w);
      float way=dep/sqrt(1.-(1.-v.y*v.y)*.565);vec3 c=mix(vec3(.012,.165,.36),vec3(.16,.72,.66),exp(-vec3(.34,.085,.060)*dep))*mix(1.,amb,.8);
      // painted in two tones, the side of a wave that looks to the sun and the one that looks away, and a crest is thin enough to let the light through
      float face_=dot(mix(qa.yz*open*swK*1.25,big,1.-.8*smoothstep(50.,200.,d)),-sunDir.xz),tone=smoothstep(-.015,.03,face_)-.5;c*=1.+swK*(.30*tone*open+.10*tone)*(1.-smoothstep(500.,2600.,d));c=mix(c,c*1.3+.015,smoothstep(.50,.56,n1*.6+n2*.4)*mix(.5,.25,min(1.,swK)));
      float crest=smoothstep(.15,1.05,(qa.r+qb.r)*swK)*open,back_=pow(max(dot(-v,normalize(sunDir*vec3(1.,.35,1.))),0.),3.);c+=vec3(.02,.34,.30)*crest*amb*(.32+.9*back_)*(1.-smoothstep(500.,1800.,d));
      float ndv=max(dot(n,v),0.),fr=pow(1.-ndv,4.);float sun_=sunOn(vec3(p.x,0.,p.y),landAt(w),false);c*=mix(1.,.62+.38*sun_,1.-fr);
      // what stands on the shore, the sky and the fighters lie upside down in the water, bent by every wave: long streaks from afar, whole pictures from near
      vec3 rf=mix(mid,hor,.4);float rk=fr*.6;if(mirK>0.){vec4 m=mirM*vec4(p.x,0.,p.y,1.);vec2 mu=m.xy/m.w*.5+.5,wob=(viewMatrix*vec4(n.x,0.,n.z,0.)).xy*vec2(.10,.16)*smoothstep(0.,30.,d)+vec2(n2-.5,n1-.5)*vec2(.010,.035)*smoothstep(2.,40.,d);mu=clamp(mu+wob,.002,.998);vec3 q=texture2D(mirror,mu).rgb;rf=q*q*(q*.305+.682)+q*.0125;rk=mix(.12,.80,pow(1.-ndv,2.6))*smoothstep(0.,2.5,dep);}c=mix(c,rf,rk);
      // the sun on the water: a road of sparks towards it. Far away many waves share one dot, so the road grows wider and softer there
      vec3 hv=normalize(v+sunDir);float far_=smoothstep(60.,900.,d),nh=max(dot(normalize(vec3(n.x*1.5,n.y,n.z*1.5)),hv),0.),glit=pow(nh,mix(520.,70.,far_));c+=sunCol*(smoothstep(.30,.55,glit)*mix(1.1,.35,far_)+glit*.30)*sun_*(1.-.6*night)*smoothstep(0.,2.,dep);
      {float up=-dot(ri3.xy,sunDir.xz);c*=1.+clamp(up*3.2,-.45,.60);c+=vec3(.16,.26,.26)*amb*smoothstep(.05,.20,up);}
      float fade=1.-smoothstep(200.,1600.,d),n3=ns(p*.45+vec2(t*.5,-t*.4)+n2);
      // where a crest is squeezed together it breaks: torn white caps, and thin lines of foam behind them
      float sq=(qa.w*open*1.15+qb.w*open*.85)*swK,cap_=smoothstep(.40,.50,sq+(n3-.5)*.30),lace=smoothstep(.16,.36,sq)*smoothstep(.06,.02,abs(n3-.5))*near;c=mix(c,vec3(.94,.98,1.)*mix(1.,amb,.75),(1.-smoothstep(500.,2400.,d))*max(cap_*.88,lace*.55));c=mix(c,vec3(.94,.98,1.)*mix(1.,amb,.75),smoothstep(.16,.42,ri3.z+(n3-.5)*.16)*.8);if(swK<=0.)c=mix(c,vec3(1.),fade*.75*smoothstep(.80,.84,n3)*smoothstep(.52,.6,n2));
      c*=1.+(tone*.34*open+(face_)*.8)*min(swK,1.3)*(1.-smoothstep(300.,1800.,d));
      float edge=dep+1.2*sin(t*1.1+n1*8.)+(n2-.5)*3.;float foam=max(1.-smoothstep(1.2,1.8,edge),smoothstep(5.0,5.4,edge)*(1.-smoothstep(6.3,6.8,edge))*.6*smoothstep(.35,.5,n2))*(1.-smoothstep(1500.,4000.,d));foam=max(foam,1.-smoothstep(1.5,4.+5.*n2,gap));c=mix(c,vec3(.93,.98,1.)*mix(1.,amb,.75),foam);
      // rings that run away from somebody who powers up (omen.js)
      for(int i=0;i<4;i++){vec4 q=waves[i];if(q.w<=0.)continue;float r=distance(p,q.xy)+(n2-.5)*2.4,f=r-q.z*(24.+22.*q.w),a=q.w*exp(-q.z*.8)*smoothstep(0.,.12,q.z)*exp(-max(-f,0.)*.09)*step(f,2.);if(a<.01)continue;float s=sin(f*.85);c*=1.-.45*a*smoothstep(-.2,-.9,s);float w=a*smoothstep(.45,.75,s);c=mix(c,mix(vec3(.93,.98,1.),omen.rgb,.35),min(.95,w*1.5));foam=max(foam,w);}
      c*=mix(vec3(1.),sunCol,.4*(1.-night));gl_FragColor=vec4(fogged(c,d,w),max(max(foam,cap_*step(.01,swK))*.9,mix(.16,1.,max(1.-exp(-way*.105),max(fr,rk*.8)))));
      #include <colorspace_fragment>
      }` })); sea.frustumCulled = false; sea.renderOrder = 1; group.add(sea);

  // ---------- sky with a pale ringed world hanging in it
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: common + `uniform vec4 omen;varying vec3 v;void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(.0,.26,h));c=mix(c,top,smoothstep(.2,.85,h));
      vec3 P=normalize(vec3(-.60,.42,-.68)),R=normalize(cross(P,vec3(0,1,0))),Y=cross(R,P);vec2 q=vec2(dot(d,R),dot(d,Y))/max(dot(d,P),.001)/.17;float on=step(0.,dot(d,P)),r=length(q);
      float lit=smoothstep(-.25,.75,dot(q,normalize(vec2(-.6,.5)))+.35),band=.5+.5*sin(q.y*9.+sin(q.x*2.)*.8);vec3 pc=mix(c,mix(vec3(1.,.95,.90),vec3(.93,.80,.86),step(.5,band)),.52*lit+.05);
      vec2 e=vec2(q.x*.95+q.y*.32,(q.y*.95-q.x*.32)*4.2);float er=length(e),ring=smoothstep(1.35,1.38,er)*smoothstep(2.05,2.0,er)*(1.-.75*smoothstep(.02,.0,abs(er-1.72)-.02));
      float front=step(e.y,0.);c=mix(c,vec3(1.,.95,.9),ring*.38*on*(1.-front));c=mix(c,pc,smoothstep(1.,.985,r)*on);c=mix(c,vec3(1.,.96,.92),ring*.42*on*front);
      vec2 g=d.xz/(d.y+.16);float s1=ns(g*vec2(1.2,3.4)+vec2(time*.004,0.)),s2=ns(g*vec2(3.,8.)+s1*2.);float cl=smoothstep(.62,.66,s1*.7+s2*.35)*smoothstep(.10,.30,d.y);c=mix(c,mix(vec3(1.),hor,.3),cl*.42);
      // stars come out at night, behind the planet and the clouds
      if(night>.01){vec3 a=abs(d);vec2 t=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.zy/a.x+4.:d.xy/a.z+9.)*46.;vec2 id=floor(t),f=fract(t)-.5-(vec2(hs(id+.7),hs(id+5.3))-.5)*.6;float h=hs(id);float tw=.65+.35*sin(time*(1.+3.*hs(id+2.))+h*40.);c+=vec3(.85,.92,1.)*night*(1.-smoothstep(.98,.9,r)*on)*smoothstep(.0,.25,d.y)*step(1.-.28*stars,h)*tw*smoothstep(.05+.09*(h-.72),.02,length(f))*(1.-cl);}
      float s=dot(d,sunDir);c=mix(c,sunCol,.35*pow(max(s,0.),18.)*(1.-.5*night));float disc=mix(.9984,.9976,night)+.01*step(stars,.001)*night;c=mix(c,mix(vec3(1.,.99,.93),vec3(.93,.96,1.)-.16*smoothstep(.45,.62,ns(d.xz*90.)),night),smoothstep(disc,disc+.0003,s)*smoothstep(.0,.03,d.y));
      // the sky turns over whoever powers up: dark arms of cloud round an eye of light in the colour of the form
      if(omen.w>.02){vec2 q2=d.xz/(d.y+.22);float r2=length(q2),a2=atan(q2.y,q2.x)+2.6*log(r2+.12)+time*.55,n4=ns(vec2(cos(a2),sin(a2))*2.2+r2*1.3),arm=smoothstep(.38,.62,.5+.32*sin(a2*3.)+(n4-.5)*.9),up=smoothstep(.0,.22,d.y)*omen.w;c*=1.-.72*up*arm;c+=omen.rgb*up*((1.-arm)*.20*smoothstep(3.2,.3,r2)+.75*smoothstep(.34+.1*n4,.05,r2)*omen.w);}
      gl_FragColor=vec4(c,1.-.55*smoothstep(disc-.0004,disc+.0006,s)*smoothstep(.0,.03,d.y)*(1.-cl)-omen.w*.3*smoothstep(.0,.22,d.y)*smoothstep(.34,.05,length(d.xz/(d.y+.22))));
      #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = 3; group.add(sky);

  // ---------- puffy clouds you can fly through
  const R = rng(77), ck = new Kit(); for (const [x, y, z, r] of [[0, 0, 0, 1], [1.05, -0.18, 0.1, 0.74], [-1.0, -0.2, -0.1, 0.70], [0.35, 0.25, 0.55, 0.62], [1.75, -0.38, 0, 0.42]]) ck.ball(r, '#fff', x, y, z, { detail: 2, s: [1, 0.72, 1] });
  const NC = 110, clouds = new THREE.InstancedMesh(ck.geometry(), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 n,w;void main(){vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: common + 'varying vec3 n,w;void main(){float l=dot(normalize(n),normalize(sunDir+vec3(0.,.5,0.)));vec3 c=mix(mix(mid,vec3(.86,.88,.96)*amb,.6),vec3(1.)*amb,smoothstep(-.12,.0,l)*.6+smoothstep(.45,.52,l)*.4);c*=mix(mix(vec3(1.),sunCol,.7),vec3(.8,.88,1.2),night);float d=distance(w,cameraPosition);gl_FragColor=vec4(fogged(c,d*.8),1.);\n#include <colorspace_fragment>\n}' }), NC);
  const cl = Array.from({ length: NC }, () => ({ x: (R() - 0.5) * 15000, z: (R() - 0.5) * 15000, y: 900 + R() * R() * 700, s: 60 + R() * 130, a: R() * 6.28 })); clouds.frustumCulled = false; group.add(clouds);
  let puffy = true; const placeClouds = t => { clouds.visible = puffy; if (!puffy) return; cl.forEach((c, i) => { const x = ((c.x + t * 5 + 7500) % 15000 + 15000) % 15000 - 7500; clouds.setMatrixAt(i, xf(x, c.y, c.z, c.a, [c.s * 1.5, c.s * 0.8, c.s])); }); clouds.instanceMatrix.needsUpdate = true; };

  // ---------- plants and small rocks, planted around the camera from fixed seeds so they are always in the same place
  // simple shapes for what is far, detailed ones for what is close (flora.js). What one bumps into is the detailed one
  const { small, fine: detail, speck, thin, litter, big, bigFar, clump } = flora(), boulder = new Shape(detail.rock);
  const greens = ['#5fae45', '#74c24c', '#4b9a3f'], deep = ['#3f8f45', '#57a848', '#2f7a42'], recipe = {
    1: [['round', 0.5, 0.7, 1.3, greens], ['rock', 0.25, 0.6, 1.8, ['#a59c8a', '#8d8678']]], 2: [['round', 3.6, 0.9, 1.9, deep], ['pine', 1.1, 0.9, 1.7, ['#3b8450', '#2f7048']], ['rock', 0.3, 0.8, 2.2, ['#7f8a74']]],
    3: [['rock', 1.3, 0.8, 4.2, ['#c25a33', '#a9472c', '#d4703f']], ['cactus', 0.12, 0.7, 1.2, ['#fff']], ['dead', 0.1, 0.7, 1.2, ['#fff']]], 4: [['cactus', 0.28, 0.7, 1.4, ['#fff']], ['rock', 0.25, 0.6, 2.4, ['#d6a55f', '#c18f4e']]],
    5: [['firn', 0.9, 0.8, 1.6, ['#4f8a86', '#3f7478', '#6a9c9a']], ['rock', 0.35, 0.8, 2.6, ['#8f9cb8']]], 6: [['rock', 1.0, 0.8, 3.4, ['#4a3440', '#5c414a']], ['dead', 0.35, 0.8, 1.5, ['#fff']]],
    7: [['bamboo', 1.5, 0.9, 1.6, ['#79c860', '#5fb46a', '#9ad86a']], ['round', 0.5, 0.8, 1.3, ['#52b27c', '#66c48c']], ['rock', 0.3, 0.8, 2, ['#8fa39c']]], 8: [['round', 2.0, 0.8, 1.5, ['#f59cbf', '#ffb9d2', '#ec7fae', '#ffd3e0']], ['bamboo', 0.25, 0.8, 1.2, ['#8fcf62']]],
    9: [['shard', 1.3, 0.8, 2.8, ['#fff']], ['rock', 0.5, 0.8, 2.6, ['#5d5496', '#4c4484']]], 10: [['palm', 1.6, 0.9, 1.7, ['#4fae4a', '#3f9a4c', '#6cc052']], ['round', 2.2, 0.8, 1.7, ['#2f8a48', '#3f9f4c']]] };
  const D = new THREE.Matrix4(), TC = new THREE.Color(), UP = { time: U.time };
  // Fills a circle around the camera, one square at a time, but only the squares it looks at. The shapes come in up to three sizes of work: each entry of kinds is { shapes, reach, cap }, where reach(name)
  // says up to how many squares away it is used; the last one takes the rest. It is filled anew when the camera has left its square, or has turned far enough
  const ground = (x, z) => H[clamp(Math.floor((z + HALF) / CELL), 0, N - 1) * N + clamp(Math.floor((x + HALF) / CELL), 0, N - 1)]; class Scatter {
    constructor(kinds, cell, radius, gen, mat) {
      Object.assign(this, { cell, radius, gen, cache: new Map(), at: null, gone: [], wait: 0, all: [], mat, sight: new Sight({ step: Math.min(40, cell * 0.5) }), left: 0 }); this.names = Object.keys(kinds.at(-1).shapes);
      const put = (geo, cap) => { const m = new THREE.InstancedMesh(geo, matFor(geo, mat), cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.frustumCulled = false; m.count = 0; m.visible = false; group.add(m); this.all.push(m); return m; };
      this.kinds = kinds.map(({ shapes, reach, cap }) => ({ reach, mesh: Object.fromEntries(this.names.filter(n => shapes[n]).map(n => [n, put(shapes[n], cap)])) }));
    }
    square(a, b) {
      const k = key(a, b); let s = this.cache.get(k); if (s) return s; const tmp = {}; this.gen(a, b, rng(a * 73856093 ^ b * 19349663), (n, x, y, z, r, sc, col, tip = 0) => { const t = tmp[n] ||= { m: [], c: [] }; D.copy(xf(x, y, z, r, sc, tip)); t.m.push(...D.elements); TC.set(col).toArray(t.c, t.c.length); });
      s = {}; let lo = 1e9, up = -1e9; for (const n in tmp) { s[n] = { m: new Float32Array(tmp[n].m), c: new Float32Array(tmp[n].c) }; for (let i = 13; i < s[n].m.length; i += 16) { lo = Math.min(lo, s[n].m[i]); up = Math.max(up, s[n].m[i] + 13 * s[n].m[i - 8]); } } Object.defineProperty(s, 'high', { value: [lo, up] }); this.cache.set(k, s); return s;
    }
    // only squares in the picture that no mountain hides. New ones are planted when they are first looked at
    update(camera, off, under) {
      if (off) { if (this.at !== 'off') for (const m of this.all) { m.count = 0; m.visible = false; } this.at = 'off'; return; }
      const { x, y, z } = camera.position, C = this.cell, a = Math.floor(x / C), b = Math.floor(z / C), id = a + ',' + b, turned = this.sight.moved(camera); if (id === this.at && !turned) return; this.at = id; this.left = 0;
      const n = Math.ceil(this.radius / C), S = this.sight, rise = S.step + 4; for (const m of this.all) m.count = 0;
      if (this.cache.size > n * n * 14 && !this.gone.length) this.cache.clear();
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const far = i * i + j * j; if (far > (n + 0.5) ** 2) continue; const X = (a + i + 0.5) * C, Z = (b + j + 0.5) * C, wide = C * 0.71 + 6, flat = ground(X, Z);
        if (far > 6 && !S.sees(X, flat, Z, wide + 40)) continue; const q = this.square(a + i, b + j), [lo, up] = q.high; if (up < lo) continue; if (far > 2 && !S.sees(X, (lo + up) / 2, Z, Math.hypot(wide, (up - lo) / 2))) continue;
        if (under && far > 20) { const l = Math.hypot(X - x, Z - z), sx = (Z - z) / l * wide, sz = (x - X) / l * wide, e = y + rise; if (behind(ground, x, e, z, X, up, Z) && behind(ground, x, e, z, X + sx, up, Z + sz) && behind(ground, x, e, z, X - sx, up, Z - sz)) { this.left++; continue; } }
        for (const k in q) { const c = q[k].m.length / 16; for (const { mesh, reach } of this.kinds) { const m = mesh[k]; if (!m || reach && far > reach(k) ** 2 || m.count + c > m.instanceMatrix.count) continue; m.instanceMatrix.array.set(q[k].m, m.count * 16); m.instanceColor.array.set(q[k].c, m.count * 3); m.count += c; break; } }
      }
      for (const m of this.all) { m.visible = m.count > 0; if (m.count) for (const [t, q] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(0, m.count * q); t.needsUpdate = true; } }
    }
  }
  // takes away what stands within r of a point, from its foot up to its crown, and says what it was: [kind, x, y, z, size, colour, matrix]
  const smash = (x, y, z, r) => {
    const out = [], c = plants.cell, tall = { rock: 1.6, cactus: 6, shard: 4.4, log: 1.6, stump: 1 }, wide = { rock: 1.3, shard: 0.8, log: 1.4 }; for (let a = Math.floor((x - r - 3) / c); a <= Math.floor((x + r + 3) / c); a++) for (let b = Math.floor((z - r - 3) / c); b <= Math.floor((z + r + 3) / c); b++) { const s = plants.cache.get(key(a, b)); if (!s) continue;
      for (const n in s) for (let m = s[n].m, i = 0; i < m.length; i += 16) { const X = m[i + 12] - x, Z = m[i + 14] - z; if (Math.abs(X) > r + 5 || Math.abs(Z) > r + 5 || !m[i + 5]) continue; const k = m[i + 5], far = Math.hypot(X, Z); if (far > r + (wide[n] || 0.5) * k || y < m[i + 13] - 2 || y > m[i + 13] + (tall[n] || 9) * k + 1) continue; plants.gone.push([m, i, m.slice(i, i + 16), U.time.value + 45]); for (let j = 0; j < 11; j++) m[i + j] = 0; const q = s[n].c, o = i / 16 * 3; out.push([n, m[i + 12], m[i + 13], m[i + 14], k, `#${TC.setRGB(q[o], q[o + 1], q[o + 2]).getHexString()}`, plants.gone.at(-1)[2]]); if (out.length > 5) return plants.dirty = true, out; } } if (out.length) plants.dirty = true; return out;
  };
  const clearings = [], cleared = (x, z, r) => clearings.some(c => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + r) ** 2), regrow = c => { meadow.mow(c.x, c.z, c.r + 14); for (const L of c.r > 40 ? [plants, grass, far] : [plants, grass]) { for (let a = Math.floor((c.x - c.r - 14) / L.cell); a <= Math.floor((c.x + c.r + 14) / L.cell); a++) for (let b = Math.floor((c.z - c.r - 14) / L.cell); b <= Math.floor((c.z + c.r + 14) / L.cell); b++) L.cache.delete(key(a, b)); if (L.at !== 'off') L.at = null; } };   // spots kept free of plants
  let fallen = null;   // scars.js: fallen(x, z, reach) gives { gone, away, burn } for spots near a scar, or null
  const pickOne = (r, a) => a[Math.floor(r() * a.length)], NEAR = 720;
  const plants = new Scatter([{ shapes: detail, reach: n => Math.max(n === 'rock' ? 2.3 : 0, gfx.pick(0, 1.1, 1.8, 3)), cap: 360 }, { shapes: small, reach: () => gfx.pick(1.5, 2.6, 4.2, 6.2), cap: 900 }, { shapes: { ...small, ...speck }, cap: 3600 }], 48, NEAR, (a, b, r, put) => {
    const mx = (a + 0.5) * 48, mz = (b + 0.5) * 48, bio = biomeAt(mx, mz), list = recipe[bio]; if (!list) return; const patchy = 0.45 + 1.1 * (0.5 + 0.5 * Math.sin(mx * 0.004 + Math.sin(mz * 0.006) * 2) * Math.sin(mz * 0.005 + 1));
    for (const [n, q, s0, s1, cols] of list) { let c = q * patchy * 1.25; c = Math.floor(c) + (r() < c % 1 ? 1 : 0); for (let i = 0; i < c; i++) { const x = (a + r()) * 48, z = (b + r()) * 48, s = lerp(s0, s1, r()), t = r() * 6.28, col = pickOne(r, cols), v = rawBiome(x, z); if (v >= 16 || (v & 15) === 0 || slopeAt(x, z) > (n === 'rock' ? 1 : 0.62) || cleared(x, z, 12)) continue; const y = heightAt(x, z), F = fallen?.(x, z);
      if (F && n !== 'rock') { if (F.gone || y < 1.5) continue; if (n === 'shard' || n === 'cactus') continue; const tone = n === 'dead' ? '#6a5a5e' : col, L = 0.9 * s; put('stump', x, y - 0.15, z, t, L, col); const a = F.away + (t - 3.14) * 0.09, X = x + Math.sin(a) * L * 1.1, Z = z + Math.cos(a) * L * 1.1, y1 = heightAt(X, Z), y2 = heightAt(X + Math.sin(a) * 6 * L, Z + Math.cos(a) * 6 * L); if (Math.min(y1, y2) > 0.5) put('log', X, y1 - 0.1, Z, a, L, tone, -Math.atan2(y2 - y1, 6 * L)); continue; } if (F?.gone) continue;
      if (y > 2.6) put(n, x, y - 0.25 * s, z, t, s, col); } }
  }, propMaterial({ far: NEAR, wind: 0.0016, uniforms: UP })); gfx.follow(() => { if (plants.at !== 'off') plants.at = null; });
  // far away, a few big tree clumps stand in for the forest
  const far = new Scatter([{ shapes: { clump }, cap: 3200 }], 192, 3300, (a, b, r, put) => {
    const bio = biomeAt((a + 0.5) * 192, (b + 0.5) * 192), q = { 2: 4, 10: 4, 8: 3, 7: 2, 1: 0.5 }[bio] || 0, cols = { 2: deep, 10: ['#2f8a48', '#3f9f4c'], 8: ['#f59cbf', '#ffb9d2', '#ec7fae'], 7: ['#5fb46a', '#66c48c'], 1: greens }[bio];
    for (let i = 0; i < q; i++) { const x = (a + r()) * 192, z = (b + r()) * 192, s = 0.8 + r() * 0.7, t = r() * 6.28, col = pickOne(r, cols || ['#fff']); if (r() > q || rawBiome(x, z) >= 16 || heightAt(x, z) < 3 || slopeAt(x, z) > 0.6 || cleared(x, z, 26) || fallen?.(x, z)) continue; put('clump', x, heightAt(x, z) - 3, z, t, s, col); }
  }, propMaterial({ near: NEAR, far: 3200 }));
  const meadow = makeMeadow({ world: { N, CELL, HALF, B, nd, uniforms: U }, common, shape, small: matchMedia('(pointer: coarse)').matches, cleared }); group.add(meadow.mesh);
  // tufts, flowers and what else lies about close to your feet. GROW: how many to a square of 12 by 12, size, colours
  const GR = { 1: ['#7ccb4a', '#93d857', '#66b43f'], 2: ['#4fa545', '#63b84c'], 7: ['#5fc68a', '#7fdc9a'], 8: ['#9fd465', '#c5de74'], 10: ['#3fa052', '#5bbd57'], 5: ['#cfe0ef'], 4: ['#d9b765'], 3: ['#d98a4c'] }, GD = { 1: 9, 2: 8, 7: 8, 8: 9, 10: 9, 5: 1.5, 4: 1, 3: 1 }, GROW = {
    1: [['sapling', 0.05, 0.8, 1.7, ['#7ccb4a', '#93d857']], ['bloom', 0.34, 0.7, 1.4, ['#b79bff', '#ff8fb0', '#ffe25a', '#8fc4ff']], ['bush', 0.16, 0.7, 1.5, ['#69b544', '#82c74e']], ['pebble', 0.3, 0.6, 1.5, ['#b0a794', '#948d7c']], ['reed', 0.10, 0.6, 0.9, ['#9ccf55']]],
    2: [['sapling', 0.40, 0.8, 1.7, ['#4fa545', '#63b84c']], ['bloom', 0.10, 0.7, 1.4, ['#c9b4ff', '#f4f0ff']], ['fern', 1.5, 0.7, 1.5, ['#4c9c45', '#62b04e', '#3b8840']], ['bush', 0.55, 0.8, 1.7, ['#3f8f45', '#4f9f48']], ['shroom', 0.42, 0.6, 1.5, ['#d8473a', '#e08a3a', '#c9a06a']], ['pebble', 0.4, 0.7, 1.7, ['#7f8a74', '#6d7a66']]],
    3: [['pebble', 1.7, 0.7, 2.4, ['#c25a33', '#a9472c', '#d4703f']], ['bone', 0.05, 0.8, 1.6, ['#ffffff']]], 4: [['pebble', 0.6, 0.6, 1.8, ['#d6a55f', '#c18f4e']], ['bone', 0.07, 0.8, 1.7, ['#ffffff']]],
    5: [['drift', 0.8, 0.7, 1.7, ['#ffffff']], ['pebble', 0.4, 0.7, 1.8, ['#8f9cb8', '#a9b6cc']]], 6: [['coal', 1.0, 0.7, 1.9, ['#ffffff']], ['pebble', 1.0, 0.7, 2.2, ['#4a3440', '#5c414a']]],
    7: [['sapling', 0.14, 0.8, 1.7, ['#5fc68a', '#7fdc9a']], ['bloom', 0.20, 0.7, 1.4, ['#7fe8dc', '#f4f0ff']], ['fern', 0.7, 0.6, 1.2, ['#5fc68a', '#7fdc9a']], ['bush', 0.28, 0.7, 1.4, ['#4fb07c', '#66c48c']], ['pebble', 0.5, 0.6, 1.8, ['#8fa39c', '#a3b2a2']], ['reed', 0.3, 0.7, 1.1, ['#8fd87a']]],
    8: [['sapling', 0.16, 0.8, 1.7, ['#ffb9d2', '#f59cbf']], ['bloom', 0.45, 0.7, 1.4, ['#ff8fc0', '#ffffff', '#c9a0ff']], ['bush', 0.34, 0.7, 1.4, ['#f59cbf', '#ffb9d2', '#8fca5a']], ['pebble', 0.25, 0.6, 1.3, ['#b8a9b0']], ['fern', 0.2, 0.6, 1, ['#9fd465']]], 9: [['spark', 1.1, 0.6, 2.0, ['#ffffff']], ['pebble', 0.9, 0.7, 2, ['#5d5496', '#4c4484']]],
    10: [['sapling', 0.34, 0.8, 1.7, ['#3a9c50', '#54b456']], ['bloom', 0.16, 0.7, 1.4, ['#ff7a5a', '#ffb84a']], ['fern', 2.0, 0.9, 1.9, ['#3a9c50', '#54b456', '#2f8848']], ['bush', 0.6, 0.8, 1.8, ['#2f8a48', '#43a050']], ['shroom', 0.16, 0.7, 1.5, ['#58d8c0', '#e0709a']], ['reed', 0.5, 0.8, 1.3, ['#6cbf52']]] };
  const NOISY = (x, y) => 0.5 + 0.5 * Math.sin(x * 1.7 + Math.sin(y * 1.3) * 2) * Math.sin(y * 1.9 + Math.sin(x * 0.7) * 1.6);
  const grass = new Scatter([{ shapes: litter, cap: 1700 }], 12, 74, (a, b, r, put) => {
    const bio = biomeAt((a + 0.5) * 12, (b + 0.5) * 12), clump = 0.35 + 1.3 * NOISY(a * 0.31, b * 0.31);
    for (const [n, q, s0, s1, cols] of GROW[bio] || []) { let c = q * clump; c = Math.floor(c) + (r() < c % 1 ? 1 : 0); for (let i = 0; i < c; i++) { const x = (a + r()) * 12, z = (b + r()) * 12, s = lerp(s0, s1, r()), t = r() * 6.28, col = pickOne(r, cols); if (rawBiome(x, z) >= 16 || slopeAt(x, z) > (n === 'pebble' || n === 'coal' ? 0.9 : 0.55) || cleared(x, z, 1.5) || fallen && burntAt(x, z) > 0.24) continue; const y = heightAt(x, z); if (y > 2) put(n, x, y - 0.05 * s, z, t, s, col); } }
    if (!GR[bio]) return; for (let i = 0; i < GD[bio]; i++) { const x = (a + r()) * 12, z = (b + r()) * 12, s = 0.5 + r() * 0.6, f = r(), t = r() * 6, col = pickOne(r, GR[bio]); if (rawBiome(x, z) >= 16 || slopeAt(x, z) > 0.6 || cleared(x, z, 1) || fallen && burntAt(x, z) > 0.24) continue; const y = heightAt(x, z); if (y < 2) continue; if (f < 0.07 && bio !== 5 && bio < 9) put('flower', x, y, z, t, s, pickOne(r, bio === 8 ? ['#ffd3e6', '#fff'] : ['#ffe25a', '#fff', '#ff8fb0', '#b79bff'])); else put('tuft', x, y - 0.03, z, t, s, col); }
  }, propMaterial({ far: 72, wind: 0.10, uniforms: UP }));

  // ---------- giants: rock towers, jade needles, ancient trees and ice, always visible
  // what they are made of carries and stops exactly as drawn; the leaves of a great tree carry, but one can fly through them
  const shapes = {}; for (const n in big) { const t = big[n].attributes.tint, L = big[n].userData.soft; shapes[n] = new Shape(big[n], { soft: n === 'ancient' ? i => t.getX(i) === 1 : i => { for (let q = 0; q < L.length; q += 2) if (i >= L[q] && i < L[q + 1]) return true; return false; } }); }
  const giants = [], put = {}; for (const n in big) put[n] = []; const g = rng(2024), GRID = 190;
  const keep = info.places.map(p => [p.x, p.z, Math.max(p.r * 1.25, { falls: 260, volcano: 800, crater: 520, rustfang: 360 }[p.id] || 120)]);
  for (let a = -30; a < 30; a++) for (let b = -30; b < 30; b++) {
    const x = (a + 0.15 + g() * 0.7) * GRID, z = (b + 0.15 + g() * 0.7) * GRID, u = g(), v = g(), t = g() * 6.28, bio = biomeAt(x, z), h = heightAt(x, z); if (h < (bio === 7 ? -4 : 6) || rawBiome(x, z) >= 16 || keep.some(k => Math.hypot(k[0] - x, k[1] - z) < k[2])) continue;
    const own = (n, m, col, [cr, y0, y1], r, tall) => { const s = solid(x, z, cr, y0, y1, { shape: shapes[n], m, reach: shapes[n].R * Math.hypot(m.elements[0], m.elements[2]) }), g = { id: giants.length, n, x, z, r, tall, m, col, solid: s, y1: s.y1 }; giants.push(g); s.giant = g; put[n].push([m, col, g]); }, add = (n, r, H2, cr, top, col = '#fff', sink = 6) => own(n, xf(x, h - sink, z, t, [r, H2, r]), col, [cr, h - sink, h - sink + top], cr, H2);
    if (bio === 3 && u < 0.62) { const r = 16 + v * v * 62, H2 = 50 + g() * 130 + r * 0.7; add(u < 0.3 ? 'mesaA' : 'mesaB', r, H2, r * 0.76, H2); }
    else if (bio === 7 && u < 0.52) { const r = 13 + v * 26, H2 = 90 + g() * 210; add(u < 0.25 ? 'jadeA' : 'jadeB', r, H2, r * 0.76, H2, '#fff', 12); }
    else if (bio === 2 && u < 0.42) { const s = 55 + v * 70; own('ancient', xf(x, h, z, t, s), pickOne(g, deep), [s * 0.07, h - 5, h + s * 0.6], s * 0.07, s); }
    else if (bio === 10 && u < 0.2) { const s = 55 + v * 50; own('ancient', xf(x, h, z, t, s), '#3a9448', [s * 0.07, h - 5, h + s * 0.6], s * 0.07, s); }
    else if (bio === 5 && u < 0.16 && slopeAt(x, z) < 0.9) { const s = 40 + v * 70; own('ice', xf(x, h, z, t, s), '#fff', [s * 0.12, h - 5, h + s * 0.8], s * 0.12, s); }
    else if (bio === 9 && u < 0.55) { const s = 28 + v * 62; own('gem', xf(x, h, z, t, s), '#fff', [s * 0.13, h - 5, h + s * 0.8], s * 0.13, s); }
  }
  const bigMat = propMaterial({ tall: true }), swap = { value: 0 }, farMat = propMaterial({ tall: true, swap: -1, uniforms: { swap } }), area = q => Math.round(q.elements[12] / 1700) + ',' + Math.round(q.elements[14] / 1700);
  for (const n in put) for (const a of new Set(put[n].map(p => area(p[0])))) { const L = put[n].filter(p => area(p[0]) === a), m = new THREE.InstancedMesh(bigFar[n], farMat, L.length); m.userData.far = true; L.forEach(([q, c, g], i) => { m.setMatrixAt(i, q); m.setColorAt(i, TC.set(c)); g.mesh = m; g.i = i; }); m.computeBoundingSphere(); group.add(m); }
  // the ones close by are drawn in detail: a list of their own for each kind, filled anew when one has moved on or when something has fallen (then the plain copy has changed). Both know the distance where they change places
  const tallOnes = new Nearby({ group, shapes: big, items: giants, swap, tall: true }); gfx.follow(() => { swap.value = gfx.pick(130, 300, 480, 820); });

  // ---------- lights and mood
  const hemi = new THREE.HemisphereLight('#f4f1ff', '#7d7a86', 1.7), sun = new THREE.DirectionalLight('#fff1dc', 2.6); sun.position.copy(sunDir); group.add(hemi, sun);
  const fog = new THREE.FogExp2('#fff', U.haze.value); const mood = makeMood(biomeAt), grade = newGrade();
  // what weather.js says about the light: how much of night, storm and low sun to mix into the region's own colours
  const light = { night: 0, storm: 0, gold: 0, flash: 0, sun: 1, amb: 1, omen: 0, tint: new THREE.Color('#ffffff'), warm: new THREE.Color('#ffb07a') }, NIGHT = ['#2c3f7c', '#13205a', '#070b2a', '#7f9cf0'].map(c => new THREE.Color(c)), GREY = ['#7d8796', '#525c70', '#343c50', '#c9d2e2'].map(c => new THREE.Color(c)), BLUE = new THREE.Color('#9db4ff'), HAZE = U.haze.value;
  const update = (dt, camera, { calm = false } = {}) => {
    U.time.value += dt; const p = camera.position; cx = p.x; cz = p.z; ey = Math.max(0, p.y - Math.max(0, heightAt(p.x, p.z))) * 0.9; U.eye.value = ey;
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); count = 0; wet = Math.max(Math.abs(p.x), Math.abs(p.z)) > HALF - 800; pick(0, 0, LEVELS - 1); patch.instanceCount = count; pa.clearUpdateRanges(); pa.addUpdateRange(0, count * 4); pa.needsUpdate = true;
    sea.position.set(p.x, 0, p.z); placeClouds(U.time.value);
    if (plants.gone.length && plants.gone[0][3] < U.time.value) { const [m, i, was] = plants.gone.shift(); m.set(was, i); plants.dirty = true; } if ((plants.wait -= dt) < 0 && plants.dirty) { plants.dirty = false; plants.wait = 0.08; if (plants.at !== 'off') plants.at = null; } const agl = p.y - heightAt(p.x, p.z); plants.update(camera, agl > 900, agl < 260); far.update(camera, false, agl < 260); grass.update(camera, agl > 45 || !gfx.level); meadow.update(camera, meadow.on && agl < 45);
    tallOnes.update(camera); const m = mood.at(p.x, p.z, 1 - Math.exp(-dt * 1.3)), own = [...m.sky, m.sun]; const { night, storm, gold, flash } = light;
    ['hor', 'mid', 'top', 'sunCol'].forEach((n, i) => { const c = U[n].value.copy(own[i]); if (gold > 0) c.lerp(light.warm, gold * [0.88, 0.62, 0.22, 0.6][i]); if (night > 0) c.lerp(NIGHT[i], night * [0.90, 0.92, 0.95, 1][i]); if (storm > 0) { const d = storm * [0.78, 0.84, 0.88, 0.6][i], l = 1 - 0.72 * night; c.r += (GREY[i].r * l - c.r) * d; c.g += (GREY[i].g * l - c.g) * d; c.b += (GREY[i].b * l - c.b) * d; } });
    // somebody's power darkens the day and gives it a breath of its colour (omen.js)
    const om = light.omen; if (om > 0) ['hor', 'mid', 'top', 'sunCol'].forEach((n, i) => { const d = om * [0.86, 0.92, 0.94, 0.5][i], g = [0.17, 0.07, 0.03, 0.9][i], c = U[n].value; c.r += (light.tint.r * g + 0.02 - c.r) * d; c.g += (light.tint.g * g + 0.015 - c.g) * d; c.b += (light.tint.b * g + 0.04 - c.b) * d; });
    sun.color.copy(U.sunCol.value); U.sunCol.value.multiplyScalar(m.light * light.sun * (1 - 0.6 * om)); if (flash > 0.01) for (const n of ['hor', 'mid', 'top']) U[n].value.addScalar(flash * 0.22);
    U.amb.value = m.shade * light.amb * (1 - 0.45 * om); U.night.value = night; U.haze.value = HAZE * m.haze * (1 + 1.5 * storm);
    // the mist: thick in the morning and at dusk, thin at noon, blue at night; from high above only a breath of it is left. Then how the finished picture is graded: at night all regions grow alike
    const low = Math.exp(-ey / 170); LU.mistK.value.set((0.78 + 0.55 * gold + 0.25 * night + 0.3 * storm) * (0.34 + 0.66 * low) * (1 - 0.5 * om), 1 / (330 + 900 * (1 - low)), 1 / 95, 0); const mc = LU.mistC.value.setRGB(1, 1, 1).lerp(light.warm, gold * 0.45).lerp(BLUE, night * 0.75); mc.multiplyScalar((0.12 + 0.88 * light.amb * (1 - 0.72 * night)) * (1 - 0.35 * storm));
    // like a colour table for each hour: a low sun gilds what is bright and leaves the shade blue, the night is cool and a little pale, a storm takes the colour out, and somebody's power stains the dark parts
    const day = (1 - 0.6 * night) * (1 - 0.5 * om), S3 = m.sun, top3 = Math.max(S3.r, S3.g, S3.b, 0.01), T3 = light.tint; grade.light = 0.97 - 0.05 * storm; grade.contrast = m.contrast + 0.05 * night + 0.05 * om; grade.rich = 1 + (m.rich - 1) * day - 0.14 * storm - 0.06 * night; grade.lively = 0.22 * (1 - 0.7 * storm);
    [S3.r, S3.g, S3.b].forEach((v, i) => { grade.high[i] = (m.tint[i] - 1) * 0.62 * day + (v / top3 - 1) * 0.02 * day + gold * [0.045, 0.012, -0.045][i] + night * [-0.02, 0, 0.03][i]; grade.mid[i] = (m.tint[i] - 1) * 0.70 * day + storm * [-0.012, 0, 0.014][i] + night * [-0.014, -0.004, 0.016][i]; grade.low[i] = m.dark[i] * 1.45 * day + gold * [-0.006, -0.002, 0.026][i] + night * [-0.004, 0.002, 0.022][i] + om * [T3.r, T3.g, T3.b][i] * 0.05; });
     fog.density = U.haze.value; fog.color.copy(U.hor.value); hemi.color.set('#f4f1ff').lerp(U.hor.value, 0.35 * (1 - night)).lerp(BLUE, night * 0.6); hemi.intensity = 1.7 * m.shade * light.amb * (1 - 0.4 * om); sun.intensity = 2.6 * m.light * light.sun * (1 - 0.5 * om);
  };
  const result = { puffy(on) { puffy = on; clouds.visible = on; }, vapor: null, meadow, group, info, light, clearings, near, heightAt, floorAt, pushOut, footing, shove, inside, towerAt, roofs, biomeAt, slopeAt, solid, unsolid, regrow, setBump(f) { bump = f; }, smash, update, mirrored, sea, get wet() { return wet; }, land: { N, CELL, HALF, LEVELS, LEAF, rough, rTex, biomes: B, H, nd, SL, hTex, nTex, bounds, texel, solids, small, fine: detail, thin, big, tallOnes, giants, giantMat: bigMat, plantMat: plants.mat, plants, grass, far, clamp, set fallen(f) { fallen = f; } }, uniforms: U, fog, sunDir, hemi, sun, size: S, common, resetMood: () => { mood.reset(); }, grade, debug: () => { const sum = S => Object.fromEntries(S.names.map(n => [n, S.kinds.map(k => k.mesh[n]?.count ?? '-').join('/')]).filter(q => !/^[-0/]+$/.test(q[1]))), tri = L => Math.round(L.reduce((t, m) => t + m.count * (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3e3, 0)); return { patches: count, plants: sum(plants), far: sum(far), grass: sum(grass), k: [tri(plants.all), tri(far.all), tri(grass.all), tri(Object.values(tallOnes.meshes))], tall: Object.fromEntries(Object.entries(tallOnes.meshes).map(([n, m]) => [n, m.count])), giants: Object.fromEntries(Object.entries(put).map(([k, v]) => [k, v.length])) }; } }; return result;
}
