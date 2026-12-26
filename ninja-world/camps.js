// Bandit camps round the island. Beat everybody in one and it is cleared; ten minutes later they are back, one step stronger.
//   const camps = makeCamps(G, world, rings, hall, shop);   camps.list      places like the rivals' rings: { camp, name, x, y, z, sub }
//   camps.show(camp, pos, base, dt)                  the bandits round their fire while the player is near; camps.hide() puts them away
//   camps.foe(camp)                                  what duel.offer needs, besides where to go before and after
// Saved as `camps` in ninja-game-v1: for each camp how often it was cleared and when.
import { rivalLook } from './lineage.js';
import * as THREE from 'three';
import { Kit, propMaterial, xf } from './kit.js';
import { shade } from './shade.js';
import { loadNinja, FORMS, RIVAL } from './ninja-fighter.js';
import { Arms } from './ninja-arms.js';
import { teach } from './poses.js';
import { levelSpot } from './rivals.js';
export const BACK = 600000, TOP = 9;
// name, captain, captain's element and weapon, cloth, near which place, what the captain says. The order is saved: only add at the end.
const LIST = [
  ['Red Fang camp', 'Red Fang', 0, 'club', '#a02c2c', 'emberleaf', 'Your coins or your teeth.'], ['Saltwater gang', 'Black Eel', 2, 'sickle', '#22607a', 'harbor', 'Nobody lands here for free.'], ['Dust Jackals', 'Old Jackal', 9, 'staff', '#a8752c', 'oasis', 'The desert keeps no graves.'], ['Pine Wolves', 'Grey Wolf', 3, 'naginata', '#53688c', 'monastery', 'You smell like supper.'],
  ['Cinder crew', 'Soot', 12, 'great', '#5a2b3a', 'volcano', 'We burned the last one.'], ['Petal thieves', 'Thorn', 7, 'twin', '#a03c74', 'blossom', 'Pretty place to lose.'], ['Glass Rats', 'Shiv', 11, 'chucks', '#5a45a8', 'crystal', 'Everything here is ours.'], ['Bone pickers', 'Rattle', 13, 'club', '#6b6550', 'ribs', 'We could use your bones.'],
], GRUNTS = ['katana', 'staff', 'chucks', 'fists', 'sickle', 'twin'], NAMES = ['Lookout', 'Brute', 'Cutter', 'Sneak', 'Digger', 'Drummer'];
// how strong a camp is after it was cleared n times
export const strength = n => ({ total: Math.min(7, 3 + Math.ceil(n / 2)), hp: 230 + 22 * n, boss: 480 + 45 * n, difficulty: n < 3 ? 0 : n < 8 ? 1 : 2, pair: n >= 7, rank: Math.min(18, 3 + Math.round(1.5 * n)), coins: 180 + 55 * n, points: 300 + 90 * n, crystal: 1 + Math.floor(n / 2) });

