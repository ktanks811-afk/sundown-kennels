// The world feels power. When somebody powers up, the sky darkens and turns over them, rocks tear loose and hang in the air, and water runs away from them in
// rings; when the form breaks out everything is thrown outwards. How far it goes follows the form: pebbles and a cloud's shadow at level 1, a black sky full of
// lightning and boulders at the last ones.
//   const omen = makeOmen(G, { world, scene, sky, pos, base, puff, hoop, shakeBy, dust })      explore.js, only the open world has it
//   omen.step(dt, dueling, shown)      every frame between sky.step and world.update; it looks by itself at who is powering up, also rivals and other players
//   omen.stir(at, p, colors)           somebody else gathers power this frame (the fights already going on); omen.burst(at, p, colors) theirs breaks out
//   omen.k                             how dark it is, 0 to 1; powerOf(form) how strong a form is, 0 to 1
import * as THREE from 'three';
import { isRaceId, readId } from './races.js';
const clamp = THREE.MathUtils.clamp, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, TAU = Math.PI * 2, UP = V(0, 1, 0), ease = (k, dt) => 1 - Math.exp(-k * dt);
export const powerOf = f => !f ? 0 : f.final ? 1 : clamp(f.race ? (f.rank || 1) / 30 : (f.level || 1) / 300, 0, 1) ** 0.6;
const powerId = id => isRaceId(id) ? powerOf({ race: 1, rank: readId(id).rank }) : Number.isFinite(id) ? powerOf({ level: id }) : 1;
const STONE = ['#8f8a86', '#8f8a86', '#7f8a74', '#b5502f', '#c9964f', '#8f9cb8', '#5c414a', '#8c9c90', '#a8a0a4', '#5d5496', '#7a8468'], WATER = ['#dff4ff', '#8fd8f4', '#5fb8e0'];

