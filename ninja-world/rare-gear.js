// What a rare mix (rare.js) wears in its form, on top of the body the blood has made: one big thing that nobody else has.
//   regalia(id, at, [c1, c2])     at(bone, x, y, z, object, tick(t, dt)) hangs it on a bone, see FormFX.load in ninja-forms.js
import * as THREE from 'three';
import { glow, horn, inked, leaf, lit } from './race-gear.js';
const TAU = Math.PI * 2, group = (...L) => { const g = new THREE.Group(); g.add(...L); return g; }, small = (...L) => { const g = group(...L); g.scale.setScalar(0.86); return group(g); }, mesh = (geo, mat) => new THREE.Mesh(geo, mat), solid = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), blade = (len, w) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(0, len); s.lineTo(w, 0); return new THREE.ShapeGeometry(s); };
const ringOf = (n, make) => group(...Array.from({ length: n }, (_, i) => { const o = make(i); o.rotation.z = i / n * TAU; return o; }));

function wolf(c1, c2) {
  const g = new THREE.Group(), fur = '#2a1210', put = (o, x, y, z, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  put(inked(new THREE.SphereGeometry(0.085, 14, 10).scale(1, 0.95, 1.1), fur, 0.005), 0, 0, 0); put(inked(new THREE.CylinderGeometry(0.030, 0.056, 0.13, 10).rotateX(Math.PI / 2), fur, 0.005), 0, -0.012, 0.115); const jaw = put(inked(new THREE.CylinderGeometry(0.020, 0.042, 0.11, 8).rotateX(Math.PI / 2).scale(1, 0.5, 1), '#160808', 0.004), 0, -0.052, 0.10, 0.35);
  for (const s of [1, -1]) { put(inked(leaf(0.13, 0.035), fur, 0.004), s * 0.05, 0.055, -0.02, -0.25, -s * 0.25); put(mesh(new THREE.SphereGeometry(0.017, 8, 6).scale(1.3, 0.7, 0.8), lit(c2)), s * 0.042, 0.022, 0.078); for (const z of [0.12, 0.155]) put(mesh(new THREE.ConeGeometry(0.008, 0.034, 5).rotateX(Math.PI), lit('#fff4dc')), s * 0.022, -0.045, z); }
  put(mesh(new THREE.SphereGeometry(0.022, 8, 6), lit(c1)), 0, -0.035, 0.10); for (let i = 0; i < 5; i++) put(mesh(leaf(0.17, 0.03), glow(i % 2 ? c2 : c1, 0.85)), 0, 0.045 - i * 0.028, -0.065, -1.1 - i * 0.3, (i % 2 ? 1 : -1) * 0.2); g.jaw = jaw; return g;
}

const WEAR = {
  // a black sun stands behind the shoulders
  eclipse(at, [c1, c2]) {
    const rays = ringOf(18, i => mesh(blade(i % 2 ? 0.20 : 0.34, 0.034).translate(0, 0.37, 0), glow(i % 2 ? c2 : c1, 0.9))), rim = mesh(new THREE.TorusGeometry(0.385, 0.016, 6, 60), lit('#fff3d0')), dark = mesh(new THREE.CircleGeometry(0.385, 48), solid('#06030c')); dark.position.z = 0.004;
    at('Chest', 0, 0.40, -0.30, small(rays, dark, rim), t => { rays.rotation.z = t * 0.35; rays.scale.setScalar(1 + 0.05 * Math.sin(t * 3)); });
    at('Head', 0, 0.30, 0.02, group(mesh(new THREE.RingGeometry(0.10, 0.118, 40, 1, 0.5, 5.3).rotateX(-1.3), glow(c1, 1, false))), null);
  },
  // the jaws of something far too big close around the shoulders, and its light hangs in front
  maw(at, [c1, c2]) {
    for (const s of [1, -1]) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const k = 1 - 0.13 * i, a = inked(horn([[0, 0, 0], [0.12 * k, 0.12 * k, -0.02], [0.17 * k, 0.30 * k, 0.08], [0.08 * k, 0.44 * k, 0.18]], 0.032 * k, 14, 7), '#d9fff4', 0.005); a.position.set(0.02 * i, -0.075 * i, 0.03); a.rotation.y = -0.30 * i + 0.5; g.add(a); } const w = group(g); g.scale.x = s; at('Chest', s * 0.13, 0.17, -0.06, w, t => { g.rotation.x = 0.10 * Math.sin(t * 1.9); }); }
    const stalk = mesh(horn([[0, 0, 0], [0, 0.16, -0.02], [0, 0.25, 0.10], [0, 0.20, 0.22]], 0.012, 16, 6, 6), solid('#0b4a52')), bulb = mesh(new THREE.SphereGeometry(0.036, 14, 10), lit('#eafffb')), halo = mesh(new THREE.SphereGeometry(0.075, 14, 10), glow(c1, 0.45)); for (const o of [bulb, halo]) o.position.set(0, 0.19, 0.225); const g = group(stalk, bulb, halo); at('Head', 0, 0.20, 0.03, group(g), t => { g.rotation.set(0.10 * Math.sin(t * 1.6), 0, 0.12 * Math.sin(t * 1.1)); halo.scale.setScalar(1 + 0.25 * Math.sin(t * 5)); });
    const fin = mesh(leaf(0.55, 0.12), glow(c2, 0.55)); at('Chest', 0, 0.05, -0.16, group(fin), t => { fin.rotation.x = -0.75 + 0.08 * Math.sin(t * 2.3); });
  },
  // two more heads
  gate(at, [c1, c2]) { for (const s of [1, -1]) { const h = wolf(c1, c2); h.scale.setScalar(1.35); at('Chest', s * 0.25, 0.27, 0.0, group(h), t => { const q = t * 1.7 + s; h.rotation.set(0.12 * Math.sin(q), s * (0.42 + 0.18 * Math.sin(q * 0.6)), -s * 0.12); h.position.y = 0.012 * Math.sin(q * 1.3); h.jaw.rotation.x = 0.35 + 0.3 * Math.max(0, Math.sin(q * 1.4)); }); } },
  // a heart of molten stone, and pieces of a mountain that will not leave
  titan(at, [c1, c2]) {
    const core = mesh(new THREE.IcosahedronGeometry(0.052, 0), lit('#fff0c0')), heat = mesh(new THREE.IcosahedronGeometry(0.090, 1), glow(c1, 0.55)); at('Chest', 0, 0.06, 0.15, group(core, heat), t => { const k = 1 + 0.18 * Math.max(0, Math.sin(t * 5)) ** 4; heat.scale.setScalar(k * 1.1); core.scale.setScalar(k); core.rotation.y = t; });
    const R = Array.from({ length: 11 }, (_, i) => { const z = 0.055 + 0.032 * (i * 7 % 4), g = group(inked(new THREE.DodecahedronGeometry(z).scale(1, 0.8 + 0.1 * (i % 4), 1), ['#6e5a4c', '#8a7260', '#54453c'][i % 3], 0.006)); if (i % 3 === 0) g.add(mesh(new THREE.OctahedronGeometry(z * 0.75).scale(0.35, 1.5, 0.35), glow(c2, 0.9))); return g; });
    at('Chest', 0, 0.14, -0.05, group(...R), t => R.forEach((o, i) => { const a = i / 11 * TAU + t * (i % 2 ? 0.35 : 0.28), r = 0.40 + 0.09 * (i % 3); o.position.set(Math.cos(a) * r, 0.17 * Math.sin(i * 2.4) + 0.03 * Math.sin(t * 1.8 + i) + 0.05, Math.sin(a) * r * 0.8); o.rotation.set(t * 0.4 + i, t * 0.3, i); }));
  },
  // somebody else is holding the strings
  doll(at, [c1, c2]) {
    const bars = group(...[0.6, -0.6].map(r => { const b = inked(new THREE.BoxGeometry(0.56, 0.030, 0.042), '#7a3a5c', 0.005); b.rotation.y = r; return b; })), ends = [[0.24, 0.16], [-0.24, 0.16], [0.24, -0.16], [-0.24, -0.16], [0.10, 0], [-0.10, 0]], L = ends.map(([x, z], i) => { const m = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 4).translate(0, -0.5, 0), glow(i % 2 ? c2 : c1, 1)); m.position.set(x, 0, z); m.scale.y = i > 3 ? 0.50 : 0.80 + 0.10 * (i % 2); return m; }), g = group(bars, ...L);
    at('Head', 0, 0.72, -0.02, group(g), t => { g.rotation.set(0.13 * Math.sin(t * 1.4), 0.25 * Math.sin(t * 0.7), 0.16 * Math.sin(t * 1.9)); L.forEach((m, i) => { m.rotation.set(-g.rotation.x + 0.03 * Math.sin(t * 7 + i), 0, -g.rotation.z + 0.03 * Math.cos(t * 6 + i)); }); });
    const mask = group(inked(new THREE.SphereGeometry(0.092, 18, 14, 0, TAU, 0, Math.PI * 0.62).rotateX(Math.PI / 2).scale(0.92, 1.18, 0.55), '#fbf4f6', 0.004)); for (const s of [1, -1]) { const e = mesh(new THREE.CircleGeometry(0.017, 14).scale(1.4, 0.6, 1), solid('#1a0a16')); e.position.set(s * 0.034, 0.014, 0.047); e.rotation.z = s * 0.3; const k = mesh(blade(0.05, 0.009).rotateZ(Math.PI), solid(c1)); k.position.set(s * 0.034, 0.002, 0.049); mask.add(e, k); } at('Head', 0.115, 0.17, 0.02, group(mask), null); mask.rotation.set(-0.15, 0.95, 0);
  },
  // the storm wears a crown, and the crown is on this head
  storm(at, [c1, c2]) {
    const crown = group(...Array.from({ length: 9 }, (_, i) => { const w = i / 9 * TAU, o = group(mesh(blade(i % 3 ? 0.15 : 0.27, 0.030), solid(i % 3 ? c1 : c2)), mesh(blade(i % 3 ? 0.18 : 0.31, 0.044).translate(0, -0.01, -0.002), glow(c1, 0.5))); o.position.set(Math.sin(w) * 0.165, 0, Math.cos(w) * 0.165); o.rotation.set(0.16, w, 0, 'YXZ'); return o; }), mesh(new THREE.TorusGeometry(0.165, 0.011, 6, 48).rotateX(Math.PI / 2), lit('#ffffff'))), P = new Float32Array(6 * 8 * 3), geo = new THREE.BufferGeometry(), arcs = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); arcs.frustumCulled = false; let next = 0;
    at('Head', 0, 0.36, -0.01, group(crown, arcs), (t, dt) => { crown.rotation.y = t * 1.1; crown.position.y = 0.018 * Math.sin(t * 2.4); if ((next -= dt) > 0) return; next = 0.07; for (let i = 0; i < 6; i++) { let w = Math.random() * TAU, y = 0.05, x = Math.sin(w) * 0.17, z = Math.cos(w) * 0.17; for (let j = 0; j < 4; j++) { const o = (i * 8 + j * 2) * 3; P.set([x, y, z], o); w += (Math.random() - 0.3) * 0.6; y += (Math.random() - 0.35) * 0.12; const r = 0.17 + 0.07 * Math.random(); x = Math.sin(w) * r; z = Math.cos(w) * r; P.set([x, y, z], o + 3); } } geo.attributes.position.needsUpdate = true; });
    const veil = Array.from({ length: 3 }, (_, i) => mesh(new THREE.TorusGeometry(0.42 + 0.09 * i, 0.010, 5, 50, 4.2).rotateX(Math.PI / 2), glow(i % 2 ? c2 : c1, 0.8))); at('Chest', 0, -0.05, 0, group(...veil), t => veil.forEach((m, i) => { m.rotation.set(0.12 * Math.sin(t + i), t * (2.4 - 0.5 * i) + i * 2, 0.12 * Math.cos(t * 1.2 + i)); m.position.y = 0.17 * (i - 1); }));
  },
  // a red moon behind the back, and what it was sharpened on
  moon(at, [c1, c2]) {
    const disc = mesh(new THREE.CircleGeometry(0.36, 48), solid(c1)), dark = mesh(new THREE.CircleGeometry(0.32, 48).translate(0.09, 0.05, 0.003), solid('#2a0410')), haze = mesh(new THREE.RingGeometry(0.36, 0.47, 48), glow(c1, 0.45)); at('Chest', 0, 0.42, -0.30, small(haze, disc, dark), t => { haze.scale.setScalar(1 + 0.04 * Math.sin(t * 2.2)); });
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const b = group(inked(horn([[0, 0, 0], [0.24, 0.16, 0], [0.42, 0.10, 0.02], [0.52, -0.12, 0.06]], 0.050, 18, 6, 2.2).scale(1, 1, 0.35), '#3b0a16', 0.005), mesh(horn([[0.02, -0.015, 0], [0.24, 0.125, 0], [0.40, 0.07, 0.02], [0.51, -0.12, 0.06]], 0.022, 18, 5, 2.2), lit(c2))), k = 1 - 0.22 * i; b.scale.set(s * k, k, k); at('Chest', s * 0.08, 0.16 - 0.14 * i, -0.19, group(b), t => { b.rotation.z = s * ((i ? -0.35 : 0.42) + 0.08 * Math.sin(t * 1.9 + i)); b.rotation.y = s * (0.30 + 0.08 * Math.sin(t * 1.3)); }); }
  },
  // a clock that does not agree with itself
  zero(at, [c1, c2]) {
    const face = group(mesh(new THREE.RingGeometry(0.40, 0.425, 60), solid('#ffffff')), mesh(new THREE.RingGeometry(0.28, 0.288, 60), glow(c2, 1, false)), ringOf(12, i => mesh(new THREE.PlaneGeometry(i % 3 ? 0.012 : 0.024, i % 3 ? 0.05 : 0.09).translate(0, 0.355, 0), solid(i % 3 ? c2 : '#ffffff')))), back = mesh(new THREE.CircleGeometry(0.40, 48).translate(0, 0, -0.006), glow('#1a1038', 0.5, false)), long = mesh(blade(0.36, 0.016), lit(c2)), short = mesh(blade(0.22, 0.024), lit('#ffffff')); long.position.z = short.position.z = 0.006; at('Chest', 0, 0.40, -0.30, small(back, face, long, short), t => { face.rotation.z = -t * 0.12; const tick = Math.floor(t * 2) + Math.min(1, (t * 2 % 1) * 5); long.rotation.z = -tick * TAU / 12; short.rotation.z = t * 1.9; });
    const S = Array.from({ length: 6 }, (_, i) => mesh(new THREE.OctahedronGeometry(0.035).scale(0.45, 1.6, 0.45), lit(i % 2 ? c2 : '#ffffff'))); at('Chest', 0, 0.05, 0, group(...S), t => S.forEach((m, i) => { const u = Math.floor(t * 3 + i * 0.5) * 0.7 + i / 6 * TAU; m.position.set(Math.cos(u) * 0.50, 0.22 * Math.sin(i * 1.9), Math.sin(u) * 0.50); }));
  },
};
export const regalia = (id, at, colors) => WEAR[id]?.(at, colors);
