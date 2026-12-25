// Race kings: each of the 120 new races has a king hiding in the open world (fighters.js puts him there). Whoever beats him takes his crown;
// while it is worn, his people leave the player alone, walk along and step in front of others who want a fight.
//   G.kings.won, .on             the crowns taken, and the one worn (number of the race, -1 for none). Saved in ninja-game-v1 as kings
//   G.kings.where(n)             where he hides, in words
//   wearCrown(ninja, n)          puts the crown of race n on somebody's head, -1 takes it off
import * as THREE from 'three';
import { CLANS } from './clans.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, GOLD = '#ffc933', INK = new THREE.MeshBasicMaterial({ color: '#0d0b14', side: THREE.BackSide });
const made = {};
// a gold band with points, a stone in the colours of the race on each. How many points and how they stand follows from the race
function build(n) {
  const c = CLANS[n], g = new THREE.Group(), count = 5 + n % 4, tall = 0.075 + 0.012 * (n % 5), out = 0.12 + 0.10 * (n % 3), R = 0.128, s = [], N = count * 8, at = (u, y) => { const a = u * TAU, r = R + out * 0.4 * y; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const high = u => { const k = u * count % 1, d = 1 - Math.abs(k * 2 - 1); return 0.028 + tall * (n % 2 ? d : d ** 1.8) * (Math.floor(u * count + 1e-6) % count === 0 ? 1.25 : 1); }, P = [], I = [];
  for (let i = 0; i <= N; i++) { const u = (i + 0.5 * 8) / N; P.push(...at(u, 0), ...at(u, high((i / N) % 1))); if (i < N) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); const gold = new THREE.MeshLambertMaterial({ color: GOLD, emissive: '#a86400', emissiveIntensity: 0.55, side: THREE.DoubleSide }), edge = new THREE.Mesh(geo, INK.clone()); edge.material.side = THREE.DoubleSide; edge.scale.set(0.955, 1.06, 0.955); edge.position.y = -0.003; g.add(new THREE.Mesh(geo, gold), edge);
  for (const y of [0.002, 0.024]) { const b = new THREE.Mesh(new THREE.TorusGeometry(R + 0.002, 0.006, 6, 36).rotateX(Math.PI / 2), gold); b.position.y = y; g.add(b); }
  for (let i = 0; i < count; i++) { const u = (i + 0.5) / count + 0.5 / count, a = at(((i + 0.5) * 8 + 4) / N, high((i + 0.5) / count)), m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0115, 1), new THREE.MeshBasicMaterial({ color: c.glow[i % 2] })), q = m.clone(), l = at(u, 0.013); m.position.set(...a); q.position.set(l[0] * 1.03, 0.013, l[2] * 1.03); q.scale.setScalar(0.9); g.add(m, q); }
  g.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); return g;
}
export function wearCrown(n, k = -1) {
  if (!n || (n.crowned ?? -1) === k) return; n.crowned = k; n.crownBox?.removeFromParent(); n.crownBox = null; if (!CLANS[k]) return; const B = n.headBind; if (!B) return;
  const h = new THREE.Group(), i = (made[k] ||= build(k)).clone(); h.quaternion.copy(B.bind).invert(); h.position.copy(V(0, 0.185, 0.0).applyQuaternion(h.quaternion)); i.rotation.x = -0.12; h.add(i); h.visible = !n.topped; B.bone.add(h); n.crownBox = h;
}
export const kingName = n => `King of ${CLANS[n].name}`;
export function makeKings(G, kept) {
  const won = new Set(); let on = -1; const read = s => { for (const n of Array.isArray(s?.won) ? s.won : []) if (CLANS[n]) won.add(n); if (on < 0 && won.has(s?.on)) on = s.on; }; read(kept); const dress = () => wearCrown(G.hero, on);
  const api = {
    won, get on() { return on; }, get line() { return on < 0 ? '' : String(on); }, dress,
    // the one worn is the race whose people follow
    use(n) { on = won.has(n) ? n : -1; dress(); G.save(); return on === n; }, // also everybody of the race the player started (own-race.js)
    subject: f => f.king === undefined && !!f.blood?.clan && (on >= 0 && f.blood.clan.n === on || f.blood.clan === G.own?.now), get rules() { return on >= 0 || !!G.own?.now; },
    win(n) { if (!CLANS[n]) return false; const fresh = !won.has(n); won.add(n); on = n; dress(); if (fresh) { G.armory.earn(500); const c = CLANS[n]; G.grind.breed(c.race, c.line, 6); } G.save(); return fresh; },
    where(n) { const s = G.explore?.crowd?.spots.find(s => s.king === n); if (!s) return ''; let b = null, low = 1e9; for (const p of G.explore.world.info.places) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < low) { low = d; b = p; } } const a = Math.round(Math.atan2(s.x - b.x, b.z - s.z) / (Math.PI / 4)); return low < b.r ? `in ${b.name}` : `${low > 950 ? `${(low / 1000).toFixed(1)} km` : `${Math.round(low / 50) * 50} m`} ${['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][(a + 8) % 8]} of ${b.name}`; },
    keep: () => ({ kings: { won: [...won], on } }), join(s) { read(s?.kings); dress(); },
  };
  dress(); return api;
}