export function makeOmen(G, { world, scene, sky, pos, base, puff, hoop, shakeBy, dust }) {
  const U = world.uniforms, L = world.light, N = G.touch ? 54 : 84, calm = G.calm, a = V(), c1 = new THREE.Color(), c2 = new THREE.Color();
  const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), N); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  const rocks = Array.from({ length: N }, () => ({ on: 0, at: V(), v: V(), r: new THREE.Euler(), spin: V(), s: 1, long: 1, t: 0, size: 0, ang: 0, far: 0, high: 0, low: 0, wet: false })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V();
  let k = 0, live = false, clock = 0, tide = 0, wi = 0, bolt = 0, puffT = 0, main = null, held = 0; const col = new THREE.Color('#ffffff'), seen = new Map(), extra = [];

  const wave = (at, p) => { const w = U.waves.value[wi++ % 4]; w.set(at.x, at.z, 0, p * clamp(1.15 - Math.max(0, at.y) / 90, 0, 1)); };
  const floor = (x, z) => Math.max(0, world.heightAt(x, z));
  // one more stone comes loose. High in the air they are torn up from below and gather round whoever calls them
  const lift = (at, p, hue) => {
    const r = rocks.find(r => !r.on); if (!r) return; const wide = 6 + 26 * p; r.ang = R() * TAU; r.far = 2.6 + R() ** 0.7 * wide; const x = at.x + Math.sin(r.ang) * r.far, z = at.z + Math.cos(r.ang) * r.far, y = floor(x, z); if (!G.explore || Math.abs(y - at.y) > 14 && at.y < y) return;
    r.on = 1; r.t = 0; r.wet = y < 0.1; const big = r.far > 7 && R() < 0.35 * p; r.s = (big ? 0.7 + 1.5 * p * R() : 0.1 + (0.12 + 0.36 * p) * R()) * (r.wet ? 0.6 : 1); r.long = 0.7 + R() * 0.8; r.low = Math.max(y, at.y - 9) - r.s; r.high = 0.8 + R() * (2 + 9 * p) + (big ? 2 : 0); r.at.set(x, r.low, z); r.v.set(0, 0, 0); r.spin.set(R() * 2 - 1, R() * 2 - 1, R() - 0.5).multiplyScalar(big ? 0.7 : 2.4); r.size = 0; r.late = R();
    c1.set(r.wet ? WATER[Math.floor(R() * 3)] : R() < 0.75 ? STONE[world.biomeAt(x, z)] || STONE[1] : dust(x, z)).multiplyScalar(0.8 + R() * 0.35); mesh.setColorAt(rocks.indexOf(r), c1.lerp(c2.set(hue), 0.14)); mesh.instanceColor.needsUpdate = true; live = true; if (y > at.y - 9) puff(x, y + 0.1, z, 0.25 + r.s * 0.4, 3, r.wet ? '#ffffff' : dust(x, z));
  };
  const drop = () => { for (const r of rocks) if (r.on === 1) { r.on = 2; r.v.set(R() - 0.5, 0.5, R() - 0.5); } };
  const burst = (at, p, hue, near = 1) => {
    for (const r of rocks) if (r.on) { r.on = 2; a.copy(r.at).sub(at).setY(0).normalize(); r.v.copy(a).multiplyScalar((9 + 26 * p) * (0.6 + R() * 0.8)).setY(5 + R() * (6 + 12 * p)); r.spin.multiplyScalar(4); } k = Math.max(k, (0.3 + 0.7 * p) * near);
    for (let i = 0; i < 3; i++) setTimeout(() => wave(at, (0.55 + 0.7 * p) * (1 - i * 0.22)), i * 260); const n = calm ? 6 : 12 + Math.round(16 * p); for (let i = 0; i < n; i++) { const w = i / n * TAU, q = 3 + 5 * p, x = at.x + Math.sin(w) * q, z = at.z + Math.cos(w) * q, y = floor(x, z); if (at.y - y < 12 && y - at.y < 5) puff(x, y + 0.4, z, 0.9 + 1.5 * p, 12, y < 0.1 ? '#ffffff' : dust(x, z)); }
    sky.glare(0.25 + 0.6 * p * near); if (p > 0.35 && !calm) for (let i = 0; i < (p > 0.75 ? 3 : 1); i++) setTimeout(() => flash(at, p), 120 + i * 380);
  };
  // lightning in the colour of the form, far enough away to be seen whole. It leaves no sparks behind
  const flash = (at, p) => { if (!main) return; const w = R() * TAU, d = 70 + R() * 240; sky.strike(at.x + Math.sin(w) * d, at.z + Math.cos(w) * d, pos, '#' + c2.copy(col).lerp(c1.set('#ffffff'), 0.45).getHexString()); };

  // everybody whose power can be felt from here: [key, body, where, how near]
  const who = dueling => {
    const out = [], F = G.duel?.fight; if (dueling) { for (const f of F.all) if (f && !f.gone && !f.away) out.push([f.n, f.n.transforming, f.n.form, a.copy(f.n.object.position).add(base).clone(), f === F.hero, f.charging && !f.n.transforming]); } else out.push([G.hero, G.hero.transforming, G.hero.form, pos.clone(), true, false]);
    return out;
  };
  const omen = {
    get k() { return k; }, get rocks() { return rocks.filter(r => r.on).length; }, stir(at, p, colors) { extra.push([at, p, colors]); }, burst(at, p, colors) { const near = clamp(1.4 - at.distanceTo(pos) / 160, 0, 1); if (near > 0) { col.set(colors[0]); burst(at.clone(), p, colors[0], near); held = 0.8; } },
    clear() { k = 0; held = 0; for (const r of rocks) r.on = 0; mesh.visible = false; L.omen = 0; U.omen.value.w = 0; seen.clear(); extra.length = 0; for (const w of U.waves.value) w.w = 0; },
    step(dt, dueling, shown = true) {
      clock += dt; for (const w of U.waves.value) if (w.w > 0) { w.z += dt; if (w.z > 5) w.w = 0; } if (!shown) { if (k > 0 || live) omen.clear(); live = false; return; }
      // the strongest one who gathers right now leads
      let best = null; const see = (at, p, colors, own, rate = 1) => { const near = own ? 1 : clamp(1.4 - at.distanceTo(pos) / 160, 0, 1), s = p * near * rate; if (near > 0 && (!best || s > best.s)) best = { at, p, s, colors, near, rate }; };
      for (const [n, turning, form, at, own, charging] of who(dueling)) {
        const was = seen.get(n), p = powerOf(form), now = { turning, form, id: n.aura?.now }; seen.set(n, now); if (turning) { n.omenT = (n.omenT || 0) + dt; const f = form || null, q = f ? p : powerId(n.into || 1); see(at, q, f?.glow || G.glow || ['#ffb050', '#ffffff'], own); if (was && was.turning && form && was.form !== form) { col.set(form.glow[0]); burst(at, p, form.glow[0], own ? 1 : 0.8); } } else { n.omenT = 0; if (charging) see(at, 0.12 + p * 0.5, form?.glow || ['#ffb050', '#ffffff'], own, 0.45); }
        if (own && !turning && form && p > 0.45) held = Math.max(held, 0);
      }
      if (!dueling) for (const o of G.online?.others.values() || []) { if (!o.there) continue; const f = o.form || 0; if (o.omenF !== undefined && f && f !== o.omenF && o.pos.distanceTo(pos) < 200) { const c = o.me.kin?.race && isRaceId(f) ? null : null; omen.burst(o.pos, powerId(f), c || ['#ffe0a0', '#ffffff']); } o.omenF = f; }
      for (const [at, p, colors] of extra.splice(0)) see(at, p, colors, false, 0.7); main = best;
      const mine = dueling ? G.duel.fight.hero?.n : G.hero, rest = mine?.form ? Math.max(0, powerOf(mine.form) - 0.45) * 0.22 : 0; held = Math.max(0, held - dt); let want = rest;
      if (best) { want = Math.max(want, (0.22 + 0.78 * best.p) * best.near * best.rate); col.lerp(c1.set(best.colors[0]), ease(6, dt));
        const p = best.p * (best.rate < 1 ? 0.6 : 1), up = rocks.reduce((n, r) => n + (r.on === 1), 0), most = Math.round((8 + (N - 8) * p) * (best.rate < 0.5 ? 0.35 : 1)); for (let i = 0; i < 3 && up + i < most; i++) if (R() < dt * (14 + 50 * p)) lift(best.at, p, best.colors[0]);
        if ((tide -= dt) < 0) { tide = 0.75 - 0.35 * p; wave(best.at, 0.25 + 0.6 * p); } if ((puffT -= dt) < 0) { puffT = 0.07; const w = R() * TAU, q = 1.5 + R() * (2 + 6 * p), x = best.at.x + Math.sin(w) * q, z = best.at.z + Math.cos(w) * q, y = floor(x, z); if (Math.abs(best.at.y - y) < 9) puff(x, y + 0.2, z, 0.3 + 0.5 * p, 4 + 5 * p, y < 0.1 ? '#ffffff' : dust(x, z)); }
        if (p > 0.55 && !calm && (bolt -= dt) < 0) { bolt = 1.5 - 0.9 * p + R() * 0.8; flash(best.at, p); } if (!dueling && best.near === 1) shakeBy(0.12 + 0.35 * p); omen.at = best.at;
      } else if (held <= 0 && live) { if (rocks.some(r => r.on === 1)) drop(); }
      k += (want - k) * ease(want > k ? 2.4 : 0.75, dt); if (k < 0.004) k = 0; L.omen = k; L.tint.copy(col); U.omen.value.set(col.r, col.g, col.b, k);
      if (!live) return; live = false; const at = omen.at;
      rocks.forEach((r, i) => {
        if (r.on) { live = true; r.t += dt;
          if (r.on === 1) { r.size += (1 - r.size) * ease(5, dt); r.ang += dt * (0.12 + 0.5 / (1 + r.far * 0.3)); if (at) { r.at.x += (at.x + Math.sin(r.ang) * r.far - r.at.x) * ease(3, dt); r.at.z += (at.z + Math.cos(r.ang) * r.far - r.at.z) * ease(3, dt); if (Math.abs(at.y - 9 - r.low) > 12) r.low = Math.max(floor(r.at.x, r.at.z), at.y - 9) - r.s; } const y = r.low + r.s + r.high * (1 - Math.exp(-Math.max(0, r.t - r.late * 0.4) * 1.1)) + 0.18 * Math.sin(clock * 2 + i); r.at.y += (y - r.at.y) * ease(6, dt); }
          else { r.v.y -= 24 * dt; r.at.addScaledVector(r.v, dt); const y = floor(r.at.x, r.at.z) + r.s * 0.4; if (r.at.y < y) { r.at.y = y; if (r.wet || r.v.y > -4) { if (r.on === 2) { r.on = 3; r.t = 0; if (r.wet) puff(r.at.x, 0.2, r.at.z, 0.5, 5, '#ffffff'); } r.v.set(0, 0, 0); r.spin.set(0, 0, 0); } else { if (r.s > 0.7) puff(r.at.x, y, r.at.z, 0.8, 6, dust(r.at.x, r.at.z)); r.v.multiplyScalar(0.45); r.v.y = Math.abs(r.v.y) * 0.6; r.spin.multiplyScalar(0.5); } } if (r.on === 3 && (r.size -= dt * (r.wet ? 5 : 1.1)) <= 0) r.on = 0; }
          r.r.x += r.spin.x * dt; r.r.y += r.spin.y * dt; r.r.z += r.spin.z * dt; }
        // never a boulder right in front of the eye
        const s = r.on ? r.s * clamp(r.size, 0, 1) * clamp((r.at.distanceTo(eye) - 2.5) / 4, 0, 1) : 0; mesh.setMatrixAt(i, M.compose(r.at, Q.setFromEuler(r.r), S.set(s, s * r.long, s * 0.85)));
      }); mesh.visible = live; mesh.instanceMatrix.needsUpdate = true;
    },
    set eye(p) { eye = p; },
  }; let eye = pos; return omen;
}
