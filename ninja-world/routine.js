// What the fighters of the open world do on an online server. Nobody sends their steps around: everything follows from who they are and what time it is on
// the server, so every phone works out the same picture by itself.
//   const routine = makeRoutine({ world, play, figs, burst, heard, ground })
//   routine.live(f, T, dt)          puts a fighter where they are at server time T, in seconds. f.home, f.role, f.seed, f.post, f.mate and f.leads as in fighters.js
//   routine.ways(x, z)              the numbers of the flight routes that pass near a place; routine.route(k, T, out) is where that traveller is, and which way they fly
// Somebody who was pushed off their path (blown away, chasing a player) walks back to it: f.off is how far they still are from it.
import * as THREE from 'three';
const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, HITS = ['Jab', 'Cross', 'Hook', 'Uppercut', 'Roundhouse', 'SpinKick', 'Kick'];
// a number from 0 to 1 that belongs to these two whole numbers
export const roll = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const CELLS = 12, WIDE = 10800, FIGHT = 30, BLOW = 1.0, REST = ['Idle', 'Idle', 'Guard', 'Win_laugh', 'Win_arms'];
export const ROUTES = CELLS * CELLS;

export function makeRoutine({ world, play, figs, burst, heard, ground }) {
  const H = world.heightAt, p = V(), q = V();
  // a clip that began `t` seconds ago
  const act = (f, clip, t, key, rate = 1) => { if (f.beatKey !== key || figs().loops(clip) && f.clip !== clip) { f.beatKey = key; play(f, clip, rate); f.t = t * rate; } else if (!figs().loops(f.clip) && f.t >= figs().length(f.clip)) play(f, 'Idle'); };
  const spot = (f, k, out) => { for (let i = 0; i < 5; i++) { const a = roll(f.seed + i * 77, k) * TAU, d = 5 + roll(f.seed + i * 131, k + 9) * 20; out.set(f.home.x + Math.sin(a) * d, 0, f.home.z + Math.cos(a) * d); if (H(out.x, out.z) > 2) return out; } return out.copy(f.post); };
  const route = (k, T, out) => { const u = k % CELLS, v = Math.floor(k / CELLS), x = ((u + 0.2 + 0.6 * roll(k, 1)) / CELLS - 0.5) * WIDE, z = ((v + 0.2 + 0.6 * roll(k, 2)) / CELLS - 0.5) * WIDE, r = 150 + 260 * roll(k, 3), way = roll(k, 4) < 0.5 ? -1 : 1, a = roll(k, 5) * TAU + way * (24 + 20 * roll(k, 6)) / r * T; return out.set(x + Math.sin(a) * r, 0, z + Math.cos(a) * r), a + way * Math.PI / 2; };
  const high = (x, z, yaw) => Math.max(0, H(x, z), H(x + Math.sin(yaw) * 45, z + Math.cos(yaw) * 45));
  const DO = {
    rest(f, T) { const s = T / 6 + f.phase, k = Math.floor(s); act(f, REST[Math.floor(roll(f.seed, k) * 5)], (s - k) * 6, 'r' + k); p.copy(f.post); return f.yaw0; },
    walk(f, T) {
      const s = T / 14 + f.phase, k = Math.floor(s), t = (s - k) * 14; spot(f, k, p); spot(f, k + 1, q); const d = p.distanceTo(q), far = Math.min(d, t * 4.6), yaw = Math.atan2(q.x - p.x, q.z - p.z); p.lerp(q, d ? far / d : 1);
      if (far < d) act(f, 'Run', t, 'w', 0.77); else act(f, roll(f.seed, k) < 0.5 ? 'Idle' : 'Guard', t - d / 4.6, 'w' + k); return yaw;
    },
    train(f, T) { const s = T / 1.25 + f.phase, k = Math.floor(s), c = ((k % 9) + 9) % 9; act(f, c < 7 ? HITS[c] : c === 7 ? 'Backflip' : 'Guard', (s - k) * 1.25, 't' + k, 1.15); p.copy(f.post); return f.yaw0; },
    charge(f, T, dt) { const on = Math.sin(T * 0.45 + f.phase) > -0.3; act(f, on ? 'PowerUp' : 'Idle', 0, on ? 'c' : 'i'); f.glow2 += ((on ? 1 : 0) - f.glow2) * (1 - Math.exp(-dt * 3)); p.copy(f.post); return f.yaw0; },
    gang(f, T) { DO.rest(f, T); const b = f.home.folk?.find(o => o.role === 'gang'); return b && b !== f ? Math.atan2(b.post.x - f.post.x, b.post.z - f.post.z) : f.yaw0; },
    // two against each other: blow for blow, then up into the air, then a pause. Both are worked out from the one who leads
    spar(f, T) {
      const L = f.leads ? f : f.mate, m = L.mate, s = f === L ? 1 : -1, c = (T + L.phase * 7) / FIGHT, k = Math.floor(c), t = (c - k) * FIGHT, axis = roll(L.seed, k) * TAU, mid = q.copy(L.post).add(m.post).multiplyScalar(0.5); f.sky = false; f.lean = 0;
      const stand = d => { p.set(mid.x + Math.sin(axis) * d * s, 0, mid.z + Math.cos(axis) * d * s); return Math.atan2(-Math.sin(axis) * s, -Math.cos(axis) * s); };
      if (t < 14) {
        const b = Math.floor(t / BLOW), e = t - b * BLOW, mine = (roll(L.seed + k, b) < 0.55 ? 1 : -1) === s, last = b === 13, hit = last ? 'SpinKick' : HITS[Math.floor(roll(L.seed + k, b + 50) * 7)], land = figs().length(hit) * 0.42 / 1.1, block = !last && roll(L.seed + k, b + 90) < 0.35;
        if (mine) act(f, hit, e, `h${k}.${b}`, 1.1); else if (e >= land) { const key = `g${k}.${b}`, fresh = f.beatKey !== key; act(f, block ? 'Guard' : last ? 'KnockDown' : roll(L.seed, b) < 0.5 ? 'HurtA' : 'HurtB', e - land, key); if (fresh && e - land < 0.2) { burst(f.at, L.glow[0], last); heard(f.at, block ? 'guard' : last ? 'heavy' : 'hit', 16); } } else if (!f.beatKey?.startsWith('g')) act(f, 'Guard', e, 'g'); return stand(0.8);
      }
      if (t < 24) {
        const t0 = t - 14, u = t0 / 1.5, n = Math.floor(u), x = u - n, wide = 1 + 9 * Math.sin(Math.PI * x) ** 0.8, a = n * 2.1 + x * 1.5 + L.phase, up = 14 * Math.min(1, t0 / 0.8, (10 - t0) / 0.8), tilt = 3 * Math.sin(u * 1.7);
        f.sky = true; dance(f, s, mid, Math.max(0, H(mid.x, mid.z)), a, wide, up, tilt, x, n, L); return f.yaw;
      }
      act(f, 'Guard', t - 24, 'e' + k); return stand(0.8 + Math.min(1.4, (t - 24) * 0.7));
    },
    travel(f, T) {
      const L = f.leads === false ? f.mate : f, yaw = route(f.way, T, q); f.sky = true;
      if (!f.mate) { p.copy(q); p.y = high(p.x, p.z, yaw) + 40 + 12 * Math.sin(T * 0.3 + f.phase); f.lean = 0.1; act(f, 'Fly', 0, 'f'); return yaw; }
      const u = T / 1.5 + L.phase, n = Math.floor(u), x = u - n; dance(f, f === L ? 1 : -1, q, high(q.x, q.z, yaw) + 30, n * 2.1 + x * 1.5, 1 + 9 * Math.sin(Math.PI * x) ** 0.8, 0, 3 * Math.sin(u * 1.7), x, n, L); return f.yaw;
    },
  };
  // circling wide in the air and crashing into each other, again and again
  const dance = (f, s, mid, low, a, wide, up, tilt, x, n, L) => {
    p.set(mid.x + Math.sin(a) * wide * s, 0, mid.z + Math.cos(a) * wide * s); p.y = Math.max(low + up + tilt * s * Math.min(1, up / 6 || 1), Math.max(0, H(p.x, p.z)) + 0.05); f.yaw = Math.atan2(mid.x - p.x, mid.z - p.z) + (x < 0.5 ? Math.PI * 0.6 * s : 0); f.lean = x < 0.12 || x > 0.88 ? 0 : 0.5;
    if (x > 0.86) act(f, s > 0 ? 'Cross' : 'Roundhouse', (x - 0.86) * 1.5, 'a' + n, 1.5); else if (x > 0.14) act(f, 'Fly', 0, 'f'); if (f.crash !== n) { if (f.crash === n - 1 && s > 0) { burst(p, L.glow[0], true, true); heard(p, 'heavy', 60); } f.crash = n; }
  };
  return {
    route, ways(x, z, reach) { const L = []; for (let k = 0; k < ROUTES; k++) { const u = ((k % CELLS + 0.5) / CELLS - 0.5) * WIDE, v = ((Math.floor(k / CELLS) + 0.5) / CELLS - 0.5) * WIDE; if (Math.hypot(u - x, v - z) < reach + 700) L.push(k); } return L; },
    live(f, T, dt) {
      if (f.role === 'spar' && !f.mate) f.role = 'train';
      const yaw = DO[f.role](f, T, dt); if (!f.sky) { const y = f.at.y; world.pushOut(p.setY(Math.max(0, H(p.x, p.z)) + 0.5), 0.6); f.at.set(p.x, y, p.z); }
      if (f.back) { f.back = false; f.off = V(f.from.x - p.x, 0, f.from.z - p.z); } if (f.off) { const l = f.off.length(), k = Math.max(0, l - dt * 9); if (k < 0.05 || l > 120) f.off = null; else { f.off.multiplyScalar(k / l); p.add(f.off); } }
      if (f.sky) f.at.copy(p); else { f.at.x = p.x; f.at.z = p.z; f.at.y = ground(f); } f.yaw += Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) * (1 - Math.exp(-dt * 9));
    },
  };
}