function build(world, c) {
  const k = new Kit(), depth = Math.min(12, c.hi - c.lo + 4), wood = '#7a5136', dark = '#4a3026';
  k.cyl(12.4, 13.6, depth, 26, '#8a7258', 0, -depth - 0.02, 0); k.cyl(12.3, 12.3, 0.04, 26, '#c2a377', 0, -0.03, 0); k.add(new THREE.RingGeometry(0, 1.5, 9).rotateX(-Math.PI / 2), '#8f7350', xf(-1.4, 0.015, 2.1)); k.add(new THREE.RingGeometry(0, 2.1, 9).rotateX(-Math.PI / 2), '#a98a5f', xf(2.5, 0.013, -2.6));
  // tents open towards the middle
  for (const [w, s, cloth] of [[0.5, 1, c.cloth], [2.35, 1.15, '#d9c49a'], [3.95, 0.95, c.cloth]]) { const x = Math.sin(w) * 10.7, z = Math.cos(w) * 10.7; k.add(new THREE.ConeGeometry(1.75, 2.7, 6).translate(0, 1.35, 0), cloth, xf(x, 0, z, w, s), { top: '#fff1d8' }); k.add(new THREE.CylinderGeometry(0.02, 0.62, 1.5, 3).translate(0, 0.75, 0), '#1d1426', xf(x - Math.sin(w) * 1.12 * s, 0, z - Math.cos(w) * 1.12 * s, w + Math.PI, [s, s, s * 0.55], 0.36)); for (const q of [-0.25, 0.25]) k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 5).translate(0, 0.4, 0), dark, xf(x, 2.45 * s, z, 0, s, q, q)); }
  // sharp stakes all round, with a gap to come in through
  for (let i = 0; i < 46; i++) { const w = i / 46 * 6.2832; if (Math.abs(w - Math.PI) < 0.34) continue; const h = 1.35 + 0.35 * ((i * 7) % 5) / 5, x = Math.sin(w) * 12.1, z = Math.cos(w) * 12.1; k.cyl(0.13, 0.15, h, 6, i % 3 ? wood : dark, x, 0, z); k.add(new THREE.ConeGeometry(0.14, 0.34, 6).translate(0, 0.17, 0), '#d9b98a', xf(x, h, z)); }
  for (const s of [-1, 1]) { const x = Math.sin(Math.PI + s * 0.34) * 12.1, z = Math.cos(Math.PI + s * 0.34) * 12.1; k.cyl(0.18, 0.24, 4.6, 7, dark, x, 0, z); k.box(0.08, 1.9, 1.15, c.cloth, x + s * 0.62, 2.4, z, Math.PI / 2); k.ball(0.26, '#f3ead6', x + s * 0.62, 3.5, z - 0.08, { s: [1, 1, 0.35] }); for (const q of [-1, 1]) k.ball(0.06, '#1d1426', x + s * 0.62 + q * 0.1, 3.53, z - 0.17); k.cyl(0.02, 0.2, 0.4, 5, '#f3ead6', x, 4.6, z); }
  for (const [x, z, s] of [[9.6, -3.4, 0.8], [10.3, -2.5, 0.65], [9.9, -2.9, 0.6]]) k.box(s, s, s, '#a5713f', x, s === 0.6 ? 0.8 : 0, z, x); k.cyl(0.38, 0.38, 0.95, 9, '#8a5636', -9.9, 0, -2.4); k.cyl(0.4, 0.4, 0.1, 9, '#3a2a34', -9.9, 0.65, -2.4);
  for (let i = 0; i < 7; i++) { const w = i / 7 * 6.28; k.add(new THREE.DodecahedronGeometry(0.2, 0), '#6f6a70', xf(Math.sin(w) * 0.78, 0.08, 9.6 + Math.cos(w) * 0.78, w)); } for (let i = 0; i < 4; i++) k.add(new THREE.CylinderGeometry(0.09, 0.11, 1.1, 6), '#4a2f24', xf(0, 0.25, 9.6, i * 0.8, 1, 1.1));
  const m = new THREE.Mesh(shade('camp', k.geometry()), propMaterial()); m.position.set(c.x, c.y, c.z); m.geometry.computeBoundingSphere(); world.group.add(m); world.solid(c.x, c.z, 12.3, c.y - depth, c.y); world.clearings.push({ x: c.x, z: c.z, r: 13 }); return m;
}

