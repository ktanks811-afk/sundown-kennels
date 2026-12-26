// Shadows that were worked out ahead of time: how much sky each corner of a shape sees, so the inside of a tree, the foot of a wall and the gap under a roof are dark without costing anything while playing.
//   shade(name, geometry)      paints that into the colours of a shape, and gives it back
//   await loadShade()          before any shape is made. The numbers are in shade.bin, made by   node tools/shade.cjs   whenever a shape changes
// A shape that has changed since then no longer fits its numbers. It is left as it is, and tests/region.cjs says so.
const LOW = [0.46, 0.42, 0.55], LEAF = [0.52, 0.56, 0.60],      // light shines through leaves, so they never get as dark as stone
  all = new Map(); let ready = false;
export const missed = [], asked = globalThis.__shade ? (globalThis.__shaded = []) : null;
export async function loadShade() {
  if (ready) return; ready = true; if (asked) return;
  try { const b = await (await fetch('shade.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; for (const [name, count] of list) { all.set(name, new Uint8Array(b, o, count)); o += count; } } catch { /* the game looks flatter, and works */ }
}
export function shade(name, geo) {
  const C = geo.attributes.color, T = geo.attributes.tint; if (asked) { if (!asked.some(q => q[0] === name)) asked.push([name, geo]); return geo; }
  const S = all.get(name); if (!S || S.length !== C.count) { missed.push(name); return geo; }
  for (let i = 0; i < C.count; i++) { const t = T.getX(i); if (t < 0) continue; const k = S[i] / 255, L = t > 0.9 && name !== 'f.rock' ? LEAF : LOW; for (let j = 0; j < 3; j++) C.array[i * 3 + j] *= L[j] + (1 - L[j]) * k; } return geo;
}
