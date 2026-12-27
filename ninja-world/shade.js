// Shadows that were worked out ahead of time: how much sky each corner of a shape sees, so the inside of a tree, the foot of a wall and the gap under a roof are dark without costing anything while playing.
//   shade(name, geometry)      paints that into the colours of a shape, and gives it back
//   await loadShade()          before any shape is made. The numbers are in shade.bin, made by   node tools/shade.cjs   whenever a shape changes
// A shape that has changed since then no longer fits its numbers. It is left as it is, and tests/region.cjs says so.
import * as THREE from 'three';
const LOW = [0.46, 0.42, 0.55], LEAF = [0.52, 0.56, 0.60],      // light shines through leaves, so they never get as dark as stone
  all = new Map(); let ready = false;
export const missed = [], asked = globalThis.__shade ? (globalThis.__shaded = []) : null;
export async function loadShade() {
  if (ready) return; ready = true; if (asked) return;
  try { const b = await (await fetch('shade.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; for (const [name, count] of list) { all.set(name, new Uint8Array(b, o, count)); o += count; } } catch { /* the game looks flatter, and works */ }
}
export function shade(name, geo) {
  const C = geo.attributes.color, T = geo.attributes.tint; if (asked) { if (!asked.some(q => q[0] === name)) asked.push([name, geo]); return geo; }
  const S = all.get(name); if (!S || S.length !== C.count) { missed.push(name); return slim(geo); }
  for (let i = 0; i < C.count; i++) { const t = T.getX(i); if (t < 0) continue; const k = S[i] / 255, L = t > 0.9 && name !== 'f.rock' ? LEAF : LOW; for (let j = 0; j < 3; j++) C.array[i * 3 + j] *= L[j] + (1 - L[j]) * k; } return slim(geo);
}
// Mesh quantization: a point of a shape takes 24 bytes instead of 40. Directions fit into 8 bits each; colour and tint into 15 bits each, side by side, so that dark tones show no steps and a tint of exactly 1 or -1 stays exact.
// Read them with getX() and the like, never from the array
export function slim(geo) {
  const N = geo.attributes.normal, C = geo.attributes.color, T = geo.attributes.tint, W = geo.attributes.twig; if (!C || !T || C.isInterleavedBufferAttribute) return geo;
  const n = new Int8Array(N.count * 4), c = new Int16Array(C.count * 4), q = x => Math.round(Math.max(-1, Math.min(1, x)) * 32767); for (let i = 0; i < C.count; i++) { n[i * 4] = Math.round(N.getX(i) * 127); n[i * 4 + 1] = Math.round(N.getY(i) * 127); n[i * 4 + 2] = Math.round(N.getZ(i) * 127); c[i * 4] = q(C.getX(i)); c[i * 4 + 1] = q(C.getY(i)); c[i * 4 + 2] = q(C.getZ(i)); c[i * 4 + 3] = q(T.getX(i)); }
  const both = new THREE.InterleavedBuffer(c, 4); geo.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); geo.setAttribute('color', new THREE.InterleavedBufferAttribute(both, 3, 0, true)); geo.setAttribute('tint', new THREE.InterleavedBufferAttribute(both, 1, 3, true));
  if (W) { const w = new Int16Array(W.count * 2); for (let i = 0; i < W.count * 2; i++) w[i] = q(W.array[i]); geo.setAttribute('twig', new THREE.BufferAttribute(w, 2, true)); } return geo;
}
