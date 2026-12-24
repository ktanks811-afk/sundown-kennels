// GPS: guides the player to a place picked on the map. In the air it points straight there; on foot it finds a way over land.
//   const gps = makeGuide(...);   gps.to(place);   gps.stop();   gps.step(dt, state);   gps.paint(ctx, scale) draws the line on the small map
import * as THREE from 'three';
const $ = id => document.getElementById(id), CELL = 48, COLOR = '#ff3d9a';
// signs for the dojo and the shop, on a 24 by 24 grid: used on the small map and the big one
export const SIGN = { hall: 'M1.5 4Q12 7.6 22.5 4L21.6 8.6H2.4ZM5 8.6h3V21H5ZM16 8.6h3V21h-3ZM5 11.4h14V14H5Z', shop: 'M2.5 2H6L16.6 14.4 14.2 16.6 3 5ZM21.5 2H18L7.4 14.4 9.8 16.6 21 5ZM11.6 17.2 13.2 18.8 16.4 15.6 19 13.4 17.4 12 11.6 17.2ZM16.4 17.4 18.2 15.8 22 20 20 22ZM12.4 17.2 10.8 18.8 5 13.4 6.6 12ZM7.6 17.4 5.8 15.8 2 20 4 22Z' };

export function makeGuide({ world, scene, calm, onArrive, onChange }) {
  const S = world.size, N = Math.round(S / CELL), cellOf = v => Math.min(N - 1, Math.max(0, Math.floor((v + S / 2) / CELL))), mid = i => (i + 0.5) * CELL - S / 2, heights = new Float32Array(N * N).fill(NaN), H = i => Number.isNaN(heights[i]) ? heights[i] = world.heightAt(mid(i % N), mid(Math.floor(i / N))) : heights[i];
  let goal = null, path = [], plan = 0, walked = false, near = 1e9, beat = 0, tick = 0;
  // ---------- the way on foot: cells of 48 m, where water and steep ground cost more, so the way goes round them when it can
  const price = (i, j, step) => { const a = H(i), b = H(j), slope = Math.abs(b - a) / step; return step * (1 + (b < 1.5 ? 7 : 0) + (slope > 0.35 ? (slope - 0.35) * 14 : 0)); };
  const search = (from, to) => {
    const s = cellOf(from.z) * N + cellOf(from.x), e = cellOf(to.z) * N + cellOf(to.x), ex = e % N, ez = Math.floor(e / N), g = new Float32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), shut = new Uint8Array(N * N), heap = [[0, s]]; g[s] = 0;
    const push = n => { let i = heap.push(n) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= n[0]) break; heap[i] = heap[p]; i = p; } heap[i] = n; }, pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= n[0]) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
    while (heap.length) { const [, i] = pop(); if (i === e) break; if (shut[i]) continue; shut[i] = 1; const x = i % N, z = Math.floor(i / N); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz; if (!dx && !dz || X < 0 || Z < 0 || X >= N || Z >= N) continue; const j = Z * N + X; if (shut[j]) continue; const c = g[i] + price(i, j, CELL * Math.hypot(dx, dz)); if (c < g[j]) { g[j] = c; back[j] = i; push([c + CELL * Math.hypot(X - ex, Z - ez), j]); } } }
    const cells = []; for (let i = e; i >= 0; i = back[i]) cells.push(i); cells.reverse(); let pts = cells.map(i => ({ x: mid(i % N), z: mid(Math.floor(i / N)) })); pts[0] = { x: from.x, z: from.z }; if (pts.length > 1) pts[pts.length - 1] = { x: to.x, z: to.z }; else pts.push({ x: to.x, z: to.z });
    // straighten it where the straight line is as easy, then round the corners
    const easy = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 24); let was = world.heightAt(a.x, a.z); for (let i = 1; i <= n; i++) { const h = world.heightAt(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (h < 1.5 || Math.abs(h - was) / (l / n) > 0.4) return false; was = h; } return true; };
    const out = [pts[0]]; for (let i = 0; i < pts.length - 1;) { let j = Math.min(pts.length - 1, i + 24); while (j > i + 1 && !easy(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } pts = out;
    for (let k = 0; k < 2; k++) pts = pts.flatMap((p, i) => { if (!i) return [p]; const q = pts[i - 1], mix = u => ({ x: q.x + (p.x - q.x) * u, z: q.z + (p.z - q.z) * u }); return i === pts.length - 1 ? [mix(0.25), p] : [mix(0.25), mix(0.75)]; }); return pts;
  };

  // ---------- arrows that run ahead of the player, and a beam of light on the place itself
  const shape = new THREE.Shape([[-0.9, -0.55], [0, 0.45], [0.9, -0.55], [0.9, 0], [0, 1], [-0.9, 0]].map(([a, b]) => new THREE.Vector2(a, b))), arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }), 9); arrows.frustumCulled = false; arrows.renderOrder = 7; arrows.visible = false; scene.add(arrows);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 420, 14, 1, true).translate(0, 210, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(COLOR) }, t: world.uniforms.time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float t;varying vec2 u;void main(){gl_FragColor=vec4(c*pow(1.-u.y,1.3)*(.7+.2*sin(u.y*50.-t*6.)),1.);}' })); beam.visible = false; beam.renderOrder = 3; beam.frustumCulled = false; scene.add(beam);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), D = new THREE.Vector3(), K = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), T = new THREE.Quaternion();
  const reach = p => p.hall || p.shop ? 26 : p.event ? 40 : p.level || p.camp ? 34 : Math.max(70, p.r * 0.7), top = p => Number.isFinite(p.y) ? p.y : Math.max(0, world.floorAt(p.x, p.z));
  // how far along the path the player is: the closest spot on it
  const along = pos => { let best = 1e9, at = 0, u = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], dx = b.x - a.x, dz = b.z - a.z, k = Math.min(1, Math.max(0, ((pos.x - a.x) * dx + (pos.z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a.x + dx * k - pos.x, a.z + dz * k - pos.z); if (d < best) { best = d; at = i; u = k; } } return { off: best, at, u }; };
  const stop = () => { if (!goal) return; goal = null; path = []; arrows.visible = beam.visible = false; $('gps').classList.remove('on'); onChange?.(); };
  return {
    stop, get goal() { return goal; }, get path() { return path; },
    to(p) { goal = p; path = []; plan = 0; near = 1e9; tick = 0; beam.position.set(p.x, top(p), p.z); $('gps').querySelector('b').textContent = p.name; $('gps').classList.add('on'); onChange?.(); },
    step(dt, { pos, yaw, flying, speed, quiet }) {
      if (!goal) return; arrows.visible = !quiet; const flat = Math.hypot(goal.x - pos.x, goal.z - pos.z), lift = goal.id === 'skyshrine' && !goal.level ? Math.abs(pos.y - top(goal)) : 0; beam.position.set(goal.x, top(goal), goal.z); beam.visible = flat > 60; if (flat < reach(goal) && lift < 160) { const g = goal; stop(); onArrive?.(g); return; }
      plan -= dt; if (flying) { path = [{ x: pos.x, z: pos.z }, { x: goal.x, z: goal.z }]; walked = false; } else if (!walked || plan < 0 && along(pos).off > 60) { path = search(pos, goal); walked = true; plan = 1.5; }
      const w = along(pos); let left = 0, here = path[w.at - 1], next = path[w.at]; left = Math.hypot(next.x - here.x, next.z - here.z) * (1 - w.u); for (let i = w.at + 1; i < path.length; i++) left += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
      // arrows: over the ground on foot, level with the player in the air
      beat = (beat + dt * (calm ? 0 : 1.1)) % 1; const gap = flying ? 9 + Math.min(speed, 200) * 0.10 : 5.5, big = flying ? 1.7 + speed * 0.008 : 1.4; let i = w.at, x = here.x + (next.x - here.x) * w.u, z = here.z + (next.z - here.z) * w.u, d = gap * (0.7 + beat) + (flying ? 8 : 1), n = 0; const goalY = top(goal) + 8;
      for (; n < 9 && i < path.length;) { const b = path[i], l = Math.hypot(b.x - x, b.z - z); if (l < d) { d -= l; x = b.x; z = b.z; i++; continue; } x += (b.x - x) * d / l; z += (b.z - z) * d / l; const u = (n + beat) / 9, f = Math.hypot(goal.x - x, goal.z - z), slope = flying ? Math.min(1, Math.max(0, 1 - f / 700)) : 0, y = flying ? Math.max(world.heightAt(x, z) + 3, pos.y - 4 + (goalY - pos.y + 4) * slope) : Math.max(0, world.floorAt(x, z, pos.y + 12)) + 0.45; D.set(b.x - x, 0, b.z - z).normalize(); Q.setFromUnitVectors(Z, D).multiply(T.setFromAxisAngle(X, flying ? -0.7 : -0.12)); arrows.setMatrixAt(n, M.compose(P.set(x, y, z), Q, K.setScalar(big * Math.min(1, u * 5) * Math.min(1, (1 - u) * 3)))); n++; d = gap; }
      arrows.count = n; arrows.instanceMatrix.needsUpdate = true;
      if ((tick -= dt) > 0) return; tick = 0.1; const far = flying ? Math.hypot(flat, lift) : left; $('gps').querySelector('i').textContent = far > 995 ? `${(far / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(far / 10) * 10)} m`;
      // the arrow beside the name turns with the player: up is straight ahead
      const t = path[Math.min(path.length - 1, w.at)], aim = Math.hypot(t.x - pos.x, t.z - pos.z) < 12 && path[w.at + 1] || t; $('gps').querySelector('svg').style.transform = `rotate(${yaw - Math.atan2(aim.x - pos.x, aim.z - pos.z)}rad)`; near = far;
    },
    get left() { return near; },
    paint(x, scale) { if (path.length < 2) return; x.beginPath(); path.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p.x, p.z)); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#0d0b14'; x.lineWidth = 13 / scale; x.stroke(); x.strokeStyle = COLOR; x.lineWidth = 7 / scale; x.stroke(); },
    // the way as it would be from here, for the line on the big map
    line(pos, flying) { return !goal ? [] : flying || !path.length ? [pos, goal] : path; },
  };
}
