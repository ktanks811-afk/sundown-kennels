// Procedural noise for the land: hills, ridges, gullies and dunes on top of the painted height map, small bumps underfoot, and patches of colour.
//   tile()                          one repeating square of noise, 256 by 256, TILE metres wide: red the bumps, green and blue their slope, alpha patches of colour. Shader and game read the same bytes
//   relief(land, biomeAt, guard, keep)   changes `base` (the untouched height map) and `land.rough` (how high the small bumps are, per spot)
// Everything comes from whole-number hashes with fixed seeds, so the land is the same on every phone. It has to be: players meet on it.
// It is added after all that stands in the world has found its place on the smooth land. So nothing moves, and saves, dojos and online places keep fitting.
// Towns, roads, buildings, rock towers, shores and rivers keep their ground: `guard(x, z)` is 0 there, `keep` = [[x, z, r, soft]...] more of the same.
export const TILE = 768, FINE = 2.5, SLOPE = 0.6;      // FINE: metres of bump where rough is 255. SLOPE: the steepest slope the tile can hold, for bumps of one metre

const hash = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
// smooth noise from -1 to 1; with a period it repeats after that many steps
const noise = (x, z, s, per = 0) => {
  let i = Math.floor(x), j = Math.floor(z), i1 = i + 1, j1 = j + 1; const f = x - i, g = z - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  if (per) { i = (i % per + per) % per; j = (j % per + per) % per; i1 = (i + 1) % per; j1 = (j + 1) % per; }
  const a = hash(i, j, s), b = hash(i1, j, s), c = hash(i, j1, s), d = hash(i1, j1, s); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function tile() {
  const T = 256, h = new Float32Array(T * T), out = new Uint8Array(T * T * 4), at = (i, j) => h[(j & 255) * T + (i & 255)];
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const u = i / T, v = j / T; h[j * T + i] = clamp(0.95 * noise(u * 16, v * 16, 1, 16) + 0.40 * noise(u * 32, v * 32, 2, 32) + 0.16 * noise(u * 64, v * 64, 3, 64), -1, 1); }
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const n = (j * T + i) * 4, d = TILE / T * 2, u = i / T, v = j / T, w = u + 0.05 * noise(u * 6, v * 6, 7, 6), q = v + 0.05 * noise(u * 6, v * 6, 8, 6);
    out[n] = Math.round((at(i, j) * 0.5 + 0.5) * 255); out[n + 1] = Math.round(clamp((at(i + 1, j) - at(i - 1, j)) / d / SLOPE * 0.5 + 0.5, 0, 1) * 255); out[n + 2] = Math.round(clamp((at(i, j + 1) - at(i, j - 1)) / d / SLOPE * 0.5 + 0.5, 0, 1) * 255);
    out[n + 3] = Math.round(clamp(0.5 + 0.55 * noise(w * 5, q * 5, 4, 5) + 0.28 * noise(w * 11, q * 11, 5, 11) + 0.14 * noise(w * 23, q * 23, 6, 23), 0, 1) * 255);
  }
  return out;
}

// for each region: rolling hills, sharp ridges and gullies, dunes, and small bumps, in metres
const KIND = [[0, 0, 0, 0], [17, 0, 0, 1.0], [15, 4, 0, 1.4], [8, 24, 0, 1.7], [5, 0, 16, 0.7], [9, 42, 0, 2.1], [9, 36, 0, 2.3], [15, 9, 0, 1.4], [14, 0, 0, 1.0], [9, 30, 0, 2.1], [14, 15, 0, 1.7]];

