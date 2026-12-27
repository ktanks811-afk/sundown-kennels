// The waves of the sea, from a wave spectrum: how much energy the wind puts into waves of each length (JONSWAP), and how fast each length runs (long waves overtake short ones, as in deep water).
//   const swell = makeSwell({ renderer, world });   swell.before()   every frame, before the world is drawn
//   SU, SWELL                 the uniforms and the shader code the sea uses
// Two square pictures that repeat hold the water of this moment: long waves (190 m wide) and short ones (31 m). Red is the height, green and blue the slope, alpha how much the crest is squeezed together, which is where it breaks into foam.
// The graphics chip adds the waves up on 128 by 128 dots, and the sea only looks them up. Far away the smaller copies of the pictures are read, so nothing flickers.
// Only for the eye: for everything in the game the water stays flat at height 0. So it lies calm near the shore, in rivers, and round the player's feet.
import * as THREE from 'three';
import { rng } from './kit.js';
import { gfx } from './gfx.js';
const DOTS = 128, WAVES = 24, G = 9.81, WIND = 0.62, blank = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType); blank.needsUpdate = true;
export const SIDES = [190, 31];
export const SU = { swA: { value: blank }, swB: { value: blank }, swK: { value: 0 } };      // swK: how high the waves are, 0 flat
export const SWELL = `uniform sampler2D swA,swB;uniform float swK;const mat2 swR=mat2(.921,.390,-.390,.921);`;

// the waves of one square: [steps along x, steps along z, height, phase] and their speed. All of them fit a whole number of times, so the picture repeats
export function spectrum(side, from, to, seed, more = 1, wind = 9) {
  const r = rng(seed), peak = 0.855 * G / wind, out = [], dk = 2 * Math.PI / side; for (let j = -to; j <= to; j++) for (let i = -to; i <= to; i++) {
    const n = Math.hypot(i, j); if (n < from || n > to) continue; const k = n * dk, w = Math.sqrt(G * k), turn = Math.atan2(j, i) - WIND, along = Math.cos(turn); if (along <= 0.02) continue;
    const s = w <= peak ? 0.07 : 0.09, energy = 0.0081 * G * G / w ** 5 * Math.exp(-1.25 * (peak / w) ** 4) * 3.3 ** Math.exp(-((w - peak) ** 2) / (2 * s * s * peak * peak)), spread = 2 / Math.PI * along * along;
    out.push({ i, j, w, a: Math.sqrt(2 * energy * spread * (G / (2 * w)) / k * dk * dk), p: r() * 6.2832, pick: r() });
  }
  // the strongest ones carry the look; the energy of those left out goes to them. more: painted waves are bolder than real ones. A little chance keeps them from all being neighbours
  const all = out.reduce((s, q) => s + q.a * q.a, 0), kept = out.sort((a, b) => b.a * Math.sqrt(b.w) * (0.35 + b.pick) - a.a * Math.sqrt(a.w) * (0.35 + a.pick)).slice(0, WAVES), k = Math.sqrt(all / kept.reduce((s, q) => s + q.a * q.a, 0)); for (const q of kept) q.a *= k * more; return kept;
}

export function makeSwell({ renderer, world }) {
  const able = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const flat = new THREE.Camera(), page = new THREE.Scene(), sheet = new THREE.Mesh(tri, null); sheet.frustumCulled = false; page.add(sheet); let frame = 0;
  const set = [spectrum(SIDES[0], 2, 14, 5, 1.25), spectrum(SIDES[1], 3, 15, 8, 2.1)].map((waves, i) => {
    const rt = new THREE.WebGLRenderTarget(DOTS, DOTS, { depthBuffer: false, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }), W = waves.map(q => new THREE.Vector4(q.i, q.j, q.a, 0));
    const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { W: { value: W } }, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;varying vec2 v;uniform vec4 W[${WAVES}];void main(){vec4 o=vec4(0.);for(int i=0;i<${WAVES};i++){vec4 q=W[i];float a=dot(q.xy,v)*6.2831853+q.w,c=cos(a)*q.z,s=sin(a)*q.z,l=length(q.xy);o+=vec4(c,-s*q.xy,c*l);}o.yzw*=${(2 * Math.PI / SIDES[i]).toFixed(6)};gl_FragColor=o;}` });
    return { rt, waves, W, mat };
  });
  if (able) { SU.swA.value = set[0].rt.texture; SU.swB.value = set[1].rt.texture; }
  return {
    set, before() {
      const on = able && world.wet && gfx.level > 0; SU.swK.value = on ? 1 + 0.75 * world.light.storm : 0; if (!on || gfx.level < 2 && frame++ % 2) return;
      const t = world.uniforms.time.value, back = renderer.getRenderTarget(); for (const s of set) { s.waves.forEach((q, i) => { s.W[i].w = (q.p - q.w * t) % 6.2831853; }); sheet.material = s.mat; renderer.setRenderTarget(s.rt); renderer.render(page, flat); } renderer.setRenderTarget(back);
    },
  };
}
