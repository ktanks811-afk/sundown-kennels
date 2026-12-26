// The time of day and the storms of the open world. The clock is the real one, so everybody on a server sees the same sky.
//   const sky = makeSky({ world, scene, sound, calm });   sky.step(dt, camera, sheltered);   before world.update
//   sky.p        0 to 1 through one day: sunrise at 0, sunset at DUSK, then night
//   sky.night    0 to 1, sky.dark is true while the night rivals and scrolls are out; sky.storm 0 to 1
//   sky.onStrike(x, y, z, far)    lightning has hit the ground
//   sky.strike(x, z, eye, hue)    a bolt right now; one with a colour of its own belongs to somebody's power (omen.js) and leaves nothing behind
//   sky.hold(p, storm)            stops the clock there, for tests; hold(null) lets it run again
// world.js reads world.light, which is worked out here: colours to mix into each region's own.
import * as THREE from 'three';
import { Arcs } from './swarm.js';
import { gfx } from './gfx.js';
export const DAY = 900, DUSK = 0.64, SPELL = 300, STORM = 110;      // seconds in a day; in every five minutes there may be one storm of nearly two minutes
const sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, hash = n => { let x = Math.imul(Math.round(n * 2) ^ 0x5bd1e995, 0x27d4eb2d); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
export const timeAt = s => (s % DAY) / DAY, nightAt = p => sm(p, DUSK - 0.02, DUSK + 0.045) * (1 - sm(p, 0.955, 1)), stormAt = s => { const n = Math.floor(s / SPELL), t = s % SPELL; if (hash(n) > 0.34) return 0; const from = 20 + hash(n + 0.5) * 150; return sm(t, from, from + 14) * (1 - sm(t, from + STORM - 16, from + STORM)); };

export function makeSky({ world, scene, sound, calm }) {
  const L = world.light, U = world.uniforms, noon = world.sunDir.clone(), level = Math.hypot(noon.x, noon.z), east = new THREE.Vector3(-noon.z / level, 0, noon.x / level), south = new THREE.Vector3(noon.x / level, 0, noon.z / level); let held = null, p = 0, night = 0, storm = 0, next = 6, flash = 0, seen = false;
  // ---------- rain: streaks that wrap round the camera, moved on the graphics chip
  const N = 1100, B = [46, 34, 46], seeds = new Float32Array(N * 6), end = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = [Math.random(), Math.random(), Math.random()]; seeds.set([...a, ...a], i * 6); end[i * 2 + 1] = 1; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); rg.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, k: { value: 0 }, snow: { value: 0 }, eye: { value: new THREE.Vector3() } },
    vertexShader: `attribute float end;uniform float time,snow;uniform vec3 eye;varying float a;void main(){vec3 b=vec3(${B.map(v => v.toFixed(1)).join()}),fall=mix(vec3(9.,-52.,4.),vec3(5.,-9.,3.),snow);vec3 q=mod(position*b+fall*time*(.85+.3*position.x)-eye,b)-b*.5+eye;q-=fall*end*mix(.030,.016,snow);a=(1.-end)*smoothstep(1.5,5.,distance(q,eye));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
    fragmentShader: 'uniform float k,snow;varying float a;void main(){gl_FragColor=vec4(mix(vec3(.72,.82,.96),vec3(1.),snow),a*k*mix(.55,.95,snow));}' })); rain.frustumCulled = false; rain.renderOrder = 7; rain.visible = false; scene.add(rain);
  // ---------- lightning: runs down from the clouds in branches, see swarm.js
  const arcs = new Arcs(scene, 2400, 6), from = new THREE.Vector3(), to = new THREE.Vector3();
  const strike = (x, z, eye, hue = '') => {
    const y = Math.max(0, world.floorAt(x, z)), far = Math.hypot(x - eye.x, z - eye.z), c = hue || '#cfe0ff', q = () => (Math.random() - 0.5) * 2;
    arcs.strike(from.set(x + q() * 150, y + 700, z + q() * 150), to.set(x, y - 1, z), c, { life: 0.46, width: 1.0 + far * 0.0012, jag: 0.34, forks: gfx.pick(3, 5, 8, 11), detail: gfx.pick(5, 6, 7, 7), times: gfx.level ? 3 : 1, same: true, grow: 0.07, strength: 1.15 });
    if (gfx.level) for (let i = 0; i < 5; i++) arcs.strike(to, from.set(x + q() * 16, y + 1.5 + Math.random() * 6, z + q() * 16), c, { life: 0.34, width: 0.16, jag: 0.5, forks: 2, detail: 4, times: 3, depth: 1, late: 0.05 });
    if (!calm) flash = Math.max(0.25, 1 - far / 1500); sound.play('thunder', { at: Math.min(2.4, far / 340), level: 300 * Math.max(0, 1 - far / 1200) }); if (!hue) api.onStrike?.(x, y, z, far);
  };
  const dusk = new THREE.Color('#ff8a4a'), dawn = new THREE.Color('#ffb07a'), glowing = new THREE.Color();
  const api = {
    get p() { return p; }, get night() { return night; }, get storm() { return storm; }, get dark() { return night > 0.5; }, onStrike: null, strike, glare(v) { if (!calm) flash = Math.max(flash, v); }, hold(a, s = 0) { held = a === null ? null : [a, s]; seen = false; },
    step(dt, camera, sheltered = false) {
      const now = Date.now() / 1000, eye = camera.position; p = held ? held[0] : timeAt(now); const s = held ? held[1] : stormAt(now); storm = seen ? storm + Math.max(-dt * 0.12, Math.min(dt * 0.12, s - storm)) : s; seen = true; night = nightAt(p);
      // the sun by day and the moon by night take the same way across the sky
      const u = p < DUSK + 0.012 ? p / (DUSK + 0.012) : (p - DUSK - 0.012) / (1 - DUSK - 0.012), a = Math.PI * (0.06 + 0.88 * u), up = Math.sin(a) * (p < DUSK + 0.012 ? 0.92 : 0.8) + 0.05; world.sunDir.set(0, up, 0).addScaledVector(east, Math.cos(a)).addScaledVector(south, 0.55 * Math.sin(a)).normalize();
      const low = 1 - sm(up, 0.16, 0.56), gold = low * (1 - night), veil = 1 - 0.86 * (1 - sm(up, 0.18, 0.34));      // the light fades at the horizon, where the sun and the moon change places
      flash *= Math.exp(-dt * 7); const lit = flash * (0.7 + 0.3 * Math.sin(now * 90));
      Object.assign(L, { night, storm, gold, flash: lit, sun: lerp(lerp(1, 0.34, night) * veil, 0.16, storm * 0.8), amb: lerp(lerp(1 - 0.12 * low, 0.44, night), lerp(0.52, 0.30, night), storm) + lit * 0.9 }); L.warm.copy(glowing.lerpColors(dawn, dusk, p < 0.3 ? 0 : 1));
      const sky2 = eye.y - Math.max(0, world.heightAt(eye.x, eye.z)); rain.material.uniforms.k.value = sheltered ? 0 : storm * (1 - sm(sky2, 700, 1000)); rain.material.uniforms.snow.value = world.biomeAt(eye.x, eye.z) === 5 ? 1 : 0; rain.material.uniforms.eye.value.copy(eye); rain.visible = rain.material.uniforms.k.value > 0.02; sound.rain?.(sheltered ? storm * 0.35 : rain.material.uniforms.k.value * (rain.material.uniforms.snow.value ? 0.3 : 1));
      if (storm > 0.7 && (next -= dt) < 0) { next = 4.5 + Math.random() * 8; const w = Math.random() * 6.283, d = 90 + Math.random() * 620, x = eye.x + Math.sin(w) * d, z = eye.z + Math.cos(w) * d; strike(x, z, eye); }
arcs.step(dt);
    },
    quiet() { sound.rain?.(0); seen = false; },
  };
  return api;
}
