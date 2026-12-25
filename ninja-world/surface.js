// What is drawn is what carries. Rock towers, trees, boulders and roofs are walked on by their own triangles, not by a round stand-in.
//   new Shape(geometry, { soft })   a prop in its own space; soft(i) = corner i belongs to leaves: they carry, but do not stop anybody
//   shape.top(m, x, z, limit)       height of the highest drawn surface under (x, z) that is not above limit, or -Infinity. m = the matrix it is placed with (turned and scaled, never tilted)
//   shape.push(m, p, y, r)          moves p sideways until it stands r away from what is solid at height y; true if it did
//   shape.inside(m, x, y, z)        is that point within the solid part?
//   new Roofs()                     the same for big one-piece landmarks: .add(mesh, from(x, z)) takes every surface above from(), .top(x, z, limit)
const BANDS = 64, CELLS = 20, hits = [], spans = [];

// the height of a triangle (nine numbers from o on) at x, z, or -Infinity beside it
const over = (T, o, x, z) => {
  const ax = T[o], az = T[o + 2], bx = T[o + 3] - ax, bz = T[o + 5] - az, cx = T[o + 6] - ax, cz = T[o + 8] - az, px = x - ax, pz = z - az, D = bz * cx - bx * cz, u = (pz * cx - px * cz) / D, v = (bz * px - bx * pz) / D;
  return u < -1e-5 || v < -1e-5 || u + v > 1.00001 ? -Infinity : T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]);
};
// how far a triangle faces up: twice its area seen from above
const faces = (T, o) => (T[o + 5] - T[o + 2]) * (T[o + 6] - T[o]) - (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]);