export function relief({ N, CELL, HALF, rough }, base, biomes, guard, keep = []) {
  // how much each spot may change: nothing on roads and in towns, more and more beside them
  let free = new Float32Array(N * N), was = new Float32Array(N * N); for (let n = 0; n < N * N; n++) free[n] = biomes[n] >= 16 ? 0 : 1;
  // first the kept ground grows by two spots, then its edge is made soft
  for (const step of [1, N]) { [free, was] = [was, free]; for (let n = 0; n < N * N; n++) { let low = 1; for (let k = -2; k <= 2; k++) low = Math.min(low, was[clamp(n + k * step, 0, N * N - 1)]); free[n] = low; } }
  for (const wide of [1, 1]) for (const step of [1, N]) { [free, was] = [was, free]; for (let n = 0; n < N * N; n++) { let sum = 0; for (let k = -wide; k <= wide; k++) sum += was[clamp(n + k * step, 0, N * N - 1)]; free[n] = sum / (wide * 2 + 1); } }
  for (const [x, z, r, soft] of keep) { const c = v => clamp(Math.floor((v + HALF) / CELL), 0, N - 1), q = r + soft; for (let j = c(z - q); j <= c(z + q); j++) for (let i = c(x - q); i <= c(x + q); i++) free[j * N + i] *= ss(r, q, Math.hypot((i + 0.5) * CELL - HALF - x, (j + 0.5) * CELL - HALF - z)); }
  // the regions run into each other: their numbers are averaged over squares of 96 m and their neighbours
  const Q = 8, M = N / Q, raw = new Float32Array(M * M * 4), mean = new Float32Array(M * M * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = KIND[biomes[j * N + i] & 15], m = ((j / Q | 0) * M + (i / Q | 0)) * 4; for (let e = 0; e < 4; e++) raw[m + e] += k[e] / (Q * Q); }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const m = (clamp(j + b, 0, M - 1) * M + clamp(i + a, 0, M - 1)) * 4; for (let e = 0; e < 4; e++) mean[(j * M + i) * 4 + e] += raw[m + e] / 9; }
  const kind = [0, 0, 0, 0];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const n = j * N + i, h = base[n]; if (h < 3 || free[n] < 0.02) continue; const x = (i + 0.5) * CELL - HALF, z = (j + 0.5) * CELL - HALF, g = guard(x, z) * ss(0, 1, free[n]); if (g <= 0) continue;
    { const u = clamp((i + 0.5) / Q - 0.5, 0, M - 1.001), v = clamp((j + 0.5) / Q - 0.5, 0, M - 1.001), a = u | 0, b = v | 0, f = u - a, e = v - b, m = (b * M + a) * 4; for (let k = 0; k < 4; k++) kind[k] = (mean[m + k] * (1 - f) + mean[m + 4 + k] * f) * (1 - e) + (mean[m + M * 4 + k] * (1 - f) + mean[m + M * 4 + 4 + k] * f) * e; }
    const wx = x + 45 * noise(x / 210, z / 210, 11), wz = z + 45 * noise(x / 210, z / 210, 12); let d = 0;
    if (kind[0] > 0.05) d += kind[0] * (0.95 * noise(wx / 150, wz / 150, 21) + 0.45 * noise(wx / 71, wz / 71, 22) + 0.2 * noise(wx / 37, wz / 37, 23));
    if (kind[1] > 0.05) {
      // a ridged multifractal: noise folded at zero into sharp crests, five sizes on top of each other. Small ridges only grow on big ones, so the crests get rough and the valleys stay smooth, as if water had cleared them. The ground is pushed along twice, which bends the ridges into spurs
      const qx = wx + 38 * noise(wx / 120, wz / 120, 13), qz = wz + 38 * noise(wx / 120, wz / 120, 14); let w = 1, sum = 0; for (let k = 0, L = 350, a = 0.50; k < 5; k++, L *= 0.52, a *= 0.54) { let r = 1 - Math.abs(noise(qx / L, qz / L, 31 + k)); r *= r; sum += a * r * w; w = clamp(r * 1.9, 0, 1); } d += kind[1] * (sum * 1.75 - 0.72);
    }
    if (kind[2] > 0.05) { const r = 1 - Math.abs(noise((wx * 0.87 + wz * 0.49) / 95, (wz * 0.87 - wx * 0.49) / 260, 41)); d += kind[2] * (r * r * 1.5 - 0.7); }
    // near the water there is little room: no new ponds, and the beaches stay
    const room = (h - 3) * 0.45; base[n] = h + g * clamp(d, -room, room); rough[n] = Math.round(clamp(kind[3] * g * ss(3, 12, h) / FINE, 0, 1) * 255);
  }
}
