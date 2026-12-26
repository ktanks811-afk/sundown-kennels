// Leaves out the plants nobody can see: world.js plants a full circle round the camera, and most of it lies behind the player. The squares it keeps are only copied, never changed.
//   const thin = makeThin([land.plants, land.far, land.grass]);   thin(camera) every frame, after world.update
import * as THREE from 'three';
import { gfx } from './gfx.js';
// beyond this many metres only one plant in so many is drawn, level by level
const FAR = [[190, 3], [300, 2], [520, 2], [1e9, 1]], look = new THREE.Vector3();
export function makeThin(fields) {
  const was = fields.map(() => ({ yaw: 9, wide: false, level: -1, mark: -1 })), turned = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const mark = F => F.names.reduce((s, n) => s + F.mesh[n].instanceMatrix.version, 0);
  return camera => {
    camera.getWorldDirection(look); const p = camera.position, yaw = Math.atan2(look.x, look.z), up = Math.tan(camera.fov * Math.PI / 360), half = Math.atan(up * camera.aspect * Math.hypot(1, up)) + 0.36, wide = Math.abs(look.y) > 0.5;      // looking far up or down, the corners of the picture reach round the camera
    fields.forEach((F, i) => {
      const w = was[i]; if (F.at === 'off' || F.at === null) return void (w.mark = -1); const c = F.cell;
      if (mark(F) === w.mark && w.level === gfx.level && w.wide === wide && (wide || turned(yaw, w.yaw) < 0.2)) return;
      const [A, B] = F.at.split(',').map(Number), n = Math.ceil(F.radius / c), fill = {}, [far, each] = FAR[gfx.level]; for (const k of F.names) fill[k] = 0;
      for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
        if (k * k + j * j > (n + 0.5) ** 2) continue; const s = F.square(A + k, B + j), x = (A + k + 0.5) * c - p.x, z = (B + j + 0.5) * c - p.z, d = Math.hypot(x, z);
        if (!wide && d > c * 2.2 && turned(Math.atan2(x, z), yaw) > half + Math.asin(Math.min(1, c * 0.95 / d))) continue;
        const step = d > far ? each : 1; for (const t in s) {
          const M = F.mesh[t], { m, c: tint } = s[t], num = m.length / 16; if (fill[t] + num > F.cap) continue;
          if (step === 1) { M.instanceMatrix.array.set(m, fill[t] * 16); M.instanceColor.array.set(tint, fill[t] * 3); fill[t] += num; }
          else for (let q = 0; q < num; q += step) { const o = fill[t]++; for (let e = 0; e < 16; e++) M.instanceMatrix.array[o * 16 + e] = m[q * 16 + e]; for (let e = 0; e < 3; e++) M.instanceColor.array[o * 3 + e] = tint[q * 3 + e]; }
        }
      }
      for (const k of F.names) { const M = F.mesh[k]; M.count = fill[k]; M.visible = fill[k] > 0; for (const [t, q] of [[M.instanceMatrix, 16], [M.instanceColor, 3]]) { t.clearUpdateRanges(); if (fill[k]) { t.addUpdateRange(0, fill[k] * q); t.needsUpdate = true; } } }
      Object.assign(w, { yaw, wide, level: gfx.level, mark: mark(F) });
    });
  };
}
