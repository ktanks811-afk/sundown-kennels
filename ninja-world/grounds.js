// Where two players fight: on open ground anywhere in the world, where a stone ring breaks out of the earth, or inside a dojo.
//   const grounds = makeGrounds(G, W);        W holds what explore.js lends
//   grounds.here(pos), grounds.wild(), grounds.dojo(pos)      pick a place and give it as [kind, a, b], the way it travels between phones; `busy` are spots other duels are using
//   grounds.name(place)                       what the place is called
//   grounds.open(place), grounds.close()      makes it ready and gives { x, y, z, look, ... } for explore.versus; and puts everything back
//   grounds.near(x, z, r)                     whether the ring this player is fighting on lies that close
// Every phone works the spot out for itself from the same land, so only the place has to be sent. For onlookers shows.js raises the ring.
import * as THREE from 'three';
import { stoneRing } from './events.js';
import { BIOMES } from './world.js';
import { lookOf } from './wreck.js';
export const RING = 0, DOJO = 1, WILD = 2;
const TAU = Math.PI * 2, EDGE = 5800, WIDE = 13;

export function makeGrounds(G, W) {
  const { world, scene, rings, hall, taken, puff, smash } = W, H = world.heightAt, slab = stoneRing(); scene.add(slab); let now = null, look = 0;
  const valid = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) && (p[0] === RING ? !!rings[p[1]] : p[0] === DOJO ? !!hall.all[p[1]] && !hall.all[p[1]].lost : p[0] === WILD && Math.max(Math.abs(p[1]), Math.abs(p[2])) <= EDGE && !!world.biomeAt(p[1], p[2]));
  // the highest and lowest point under a ring
  const under = (x, z) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 25; i++) { const q = i ? i % 2 ? 6.5 : WIDE : 0, h = H(x + Math.cos(i * 0.2618) * q, z + Math.sin(i * 0.2618) * q); lo = Math.min(lo, h); hi = Math.max(hi, h); } return { lo, hi }; };
  const spotOf = p => { if (p[0] === RING) return rings[p[1]]; if (p[0] === DOJO) return hall.all[p[1]]; return { x: p[1], z: p[2] }; }, clash = (x, z, busy) => busy.some(b => Math.hypot(b.x - x, b.z - z) < 60);
  // dry, not too steep, and with nothing big in the way
  const fits = (x, z, slack, busy) => {
    x = Math.round(x); z = Math.round(z); if (Math.max(Math.abs(x), Math.abs(z)) > EDGE || !world.biomeAt(x, z)) return null; const { lo, hi } = under(x, z); if (lo < 3 || hi - lo > slack || clash(x, z, busy)) return null;
    if ([[0, 0], [15, 15], [15, -15], [-15, 15], [-15, -15]].some(([a, b]) => world.near(x + a, z + b).some(s => s.r > 1.6 && !s.ours && Math.hypot(s.x - x, s.z - z) < s.r + 16)) || taken().some(t => Math.hypot(t.x - x, t.z - z) < (t.hall ? 60 : 44))) return null; return [WILD, x, z];
  };
  const api = {
    valid, get now() { return now; }, near: (x, z, r) => !!now?.solid && Math.hypot(now.at.x - x, now.at.z - z) < r,
    // right where the player stands: the ring or the dojo they are in, or the closest open ground
    here(p, busy = []) {
      const d = hall.all.findIndex(d => d.inside(p, 14)); if (d >= 0 && !clash(hall.all[d].x, hall.all[d].z, busy)) return [DOJO, d, 0]; const r = rings.findIndex(r => Math.hypot(r.x - p.x, r.z - p.z) < 45); if (r >= 0 && !clash(rings[r].x, rings[r].z, busy)) return [RING, r, 0];
      for (let q = 0; q < 700; q += 12) for (let i = 0, n = q ? Math.max(8, Math.round(q / 5)) : 1; i < n; i++) { const a = i / n * TAU + q, s = fits(p.x + Math.sin(a) * q, p.z + Math.cos(a) * q, q < 80 ? 9 : 14, busy); if (s) return s; } return api.dojo(p, busy);
    },
    wild(busy = []) { for (let i = 0; i < 600; i++) { const s = fits((Math.random() * 2 - 1) * EDGE, (Math.random() * 2 - 1) * EDGE, i < 400 ? 8 : 14, busy); if (s) return s; } return [RING, Math.floor(Math.random() * rings.length), 0]; },
    // the closest dojo nobody is fighting in
    dojo(p, busy = []) { const L = hall.all.map((d, i) => ({ i, d, far: Math.hypot(d.x - p.x, d.z - p.z) })).filter(o => !o.d.lost).sort((a, b) => a.far - b.far), o = L.find(o => !clash(o.d.x, o.d.z, busy)) || L[0]; return [DOJO, o.i, 0]; },
    name(p) { if (!valid(p)) return ''; if (p[0] === DOJO) return hall.all[p[1]].name; const { x, z } = spotOf(p), near = world.info.places.find(q => q.r && Math.hypot(q.x - x, q.z - z) < q.r * 1.6 + 120); return near ? near.name : BIOMES[world.biomeAt(x, z)]; },
    open(p) {
      api.close(); const s = spotOf(p); if (p[0] === RING) { now = { at: s }; return s; } if (p[0] === DOJO) { s.host(true); now = { at: { x: s.x, y: s.y + 0.06, z: s.z, look: 'dojo', dojo: s } }; return now.at; }
      const { lo, hi } = under(s.x, s.z), y = hi + 0.9, solid = world.solid(s.x, s.z, 12.3, lo - 8, y), clearing = { x: s.x, z: s.z, r: 14 }; smash(s.x, hi, s.z, WIDE, false); world.clearings.push(clearing); world.regrow(clearing); slab.position.set(s.x, y, s.z); slab.visible = true; now = { at: { x: s.x, y, z: s.z, up: [lo, hi] }, solid, clearing }; return now.at;
    },
    close() {
      const e = now; if (!e) return; now = null; look = 0; if (!e.solid) return; slab.visible = false; world.unsolid(e.solid); world.clearings.splice(world.clearings.indexOf(e.clearing), 1); world.regrow(e.clearing); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; puff(e.at.x + Math.cos(a) * 10, e.at.y, e.at.z + Math.sin(a) * 10, 2, 7, '#d8c7a8'); }
    },
    // a dojo makes room while two players fight in it, also when this player only looks on
    step(dt) { if ((look -= dt) > 0) return; look = 0.4; for (const d of hall.all) if (!d.lost) d.host(now?.at.dojo === d || !!G.online?.shows?.at(d.x, d.z)); },
  };
  return api;
}
