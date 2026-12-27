// Shapes that are cut out by a picture instead of being modelled (alpha mapping): leaves, needles, torn edges, banners, smoke.
//   LEAF_T, LEAFED              the picture of a twig and of a fringe of needles, and the shader code that reads it (kit.js, option leaf)
//   cutout(material)            smooth edges for a material that is cut out by the alpha of its own picture. It counts as solid: it hides what lies behind it and needs no sorting
//   smoke({ color, opacity })   a material for soft puffs: every plane (PUFF), or every copy of one, turns to the camera and shows a cloud. An InstancedMesh or a Mesh, sizes as for a ball of radius 1
// How much of a dot a leaf covers is handed to the graphics chip (alpha to coverage), which has four samples for every dot anyway: edges are as smooth as those of the shapes, and nothing is drawn twice.
// The alpha of the picture says what gives light (lens.js), so what is cut out here must leave it alone: that is what the blending below does.
import * as THREE from 'three';
import { caught } from './plume.js';
const SOLID = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, alphaToCoverage: true, transparent: false };
export const cutout = m => Object.assign(m, SOLID);
const seeded = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const picture = (w, h, f) => { const d = new Uint8Array(w * h * 2); for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 2) { const [a, b] = f(i, j); d[o] = Math.max(0, Math.min(255, a * 255)); d[o + 1] = Math.max(0, Math.min(255, b * 255)); } const t = new THREE.DataTexture(d, w, h, THREE.RGFormat); Object.assign(t, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, unpackAlignment: 1, anisotropy: 4, needsUpdate: true }); return t; };

// ---------- leaves. Red: how far inside a leaf (0.5 is its edge), so it stays sharp at any size. Green: how bright. Left half a twig, filling a square stood on its corner; right half needles that end at the top
const TWIG = (() => { const r = seeded(5), L = []; for (const [y, l] of [[-0.62, 0.50], [-0.34, 0.66], [-0.04, 0.66], [0.26, 0.52], [0.50, 0.36]]) for (const s of [-1, 1]) L.push([0, y + (r() - 0.5) * 0.08, s * (0.86 + r() * 0.25), l, 0.135 + 0.03 * r(), 0.72 + 0.4 * r()]); L.push([0, 0.42, 0, 0.55, 0.15, 1.12], [0, -0.98, 0.15, 0.55, 0.12, 0.70], [0, -0.1, -0.35, 0.6, 0.13, 0.95], [0, -0.35, 0.3, 0.6, 0.13, 0.86]); return L; })();
let leafT = null; export const LEAF_T = { get value() { return leafT ||= picture(512, 256, (i, j) => {
  if (i < 256) { const x = (i + 0.5) / 128 - 1, y = (j + 0.5) / 128 - 1; let best = 0.030 - Math.abs(x) - Math.max(0, y - 0.6), tone = 0.55; for (const [bx, by, a, l, w, c] of TWIG) { const dx = Math.sin(a), dy = Math.cos(a), X = x - bx, Y = y - by, t = (X * dx + Y * dy) / l, p = X * dy - Y * dx; if (t < -0.1 || t > 1.1) continue; const q = Math.min(1, Math.max(0, t)), d = w * Math.sin(Math.PI * q ** 0.72) - Math.abs(p) - Math.max(0, -t, t - 1) * l; if (d > best) { best = d; tone = c * (0.80 + 0.28 * q) * (Math.abs(p) < 0.012 ? 0.78 : p > 0 ? 1.05 : 0.93); } } return [0.5 + best * 4, Math.min(1, tone * 0.78)]; }
  const u = (i - 256 + 0.5) / 256 * 9, v = (j + 0.5) / 256, n = Math.floor(u), len = 0.80 + 0.20 * Math.abs(Math.sin(n * 2.4 + 1)), k = Math.max(0, (v - 0.30) / (len - 0.30)); return [0.5 + (0.56 * (1 - k ** 1.4) - Math.abs(u - n - 0.5)) * 1.1, (0.62 + 0.30 * v) * (0.86 + 0.14 * Math.sin(n * 4.1))];
}); }, set value(v) {} };
export const twigAt = (x, y) => [0.25 + 0.245 * x, 0.5 + 0.49 * y], fringeAt = (u, v) => [0.502 + 0.496 * u, v];
// leafUv: below 0 where a shape has no leaves
export const LEAFED = `uniform sampler2D leafT;varying vec2 vTwig;`;

