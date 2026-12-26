// The weapon shop: a real building in the open world, open at the front, with a forge and the weapons themselves on the back wall.
// Walking up to the counter opens the shop screen, which is in market.js.
import * as THREE from 'three';
import { Kit, propMaterial, xf } from './kit.js';
import { tiled } from './houses.js';
import { shade } from './shade.js';
import { display } from './armory.js';
const W = 14, D = 10, H = 8, RED = '#a82a34', DARK = '#241a2e', WOOD = '#5b3b34', STONE = '#6d6878', GOLD = '#ffcf4a', GLOW = '#ff8a2c';   // half width, half depth, wall height

export function buildShop(world, hall) {
  // the flattest open ground a short run from the dojo, on the way to the first rival
  let best = null, low = 1e9; for (let x = -1660; x <= -1300; x += 16) for (let z = 1360; z <= 1860; z += 16) {
    let lo = 1e9, hi = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 3; j++) { const h = world.heightAt(x + i * 9, z + j * 8); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (lo < 4 || world.near(x, z).some(s => Math.hypot(s.x - x, s.z - z) < s.r + 34) || world.clearings.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 60)) continue;
    const c = (hi - lo) * 30 + Math.abs(Math.hypot(x - hall.x, z - hall.z) - 380) * 0.1; if (c < low) { low = c; best = { x, z, lo, hi }; }
  }
  const { x, z, lo, hi } = best, y = hi + 0.5, deep = hi - lo + 5, k = new Kit(), mat = propMaterial();
  // floor, steps, walls
  k.box(W * 2 + 3, deep, D * 2 + 3, STONE, 0, -deep - 0.02, 0); k.box(W * 2 + 1.4, 0.4, D * 2 + 1.4, DARK, 0, -0.38, 0); for (let i = 0; i < 11; i++) k.box(2.42, 0.06, D * 2, i % 2 ? '#7d5443' : '#8b6150', (i - 5) * 2.5, 0, 0);
  for (let i = 1; i <= 7; i++) k.box(11, deep, 1.6, '#8d8894', 0, -deep - i * 0.55, D + 1.2 + i * 1.3);
  k.box(W * 2, H, 0.5, '#3b2c46', 0, 0, -D); for (const s of [-1, 1]) { k.box(0.5, H, D * 2, '#4a3548', s * W, 0, 0); k.box(0.7, 1.2, D * 2, STONE, s * W, 0, 0); for (const j of [-1, 0, 1]) { k.box(0.72, 2.2, 3, '#ffcf8a', s * W, 3.6, j * 5.6, 0, { tint: -1 }); for (const q of [-0.8, 0, 0.8]) k.box(0.84, 2.4, 0.18, DARK, s * W, 3.5, j * 5.6 + q); } for (const j of [-1, 1]) k.box(1.1, H, 1.1, RED, s * W, 0, j * D); k.box(1.1, H, 1.1, RED, s * 7.5, 0, D); }
  k.box(W * 2 + 1, 1.1, 1.1, RED, 0, H - 1, D); k.box(W * 2, 1, 0.8, STONE, 0, 0, -D);
  // the board the weapons hang on, the counter, and lanterns
  k.box(17, 3.5, 0.3, '#6b2430', 0, 1.1, -D + 0.45); for (const h of [1.0, 4.5]) k.box(17.6, 0.24, 0.5, GOLD, 0, h, -D + 0.5); for (const s of [-1, 1]) k.box(0.3, 3.8, 0.5, GOLD, s * 8.7, 1.0, -D + 0.5);
  k.box(1.7, 1.15, 8, WOOD, 11, 0, -2); k.box(2.1, 0.18, 8.4, '#c98a55', 11, 1.15, -2); for (const [h, j] of [['#35c8ff', -4.6], ['#ffd23f', -3.4], ['#7dff8a', -2.4]]) { k.cyl(0.18, 0.24, 0.5, 8, h, 11, 1.33, j); k.ball(0.14, '#ffffff', 11, 1.92, j); }
  for (const s of [-1, 1]) for (const j of [-3, 4]) { k.cyl(0.05, 0.05, 1.6, 4, DARK, s * 5.4, H - 1.9, j); k.ball(0.8, GLOW, s * 5.4, H - 2.5, j, { tint: -1, s: [1, 1.2, 1] }); }
  // the forge: a stone furnace with fire inside, its chimney, an anvil, and a barrel
  k.cyl(1.9, 2.5, 3, 8, STONE, -11, 0, -6); k.cyl(1.1, 1.9, 1.6, 8, '#575264', -11, 3, -6); k.cyl(0.95, 1.1, 12, 8, '#575264', -11, 4.6, -6); k.cyl(1.35, 1.35, 0.6, 8, DARK, -11, 16.2, -6); k.box(1.7, 1.3, 0.3, GLOW, -9.0, 0.9, -5.0, 0.95, { tint: -1 }); k.box(2.1, 0.3, 0.7, DARK, -8.9, 2.2, -4.95, 0.95); k.box(2.1, 0.3, 0.9, DARK, -8.9, 0.6, -4.95, 0.95);
  k.cyl(0.55, 0.7, 0.8, 7, WOOD, -8.6, 0, -1); k.box(1.7, 0.45, 0.6, '#4d5568', -8.6, 0.8, -1); k.box(0.9, 0.2, 0.44, '#8d99b0', -8.6, 1.25, -1); k.cyl(0.62, 0.55, 1.3, 9, '#8a5a3c', -11.4, 0, 0.6); k.cyl(0.56, 0.56, 0.05, 9, '#35506e', -11.4, 1.31, 0.6);
  // two roofs, one over the other, the sign with crossed blades, and banners by the stairs
  tiled(k, W * 2 + 11, D * 2 + 11, 6, '#8f2f3a', 0, H + 0.9, 0, 0, { tint: 0, cols: 16, rows: 5 }); k.box(13, 2.6, 9, '#3b2c46', 0, H + 3.2, 0); tiled(k, 19, 15, 6, '#8f2f3a', 0, H + 6, 0, 0, { tint: 0, cols: 10, rows: 5 }); k.box(6, 0.7, 0.7, GOLD, 0, H + 11.6, 0);
  const at = (a, b, c, rz) => xf(a, b, c, 0, 1, 0, rz), add = (w, h, d, color, m) => k.add(new THREE.BoxGeometry(w, h, d), color, m); k.add(new THREE.CylinderGeometry(2.7, 2.7, 0.4, 28).rotateX(Math.PI / 2), DARK, at(0, H + 2.2, D + 1.6, 0)); k.add(new THREE.CylinderGeometry(2.3, 2.3, 0.5, 28).rotateX(Math.PI / 2), RED, at(0, H + 2.2, D + 1.6, 0));
  for (const s of [-1, 1]) { const g = s * 0.75, up = d => [Math.sin(-g) * d, H + 2.2 + Math.cos(g) * d]; let [a, b] = up(0.9); add(0.46, 5.2, 0.16, '#e9f2ff', at(a, b, D + 2 + s * 0.12, g)); [a, b] = up(-1.8); add(1.5, 0.3, 0.3, GOLD, at(a, b, D + 2 + s * 0.12, g)); [a, b] = up(-2.6); add(0.34, 1.4, 0.24, DARK, at(a, b, D + 2 + s * 0.12, g)); }
  for (const s of [-1, 1]) { k.cyl(0.18, 0.22, 8, 6, DARK, s * 9, -2.6, D + 9); k.box(0.16, 5.4, 2.1, DARK, s * 9, -0.2, D + 10.1); k.box(0.2, 1.1, 1.1, GOLD, s * 9, 3.2, D + 10.1); for (let i = -2; i <= 2; i++) if (i) k.box(2.3, 1.5, 0.12, i % 2 ? '#2c2352' : '#3a2f6b', i * 2.5, H - 2.4, D + 0.1); }
  const m = new THREE.Mesh(shade('shop', k.geometry()), mat); m.position.set(x, y, z); m.geometry.computeBoundingSphere(); world.group.add(m); world.clearings.push({ x, z: z + 4, r: 27 });
  // solid parts, as upright cylinders: floor, roof, stairs, walls, posts, forge and counter
  world.roofs.add(m, () => y + H + 1);
  const post = (a, b, r, y0, y1) => world.solid(x + a, z + b, r, y + y0, y + y1); for (let a = -W; a <= W; a += 3.5) for (let b = -D; b <= D; b += 3.33) { post(a, b, 2.7, -deep, 0); post(a, b, 2.7, H + 0.6, H + 1.4 + 5 * (1 - Math.max(Math.abs(a) / (W + 6), Math.abs(b) / (D + 6))) + (Math.abs(a) < 6 && Math.abs(b) < 5 ? 5 : 0)); }
  for (let i = 1; i <= 7; i++) for (let a = -5; a <= 5; a += 1) post(a, D + 1.2 + i * 1.3, 0.95, -deep, -i * 0.55);
  for (let a = -W; a <= W; a += 1) post(a, -D, 0.75, -1, H); for (let b = -D; b <= D; b += 1) for (const s of [-1, 1]) post(s * W, b, 0.75, -1, H); for (const s of [-1, 1]) post(s * 7.5, D, 0.7, -1, H); post(-11, -6, 2.4, -1, 17); post(-8.6, -1, 0.9, -1, 1.4); for (let b = -6; b <= 2; b += 1.6) post(11, b, 1.1, -1, 1.3);

  // the weapons on the wall are the real ones, drawn only from close by
  const wares = new THREE.Group(); wares.visible = false; wares.position.set(x, y, z); world.group.add(wares); let hung = false;
  const hang = () => { hung = true; ['sickle', 'katana', 'club', 'naginata', 'ki', 'great', 'staff', 'twin', 'chucks'].forEach((id, i) => { const o = display(id), g = new THREE.Group(), b = new THREE.Box3(); o.rotation.y = -Math.PI / 2; g.add(o); g.rotation.z = (i - 4) * -0.06; g.updateMatrixWorld(true); b.setFromObject(g); const s = Math.min(1.9, 3 / (b.max.y - b.min.y)); g.scale.setScalar(s); g.position.set((i - 4) * 1.75 - (b.min.x + b.max.x) / 2 * s, 2.85 - (b.min.y + b.max.y) / 2 * s, -D + 0.95); wares.add(g); }); };
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#d8d0e4', transparent: true, opacity: 0.5, depthWrite: false }), 9), M = new THREE.Matrix4(); smoke.position.set(x - 11, y + 17, z - 6); smoke.frustumCulled = false; world.group.add(smoke); let t = 0;
  const inside = (p, n = 0) => Math.abs(p.x - x) < W + n && Math.abs(p.z - z) < D + n && p.y > y - 1.5 && p.y < y + H;
  return {
    x, y, z, inside, id: 'shop', name: 'Weapon shop', sub: 'Weapons and items for coins', shop: true, start: { x, y, z: z + 8.5 }, counter: { x, y, z: z - 1.5 },
    update(dt, cam) { t += dt; const d = Math.hypot(cam.x - x, cam.z - z); wares.visible = d < 130; if (wares.visible && !hung) hang(); smoke.visible = d < 1500; if (smoke.visible) { for (let i = 0; i < 9; i++) { const u = (t * 0.09 + i / 9) % 1, s = (0.6 + u * 2.6) * Math.min(1, (1 - u) * 3); M.makeScale(s, s, s).setPosition(u * 7 + Math.sin(i * 2.1) * u, u * 16, Math.cos(i * 1.7) * u * 2); smoke.setMatrixAt(i, M); } smoke.instanceMatrix.needsUpdate = true; } },
    // indoors the camera stays inside the walls and under the ceiling
    keep(cam, p) { if (!inside(p)) return; cam.x = Math.min(x + W - 0.9, Math.max(x - W + 0.9, cam.x)); cam.z = Math.max(z - D + 1.4, cam.z); if (cam.z < z + D + 1) cam.y = Math.min(y + H - 1.6, Math.max(y + 0.6, cam.y)); },
  };
}
