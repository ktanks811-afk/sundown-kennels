// The training dojos: real buildings in the open world, open at the front, with three straw dummies inside. The first stands near the village, the others near other places.
//   const hall = buildHall(world);  hall.more(taken)      the first one; more() adds the others, once everything else has its place
//   hall.all                        every dojo: { x, y, z, name, start }; near, inside, keep and update look after all of them
//   hall.at(p, margin)              the dojo p stands in, or null
//   hall.host(d, on)                a duel between two players begins or ends in dojo d: the dummies make room
import * as THREE from 'three';
import { Kit, propMaterial } from './kit.js';
import { tiled } from './houses.js';
import { shade } from './shade.js';
const W = 17, D = 13, H = 9, RED = '#c8362f', DARK = '#3a2630', WOOD = '#7a4f38', CREAM = '#f3e3c2', GOLD = '#ffcf4a';   // half width, half depth, wall height
// where the others stand: the place they are close to, their name and the colour of the roof. The order is part of the online talk: only add at the end
const MORE = [['harbor', 'Tidebell dojo', '#2f8f86'], ['blossom', 'Blossom dojo', '#c8577f'], ['oasis', 'Mirage dojo', '#c98a2f'], ['monastery', 'Frostfang dojo', '#5f7fc0'], ['watch', 'Lonewind dojo', '#7a4fa8']];

// the ground under a whole building: its lowest and highest point
const footing = (world, x, z) => { let lo = 1e9, hi = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 3; j++) { const h = world.heightAt(x + i * 10, z + j * 8); lo = Math.min(lo, h); hi = Math.max(hi, h); } return { x, z, lo, hi }; };

export function buildHall(world) {
  // the flattest open ground between the village and the place where new players arrive
  let best = null, low = 1e9; for (let x = -1960; x <= -1640; x += 16) for (let z = 1180; z <= 1620; z += 16) {
    const s = footing(world, x, z); if (s.lo < 4 || world.near(x, z).some(s => Math.hypot(s.x - x, s.z - z) < s.r + 34) || world.clearings.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 60)) continue;
    const c = (s.hi - s.lo) * 30 + Math.hypot(x + 1800, z - 1400) * 0.1; if (c < low) { low = c; best = s; }
  }
  const mat = propMaterial(), all = [raise(world, best, mat, { name: 'Training dojo', roof: '#3f6f8f' })], one = all[0], at = (p, m = 0) => all.find(d => d.inside(p, m)) || null;
  return {
    ...one, all, at, inside: (p, m) => !!at(p, m), near(p, reach) { for (const d of all) { const t = d.near(p, reach); if (t) return t; } return null; }, update(dt) { for (const d of all) d.update(dt); }, keep(cam, p) { at(p)?.keep(cam, p); }, host(d, on) { d.host(on); },
    more(taken) {
      const places = Object.fromEntries(world.info.places.map(p => [p.id, p])); for (const [id, name, roof] of MORE) {
        const p = places[id]; let best = null, low = 1e9; for (let d = p.r + 90; d < p.r + 900; d += 30) for (let i = 0; i < 30; i++) {
          const a = i / 30 * 6.2832 + d, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, far = d * 0.04; if (far >= low || Math.max(Math.abs(x), Math.abs(z)) > 5800 || !world.biomeAt(x, z)) continue; const s = footing(world, x, z), c = (s.hi - s.lo) * 12 + far; if (s.lo < 4 || c >= low) continue;
          if ([[0, 0], [28, 0], [-28, 0], [0, 28], [0, -28], [26, 26], [26, -26], [-26, 26], [-26, -26]].some(([a, b]) => world.near(x + a, z + b).some(s => s.r > 1.6 && Math.hypot(s.x - x, s.z - z) < s.r + 32)) || [...taken, ...all].some(t => Math.hypot(t.x - x, t.z - z) < 150)) continue; low = c; best = s;
        }
        if (best) all.push(raise(world, best, mat, { name, roof })); else { console.error('No level ground for ' + name); all.push({ ...one, lost: true, near: () => null, inside: () => false, update() {} }); }
      }
    },
  };
}

