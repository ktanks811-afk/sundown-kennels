// The fifteen rivals of the open world, one for each element. Each waits on a stone duel ring marked by a beam of light.
import * as THREE from 'three';
import { Kit, propMaterial, xf } from './kit.js';
import { FORMS } from './ninja-fighter.js';
// name, element number, form rank 1 to 20, difficulty 0 to 2, place, what they say, weapon and item. The order of this list is saved progress: only add at the end.
const LIST = [
  ['Kaji', 0, 5, 0, 'emberleaf', 'You are new here. Show me your punches.', 'fists'], ['Raika', 1, 6, 0, 'watch', 'Blink and you will miss me.', 'chucks'], ['Minato Reef', 2, 6, 0, 'harbor', 'The tide always wins.', 'naginata'], ['Yukio', 3, 8, 0, 'monastery', 'Cold hands, colder heart.', 'katana', 'star'],
  ['Hayate', 4, 8, 0, 'falls', 'Can you hit the wind?', 'staff', 'wind'], ['Ganto', 5, 10, 1, 'rustfang', 'I have never been knocked down.', 'club'], ['Dokumi', 6, 10, 1, 'sleeper', 'One scratch is all I need.', 'sickle', 'kunai'], ['Hanae', 7, 10, 1, 'blossom', 'Even petals can cut.', 'twin', 'star'],
  ['Tsukiyo', 8, 12, 1, 'jade', 'I train while you sleep.', 'katana', 'smoke'], ['Asahi', 9, 12, 1, 'oasis', 'Look up. I am the sun.', 'staff', 'bomb'], ['Kuro', 10, 14, 1, 'crater', 'Two fighters met here once. I was one.', 'great'], ['Shardis', 11, 14, 2, 'crystal', 'Break yourself on me.', 'club', 'wind'],
  ['Akane', 12, 16, 2, 'volcano', 'I only fight to the end.', 'chucks', 'bomb'], ['Reiko', 13, 18, 2, 'ribs', 'The spirits are watching us.', 'naginata', 'kunai'], ['Ryugan', 14, 20, 2, 'arena', 'You have come far. It stops here.', 'ki', 'wind'],
], HOW = ['Easy', 'Normal', 'Hard'];
// how hard each rival is, for paying out wins from before there were coins
export const GRADES = LIST.map(r => r[3]);

// these only come out at night
export const NIGHT = new Set(['Tsukiyo', 'Kuro', 'Reiko']);

// a dry, level spot with nothing solid close by, away from the places already taken
export function levelSpot(world, cx, cz, from, taken) {
  let best = null, low = 1e9; for (let d = from; d < from + 700; d += 35) for (let i = 0; i < 28; i++) {
    const a = i / 28 * 6.2832 + d, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!world.biomeAt(x, z) || Math.max(Math.abs(x), Math.abs(z)) > 5900) continue; let lo = 1e9, hi = -1e9;
    for (let k = 0; k < 17; k++) { const r = k ? (k % 2 ? 6 : 11) : 0, h = world.heightAt(x + Math.cos(k * 0.7854) * r, z + Math.sin(k * 0.7854) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (lo < 4) continue;
    const cost = (hi - lo) * 40 + (d - from) * 0.5; if (cost >= low) continue;
    if ([[0, 0], [30, 30], [30, -30], [-30, 30], [-30, -30]].some(([p, q]) => world.near(x + p, z + q).some(s => Math.hypot(s.x - x, s.z - z) < s.r + 28)) || taken.some(r => Math.hypot(r.x - x, r.z - z) < 500) || world.info.places.some(p => Math.hypot(p.x - x, p.z - z) < 250)) continue;
    low = cost; best = { x, z, lo, hi };
  } return best;
}

export function buildRivals(world) {
  const { heightAt: H } = world, at = Object.fromEntries(world.info.places.map(p => [p.id, p])), mat = propMaterial(), rings = [];
  const spot = (cx, cz, from) => levelSpot(world, cx, cz, from, rings);
  const beamMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, t: world.uniforms.time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float t;varying vec2 u;void main(){gl_FragColor=vec4(c*pow(1.-u.y,1.5)*(.5+.12*sin(u.y*40.-t*5.)),1.);}' }), beam = new THREE.CylinderGeometry(3.2, 3.2, 300, 14, 1, true).translate(0, 150, 0);
  LIST.forEach(([name, el, rank, difficulty, id, line, weapon, tool], i) => {
    const p = at[id], s = id === 'arena' ? { x: p.x, z: p.z + 40, lo: H(p.x, p.z), hi: world.floorAt(p.x, p.z + 40) } : id === 'emberleaf' ? spot(p.x + 230, p.z + 440, 0) : spot(p.x, p.z, 300); if (!s) { console.error('No level ground for ' + name); return; }
    const level = el * 20 + rank, form = FORMS[level - 1], y = s.hi + 0.6, k = new Kit(), h = Math.min(12, s.hi - s.lo + 4), c = form.glow[0];
    k.cyl(10.6, 11.4, h, 24, '#8f8a86', 0, -h - 0.25, 0); k.cyl(10.9, 10.9, 0.5, 24, '#c9b48f', 0, -0.52, 0); k.cyl(10.2, 10.2, 0.04, 24, '#efe3cc', 0, -0.03, 0); k.add(new THREE.RingGeometry(8.6, 9.0, 40).rotateX(-Math.PI / 2), c, xf(0, 0.02, 0), { tint: -1 }); k.add(new THREE.RingGeometry(2.6, 2.8, 32).rotateX(-Math.PI / 2), '#c8362f', xf(0, 0.02, 0));
    for (let j = 0; j < 4; j++) { const a = (j + 0.5) / 4 * 6.2832, X = Math.cos(a) * 10.4, Z = Math.sin(a) * 10.4; k.cyl(0.24, 0.3, 2.2, 7, '#c8362f', X, 0, Z); k.ball(0.42, c, X, 2.5, Z, { tint: -1, detail: 1 }); }
    const m = new THREE.Mesh(k.geometry(), mat), b = new THREE.Mesh(beam, beamMat(c)); m.position.set(s.x, y, s.z); b.position.copy(m.position); b.renderOrder = 3; world.group.add(m, b); m.geometry.computeBoundingSphere(); world.solid(s.x, s.z, 10.6, y - h, y); world.clearings.push({ x: s.x, z: s.z, r: 11 });
    rings.push({ i, name, night: NIGHT.has(name), weapon, tool, level, form, difficulty, line, id, x: s.x, y, z: s.z, beam: b, sub: `${form.element} rival, ${HOW[difficulty]}, level ${rank}${NIGHT.has(name) ? ', only at night' : ''}`, palette: { cloth: form.cloth.map((q, n) => n ? q : new THREE.Color(q).lerp(new THREE.Color('#242231'), 0.6).getStyle()), hair: form.hair, glow: c } });
  });
  return rings;
}