export function makeCamps(G, world, rings, hall, shop, kept) {
  const at = Object.fromEntries(world.info.places.map(p => [p.id, p])), taken = [...rings, hall, shop], list = [];
  LIST.forEach(([name, boss, el, weapon, cloth, id, line], i) => { const p = at[id], s = levelSpot(world, p.x, p.z, 520, taken); if (!s) return console.error('No level ground for ' + name); const c = { i, camp: true, id: `camp${i}`, name, boss, el, weapon, cloth, line, x: s.x, z: s.z, lo: s.lo, hi: s.hi, y: s.hi + 0.4, done: 0, when: 0 }; taken.push(c); list.push(c); build(world, c); });
  // fire and smoke: the smoke shows from far away that somebody is home
  const time = world.uniforms.time, flame = new THREE.ConeGeometry(0.62, 1.9, 9, 5, true).translate(0, 0.95, 0), fireMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: 'uniform float t;varying float h;void main(){h=position.y/1.9;vec3 p=position;p.x+=sin(t*9.+p.y*5.)*.13*h;p.z+=cos(t*7.+p.y*4.)*.13*h;p.y*=1.+.12*sin(t*13.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(mix(vec3(1.,.86,.3),vec3(1.,.27,.1),smoothstep(.1,.75,h)),1.-smoothstep(.55,1.,h));}' });
  const smokeGeo = new THREE.CylinderGeometry(9, 1.4, 150, 12, 24, true).translate(0, 75, 0), smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, n: world.uniforms.night || { value: 0 } }, vertexShader: 'uniform float t;varying float h;varying float s;void main(){h=position.y/150.;vec3 p=position;p.x+=h*(14.+9.*sin(t*.5+h*5.));p.z+=h*6.*sin(t*.4+h*4.);s=sin(atan(position.x,position.z)*4.+h*26.-t*2.2)*.5+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float n;varying float h;varying float s;void main(){gl_FragColor=vec4(mix(mix(vec3(1.,.36,.22),vec3(.34,.27,.36),smoothstep(0.,.35,h)),vec3(.16,.15,.26),n*.5),(.62*s+.12)*smoothstep(0.,.03,h)*(1.-smoothstep(.35,1.,h)));}' });
  for (const c of list) { c.fire = new THREE.Mesh(flame, fireMat); c.fire.position.set(c.x, c.y + 0.2, c.z + 9.6); c.smoke = new THREE.Mesh(smokeGeo, smokeMat); c.smoke.position.copy(c.fire.position); c.smoke.renderOrder = 3; world.group.add(c.fire, c.smoke); }

  const read = L => Array.isArray(L) && L.forEach((v, i) => { const c = list.find(c => c.i === i); if (!c || !Array.isArray(v)) return; const n = Math.max(0, Math.round(+v[0]) || 0), w = Math.min(Date.now(), +v[1] || 0); if (n > c.done || n === c.done && w > c.when) { c.done = n; c.when = w; } }); read(kept);
  let net = null, own = null;      // on a server the camps are cleared for everybody; what the player did themselves is kept apart in `own`
  const home = c => !c.done || Date.now() - c.when > BACK, look = c => { c.fire.visible = c.smoke.visible = home(c); };

  // ---------- the bandits themselves: the usual rival as captain, and two copies of him
  const crew = []; let making = null, shown = null, clock = 0;
  const crewIn = () => making ||= (async () => { for (let i = 0; i < 2; i++) { const n = await loadNinja(null, { ...RIVAL, from: G.rival, moves: G.hero }); n.show(false); n.travel = false; new Arms(n, G.stage.scene); teach(n); G.stage.scene.add(n.object); crew.push(n); await G.breathe(); } })().catch(e => { console.error(e); making = null; crew.length = 0; });
  const paint = (c, i) => { const f = FORMS[c.el * 20 + 4]; return { cloth: [i ? new THREE.Color(c.cloth).lerp(new THREE.Color('#2b2530'), 0.25 * i).getStyle() : c.cloth, '#2b2530', i % 2 ? '#8a6a48' : '#d9c49a'], hair: [['#1c1720', '#4a3a44'], ['#6b3f22', '#b9743a'], ['#8d8a94', '#e8e4ea']][i % 3], glow: f.glow[0] }; };
  const wear = c => { [G.rival, ...crew].forEach((n, i) => { n.repaint(paint(c, i)); n.evolve(i ? null : rivalLook(c.boss, c.el * 20 + 5)); if (n.form) n.powerDown(); n.rest = 'Idle'; n.play('Idle'); n.speed = 1; n.travel = false; const w = i ? GRUNTS[(c.i * 2 + i) % GRUNTS.length] : c.weapon; n.arms.equip(w, { quiet: true }); }); };
  const SPOTS = [[0, 2.4, 0], [-2.5, 3.6, 0.5], [2.7, 3.2, -0.5]], ready = () => crew.length === 2;
  const hide = () => { if (!shown) return; shown = null; G.rival?.show(false); for (const n of crew) n.show(false); };
  const api = {
    list, home, ready, crewIn, hide, read(L) { if (!own) return read(L); if (Array.isArray(L)) L.forEach((v, i) => { if (own[i] && Array.isArray(v) && +v[0] > own[i][0]) own[i] = [Math.round(+v[0]), Math.min(Date.now(), +v[1] || 0)]; }); }, get shown() { return shown; }, get crew() { return crew; },
    // l: [camp, times cleared, when by this phone's clock]
    server(n) { if (!n && !net) return; if (!net) own = api.keep().camps; net = n; for (const c of list) { [c.done, c.when] = n ? [0, 0] : own[c.i]; } if (n) for (const q of n.l) api.told(q); else own = null; api.step(); }, told([i, done, when]) { const c = net && list.find(c => c.i === i); if (c && done > c.done) { c.done = done; c.when = when; look(c); } }, first: c => !(own ? own[c.i][0] : c.done),
    keep: () => own ? { camps: own } : ({ camps: LIST.map((_, i) => { const c = list.find(c => c.i === i); return c ? [c.done, c.when] : [0, 0]; }) }),
    sub(c) { const s = strength(Math.min(TOP, c.done)); return home(c) ? `${s.total} bandits, ${['Easy', 'Normal', 'Hard'][s.difficulty]}` : `Cleared, back in ${Math.max(1, Math.ceil((BACK - Date.now() + c.when) / 60000))} min`; },
    step() { for (const c of list) look(c); },
    show(c, pos, base, dt) {
      if (!ready()) return void crewIn(); if (shown !== c) { hide(); shown = c; wear(c); } clock += dt;
      [G.rival, ...crew].forEach((n, i) => { const [x, z, w] = SPOTS[i], o = n.object, near = Math.hypot(pos.x - c.x, pos.z - c.z) < 45, t = near ? Math.atan2(pos.x - c.x - x, pos.z - c.z - z) : w + Math.PI; n.show(true); o.rotation.set(0, t, 0); o.position.set(0, 0, 0); n.travel = false; n.update(dt); o.position.set(c.x + x, c.y, c.z + z).sub(base); if (n.arms.chain) n.arms.chain.root.position.copy(o.position); });
    },
    // the fight: everything duel.offer needs except where the ninjas go
    foe(c) {
      const n = Math.min(TOP, c.done), s = strength(n), level = c.el * 20 + s.rank, spare = Array.from({ length: s.total - 3 }, (_, i) => ({ name: NAMES[(c.i + i + 2) % NAMES.length], hp: s.hp }));
      return { title: c.name, text: `\u201c${c.line}\u201d ${api.sub(c)}.`, name: c.boss, camp: c, once: true, palette: paint(c, 0), level, difficulty: s.difficulty, worth: [s.points, s.points, s.points], purse: [s.coins, s.coins, s.coins], weapon: c.weapon, loot: { crystal: s.crystal, iron: 2 },
        gang: { pair: s.pair, reserve: spare, list: [{ n: G.rival, name: c.boss, hp: s.boss, level, boss: true }, ...crew.map((q, i) => ({ n: q, name: NAMES[(c.i + i) % NAMES.length], hp: s.hp, level }))] } };
    },
    cleared(c) { c.done++; c.when = Date.now(); if (net) { own[c.i] = [own[c.i][0] + 1, c.when]; net.send(c.i); } look(c); G.save(); },
    wear,
  };
  api.step(); return api;
}
