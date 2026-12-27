// Pieces of stone and wood that behave as such (rigid body physics): each has a weight, a shape and a turn of its own. They fall, land on a corner and tip over, roll down a slope, knock into each other,
// come to rest and fall asleep, and whoever runs through them kicks them aside. Wood floats.
//   const R = new Rigid({ ground, water })       ground(x, z, y): height there;  water: the height of the water, or null
//   const i = R.add({ x, y, z, v, w, size: [half x, half y, half z], pts, turn, wood })     pts: the corners, from the middle. Gives back a place, or -1 when full
//   R.push(x, y, z, r, tall, vx, vy, vz)         somebody who stands there this frame: legs that kick
//   R.blast(x, y, z, r, force)                   everything within r is thrown outwards
//   R.step(dt)   R.drop(i)   R.p R.q R.v R.w     places, turns, speeds: 3, 4, 3, 3 numbers for every place
//   R.onSplash(x, z, size, speed)                something fell into the water
// No three.js in here, so it can be tried out by itself (tests/rigid.mjs).
const G = 17, H = 1 / 60, SLEEP = 0.45, BOUNCE = 0.28, GRIP = 0.62;
export class Rigid {
  constructor({ cap = 180, ground = () => 0, water = null } = {}) {
    this.cap = cap; this.ground = ground; this.water = water; const f = n => new Float32Array(cap * n); this.p = f(3); this.v = f(3); this.w = f(3); this.q = f(4); this.im = f(1); this.ii = f(3); this.r = f(1); this.age = f(1); this.still = f(1); this.on = new Uint8Array(cap); this.wood = new Uint8Array(cap); this.wet = new Uint8Array(cap); this.held = new Uint8Array(cap); this.pts = Array(cap).fill(null); this.flat = f(6).fill(1e9);
    this.free = Array.from({ length: cap }, (_, i) => cap - 1 - i); this.live = 0; this.awake = 0; this.bank = 0; this.legs = []; this.grid = new Map(); this.onSplash = null; this.onKnock = null;
  }
  add({ x, y, z, v = [0, 0, 0], w = [0, 0, 0], size, pts, turn = [0, 0, 0, 1], wood = false }) {
    if (!this.free.length) return -1; const i = this.free.pop(), [a, b, c] = size, m = Math.max(1e-4, a * b * c * 8), s = 3 / m; this.p.set([x, y, z], i * 3); this.v.set(v, i * 3); this.w.set(w, i * 3); this.q.set(turn, i * 4); this.im[i] = 1 / m; this.ii.set([s / (b * b + c * c), s / (a * a + c * c), s / (a * a + b * b)], i * 3);
    this.r[i] = Math.cbrt(a * b * c) * 0.95; this.pts[i] = pts; this.age[i] = this.still[i] = 0; this.on[i] = 1; this.wood[i] = wood ? 1 : 0; this.wet[i] = this.water !== null && y < this.water ? 1 : 0; this.flat.fill(1e9, i * 6, i * 6 + 2); this.live++; return i;
  }
  drop(i) { if (!this.on[i]) return; this.on[i] = 0; this.pts[i] = null; this.free.push(i); this.live--; }
  wake(i) { if (this.on[i] === 2) this.on[i] = 1; this.still[i] = 0; }
  push(x, y, z, r, tall, vx = 0, vy = 0, vz = 0) { this.legs.push([x, y, z, r, tall, vx, vy, vz]); }
  blast(x, y, z, r, force) { if (!this.live) return 0; let n = 0; for (let i = 0; i < this.cap; i++) if (this.on[i]) { const k = i * 3, dx = this.p[k] - x, dy = this.p[k + 1] - y, dz = this.p[k + 2] - z, d = Math.hypot(dx, dy, dz) || 1e-3; if (d > r) continue; const f = force * (1 - d / r); this.wake(i); this.v[k] += dx / d * f; this.v[k + 1] += (Math.abs(dy) / d * 0.5 + 0.6) * f; this.v[k + 2] += dz / d * f; this.w[k] += (dz / d) * f * 1.4; this.w[k + 2] -= (dx / d) * f * 1.4; n++; } return n; }
  // a blow on body i at the point (rx, ry, rz) from its middle
  hit(i, rx, ry, rz, jx, jy, jz) { const k = i * 3, m = this.im[i], v = this.v, w = this.w; v[k] += jx * m; v[k + 1] += jy * m; v[k + 2] += jz * m; const t = this.turnBack(i, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx); w[k] += t[0]; w[k + 1] += t[1]; w[k + 2] += t[2]; }
  // how much a turning force turns it: into the body's own axes, there times how easily it turns about each, and back
  turnBack(i, x, y, z) { const q = this.q, o = i * 4, a = -q[o], b = -q[o + 1], c = -q[o + 2], d = q[o + 3], I = this.ii, k = i * 3; let l = spin(a, b, c, d, x, y, z); return spin(-a, -b, -c, d, l[0] * I[k], l[1] * I[k + 1], l[2] * I[k + 2]); }
  step(dt) {
    if (!this.live) { this.legs.length = 0; return; } this.bank = Math.min(this.bank + dt, H * 3.01); let n = 0; while (this.bank >= H) { this.bank -= H; this.tick(H); n++; } if (n) this.legs.length = 0;
  }
  tick(h) {
    const { p, v, w, q, on } = this; let awake = 0;
    for (let i = 0; i < this.cap; i++) {
      if (!on[i]) continue; this.age[i] += h; for (const L of this.legs) this.kick(i, L); if (on[i] !== 1) continue; awake++; const k = i * 3, o = i * 4, r = this.r[i];
      v[k + 1] -= G * h; let air = Math.exp(-0.12 * h);
      if (this.water !== null) { const under = Math.min(1, (this.water - p[k + 1]) / (2 * r) + 0.5); if (under > 0) { if (!this.wet[i]) { this.wet[i] = 1; this.onSplash?.(p[k], p[k + 2], r, -v[k + 1]); } v[k + 1] += G * h * under * (this.wood[i] ? 1.9 : 0.45); air = Math.exp(-(this.wood[i] ? 3.2 : 2.4) * under * h); const t = Math.exp(-2.5 * under * h); w[k] *= t; w[k + 1] *= t; w[k + 2] *= t; } else if (p[k + 1] > this.water + r * 2) this.wet[i] = 0; }
      v[k] *= air; v[k + 1] *= air; v[k + 2] *= air; const sp = Math.hypot(w[k], w[k + 1], w[k + 2]); if (sp > 22) { const c = 22 / sp; w[k] *= c; w[k + 1] *= c; w[k + 2] *= c; }
      p[k] += v[k] * h; p[k + 1] += v[k + 1] * h; p[k + 2] += v[k + 2] * h;
      { const a = w[k] * h * 0.5, b = w[k + 1] * h * 0.5, c = w[k + 2] * h * 0.5, x = q[o], y = q[o + 1], z = q[o + 2], d = q[o + 3]; let X = x + a * d + b * z - c * y, Y = y + b * d + c * x - a * z, Z = z + c * d + a * y - b * x, W = d - a * x - b * y - c * z; const l = 1 / Math.hypot(X, Y, Z, W); q[o] = X * l; q[o + 1] = Y * l; q[o + 2] = Z * l; q[o + 3] = W * l; }
      const low = this.land(i) || this.held[i]; this.held[i] = 0; if (low) { const e = v[k] ** 2 + v[k + 1] ** 2 + v[k + 2] ** 2 + (w[k] ** 2 + w[k + 1] ** 2 + w[k + 2] ** 2) * r * r; if (e < 0.16 + Math.max(0, this.age[i] - 2) * 0.25) { this.still[i] += h; const c = Math.exp(-6 * h); w[k] *= c; w[k + 1] *= c; w[k + 2] *= c; v[k] *= c; v[k + 2] *= c; } else this.still[i] = 0; if (this.still[i] > SLEEP) { on[i] = 2; v.fill(0, k, k + 3); w.fill(0, k, k + 3); } }
      else if (this.wood[i] && this.wet[i] && Math.abs(v[k + 1]) < 0.05 && v[k] ** 2 + v[k + 2] ** 2 < 0.01) { if ((this.still[i] += h) > 2) on[i] = 2; }
    }
    this.awake = awake; if (awake) this.meet();
  }
  // the ground under a body is taken as a plane, looked up again when it has moved on
  land(i) {
    const { p, v, w, q, flat } = this, k = i * 3, o = i * 4, f = i * 6, r = this.r[i]; let x = p[k], z = p[k + 2];
    if (Math.abs(x - flat[f]) + Math.abs(z - flat[f + 1]) > r * 0.4) { const d = Math.max(0.12, r * 0.7), y = p[k + 1] + r, h = this.ground(x, z, y), a = this.ground(x + d, z, y) - h, b = this.ground(x, z + d, y) - h, c = Math.abs(a) > d * 2.5 ? 0 : a / d, e = Math.abs(b) > d * 2.5 ? 0 : b / d, l = 1 / Math.hypot(c, 1, e); flat[f] = x; flat[f + 1] = z; flat[f + 2] = h; flat[f + 3] = -c * l; flat[f + 4] = l; flat[f + 5] = -e * l; }
    const nx = flat[f + 3], ny = flat[f + 4], nz = flat[f + 5], off = (p[k + 1] - flat[f + 2]) * ny + (x - flat[f]) * nx + (z - flat[f + 1]) * nz; if (off > r * 3.4) return false;
    const P = this.pts[i], m = this.im[i]; let deep = 0, touch = false, hard = 0;
    for (let t = 0; t < P.length; t += 3) {
      const c = spin(q[o], q[o + 1], q[o + 2], q[o + 3], P[t], P[t + 1], P[t + 2]), rx = c[0], ry = c[1], rz = c[2], d = off + rx * nx + ry * ny + rz * nz; if (d > 0.012) continue; touch = true; if (d < deep) deep = d;
      let ux = v[k] + w[k + 1] * rz - w[k + 2] * ry, uy = v[k + 1] + w[k + 2] * rx - w[k] * rz, uz = v[k + 2] + w[k] * ry - w[k + 1] * rx; const un = ux * nx + uy * ny + uz * nz; if (un >= 0) continue; hard = Math.max(hard, -un);
      const ax = ry * nz - rz * ny, ay = rz * nx - rx * nz, az = rx * ny - ry * nx, s = this.turnBack(i, ax, ay, az), K = m + s[0] * ax + s[1] * ay + s[2] * az, j = -(1 + (un < -0.9 ? BOUNCE : 0)) * un / K; this.hit(i, rx, ry, rz, nx * j, ny * j, nz * j);
      // rubbing: against the way the corner slides, never more than the grip allows
      ux = v[k] + w[k + 1] * rz - w[k + 2] * ry; uy = v[k + 1] + w[k + 2] * rx - w[k] * rz; uz = v[k + 2] + w[k] * ry - w[k + 1] * rx; const n2 = ux * nx + uy * ny + uz * nz; ux -= n2 * nx; uy -= n2 * ny; uz -= n2 * nz; const ut = Math.hypot(ux, uy, uz); if (ut < 1e-4) continue; ux /= ut; uy /= ut; uz /= ut;
      const bx = ry * uz - rz * uy, by = rz * ux - rx * uz, bz = rx * uy - ry * ux, e = this.turnBack(i, bx, by, bz), g = Math.min(GRIP * j, ut / (m + e[0] * bx + e[1] * by + e[2] * bz)); this.hit(i, rx, ry, rz, -ux * g, -uy * g, -uz * g);
    }
    if (deep < -0.004) { const c = Math.min(-deep - 0.004, 0.25 + r) * 0.8; p[k] += nx * c; p[k + 1] += ny * c; p[k + 2] += nz * c; } if (hard > 4 && this.age[i] > 0.1) this.onKnock?.(p[k], p[k + 1], p[k + 2], r, hard); return touch;
  }
  // stones against stones, each taken as a ball. Those of one break still fill the same place at first, so the youngest are left alone
  meet() {
    const { p, v, w, on, r, im, grid } = this; let big = 0.1; for (let i = 0; i < this.cap; i++) if (on[i] && r[i] > big) big = r[i]; const c = big * 2; grid.clear(); const key = (a, b) => a * 73856093 ^ b * 19349663;
    for (let i = 0; i < this.cap; i++) if (on[i] && this.age[i] > 0.22) { const k = key(Math.floor(p[i * 3] / c), Math.floor(p[i * 3 + 2] / c)), L = grid.get(k); if (L) L.push(i); else grid.set(k, [i]); }
    for (let i = 0; i < this.cap; i++) { if (on[i] !== 1 || this.age[i] <= 0.22) continue; const a = i * 3, X = Math.floor(p[a] / c), Z = Math.floor(p[a + 2] / c);
      for (let x = X - 1; x < X + 2; x++) for (let z = Z - 1; z < Z + 2; z++) { const L = grid.get(key(x, z)); if (!L) continue; for (const j of L) {
        if (j === i || on[j] === 1 && j < i) continue; const b = j * 3, dx = p[a] - p[b], dy = p[a + 1] - p[b + 1], dz = p[a + 2] - p[b + 2], R = r[i] + r[j], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R || d2 < 1e-8) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, mi = im[i], mj = im[j], S = mi + mj, un = (v[a] - v[b]) * nx + (v[a + 1] - v[b + 1]) * ny + (v[a + 2] - v[b + 2]) * nz; if (un < -0.9 && on[j] === 2) this.wake(j); if (ny > 0.35) this.held[i] = 1; else if (ny < -0.35) this.held[j] = 1; const fix = Math.min(R - d, 0.04 + R * 0.05) * 0.5 / S, still = on[j] === 2 ? 0 : 1, mm = still ? mj : 0;
        p[a] += nx * fix * mi; p[a + 1] += ny * fix * mi; p[a + 2] += nz * fix * mi; p[b] -= nx * fix * mm; p[b + 1] -= ny * fix * mm; p[b + 2] -= nz * fix * mm; if (un >= 0) continue; const J = -1.2 * un / (mi + mm);
        v[a] += nx * J * mi; v[a + 1] += ny * J * mi; v[a + 2] += nz * J * mi; v[b] -= nx * J * mm; v[b + 1] -= ny * J * mm; v[b + 2] -= nz * J * mm;
        // they rub, and so set each other turning
        const tx = v[a] - v[b], ty = v[a + 1] - v[b + 1], tz = v[a + 2] - v[b + 2], g = 0.12; w[a] += (ny * tz - nz * ty) * g; w[a + 1] += (nz * tx - nx * tz) * g; w[a + 2] += (nx * ty - ny * tx) * g;
      } } }
  }
  kick(i, [x, y, z, r, tall, vx, vy, vz]) {
    const { p, v, w } = this, k = i * 3, R = r + this.r[i] * 0.8, dy = p[k + 1] - y; if (dy < -this.r[i] - 0.3 || dy > tall + this.r[i]) return; const dx = p[k] - x, dz = p[k + 2] - z, d = Math.hypot(dx, dz); if (d >= R || this.age[i] < 0.3) return;
    const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, along = (vx - v[k]) * nx + (vz - v[k + 2]) * nz, light = Math.min(1, 0.35 + 0.05 * this.im[i]), fast = Math.hypot(vx, vz); p[k] += nx * (R - d) * 0.5; p[k + 2] += nz * (R - d) * 0.5; if (along <= 0.05) return; this.wake(i); const f = along * 1.15 * light;
    v[k] += nx * f; v[k + 2] += nz * f; v[k + 1] += Math.min(6, fast * 0.22) * light; w[k] += nz * f * 1.2 / this.r[i] * 0.4; w[k + 2] -= nx * f * 1.2 / this.r[i] * 0.4;
  }
}
const T = [0, 0, 0]; function spin(x, y, z, w, a, b, c) { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); T[0] = a + w * u + y * t - z * v; T[1] = b + w * v + z * u - x * t; T[2] = c + w * t + x * v - y * u; return T; }