// one building: the ninja's way in is always toward +z
function raise(world, best, mat, { name, roof }) {
  const { x, z, lo, hi } = best, y = hi + 0.5, deep = hi - lo + 5, k = new Kit();
  // floor, steps, walls with paper windows, posts, roof
  k.box(W * 2 + 3, deep, D * 2 + 3, '#8d8478', 0, -deep - 0.02, 0); k.box(W * 2 + 1.4, 0.4, D * 2 + 1.4, WOOD, 0, -0.38, 0); for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) k.box(4.6, 0.06, 4.8, (i + j) % 2 ? '#c9bd7c' : '#d8cc8c', i * 4.8, 0, j * 5);
  for (let i = 1; i <= 7; i++) k.box(12, deep, 1.6, '#a9a7a2', 0, -deep - i * 0.55, D + 1.2 + i * 1.3);
  k.box(W * 2, H, 0.5, CREAM, 0, 0, -D); for (const s of [-1, 1]) { k.box(0.5, H, D * 2, CREAM, s * W, 0, 0); for (const j of [-1, 0, 1]) { k.box(0.7, 3.6, 5, '#ffe9b8', s * W, 2.6, j * 7.6, 0, { tint: -1 }); k.box(0.8, 3.8, 0.24, WOOD, s * W, 2.5, j * 7.6); k.box(0.8, 0.24, 5.2, WOOD, s * W, 4.3, j * 7.6); } k.box(0.7, 1, D * 2, WOOD, s * W, 0, 0); }
  k.box(W * 2, 1, 0.8, WOOD, 0, 0, -D); for (const s of [-1, 1]) for (const j of [-1, 0, 1]) k.box(1, H, 1, RED, s * W, 0, j * D); for (const s of [-1, 1]) { k.box(1, H, 1, RED, s * 7, 0, D); k.box(1, H, 1, RED, s * 7, 0, -D + 0.2); }
  k.box(W * 2 + 1, 1.1, 1.1, RED, 0, H - 1, D); k.box(W * 2, 0.5, 0.7, DARK, 0, H - 0.4, 0);
  k.box(5.2, 5.4, 0.2, '#fffaf0', 0, 2.4, -D + 0.4); k.box(5.8, 0.4, 0.5, DARK, 0, 7.8, -D + 0.5); k.box(5.8, 0.4, 0.5, DARK, 0, 2.2, -D + 0.5); k.add(new THREE.RingGeometry(1.2, 1.7, 28), RED, new THREE.Matrix4().makeTranslation(0, 5.1, -D + 0.56)); k.add(new THREE.CircleGeometry(0.55, 20), RED, new THREE.Matrix4().makeTranslation(0, 5.1, -D + 0.56));
  for (const s of [-1, 1]) { k.box(0.24, 3.4, 0.24, DARK, s * 13, 0, -D + 2); k.box(3.6, 0.24, 0.24, DARK, s * 11.6, 1.6, -D + 2); k.box(3.6, 0.24, 0.24, DARK, s * 11.6, 2.9, -D + 2); k.box(0.24, 3.4, 0.24, DARK, s * 10.2, 0, -D + 2); for (let i = 0; i < 4; i++) k.cyl(0.09, 0.09, 4, 5, '#b98a4a', s * (10.6 + i * 0.7), 0.1, -D + 2.3); for (const j of [-6, 6]) { k.cyl(0.05, 0.05, 1.4, 4, DARK, s * 9, H - 1.8, j); k.ball(0.85, '#ffb050', s * 9, H - 2.4, j, { tint: -1, s: [1, 1.2, 1] }); } }
  tiled(k, W * 2 + 12, D * 2 + 12, 8, roof, 0, H + 0.9, 0, 0, { tint: 0, cols: 18, rows: 6 }); k.box(9, 0.8, 0.8, GOLD, 0, H + 8.2, 0);
  k.box(9, 2.4, 0.4, DARK, 0, H - 0.2, D + 1); k.box(8.4, 1.8, 0.5, GOLD, 0, H + 0.1, D + 1); for (const s of [-1, 1]) { k.cyl(0.18, 0.22, 7, 6, DARK, s * 9.6, -2.6, D + 9); k.box(0.16, 4.6, 1.9, RED, s * 9.6, 0, D + 10); }
  const m = new THREE.Mesh(shade('hall', k.geometry()), mat); m.position.set(x, y, z); m.geometry.computeBoundingSphere(); world.group.add(m); { const c = { x, z: z + 4, r: 30 }; world.clearings.push(c); world.regrow(c); }
  // solid parts, as upright cylinders: floor, stairs, walls, roof
  world.roofs.add(m, () => y + H + 1);
  const post = (a, b, r, y0, y1) => world.solid(x + a, z + b, r, y + y0, y + y1); for (let a = -W; a <= W; a += 3.4) for (let b = -D; b <= D; b += 3.25) { post(a, b, 2.7, -deep, 0); post(a, b, 2.7, H + 0.6, H + 1.4 + 6.6 * (1 - Math.max(Math.abs(a) / (W + 6), Math.abs(b) / (D + 6)))); }
  for (let i = 1; i <= 7; i++) for (let a = -5; a <= 5; a += 1) post(a, D + 1.2 + i * 1.3, 0.95, -deep, -i * 0.55);
  for (let a = -W; a <= W; a += 1) post(a, -D, 0.75, -1, H); for (let b = -D; b <= D; b += 1) for (const s of [-1, 1]) post(s * W, b, 0.75, -1, H); for (const s of [-1, 1]) post(s * 7, D, 0.7, -1, H);

  // a dummy: post, straw body, crossbar arms, painted target. It leans away from a hit and springs back.
  const d = new Kit(); d.cyl(0.9, 1.05, 0.3, 12, DARK); d.cyl(0.13, 0.15, 2, 8, WOOD); d.cyl(0.36, 0.42, 1.05, 10, '#d9b36a', 0, 0.62, 0, { top: '#ecd08a' }); for (const h of [0.72, 1.1, 1.5]) d.cyl(0.44, 0.44, 0.07, 10, RED, 0, h); d.ball(0.27, '#ecd08a', 0, 1.95, 0); d.cyl(0.28, 0.28, 0.1, 10, RED, 0, 1.98);
  d.add(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 7).rotateZ(Math.PI / 2), WOOD, new THREE.Matrix4().makeTranslation(0, 1.42, 0)); for (const s of [-1, 1]) d.ball(0.15, '#ecd08a', s * 0.72, 1.42, 0); d.add(new THREE.CircleGeometry(0.2, 18), '#fffaf0', new THREE.Matrix4().makeTranslation(0, 1.26, 0.42)); d.add(new THREE.CircleGeometry(0.1, 14), RED, new THREE.Matrix4().makeTranslation(0, 1.26, 0.43));
  const geo = d.geometry(), axis = new THREE.Vector3(), dummies = [-7.5, 0, 7.5].map(a => { const o = new THREE.Mesh(geo, mat); o.position.set(x + a, y, z - 5); world.group.add(o); world.solid(x + a, z - 5, 0.45, y - 1, y + 2.4); return { o, x: x + a, y, z: z - 5, lean: 0, v: 0, axis: new THREE.Vector3(1, 0, 0) }; });
  const inside = (p, m = 0) => Math.abs(p.x - x) < W + m && Math.abs(p.z - z) < D + m && p.y > y - 1.5 && p.y < y + H;
  let hosting = false;
  return {
    x, y, z, dummies, inside, id: 'hall', name, sub: 'Hit the dummies to level up', hall: true, start: { x, y, z: z + 3 },
    // the closest dummy within reach
    near(p, reach) { if (hosting) return null; let b = null, n = reach; for (const t of dummies) { const q = Math.hypot(t.x - p.x, t.z - p.z); if (q < n && Math.abs(p.y - y) < 3) { n = q; b = t; } } return b; },
    knock(t, from, force) { axis.set(t.z - from.z, 0, -(t.x - from.x)).normalize(); t.axis.copy(axis); t.v = force; },
    update(dt) { for (const t of dummies) { if (!t.v && !t.lean) continue; for (let i = 0; i < 2; i++) { t.v += (-190 * t.lean - 7 * t.v) * dt / 2; t.lean += t.v * dt / 2; } if (Math.abs(t.v) + Math.abs(t.lean) < 0.004) t.v = t.lean = 0; t.o.quaternion.setFromAxisAngle(t.axis, t.lean); } },
    host(on) { hosting = on; for (const t of dummies) t.o.visible = !on; },
    // indoors the camera stays inside the walls and under the ceiling
    keep(cam, p) { if (!inside(p)) return; cam.x = Math.min(x + W - 0.9, Math.max(x - W + 0.9, cam.x)); cam.z = Math.max(z - D + 0.9, cam.z); if (cam.z < z + D + 1) cam.y = Math.min(y + H - 1.6, Math.max(y + 0.6, cam.y)); },
  };
}