// ---------- smoke: a heap of round billows. Red: how lit, green: how thick (three.js reads the alpha of a picture from its green). Four different ones in one picture
export const PUFF = new THREE.PlaneGeometry(2.5, 2.5);
let puffT = null; const billows = () => puffT ||= (() => { const S = 128, sets = [0, 1, 2, 3].map(q => { const r = seeded(q * 77 + 9), B = [[0, 0, 0.50]]; for (let i = 0; i < 13; i++) { const a = i * 2.39996 + r(), d = 0.30 + 0.30 * r(); B.push([Math.cos(a) * d, Math.sin(a) * d * 0.9, 0.20 + 0.16 * r()]); } return B; });
  return picture(S * 2, S * 2, (i, j) => { const B = sets[(i >= S ? 1 : 0) + (j >= S ? 2 : 0)], x = (i % S + 0.5) / S * 2.1 - 1.05, y = (j % S + 0.5) / S * 2.1 - 1.05; let thick = 0, top = -1, lit = 0.5; for (const [bx, by, r] of B) { const X = (x - bx) / r, Y = (y - by) / r, d = X * X + Y * Y; if (d < 1.7) thick = Math.max(thick, 1 - Math.sqrt(d) * 0.78); if (d < 1) { const z = Math.sqrt(1 - d), h = z * r + (0.5 - Math.hypot(bx, by)) * 0.5; if (h > top) { top = h; lit = 0.5 + 0.5 * (X * -0.35 + Y * 0.72 + z * 0.45); } } } return [lit, Math.min(1, Math.max(0, thick * 1.5 - 0.02)) * Math.max(0, Math.min(1, (1.04 - Math.hypot(x, y)) * 8))]; }); })();
export function smoke({ color = '#ffffff', opacity = 1, fog = true, lit = false } = {}) {
  const m = new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ color, opacity, transparent: true, depthWrite: false, fog, alphaMap: billows() });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vNear;\n' + s.vertexShader.replace('#include <project_vertex>', `
      mat4 pm = modelMatrix;
      #ifdef USE_INSTANCING
      pm = modelMatrix * instanceMatrix;
      #endif
      vec4 mvPosition = viewMatrix * vec4(pm[3].xyz, 1.); vNear = .82 * smoothstep(2.2, 9., length(mvPosition.xyz) / max(length(pm[0].xyz), 1e-4)); float pS = length(pm[0].xyz), pH = fract(sin(float(gl_InstanceID) * 12.9898 + 4.1) * 43758.5453), pA = (pH - .5) * 1.1;
      // what floats right before the eye thins out, or one puff would hide everything. And a little towards the eye, so that the ground does not cut through it in a hard line
      mvPosition.xyz += normalize(-mvPosition.xyz) * min(pS * .35, length(mvPosition.xyz) * .3); mvPosition.xy += mat2(cos(pA), sin(pA), -sin(pA), cos(pA)) * position.xy * pS; vAlphaMapUv = uv * .5 + vec2(step(.5, pH), step(.5, fract(pH * 2.))) * .5; gl_Position = projectionMatrix * mvPosition;`);
    // painted light: two flat tones with a soft step between them. As it fades it is eaten away from its thin edges, instead of only growing pale
    s.fragmentShader = 'varying float vNear;\n' + s.fragmentShader.replace('#include <alphamap_fragment>', `{ vec2 q = texture2D(alphaMap, vAlphaMapUv).rg; float gone = (1. - clamp(opacity * 1.6, 0., 1.)) * .55; diffuseColor.a = min(1., opacity * 1.12) * vNear * smoothstep(gone, gone + .30, q.g); diffuseColor.rgb *= .80 + .12 * smoothstep(.42, .56, q.r) + .14 * smoothstep(.70, .82, q.r); }`);
  };
  m.customProgramCacheKey = () => 'puff'; m.onBeforeRender = caught; return m;      // with the lens on, plume.js draws it instead, as a body one can look into
}