export class Shape {
  constructor(geo, { soft = () => false } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, T = this.T = g.attributes.position.array, n = T.length / 9; let R = 0, lo = 1e9, hi = -1e9;
    for (let i = 0; i < T.length; i += 3) { R = Math.max(R, Math.hypot(T[i], T[i + 2])); lo = Math.min(lo, T[i + 1]); hi = Math.max(hi, T[i + 1]); }
    Object.assign(this, { R, lo, hi }); this.tops = Array.from({ length: CELLS * CELLS }, () => []); this.bands = Array.from({ length: BANDS }, () => []);
    for (let t = 0; t < n; t++) { const o = t * 9, X = [T[o], T[o + 3], T[o + 6]], Y = [T[o + 1], T[o + 4], T[o + 7]], Z = [T[o + 2], T[o + 5], T[o + 8]];
      if (faces(T, o) > 1e-9) for (let a = this.cell(Math.min(...X)); a <= this.cell(Math.max(...X)); a++) for (let b = this.cell(Math.min(...Z)); b <= this.cell(Math.max(...Z)); b++) this.tops[a * CELLS + b].push(o);
      if (!soft(t * 3)) for (let b = this.band(Math.min(...Y)); b <= this.band(Math.max(...Y)); b++) this.bands[b].push(o); }
  }
  cell(v) { return Math.max(0, Math.min(CELLS - 1, Math.floor((v / this.R + 1) / 2 * CELLS))); }
  band(y) { return Math.max(0, Math.min(BANDS - 1, Math.floor((y - this.lo) / (this.hi - this.lo) * BANDS))); }
  top({ elements: e }, x, z, limit = Infinity) {
    const dx = x - e[12], dz = z - e[14], s2 = e[0] * e[0] + e[2] * e[2]; if (!s2 || dx * dx + dz * dz > this.R * this.R * s2) return -Infinity;
    const X = (e[0] * dx + e[2] * dz) / s2, Z = (e[8] * dx + e[10] * dz) / s2, L = (limit - e[13]) / e[5]; let f = -Infinity;
    for (const o of this.tops[this.cell(X) * CELLS + this.cell(Z)]) { const y = over(this.T, o, X, Z); if (y > f && y <= L) f = y; } return f * e[5] + e[13];
  }
  // the solid stretches along the line from the middle outward through (x, z) at height y, as [from, to, from, to...] in the shape's own size
  along({ elements: e }, dx, dz, y, s2) {
    const Y = (y - e[13]) / e[5], T = this.T; hits.length = spans.length = 0; if (Y <= this.lo || Y >= this.hi) return spans;
    let ux = (e[0] * dx + e[2] * dz) / s2, uz = (e[8] * dx + e[10] * dz) / s2; const l = Math.hypot(ux, uz); if (l < 1e-9) { ux = 1; uz = 0; } else { ux /= l; uz /= l; }
    for (const o of this.bands[this.band(Y)]) {
      let n = 0, x1, z1, x2, z2; for (let i = 0; i < 3; i++) { const a = o + i * 3, b = o + (i + 1) % 3 * 3, p = T[a + 1] - Y, q = T[b + 1] - Y; if ((p >= 0) === (q >= 0)) continue; const k = p / (p - q), x = T[a] + (T[b] - T[a]) * k, z = T[a + 2] + (T[b + 2] - T[a + 2]) * k; if (n++) { x2 = x; z2 = z; } else { x1 = x; z1 = z; } } if (n < 2) continue;
      const c1 = ux * z1 - uz * x1, c2 = ux * z2 - uz * x2; if ((c1 >= 0) === (c2 >= 0)) continue; const k = c1 / (c1 - c2), t = ux * (x1 + (x2 - x1) * k) + uz * (z1 + (z2 - z1) * k); if (t <= 0) continue;
      const bx = T[o + 3] - T[o], by = T[o + 4] - T[o + 1], bz = T[o + 5] - T[o + 2], cx = T[o + 6] - T[o], cy = T[o + 7] - T[o + 1], cz = T[o + 8] - T[o + 2]; hits.push([t, (by * cz - bz * cy) * ux + (bx * cy - by * cx) * uz > 0 ? 1 : -1]);
    }
    hits.sort((a, b) => b[0] - a[0]); let w = 0, end = 0; for (const [t, s] of hits) { if (w <= 0 && w + s > 0) end = t; else if (w > 0 && w + s <= 0) spans.push(t, end); w += s; } if (w > 0) spans.push(-Infinity, end); return spans;
  }
  push(m, p, y, r) {
    const e = m.elements, dx = p.x - e[12], dz = p.z - e[14], s2 = e[0] * e[0] + e[2] * e[2], d2 = dx * dx + dz * dz, s = Math.sqrt(s2); if (!s2 || d2 >= (this.R * s + r) ** 2) return false;
    const S = this.along(m, dx, dz, y, s2), d = Math.sqrt(d2); let lo = d, hi = d, hit = false;   // stretches run from the outside in, and r is added on both sides, so neighbours may join
    for (let i = 0; i < S.length; i += 2) { const a = S[i] * s - r, b = S[i + 1] * s + r; if (hit ? b > lo : a < d && d < b) { hi = hit ? hi : b; lo = a; hit = true; } } if (!hit) return false;
    const to = lo > 0 && d - lo < hi - d ? lo : hi; if (d < 1e-6) { p.x = e[12] + to; p.z = e[14]; } else { p.x = e[12] + dx / d * to; p.z = e[14] + dz / d * to; } return true;
  }
  inside(m, x, y, z) {
    const e = m.elements, dx = x - e[12], dz = z - e[14], s2 = e[0] * e[0] + e[2] * e[2], d = Math.hypot(dx, dz) / Math.sqrt(s2 || 1); if (!s2 || d > this.R) return false;
    const S = this.along(m, dx, dz, y, s2); for (let i = 0; i < S.length; i += 2) if (d > S[i] && d < S[i + 1]) return true; return false;
  }
}

const SIDE = 8, spot = (a, b) => a * 65536 + b;
export class Roofs {
  constructor() { this.cells = new Map(); }
  add(mesh, from) {
    mesh.updateMatrixWorld(true); const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), P = (g.index ? g.toNonIndexed() : g).attributes.position.array, keep = [];
    for (let o = 0; o < P.length; o += 9) if (faces(P, o) > 0.02 && Math.max(P[o + 1], P[o + 4], P[o + 7]) > from((P[o] + P[o + 3] + P[o + 6]) / 3, (P[o + 2] + P[o + 5] + P[o + 8]) / 3)) for (let i = 0; i < 9; i++) keep.push(P[o + i]);
    const T = new Float32Array(keep), at = v => Math.floor(v / SIDE);
    for (let o = 0; o < T.length; o += 9) for (let a = at(Math.min(T[o], T[o + 3], T[o + 6])); a <= at(Math.max(T[o], T[o + 3], T[o + 6])); a++) for (let b = at(Math.min(T[o + 2], T[o + 5], T[o + 8])); b <= at(Math.max(T[o + 2], T[o + 5], T[o + 8])); b++) { const k = spot(a, b); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(T, o); }
  }
  top(x, z, limit) { const L = this.cells.get(spot(Math.floor(x / SIDE), Math.floor(z / SIDE))); let f = -Infinity; if (L) for (let i = 0; i < L.length; i += 2) { const y = over(L[i], L[i + 1], x, z); if (y > f && y <= limit) f = y; } return f; }
}
