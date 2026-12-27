// Small helpers for building low-poly props: every part goes into one mesh with painted vertex colours.
import * as THREE from 'three';
import { LU, LIGHT, NOISE } from './light.js';
import { MIST } from './region.js';
import { LEAFED, LEAF_T, cutout } from './cutout.js';
import { HEAT } from './blackbody.js';
import { KINDS, LAYERED, PANE, STUFF, ROOM } from './stuff.js';
import { GU, GLEAM, BUMP, WORLDLY } from './gleam.js';
export const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export const xf = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), Array.isArray(s) ? S.set(...s) : S.setScalar(s));

// tint: 0 keeps the painted colour, 1 lets each copy choose its own colour, -1 glows. Numbers below 0.1 say what it is made of (stuff.js); known colours get theirs by themselves.
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.leaf = new Map(); this.base = null; }
  add(geo, color, m, { tint = KINDS[color] || 0, smooth = false, top = null } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); if (this.base) g.applyMatrix4(this.base); if (!smooth) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, a = C.set(color).toArray(), b = top ? C.set(top).toArray() : a;
    for (let i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i));
      const k = top ? (p.getY(i) - y0) / (y1 - y0 || 1) : 0; this.c.push(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); this.t.push(tint);
    }
    return this;
  }
  // a window with a room behind it: a flat piece whose colours say how far from its middle a point lies
  pane(w, h, m, seed = 0) { const F = new THREE.PlaneGeometry(w, h).translate(0, 0, 0.03).toNonIndexed(), P = F.attributes.position, o = this.c.length; this.add(F, '#ffffff', m, { tint: PANE }); for (let i = 0; i < P.count; i++) { this.c[o + i * 3] = P.getX(i) / 8 + 0.5; this.c[o + i * 3 + 1] = P.getY(i) / 8 + 0.5; this.c[o + i * 3 + 2] = seed; } return this; }
  // what is painted like rock from here on, and is no leaf, lies in layers
  layered() { for (let i = 0; i < this.t.length; i++) if (!this.t[i] && !this.leaf.has(i) && this.c[i * 3 + 1] < this.c[i * 3] * 1.6) this.t[i] = LAYERED; return this; }
  box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0, o) { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, xf(x, y, z, ry), o); }
  cyl(rt, rb, h, seg, color, x = 0, y = 0, z = 0, o) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), color, xf(x, y, z), o); }
  ball(r, color, x, y, z, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.detail ?? 1), color, xf(x, y, z, 0, o.s || 1), { smooth: true, ...o }); }
  // Swooping temple roof with four corners (or more, for round towers).
  roof(w, d, h, color, x = 0, y = 0, z = 0, ry = 0, { sides = 4, tint = 1, lip = 0.12 } = {}) {
    const pts = [[1, -lip], [1.04, lip * 0.4], [0.72, 0.17], [0.42, 0.42], [0.18, 0.74], [0.03, 1]].map(([r, t]) => new THREE.Vector2(r, t * h)), k = sides === 4 ? Math.SQRT1_2 : 0.5;
    this.add(new THREE.LatheGeometry(pts, sides, sides === 4 ? Math.PI / 4 : 0), color, xf(x, y, z, ry, [w * k, 1, d * k]), { tint });
    return this.add(new THREE.CylinderGeometry(1, 1, 0.05, sides, 1, false, sides === 4 ? Math.PI / 4 : 0), '#4a2c2a', xf(x, y - lip * h, z, ry, [w * k * 0.99, 1, d * k * 0.99]));
  }
  tube(pts, r0, r1, seg, color, o) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = Math.max(4, pts.length * 3), g = new THREE.TubeGeometry(curve, n, 1, seg), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); } }
    g.computeVertexNormals(); return this.add(g, color, null, { smooth: true, ...o });
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('tint', this.t, 1);
    // where the picture of a twig lies on it (cutout.js): corner -> place in the picture. Shapes without leaves do not carry it
    if (this.leaf.size) { const a = new Float32Array(this.t.length * 2).fill(-1); for (const [i, p] of this.leaf) { a[i * 2] = p[0]; a[i * 2 + 1] = p[1]; } g.setAttribute('twig', new THREE.BufferAttribute(a, 2)); g.userData.leafed = true; } return g;
  }
}
// One painted material for all props. far/near make instanced copies grow in and out instead of popping.
// swap: 1 only nearer than uniforms.swap, -1 only farther: the detailed and the plain copy of one thing.
// tall: it throws its own long shadow in the picture of the whole land (light.js), so it must not stand in it.
// leaf: for shapes with twigs on them, which are cut out by a picture. Not to be asked for: matFor(shape, material) gives the right one of the two
// BAND: for that part of the distance on either side both are drawn, and the one that leaves shrinks a little into the one that comes
export const BAND = 0.07;
export const matFor = (geo, mat) => geo.userData.leafed && mat.userData.leafy ? mat.userData.leafy() : mat;
export function propMaterial(o = {}) {
  const { near = 0, far = 0, wind = 0, uniforms = {}, side = THREE.FrontSide, tall = false, swap = 0, leaf = false } = o;
  const leafy = wind || tall || near;      // these draw trees and bushes: what has a tint of 1 there is a leaf (stone has 0.998, flora.js)
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side }); m.userData.prop = true; if (leaf) cutout(m); else { let twin = null; m.userData.leafy = () => twin ||= propMaterial({ ...o, leaf: true }); }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, LU, GU, uniforms); if (leaf) s.uniforms.leafT = LEAF_T;
    s.vertexShader = (leaf ? 'attribute vec2 twig;varying vec2 vTwig;' : '') + 'attribute float tint;varying float vGlow,vLeaf;varying vec3 vAt,vIn;varying vec4 vStuff;uniform float time' + (swap ? ',swap' : '') + ';uniform vec3 origin;\n' + s.vertexShader.replace('#include <color_vertex>', `vGlow = tint < 0. ? 1. : 0.; vColor = vec4(color, 1.); vStuff = vec4(0.); vIn = position; vLeaf = ${leafy ? 'step(.9985, tint)' : '0.'};${leaf ? 'vTwig = twig;' : ''}
      #ifdef USE_INSTANCING_COLOR
      vColor.rgb *= mix(vec3(1.), instanceColor.rgb, tint < .1 ? 0. : tint);
      ${leafy ? `{ vec2 q = instanceMatrix[3].xz; float v = sin(q.x * .021 + sin(q.y * .017) * 2.) * sin(q.y * .019 + sin(q.x * .013) * 1.7) * .5 + .5, h = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); vColor.rgb *= mix(vec3(1.), mix(vec3(.84, .98, 1.03), vec3(1.24, 1.07, .66), clamp(v * .75 + h * .45 - .1, 0., 1.)), vLeaf * .8); }` : ''}
      #endif
      // what it is made of, and which of its kind this one is: every house and every rock has a number of its own
      { float kind = tint < 0. ? (tint > -.75 ? 6. : 0.) : tint < .1 ? floor(tint * 50. + .5) + step(.075, tint) : ${leafy ? 'tint > .99 && tint < .9985 ? 4. : 0.' : '0.'};
      if (kind > .5) {
      #ifdef USE_INSTANCING
      vec2 q = instanceMatrix[3].xz;
      #else
      vec2 q = modelMatrix[3].xz;
      #endif
      float own = fract(sin(dot(q, vec2(12.9898, 78.233))) * 4375.5453); vStuff = vec4(0., 0., own, kind);
      if (kind > 5.5) { vStuff.xy = color.xy * 8. - 4.; vStuff.z = fract(own + color.z); vColor.rgb = vec3(1., .80, .44); }
      else if (kind < 1.5) vColor.rgb *= own < .34 ? vec3(1.) : own < .50 ? vec3(1., .80, .58) : own < .66 ? vec3(.82, .92, 1.02) : own < .80 ? vec3(1.02, .74, .64) : vec3(.60, .44, .34);
      else if (kind < 2.5) vColor.rgb *= mix(vec3(.74, .70, .72), vec3(1.30, 1.14, .92), fract(own * 5.3));
      else if (kind < 3.5) vColor.rgb *= mix(vec3(.88, .94, 1.04), vec3(1.12, 1.02, .88), fract(own * 3.1)); } }`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 at = instanceMatrix[3].xyz; float d = distance(at.xz, cameraPosition.xz);
        ${far ? `transformed *= 1. - smoothstep(${(far * 0.86).toFixed(1)}, ${far.toFixed(1)}, d);` : ''} ${near ? `transformed *= smoothstep(${(near * 0.86).toFixed(1)}, ${near.toFixed(1)}, d);` : ''}
        ${swap > 0 ? `{ float e = d / swap; transformed *= e > ${(1 + BAND).toFixed(3)} ? 0. : 1. - .05 * smoothstep(1., ${(1 + BAND).toFixed(3)}, e); }` : swap < 0 ? `{ float e = d / swap; transformed *= e < ${(1 - BAND).toFixed(3)} ? 0. : 1. - .05 * smoothstep(1., ${(1 - BAND).toFixed(3)}, e); }` : ''} ${wind ? `float w = position.y * position.y * ${wind.toFixed(4)}; transformed.x += w * sin(time * 1.7 + at.x * .05 + at.z * .03); transformed.z += w * .6 * sin(time * 1.3 + at.z * .06);
          // leaves tremble on their own, more when a gust runs through
          if (vLeaf > .5 && d < 130.) { float g = sin(time * .7 + at.x * .021 + at.z * .013); transformed += vec3(sin(time * 4.1 + position.y * 3.3 + position.z * 2.1), .7 * sin(time * 5.3 + position.x * 3.7), sin(time * 3.7 + position.x * 2.9 + position.y)) * ${wind > 0.05 ? '.012' : '.035'} * (.6 + g * g); }` : ''} }
      #endif`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      q = instanceMatrix * q;
      #endif
      vAt = (modelMatrix * q).xyz + origin; }`);
    s.fragmentShader = `${leaf ? LEAFED + 'float twigA = 1.;' : ''}varying float vGlow,vLeaf;varying vec3 vAt,vIn;varying vec4 vStuff;uniform float time;uniform vec3 sunDir,sunCol;${NOISE}\n${LIGHT}\n${GLEAM}\n${MIST}\n${BUMP}\n${WORLDLY}\n${HEAT}${STUFF}${ROOM}float propSun=1.;\n` + s.fragmentShader.replace('#include <normal_fragment_maps>', `${leaf ? `if (vTwig.x >= 0.) { vec2 q = texture2D(leafT, vTwig).rg; twigA = clamp((q.r - .5) / max(fwidth(q.r), .02) + .5, 0., 1.); if (twigA < .02) discard; diffuseColor.rgb *= mix(1., .42 + .80 * q.g, 1. - smoothstep(60., 260., length(vViewPosition))); }
` : ''}#include <normal_fragment_maps>
      if (vStuff.w > .5 && vStuff.w < 5.5) { float z = length(vViewPosition), k = 1. - smoothstep(26., 70., z); if (vStuff.w > 4.5) diffuseColor.rgb *= mix(vec3(1.), strata(vAt, .03 + z * .0012), 1. - smoothstep(500., 1500., z)); else if (k > 0. && gRim > 0.) { diffuseColor.rgb *= pattern(vStuff.w, vStuff.z, k, vColor.rgb); normal = bumped(normal, -vViewPosition, stuffH, .05 * k * (1. - smoothstep(9., 30., z))); } }
      { /* bright plaster and paint stay smooth */ float far_ = length(vViewPosition), k = abs(vStuff.w - 5.) < .5 ? 0. : (1. - smoothstep(25., 150., far_)) * (1. - vGlow); if (k > .01) { vec3 p = vAt * 1.6; k *= 1. - smoothstep(.10, .45, length(fwidth(p))); k *= 1. - .72 * smoothstep(.34, .66, dot(diffuseColor.rgb, vec3(.3, .6, .1))); float h = ns(p.xz + p.y * .6); if (vLeaf > .5 || vStuff.w > .5) h = .38 + h * 1.25; /* leaves are small shapes already, and brick, wood and layered rock have their own pattern: one look is enough */ else h += .55 * ns(p.zy * 2.3 + p.x) + .22 * ns(p.yx * 3.7 + p.z * 3.1); normal = bumped(normal, -vViewPosition, h, .085 * k); diffuseColor.rgb *= 1. + k * .22 * (h - .95); } }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (lK.x + lK.y + lK.z > 0.) { vec4 l = landAt(vAt); vec3 wn_ = worldly(normal); float s = sunOn(vAt, l, ${tall}, max(dot(wn_, sunDir), vLeaf)); reflectedLight.directDiffuse *= s; propSun = s; float up = dot(normal, mat3(viewMatrix) * vec3(0., 1., 0.)); reflectedLight.directDiffuse += diffuseColor.rgb * sunCol * dance(vAt, clamp(up, 0., 1.), l.a, distance(vAt, cameraPosition + origin)) * s * .5; if (lampP[0].w > 0.) reflectedLight.directDiffuse += diffuseColor.rgb * lampOn(vAt, wn_); }`).replace('#include <opaque_fragment>', `vec3 shine_ = vColor.rgb * 1.15; float soft_ = 1.;
      if (vStuff.w > 5.5 && gRim > 0.) { float z = length(vViewPosition), k = 1. - smoothstep(70., 130., z); if (k > 0.) { vec3 a = dFdx(vViewPosition), b = dFdy(vViewPosition); vec2 u = dFdx(vStuff.xy), v = dFdy(vStuff.xy); float det = u.x * v.y - u.y * v.x; if (abs(det) > 1e-12) { vec3 X = -normalize((a * v.y - b * u.y) / det), Y = -normalize((b * u.x - a * v.x) / det), D = -vViewPosition / z; vec3 r = room(vStuff.xy, vec3(dot(D, X), dot(D, Y), abs(dot(D, normalize(cross(X, Y))))), vStuff.z, time); shine_ = mix(shine_, r, k); soft_ = 1. - .75 * k * (1. - smoothstep(.6, 1.2, r.r)); } } }
      outgoingLight = mix(outgoingLight, shine_, vGlow);
      if (gRim > 0. && lK.z > 0.) { vec3 N = worldly(normal), V = worldly(vViewPosition); float e = 1. - max(dot(N, V), 0.), r = e * e * e, back = pow(max(dot(-V, sunDir), 0.), 3.), s = mix(.3, 1., propSun);
        // the sun shines through leaves, and an edge against the light is bright
        ${leafy ? 'outgoingLight += vLeaf * diffuseColor.rgb * sunCol * (vec3(1.05, 1.10, .42) * back * s * .85 + r * s * (.16 + .5 * back)) * gRim;' : ''}
        outgoingLight += (1. - vGlow) * gRim * r * (diffuseColor.rgb * .7 + .06) * (gHi * .16 * smoothstep(-.2, .7, N.y) + sunCol * s * .34 * back); }
      { vec3 N = worldly(normal); float wt = max(gWet * smoothstep(-.1, .7, N.y), lK.z * smoothstep(1.8, .4, vAt.y)) * (1. - vGlow) * (1. - smoothstep(200., 500., length(vViewPosition))), k = max(wt, vGlow); if (k > .01) { vec3 g = shineOf(N, worldly(vViewPosition), vColor.rgb, vGlow * .35, mix(.5, .2, k), propSun); outgoingLight = outgoingLight * (1. - .35 * wt) + g * k * (1. - .25 * vGlow); } }
      outgoingLight = deep(outgoingLight, vAt, cameraPosition + origin); if (lK.z > 0.) outgoingLight = misted(outgoingLight, vAt, cameraPosition + origin, length(vViewPosition));\n#include <opaque_fragment>\ngl_FragColor.a = ${leaf ? 'twigA' : '1. - vGlow * .7 * soft_'};`);
  };
  m.customProgramCacheKey = () => [near, far, wind, tall, swap, leaf].join(); return m;
}
