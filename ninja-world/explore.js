// The open world: flying and running, the camera, discoveries, the map screen, and walking up to rivals.
import { holds } from './saves.js';
import { emoteEnd, LYING } from './emotes.js';
import { erupt, seal } from './race-arts.js';
import { rivalLook } from './lineage.js';
import { Shake } from './shake.js';
import * as THREE from 'three';
import { PUFF, smoke as vapour } from './cutout.js';
import { gfx } from './gfx.js';
import { loadWorld, BIOMES } from './world.js';
import { buildPlaces } from './places.js';
import { buildHall } from './hall.js';
import { WORTH } from './train.js';
import { dummy } from './hits.js';
import { FORMS } from './ninja-fighter.js';
import { buildRivals } from './rivals.js';
import { buildShop } from './shop.js';
import { makeMarket } from './market.js';
import { makeGuide, SIGN } from './gps.js';
import { PURSE } from './armory.js';
import { makeCamps } from './camps.js';
import { makeEvents, ICON } from './events.js';
import { makeSky, DUSK } from './weather.js';
import { makeBeastForm } from './beast-form.js';
import { makeStride } from './stride.js';
import { makeTitans, TITAN_SIGN } from './titans.js';
import { Craters, lookOf } from './wreck.js';
import { Chips } from './chips.js';
import { Cleave } from './cleave.js';
import { makeScars } from './scars.js';
import { makeCrowd } from './fighters.js';
import { makeGrounds } from './grounds.js';
import { makeOmen } from './omen.js';
import { makeLight } from './light.js';
import { makeVapor } from './vapor.js';
import { makeSwell } from './swell.js';
import { makeDrift } from './swarm.js';
import { Shatter } from './fracture.js';
const $ = id => document.getElementById(id), FISTS = { id: 'fists' }, KEY = 'ninja-world-v1', clamp = THREE.MathUtils.clamp, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export async function makeExplore(G, saved) {
  const A = G.armory, { hero, sound, fx, stage, view, camera: near, renderer, touch, calm } = G, canvas = renderer.domElement, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.8, 30000);
  const world = await loadWorld(), sky = makeSky({ world, scene, sound, calm }); scene.add(world.group); scene.fog = world.fog; await G.breathe(); const places = buildPlaces(world, scene); await G.breathe(); const rings = buildRivals(world), hall = buildHall(world), shop = buildShop(world, hall), market = makeMarket(G), camps = makeCamps(G, world, rings, hall, shop, G.campsKept), S = world.size, P = world.info.places;
  let stride = null, emoting = '', front = 0, brow = 1.9, active = false, play = null, stood = null; const duel = () => G.duel?.on, busyScreen = () => market.on || !!play || !!document.querySelector('dialog[open]') || $('atlas').classList.contains('on'), usable = () => active && !duel() && !busyScreen();

  // ---------- what the player has found is kept on this device
  let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} if (saved?.found) store = saved;
  const found = new Set(store.found || []), got = new Set(store.scrolls || []), hideGot = () => places.scrolls.forEach((s, i) => { if (got.has(i)) { s.got = true; s.o.visible = false; } }), out = r => !r.night || sky.dark, paintBeams = () => { for (const r of rings) r.beam.visible = !G.beaten.has(r.i) && out(r); }; hideGot(); paintBeams();
  const pos = new THREE.Vector3(-1890, 175, 1390), vel = new THREE.Vector3(); let yaw = 1.86, pitch = -0.02, flying = true, facing = yaw, lean = 0, roll = 0, hop = 0;
  const goBack = s => { if (!Array.isArray(s.pos) || s.pos.length !== 3 || !s.pos.every(Number.isFinite)) return false; pos.fromArray(s.pos); yaw = facing = +s.yaw || 0; flying = s.flying !== false; return true; };
  let gps = null, scars = null, grounds = null; const keyOf = p => p.event ? '' : p.camp ? p.id : p.level ? `rival${p.i}` : p.hall && p !== hall.all[0] && p !== hall ? `hall${hall.all.indexOf(p)}` : p.id;
  const state = () => ({ found: [...found], scrolls: [...got], pos: pos.toArray().map(v => +v.toFixed(1)), yaw: +yaw.toFixed(3), flying, ...(scars ? { scars: scars.keep() } : {}), ...(gps?.goal && !gps.goal.event ? { gps: keyOf(gps.goal) } : {}) }), save = () => { if (stood || !holds()) return; try { localStorage.setItem(KEY, JSON.stringify(state())); } catch {} };

  // ---------- controls: left thumb moves, right thumb looks
  const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, drag = new Map(), hold = { up: false, down: false, boost: false }, joy = { x: 0, y: 0, lx: 0, ly: 0, up: false, down: false, boost: false }, keys = {}; let sinceLook = 9, pinch = 0, zoom = 1, tapUp = false;
  const pad = $('wpad'), knob = pad.firstElementChild, px = view.x, py = view.y;
  // the stick comes to the thumb on its own side of the screen; a player who moved it away from the lower corner also finds it right where it rests
  const onStick = (x, y) => { const s = G.layout.stick; if (s && Math.hypot(x - s.x, y - s.y) < 78 * s.size) return true; return y > view.h * 0.35 && (s && s.x > view.w / 2 ? x > view.w * 0.55 : x < view.w * 0.45); };
  canvas.addEventListener('pointerdown', e => { if (!usable()) return; try { canvas.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === 'touch' && stick.id === null && onStick(px(e), py(e))) { Object.assign(stick, { id: e.pointerId, ox: px(e), oy: py(e) }); const r = pad.offsetWidth / 2; pad.style.cssText = `left:${px(e) - r - view.left}px;top:${py(e) - r}px;right:auto;bottom:auto;translate:none`; } else drag.set(e.pointerId, [px(e), py(e)]); });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === stick.id) { const reach = 56 * (G.layout.stick?.size || 1); let x = (px(e) - stick.ox) / reach, y = (py(e) - stick.oy) / reach; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 42}px,${y * 42}px)`; return; }
    const l = drag.get(e.pointerId); if (!l || !usable()) return; const dx = px(e) - l[0], dy = py(e) - l[1]; l[0] = px(e); l[1] = py(e);
    if (drag.size > 1) { const [a, b] = [...drag.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = clamp(zoom * pinch / d, 0.5, 2.6); pinch = d; return; }
    const k = e.pointerType === 'touch' ? 0.0062 : 0.0042; yaw -= dx * k; pitch = clamp(pitch - dy * k * 0.8, -1.25, 0.95); sinceLook = 0;
  });
  const dropStick = () => { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.style.cssText = ''; }, release = e => { if (e.pointerId === stick.id) dropStick(); drag.delete(e.pointerId); pinch = 0; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, release);
  canvas.addEventListener('wheel', e => { if (!usable()) return; e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.5, 2.6); }, { passive: false });
  for (const n of ['up', 'down', 'boost']) { const b = $(n), on = v => e => { e.preventDefault(); if (v && n === 'up' && !hold.up) tapUp = true; hold[n] = v; b.classList.toggle('on', v); }; b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch {} on(true)(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, on(false)); }
  const letGo = () => { stride?.stop(); dropStick(); drag.clear(); pinch = 0; tapUp = false; Object.assign(joy, { x: 0, y: 0, lx: 0, ly: 0, up: false, down: false, boost: false }); for (const k in keys) keys[k] = false; for (const k in hold) { hold[k] = false; $(k).classList.remove('on'); } };
  for (const n of ['strike', 'cast', 'form']) { const b = $(n); b.addEventListener('pointerdown', e => { e.preventDefault(); ACT[n](); }); b.addEventListener('click', e => { if (e.detail === 0) ACT[n](); }); }
  addEventListener('keydown', e => { if (!active || duel() || e.repeat || e.metaKey || e.ctrlKey && e.code !== 'ControlLeft' || document.querySelector('dialog[open]')) return; if (e.code === 'KeyM') { $('atlas').classList.contains('on') ? shutMap() : atlas(); return; } if (e.code === 'Escape') shutMap(); if (busyScreen()) return; if (e.code === 'Space') { e.preventDefault(); tapUp = true; } const a = { KeyJ: 'strike', KeyU: 'cast', KeyP: 'form', KeyQ: 'swap', KeyB: 'beast', KeyL: 'lock' }[e.code]; if (a) ACT[a](); if (e.code === 'KeyF') stride.press(); keys[e.code] = true; }); addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyF') stride.release(); }); addEventListener('blur', letGo);
  pad.classList.toggle('off', !touch);

  // ---------- speed lines, rings and dust
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, fog: false }), 70), LP = Array.from({ length: 70 }, () => new THREE.Vector3((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 120)); lines.frustumCulled = false; lines.renderOrder = 8; scene.add(lines);
  const aura = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 20, 6, true).rotateX(-Math.PI / 2).translate(0, 0, -2.9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: world.uniforms.time, k: { value: 0 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,k;uniform vec3 c;varying vec3 p;void main(){float a=atan(p.y,p.x),z=(1.6-p.z)/9.;float f=.5+.5*sin(a*5.+sin(p.z*1.4+t*18.)*1.4);float v=smoothstep(.35,.75,f)*smoothstep(0.,.12,z)*pow(1.-z,1.4);gl_FragColor=vec4(c*v*k*.8,1.);}' })); aura.renderOrder = 6; aura.visible = false; scene.add(aura);
  const hoops = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, fog: false })); m.visible = false; m.userData.t = 9; scene.add(m); return m; }); let rn = 0; const hoop = (dir, s) => { const m = hoops[rn++ % 3]; m.position.copy(pos).y += 1; m.quaternion.setFromUnitVectors(Z, dir); m.userData.t = 0; m.userData.s = s; };
  const NP = 90, dust = new THREE.InstancedMesh(PUFF, vapour({ opacity: 0.8 }), NP), DP = Array.from({ length: NP }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, s: 1 })); dust.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3).fill(1), 3); dust.frustumCulled = false; scene.add(dust); let dn = 0; const DC = new THREE.Color(), DM = new THREE.Matrix4(), DUST = ['#ffffff', '#d8c9a0', '#c8b98c', '#e0905c', '#f2d79a', '#ffffff', '#8a6a70', '#c8d8b8', '#f0c8d4', '#a79cd8', '#b8c8a0'];
  const pieces = new Chips(scene, 640, { floor: (x, z, y) => Math.max(0, world.floorAt(x, z, y + 2)) }), blades = new Cleave(scene, { n: 5, copies: true }), craters = new Craters(scene, 5), crack = new Shatter(scene, 8), drift = makeDrift(world, scene, touch), BARK = { log: ['#6b4630', '#8a6244'], stump: ['#6b4630', '#c79a66'], round: ['#6b4630', '#5fae45'], pine: ['#5a3d30', '#3b8450'], firn: ['#5a3d30', '#e6eef6'], palm: ['#8c6a48', '#4fae4a'], bamboo: ['#7fae4a', '#b7d86a'], rock: ['#8f8a86', '#a59c8a'], cactus: ['#4f9a5a', '#79c072'], dead: ['#3a2a34'], shard: ['#7c5fe6', '#e9dcff'] }; let boomT = 0;
  // trees and rocks give way to somebody flying or hitting hard; they grow back after a while
  const SPLIT = { rock: ['rock', [3.2, 2.3, 2.7]], shard: ['column', [1.7, 4.2, 1.6], '#e9dcff'], cactus: ['splinter', [1.1, 5, 1.1], '#cfe8a0'], stump: ['splinter', [1.1, 0.9, 1.1], '#d9b27c'] }, TREE = ['splinter', [0.8, 5, 0.8], '#d9b27c'];
  const SLICE = { rock: [1.5, 1.7, null, 0.998], round: [8, 0.5, '#d9b27c', 0], pine: [8, 0.42, '#d9b27c', 0], firn: [8, 0.42, '#d9b27c', 0], palm: [9, 0.4, '#e0c89a', 0], dead: [6, 0.36, '#8a6a5a', 0], cactus: [5, 0.6, '#cfe8a0', 0], bamboo: [9, 0.9, '#e6efb4', 0] };      // what a blade goes clean through: height, width, colour inside
  const smash = (x, y, z, r, dir, keen = false) => { const L = world.smash(x, y, z, r); let big = 0; for (const [n, a, b, c, s, col, m] of L) { const sharp = keen && dir && gfx.level && SLICE[n]; if (sharp) { const [tall, wide, cap, tint] = SLICE[n]; blades.go(n, world.land.fine[n], world.land.plantMat, DM.fromArray(m), { dir, high: n === 'rock' ? 0.62 * s : 1.15, tall, wide, color: col, cap, tint }); sound.play('slash'); } else if (gfx.level && n !== 'log' && big++ < gfx.pick(0, 1, 2, 4)) { const [shape, size, core] = SPLIT[n] || TREE, f = Math.max(0, world.floorAt(a, c)), t = n === 'rock' ? [col] : BARK[n]; crack.go(V1.set(a, f, c), { shape, scale: size.map(v => v * s), tones: [t[0], n === 'rock' ? col : t[0], core], dir: dir || null, speed: 5.5, up: 4 + s, life: 2.6, from: dir ? dir.clone().multiplyScalar(-1.2 * s).setY(1) : null, floor: f, hot: n === 'shard' ? '#8a5cff' : null }); } const tones = n === 'rock' ? [col, '#d8cfc4'] : [...BARK[n]].map((t, i) => i && col !== '#fff' ? col : t); pieces.burst(V1.set(a, b, c), tones.slice(0, sharp ? 1 : 9), { kind: n === 'rock' || n === 'shard' ? 'stone' : 'wood', n: sharp ? 5 : n === 'rock' ? 9 : 12, size: (0.22 + 0.16 * s) * (sharp ? 0.3 : 1), speed: 7, up: 7 + 2 * s, dir, life: 1.7 }); if (n !== 'rock' && !sharp) pieces.burst(V1.set(a, b + 5 * s, c), tones.slice(-1), { kind: 'leaf', n: 8, size: 0.5 * s, speed: 6, up: 4, dir, life: 1.4 }); for (let i = 0; i < 3; i++) puff(a, b + 1, c, 1.2, 8, DUST[world.biomeAt(a, c)]); } { const rocks = L.filter(l => l[0] === 'rock').length, shards = L.filter(l => l[0] === 'shard' && Math.random() < 0.2).length; if (dir !== false && (rocks || shards)) A.gather({ iron: rocks, crystal: shards }); } if (L.length && clock - boomT > 0.09) { boomT = clock; sound.play('crash'); shake = calm ? 0 : Math.max(shake, 0.5); } return L; };
  const puff = (x, y, z, s, v, c) => { const i = dn++ % NP, d = DP[i]; d.p.set(x, y, z); d.v.set((Math.random() - 0.5) * v, Math.random() * v * 0.6, (Math.random() - 0.5) * v); d.t = 0; d.s = s; dust.setColorAt(i, DC.set(c)); dust.instanceColor.needsUpdate = true; };

  // ---------- the ninja. The body stays near the stage's origin at `seat`, and `base` says where that origin lies in the world, so cloth and effects never lose precision.
  const shaker = new Shake(), Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), seat = new THREE.Vector3(), base = new THREE.Vector3(), fwd = new THREE.Vector3(), side = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3(), eye = new THREE.Vector3(), slip = new THREE.Vector3(), slide = new THREE.Vector3(); let flips = 0, dist = 9, speed = 0, boosting = false, wake = 0, far = 0, shake = 0, tip = 0, clock = 0, acting = false, casting = 0, leaping = false, aside = 0;
  const resting = () => !!emoting && hero.current === emoting && emoteEnd(emoting) === Infinity, busy = () => hero.transforming || acting && !hero.moves[hero.current].loop && !resting(), act = n => { if (busy() || resting()) return; acting = leaping = false; hero.rest = n; if (hero.current !== n) hero.play(n); };
  // the last blow of a special flies on, or tears the ground open, in the direction the player looks (scars.js). A level 1 form leaves a hole of 16 m, the last ones over 50
  const might = (n, level) => { const f = n.form, p = f ? f.race ? 0.35 + 0.65 * Math.min(1, f.rank / 30) : Math.min(1, f.level / 300) : level / 1200; return 15 + 38 * p ** 0.65; }, tints = n => [...(n.form?.glow || G.glow || ['#ffb050', '#ffffff'])];
  const quietHere = () => titans.on || hall.near(pos, 40) || hall.inside(pos, 6) || shop.inside(pos, 6) || !!events.target(pos, 14);
  const unleash = kind => { if (quietHere()) return; const low = !flying || pos.y - Math.max(0, world.floorAt(pos.x, pos.z, pos.y)) < 7 && pitch > -0.3, d = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch) - (pitch > 0.15 ? 0 : 0.2), Math.cos(yaw) * Math.cos(pitch)); scars.fire({ from: pos.clone().setY(pos.y + 1.2), dir: d, size: might(hero, G.level), colors: kind === 'blade' && !hero.form ? [A.weapon.color || '#bfe6ff', '#ffffff'] : tints(hero), kind, flat: low }); };
  const aimAhead = () => { if (!mark(12) && !quietHere()) facing = yaw; };
  const ACT = {
    strike() { if (!usable() || hero.transforming || casting > 0) return; if (!titans.on && !mark(4 + A.weapon.reach) && crowd.struck()) return; if (leaping) leaping = false; titans.rush(); square(4); acting = true; hero.speed = 1; ready(1.7); hero.attack(); A.whoosh(); },
    cast() { if (usable() && A.solo.jump()) { leaping = false; acting = true; hero.speed = 1; casting = 0.3; return; } if (!usable() || busy() && !(titans.on && casting <= 0 && !hero.transforming) || !titans.pay()) return; leaping = false; aimAhead(); square(12); acting = true; hero.speed = 1; if (A.armed && !hero.form) { ready(3); hero.play('Art'); banner(A.weapon.art, ''); } else hero.special(); casting = hero.length; sound.play('gather', { level: hero.form?.level || 0 }); },
    form() { if (!usable() || hero.transforming || casting > 0) return; acting = leaping = false; hero.speed = 1; const next = G.kin.after(hero.form); if (next) hero.transform(next); else if (hero.form) hero.powerDown(); else hero.transform(G.level); },
    swap() { if (!usable() || busy() || casting > 0 || A.weapons.length < 2) return; A.nextWeapon(); A.drawn(); acting = A.armed; leaping = false; hero.speed = 1; if (A.armed) hero.play('Flourish'); },
  };
  // weapon moves aim at the closest dummy, or at the air in front
  const ready = d => { seat.y = 0; const t = mark(d > 2 ? 12 : 4 + A.weapon.reach); if (t) A.solo.aim(slip.set(t.x, 0, t.z).sub(pos).add(seat), true); else A.solo.aim(slip.set(Math.sin(facing), 0, Math.cos(facing)).multiplyScalar(d).add(seat)); };
  // ---------- training on a dummy: turn to the closest one, step in, and every hit that lands gives a point
  const mark = reach => hall.near(pos, reach) || events.target(pos, reach), square = reach => { const t = mark(reach); if (!t) return; const d = Math.hypot(t.x - pos.x, t.z - pos.z); facing = Math.atan2(t.x - pos.x, t.z - pos.z); vel.set(0, 0, 0); if (reach < 5 && d > (t.event ? 2.9 : 1.35) + A.weapon.reach * 0.6) { const k = ((t.event ? 2.8 : 1.3) + A.weapon.reach * 0.6) / d; pos.x = t.x + (pos.x - t.x) * k; pos.z = t.z + (pos.z - t.z) * k; } };
  const drill = (reach, points, force) => { const t = mark(reach + 1); if (!t || !G.power || !t.event && !hall.near(pos, reach)) return; if (t.event) events.knock(t, points); else { hall.knock(t, pos, force); const big = points > 1; sound.strike(points === WORTH.special && !(A.armed && hero.current === 'Art') ? null : dummy(A.armed ? A.weapon : FISTS, big), big ? 'heavy' : 'hit'); } for (let i = 0; i < 4 * Math.min(3, points); i++) puff(t.x, t.y + 1.3, t.z, 0.12, 5, '#ecd08a'); const K = G.skills, w = `w:${A.weapon.id}`, art = points === WORTH.special && !hero.moves[hero.current].special, rose = [...(art ? [] : [[points === WORTH.special ? 'special' : points > 1 ? 'heavy' : 'attack', points === WORTH.special ? 2 : 0.5]]), ...(A.armed && points !== WORTH.special || art ? [[w, art ? 2 : 0.5]] : [])]  .filter(([k, n]) => K.use(k, n / 3)); if (rose.length) { sound.play('appear'); G.motion.burst(); hoop(UP, 5); for (const [k] of rose) banner(K.name(k), K.change(k)); }
    const up = t.event ? 0 : G.training.add(points / G.training.level); if (up) { sound.play('win'); G.motion.burst(); hoop(UP, 6); banner(`Level ${up}!`, G.training.form.name); } for (const n of G.kin.news()) { banner(...n); sound.play('appear'); G.motion.burst(); } };
  const hook = () => { hero.onHit = h => { if (hero.moves[h.move].special) { const el = G.castSpecial(hero, last => { shake = calm ? 0 : last ? 1 : 0.5; if (last) { drill(12, WORTH.special, 9); unleash('beam'); if (!titans.on) crowd.blast(30); } }); banner(G.signature(el), ''); } else if (h.move === 'Art') { A.solo.hit(h); if (hero.beat === hero.beats) { shake = calm ? 0 : 1; drill(12, WORTH.special, 9); unleash('blade'); if (!titans.on) crowd.blast(22); } } else { G.flash(h); const big = /Kick|house|Launcher|Uppercut/.test(h.move); drill(2.4 + A.weapon.reach, big ? WORTH.heavy : WORTH.hit, big ? 7 : 4); V1.set(Math.sin(facing), 0, Math.cos(facing)); smash(pos.x + V1.x * 1.8, pos.y + 1, pos.z + V1.z * 1.8, 1.6 + A.weapon.reach, V1.clone(), A.armed && (A.weapon.edge || A.weapon.energy)); } }; hero.onStage = (s, f) => { G.stageSound(s, f); if (s === 'burst') { shake = calm ? 0 : 1; G.motion.burst(); banner(f.name, f.race ? '' : `Level ${f.rank}`); hoop(UP, 6); if (f.race) { shake = calm ? 0 : 1.7; if (!flying) erupt(G.fx, hero.object.position.clone(), f); else seal(G.fx, f.race, hero.object.position.clone().add(V1.set(0, 2.8, 0)), 2.2, f.glow, 1); } } }; };
  const move = dt => {
    let ix = stick.x + joy.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), iy = -stick.y - joy.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; } if (il < 0.12) ix = iy = 0;
    let up = hold.up || joy.up || keys.Space, down = hold.down || joy.down || keys.KeyC || keys.ControlLeft, fast = hold.boost || joy.boost || keys.ShiftLeft || keys.ShiftRight; if (fast && !ix && !iy) iy = 1; if (casting > 0) { casting -= dt; ix = iy = 0; up = down = fast = tapUp = false; }     // a signature attack is thrown standing still
    if (joy.lx || joy.ly) { yaw -= joy.lx * Math.abs(joy.lx) * dt * 2.8; pitch = clamp(pitch - joy.ly * Math.abs(joy.ly) * dt * 1.8, -1.25, 0.95); sinceLook = 0; }
    sinceLook += dt; if (sinceLook > 0.9 && ix) yaw -= ix * Math.abs(ix) * dt * (flying ? 0.95 : 1.25);
    const tilt = Math.abs(pitch + 0.10) < 0.12 ? 0 : pitch + 0.10 - 0.12 * Math.sign(pitch + 0.10); fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); side.set(-Math.cos(yaw), 0, Math.sin(yaw));
    const ridden = titans.ride(dt, { ix, iy, up, down, fast, jump: tapUp }); if (ridden) { boosting = false; leaping = false; tapUp = false; lean = roll = 0; speed = vel.length(); far = 99; act(ridden); return; }
    const run = stride.ride(dt, { ix, iy, up, down, fast, tilt, fwd, side }); if (run) { boosting = false; if (!run.flip) leaping = false; tapUp = false; flying = !!run.high; speed = vel.length(); far = run.far; lean = damp(lean, run.lean, 14, dt); roll = damp(roll, run.roll, 7, dt); if (!run.flip && !(flips > clock)) act(run.clip); return; }
    const stand = (wild, y = pos.y) => wild ? world.floorAt(pos.x, pos.z, y) : world.footing(pos.x, pos.z, y), floor = Math.max(0, stand(false)), ground = pos.y - floor;
    if (flying) {
      const top = fast ? 270 : 78; want.set(0, 0, 0).addScaledVector(fwd, iy * Math.cos(tilt)).addScaledVector(side, ix); want.y = iy * Math.sin(tilt); want.multiplyScalar(top); if (up) want.y += fast ? 130 : 48; if (down) want.y -= fast ? 170 : 58;
      vel.lerp(want, 1 - Math.exp(-dt * (casting > 0 ? 8 : fast ? 2.4 : 3.2)));
      if (fast && !boosting) { dir.copy(want).normalize(); hoop(dir, 7); sound.play('dash'); shake = calm ? 0 : 0.6; if (ground < 12) for (let i = 0; i < 12; i++) puff(pos.x, floor + 0.3, pos.z, 1.6, 16, DUST[world.biomeAt(pos.x, pos.z)]); } boosting = fast;
      if (ground < 0.35 && vel.y <= 0.5 && (down || (!fast && Math.hypot(vel.x, vel.z) < 14)) && floor > 0.4 && !up) { const hard = -vel.y; if (hard > 45) { craters.add(V1.set(pos.x, floor, pos.z), 1.6 + Math.min(2.4, hard / 60), DUST[world.biomeAt(pos.x, pos.z)], 40); pieces.burst(V1, ['#8a7a6a', DUST[world.biomeAt(pos.x, pos.z)]], { n: 22, size: 0.3, speed: 11, up: 10 }); sound.play('crash'); smash(pos.x, floor + 1, pos.z, 7); if (hard > 105 && !quietHere() && floor - world.heightAt(pos.x, pos.z) < 1) scars.impact(V1.clone(), 13 + Math.min(16, (hard - 105) * 0.1) + might(hero, G.level) * 0.2, tints(hero), { deep: 0.36 }); } flying = false; vel.y = 0; shake = calm ? 0 : hard > 45 ? 1.3 : 0.7; sound.play('thud'); for (let i = 0; i < 10; i++) puff(pos.x, floor + 0.2, pos.z, 0.8, 9, DUST[world.biomeAt(pos.x, pos.z)]); }
      tapUp = false;
    } else {
      boosting = fast; const top = fast ? 46 : 15; want.set(0, 0, 0).addScaledVector(fwd, iy).addScaledVector(side, ix).multiplyScalar(top); const k = ground < 0.2 ? 9 : 2.5; vel.x = damp(vel.x, want.x, k, dt); vel.z = damp(vel.z, want.z, k, dt); vel.y -= 42 * dt;
      if (tapUp) { if (ground < 0.6) { vel.y = 21; hop = 0; sound.play('dodge'); if (!busy()) { leaping = true; acting = false; hero.rest = 'Idle'; hero.speed = 1; hero.play('Backflip'); } hoop(UP, 2); } else { flying = true; vel.y = 16; hoop(UP, 4); } } else if (up && hop > 0.34 && ground > 1) { flying = true; hoop(UP, 4); } hop += dt; tapUp = false;
      if (floor <= 0.05 && ground < 0.3) { flying = true; vel.y = 14; }   // no swimming yet: hop up and fly over water
    }
    const sp = vel.length(), n = Math.max(1, Math.ceil(sp * dt / 6)); for (let i = 0; i < n; i++) {
      const y0 = pos.y, wild = sp > 95; pos.addScaledVector(vel, dt / n); if (pos.y < y0) { const f = stand(wild, y0); if (pos.y < f) { pos.y = f; vel.y = Math.max(0, vel.y); } } if (wild ? world.pushOut(pos, 0.6) : world.shove(pos, 0.6)) vel.multiplyScalar(0.985);   // landing comes first: a fast fall must not end inside the rock. Boulders give way to a fast flier
      const f = stand(wild), low = flying ? Math.max(f + 0.05, 0.9) : f; if (pos.y < low) { pos.y = low; if (vel.y < 0) vel.y = 0; } else if (!flying && vel.y <= 0 && pos.y - f < 0.9) pos.y = f;
    }
    pos.y = Math.min(pos.y, 2600); const lim = 7600; for (const a of ['x', 'z']) if (Math.abs(pos[a]) > lim) { pos[a] = lim * Math.sign(pos[a]); vel[a] = 0; }
    speed = vel.length(); const flat = Math.hypot(vel.x, vel.z), air = pos.y - Math.max(0, stand(false));
    if (speed > 95 && air < 24 && !casting) smash(pos.x, pos.y + 1, pos.z, 3.2, V1.copy(vel).normalize().clone());
    // turn the body toward where it is going
    if (flat > 1.2) { const t = Math.atan2(vel.x, vel.z), d = Math.atan2(Math.sin(t - facing), Math.cos(t - facing)); facing += d * (1 - Math.exp(-dt * 9)); roll = damp(roll, flying ? clamp(-d * 2.2, -0.7, 0.7) : 0, 6, dt); } else roll = damp(roll, 0, 6, dt);
    const upright = busy(); lean = damp(lean, !upright && flying && speed > 6 ? -Math.asin(clamp(vel.y / speed, -1, 1)) * 0.85 + (boosting ? 0.35 : 0) : 0, 7, dt); if (flying || !leaping || (hop > 0.25 && air < 0.3)) act(flying ? (speed > 9 ? 'Fly' : 'Idle') : flat > 1.6 ? 'Run' : 'Idle');
    // a taunt or a dance (social.js) ends by itself, or when the player walks on
    if (emoting && (hero.current !== emoting || up || down || Math.hypot(ix, iy) > 0.2 || hero.time > emoteEnd(emoting))) { if (hero.current === emoting) { acting = false; hero.rest = 'Idle'; hero.play('Idle'); } emoting = ''; }
    if (emoting) facing += Math.atan2(Math.sin(front - facing), Math.cos(front - facing)) * (1 - Math.exp(-dt * 12));
    // spray over water, dust when sprinting
    wake -= dt; if (wake < 0 && speed > 26 && air < 9) { const s = pos.y - air < 0.1; if (s || !flying || air < 5) { wake = 0.035; for (const q of [-1, 1]) puff(pos.x + side.x * q * 1.4, Math.max(0, pos.y - air) + 0.3, pos.z + side.z * q * 1.4, s ? 1.3 : 0.5, s ? 7 : 4, s ? '#ffffff' : DUST[world.biomeAt(pos.x, pos.z)]); } }
    far = air;
  };
  const footing = (x, z, y) => world.footing(x + base.x, z + base.z, y + base.y) - base.y;      // the ground under one foot, see limbs.js
  const body = dt => {
    slip.copy(vel).clampLength(0, 5); seat.addScaledVector(slip, dt); if (Math.hypot(seat.x, seat.z) > 400 || seat.y > 400) seat.set(0, 0, 0); if (seat.y < 0) seat.y = 0;
    const o = hero.object; o.rotation.set(lean, facing, roll, 'YXZ'); o.position.copy(seat); if (titans.stance) o.quaternion.copy(titans.stance); hero.travel = false; hero.speed = hero.current === 'Run' ? clamp(Math.hypot(vel.x, vel.z) / 9, 0.7, 2.3) : 1; hero.limbs.ground = flying || titans.stance ? null : footing; hero.update(dt); fx.update(dt);
    // a flash step moves the body itself: the player goes along, and the camera follows smoothly
    const T = A.arms.tricks; slip.copy(o.position).sub(seat).setY(0); if (slip.lengthSq() > 1e-4) { seat.add(slip); pos.add(slip); slide.sub(slip); if (!flying) { world.shove(pos, 0.6); pos.y = Math.max(pos.y, world.footing(pos.x, pos.z, pos.y)); } } if (T.turned) { facing = o.rotation.y; T.turned = false; } if (T.act && !acting) A.solo.end();
    base.copy(pos).sub(seat); if (flying && speed < 9) base.y += Math.sin(clock * 2.2) * 0.15;
    const k = aura.material.uniforms.k; k.value = damp(k.value, boosting && speed > 30 ? 1 : 0, 7, dt); aura.visible = k.value > 0.02; if (aura.visible) { aura.material.uniforms.c.value.copy(hero.color); aura.position.copy(pos).y += 1; aura.quaternion.setFromUnitVectors(Z, dir.copy(vel).normalize()); }
    world.uniforms.shade.value.set(pos.x, pos.z, 0.9 + far * 0.03, clamp(0.5 - far * 0.008, 0, 0.5));
  };
  const ground = () => { const deep = stride.deep, g = Math.max(deep ? -44 : 0.6, world.heightAt(camera.position.x, camera.position.z) + 0.9); if (camera.position.y < g) camera.position.y = g; if (deep && camera.position.y > -0.5) camera.position.y = -0.5; if (stride.ghost) return; const t = world.towerAt(camera.position.x, camera.position.z, pos.y) + 0.9; if (camera.position.y < t && t - camera.position.y < dist + 3) camera.position.y = t; world.pushOut(camera.position, 0.4); hall.keep(camera.position, pos); shop.keep(camera.position, pos); };
  // a rock or a mound between the camera and the player: the camera comes in front of it at once, and drifts back when the view is free
  let open = 1; const peek = dt => { if (stride.ghost) { open = 1; return; }
    const c = camera.position, d = c.distanceTo(eye), n = Math.ceil(d / 0.8); let free = 1; for (let i = 1; i <= n + 1 && free === 1; i++) { V2.copy(eye).lerp(c, i / n); if (world.near(V2.x, V2.z).some(s => s.giant && world.inside(s, V2.x, V2.y - 0.6, V2.z))) free = Math.max(1.6 / d, (i - 1.6) / n); }
    open = free < open ? free : damp(open, free, 3, dt); if (open < 0.999) c.lerpVectors(eye, V2.copy(c), Math.min(1, open));
  };
  const chase = dt => {
    dist = damp(dist, (stride.on ? 13 + Math.min(speed, 270) * 0.022 : flying ? 9 + Math.min(speed, 270) * 0.024 : 6.8) * zoom * (camera.aspect < 0.8 ? 1.12 : 1) * (emoting ? 0.6 : 1), 4, dt); brow = damp(brow, emoting ? 1.25 : 1.9, 4, dt); const fov = (camera.aspect < 0.8 ? 68 : 58) + (calm ? 0 : clamp((speed - 60) / 210, 0, 1) * 18); if (Math.abs(fov - camera.fov) > 0.02) { camera.fov = damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); }
    /* beside a dummy the camera swings round, so the player does not hide it */ const cp = Math.cos(pitch), sp = Math.sin(pitch); aside = damp(aside, hall.near(pos, 3.2) ? 0.62 : 0, 3, dt); const cy = yaw + aside; dir.set(Math.sin(cy) * cp, sp, Math.cos(cy) * cp); slide.multiplyScalar(Math.exp(-dt * 7)); eye.copy(pos).add(slide); eye.y += brow; camera.position.copy(eye).addScaledVector(dir, -dist).y += dist * 0.09; ground(); peek(dt);
    camera.lookAt(eye.x + dir.x * 40, eye.y + dir.y * 40, eye.z + dir.z * 40); if (!calm) camera.rotateZ(tip = damp(tip, -roll * 0.32, 5, dt)); shake *= Math.exp(-dt * 6); shaker.move(camera, shake, dt, { metres: 0.22, turn: 0.008 });
  };
  const Q1 = new THREE.Quaternion(), S1 = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), effects = dt => {
    const k = calm ? 0 : clamp((speed - 70) / 160, 0, 1); lines.material.opacity = k * 0.5; lines.visible = k > 0.01; if (lines.visible) { dir.copy(vel).normalize(); Q1.setFromUnitVectors(Z, dir); S1.set(1, 1, 4 + k * 22); LP.forEach((p, i) => { p.z -= speed * dt * 0.9; if (p.z < -70) { p.set((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 60, 60 + Math.random() * 40); if (Math.hypot(p.x, p.y) < 9) p.x += 14 * Math.sign(p.x || 1); } lines.setMatrixAt(i, DM.compose(V1.copy(p).applyQuaternion(Q1).add(pos), Q1, S1)); }); lines.instanceMatrix.needsUpdate = true; } pieces.step(dt); blades.step(dt); crack.step(dt); craters.step(dt);
    for (const m of hoops) { const u = (m.userData.t += dt) / 0.55; m.visible = u < 1; if (u < 1) { m.scale.setScalar(m.userData.s * (0.2 + 1.6 * Math.sqrt(u))); m.material.opacity = (1 - u) * 0.85; } }
    Q1.identity(); DP.forEach((d, i) => { d.t += dt; const u = d.t / 0.75; if (u < 1) d.p.addScaledVector(d.v, dt * (1 - u)); dust.setMatrixAt(i, DM.compose(d.p, Q1, S1.setScalar(u < 1 ? d.s * (0.35 + u) * (1 - u * u) : 0))); }); dust.instanceMatrix.needsUpdate = true;
  };

  // ---------- rivals: the closest one stands on the ring; step onto it and the challenge opens
  let closest = null, worn = null, declined = null, turn = Math.PI, dueling = null;
  // both fighters stand on the ring, or wherever they met (r.free), against a rival here or another player
  const mount = r => { beast.end(true); dueling = r; G.duel.fight.wreck.scar = r.dojo ? null : scarBy; G.duel.fight.sky.env = airOf(r); A.solo.end(); slide.set(0, 0, 0); casting = 0; acting = leaping = false; boosting = false; aura.visible = lines.visible = false; if (r.beam) r.beam.visible = false; hero.object.rotation.set(0, 0, 0); base.set(r.x, r.y, r.z); world.uniforms.shade.value.w = 0; };
  // the land as sky.js sees it, measured from the ring the fight began on
  // a blow in a duel that is too big for the ring: p is in ring coordinates. It goes on past whoever it was meant for
  const dents = [], scarBy = (p, { size = 4, kind = 'beam', from = null } = {}) => { if (!dueling) return; const F = G.duel.fight, K = F.sky, w = from || [F.hero, F.rival].sort((x, y) => y.pos.distanceTo(p) - x.pos.distanceTo(p))[0], d = p.clone().sub(w.pos); if (!K.on) d.y = 0; if (d.lengthSq() < 0.01) d.set(Math.sin(w.n.object.rotation.y), 0, Math.cos(w.n.object.rotation.y)); d.normalize(); if (K.on) d.y -= 0.22; const at = p.clone().add(K.at).add(dueling); scars.fire({ from: at.setY(Math.max(at.y, dueling.y + 0.5)), dir: d, size: might(w.n, w.level || G.level) * clamp(size / 4, 0.75, 1.4), colors: [...w.colors], kind, flat: !K.on }); };
  const airOf = r => { const TONE = [['#8f8a86', '#efe6d8', '#74c24c'], ['#8f8a86', '#efe6d8', '#74c24c'], ['#7f8a74', '#dfe6cc', '#4b9a3f'], ['#b5502f', '#f0b080', '#d67444'], ['#c9964f', '#ffe6b0', '#d9b765'], ['#8f9cb8', '#ffffff', '#e6f0fc'], ['#5c414a', '#c09a90', '#3a2a34'], ['#8c9c90', '#dff0d8', '#5cb878'], ['#a8a0a4', '#ffe0ec', '#f59cbf'], ['#5d5496', '#d9c8ff', '#7c5fe6'], ['#7a8468', '#e0ecc8', '#3fa052']], H = (x, z) => world.heightAt(x + r.x, z + r.z);
    // high enough that no wall stands right beside the fight
    let high = 36; for (; high < 190; high += 14) { let walls = 0; for (let i = 0; i < 12; i++) for (const d of [12, 26, 42, 56]) { const x = r.x + Math.sin(i * 0.5236) * d, z = r.z + Math.cos(i * 0.5236) * d, y = r.y + high; if (y - 5 < world.heightAt(x, z) || world.near(x, z).some(s => y > s.y0 - 4 && y < s.y1 + 4 && Math.hypot(s.x - x, s.z - z) < s.r)) walls++; } if (walls < 3) break; }
    return { high, top: 900, room: 1500, reach: 620,
      // for fights all over the map: what one stands on, out of walls, a crater of its own, trees that fly aside
      under: (x, z, y) => Math.max(0, world.footing(x + r.x, z + r.z, y + r.y + 0.6)) - r.y, push(p) { const q = new THREE.Vector3(p.x + r.x, p.y + r.y, p.z + r.z); if (!world.shove(q, 0.6)) return false; p.x = q.x - r.x; p.z = q.z - r.z; return true; }, wet: p => world.heightAt(p.x + r.x, p.z + r.z) < 0.4,
      scar(p, size) { const x = p.x + r.x, z = p.z + r.z; if (Math.abs(world.heightAt(x, z) - p.y - r.y) > 2 || hall.near({ x, y: p.y + r.y, z }, 40) || shop.inside({ x, y: p.y + r.y, z }, 20)) return false; return !!scars.impact(new THREE.Vector3(x, p.y + r.y, z), size, ['#ffd9a0', '#ffffff'], { deep: 0.3 }); }, smash: (p, d) => smash(p.x + r.x, p.y + r.y + 1, p.z + r.z, 3.2, d),
      // somebody was knocked through it: a rock tower comes down for good; a mountain keeps a dent, dug once the fight is over so nobody falls through
      broke(s, d) { if (!s.giant) return false; scars.topple(s.giant, new THREE.Vector3(d.x, 0, d.z).normalize()); return true; }, dent(p) { dents.push(new THREE.Vector3(r.x, r.y, r.z).add(p)); }, fell(p) { scars.impact(new THREE.Vector3(r.x, r.y, r.z).add(p), 18, ['#ffd9a0', '#ffffff'], { deep: 0.34 }); },
      get tones() { return TONE[world.biomeAt(camera.position.x, camera.position.z)] || TONE[1]; }, floor: (x, z) => Math.max(0, H(x, z)) - r.y,
      inside(p) { const x = p.x + r.x, y = p.y + r.y, z = p.z + r.z; if (y < world.heightAt(x, z)) return LAND; for (const s of world.near(x, z)) if (world.inside(s, x, y, z)) return s; return null; },
      normal(p, out) { const x = p.x + r.x, z = p.z + r.z, h = world.heightAt(x, z); if (Math.abs(h - p.y - r.y) > 14) return out; const n = new THREE.Vector3(world.heightAt(x - 3, z) - world.heightAt(x + 3, z), 6, world.heightAt(x, z - 3) - world.heightAt(x, z + 3)).normalize(); return n.dot(out) > 0.15 ? n : out; } }; }, LAND = { kind: 'mountain' };
  // while a duel is in the air its origin travels
  const carry = () => { const K = G.duel.fight.sky; if (dueling) base.set(dueling.x + K.at.x, dueling.y + K.at.y, dueling.z + K.at.z); return K; };
  const dismount = r => { if (r.free) return part(r); dueling = null; G.duel.fight.wreck.scar = null; for (const p of dents.splice(0)) scars.impact(p, 15, ['#ff9a4a', '#ffffff'], { deep: 0.5, quiet: true }); declined = r; const h = hero.object.position; if (Math.hypot(h.x, h.z) < 3) { h.set(0, 0, -4); hero.object.rotation.y = 0; } pos.copy(hero.object.position).add(base); pos.y = r.y; seat.copy(hero.object.position); seat.y = 0; facing = yaw = hero.object.rotation.y; pitch = -0.08; vel.set(0, 0, 0); lean = roll = speed = 0; flying = false; { const K = G.duel.fight.sky; K.env = null; if (K.left) { pos.y = Math.max(base.y, world.floorAt(pos.x, pos.z, base.y + 2) + 1); flying = true; } } hook(); hero.aura.dim = 0.7; hero.rest = 'Idle'; save(); };
  // a fight all over the map begins and ends where they are, without a cut
  const part = r => {
    dueling = null; G.duel.fight.wreck.scar = null; G.duel.fight.sky.env = null; for (const p of dents.splice(0)) scars.impact(p, 15, ['#ff9a4a', '#ffffff'], { deep: 0.5, quiet: true }); const o = hero.object, eye0 = camera.position.clone(); camera.getWorldDirection(dir); yaw = Math.atan2(dir.x, dir.z); pitch = clamp(Math.asin(clamp(dir.y, -1, 1)), -1.1, 0.8); pos.copy(o.position).add(base); facing = o.rotation.y; o.rotation.set(0, facing, 0); const f = Math.max(0, world.floorAt(pos.x, pos.z, pos.y + 1)); if (pos.y < f) pos.y = f; flying = pos.y - f > 0.6 || f <= 0.05; vel.copy(G.duel.fight.hero.v || vel.set(0, 0, 0)).clampLength(0, 120); lean = roll = 0; seat.set(0, 0, 0); hook(); hero.aura.dim = 0.7; hero.rest = 'Idle'; dist = 9; sinceLook = 9;
    const cp = Math.cos(pitch); slide.copy(eye0).sub(pos).sub(V1.set(0, 1.9, 0)).addScaledVector(V1.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp), dist).clampLength(0, 14); save();
  };
  const roam = (foe, at, foeYaw) => {
    const s = { ...stick }; letGo(); if (s.id !== null) Object.assign(stick, s); const r = { x: pos.x, y: pos.y, z: pos.z, free: true, event: null }, form = hero.form?.level || hero.into || 0, { onLeave } = foe; camera.getWorldDirection(dir); const cam = camera.position.clone().sub(pos), was = vel.clone().clampLength(0, 90);
    G.duel.versus({ ...foe, free: { ...foe.free, at: at.clone().sub(pos), yaw: facing, foeYaw, form, cam, look: cam.clone().addScaledVector(dir, 12) }, onStart: () => mount(r), onLeave() { const f = hero.form?.level || 0; dismount(r); worn = null; if (left0) hero.transform(left0, { instant: true }); onLeave(f); } }); G.duel.fight.hero.v.copy(was);
  };
  // the form the player was in when a free fight ended stays on
  let left0 = 0;
  const challenge = r => {
    if (r.event) { letGo(); vel.set(0, 0, 0); sound.play('gong'); G.duel.offer({ ...events.offer(r), look: lookOf(world.biomeAt(r.x, r.z)), onStart: () => mount(r), onDecline() { declined = r; }, onLeave() { dismount(r); camps.hide(); worn = null; } }); return; }
    letGo(); vel.set(0, 0, 0); const old = G.beaten.has(r.i); sound.play('gong');
    G.duel.offer({ mind: `r${r.i}`, title: `${old ? 'Rematch: ' : ''}${r.name}`, text: `\u201c${G.memory.say(`r${r.i}`, r.difficulty) || r.line}\u201d ${r.sub}, ${r.form.name}.`, name: r.name, look: lookOf(world.biomeAt(r.x, r.z)), palette: r.palette, level: r.level, difficulty: r.difficulty, worth: old ? WORTH.rival.map(w => w / 2) : WORTH.rival, purse: old ? PURSE.rival.map(w => w / 2) : PURSE.rival, weapon: r.weapon, tool: r.tool, loot: old ? { iron: 2 } : { iron: 4, crystal: r.difficulty, spark: 1 },
      onStart: () => mount(r),
      fate: !old, onEnd(won) { if (!won) return ''; const first = !G.beaten.has(r.i); G.beaten.add(r.i); G.grind.master(r.i); G.save(); count(); return G.beaten.size === rings.length ? 'That was the last one. You have beaten every rival in the world!' : first ? `${r.name} is beaten. ${G.beaten.size} of ${rings.length} rivals down.` : `${r.name} loses again.`; },
      onLeave: () => dismount(r),
      onDecline() { declined = r; } });
  };
  // a bandit camp: everybody in it at once
  const raid = c => { letGo(); vel.set(0, 0, 0); sound.play('gong'); const foe = camps.foe(c); G.duel.offer({ ...foe, fate: !c.event && camps.first(c), look: lookOf(world.biomeAt(c.x, c.z)), onStart: () => mount(c), onDecline() { declined = c; }, onLeave() { dismount(c); camps.hide(); worn = null; },
    onEnd(won) { if (!won) return ''; camps.cleared(c); count(); return `${c.name} is cleared. They will be back, and stronger.`; } }); };
  // where lightning struck a spark stays for a while, under a thin column of light
  const sparks = [], sparkGeo = new THREE.OctahedronGeometry(0.75), sparkMat = new THREE.MeshBasicMaterial({ color: '#fff3a0', fog: false }), rayGeo = new THREE.CylinderGeometry(0.5, 0.5, 90, 8, 1, true).translate(0, 45, 0), rayMat = new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const dropSpark = (x, y, z) => { if (play || world.floorAt(x, z) < 0.5) return; const o = new THREE.Mesh(sparkGeo, sparkMat), ray = new THREE.Mesh(rayGeo, rayMat); ray.renderOrder = 4; o.add(ray); o.position.set(x, y + 1.6, z); scene.add(o); sparks.push({ o, t: 70 }); smash(x, y + 1, z, 5, false); if (sparks.length > 8) sparks[0].t = 0; }; sky.onStrike = dropSpark;
  const collect = dt => { for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i], q = s.o.position; s.t -= dt; s.o.rotation.y += dt * 3; s.o.scale.setScalar(Math.min(1, s.t) * (1 + 0.15 * Math.sin(clock * 9))); const got = !dueling && !market.on && Math.hypot(q.x - pos.x, q.z - pos.z) < 7 && Math.abs(q.y - pos.y - 1) < 8; if (got) { A.gather({ spark: 1 }); sound.play('appear'); hoop(UP, 5); for (let k = 0; k < 12; k++) puff(q.x, q.y, q.z, 0.5, 14, '#ffe14a'); } if (got || s.t <= 0) { scene.remove(s.o); sparks.splice(i, 1); } } };
  // the story plays on a ring, see story.js: `scene` has step(dt, camera) and stands where a duel would. cast(null) goes back to the player, cast(null, true) also to where they were
  const cast = (r, scene, done) => {
    if (!r) { if (play) { play = null; worn = null; camera.up.set(0, 1, 0); hero.object.rotation.set(0, facing, 0); hook(); } if (done && stood) { goBack(stood); stood = null; for (const s of places.scrolls) s.o.visible = !s.got && (!s.night || sky.dark); seat.set(0, 0, 0); settle(); paintBeams(); } return; }
    stood ||= { pos: pos.toArray(), yaw, flying }; if (!play) { letGo(); beast.end(true); A.solo.end(); vel.set(0, 0, 0); casting = speed = lean = roll = 0; acting = leaping = boosting = false; slide.set(0, 0, 0); aura.visible = lines.visible = false; queue = []; cardT = 0; card.classList.remove('on'); }
    play = scene; for (const q of rings) q.beam.visible = false; for (const s of places.scrolls) s.o.visible = false; camps.hide(); base.set(r.x, r.y, r.z); pos.copy(base); seat.set(0, 0, 0); world.uniforms.shade.value.w = 0;
  };
  const emote = n => { if (!usable() || busy() || titans.on || beast.on || casting > 0 || speed > 20) return false; vel.set(0, 0, 0); leaping = false; acting = true; hero.rest = 'Idle'; hero.speed = 1; hero.play(n); emoting = n; front = G.online?.players().some(o => o.there && o.far < 30) ? facing : yaw + (LYING.test(n) ? Math.PI / 2 : Math.PI); return true; };      // towards the camera, unless another player is close
  const versus = (r, foe) => { letGo(); vel.set(0, 0, 0); const { onLeave } = foe; G.duel.versus({ ...foe, look: r.look || lookOf(world.biomeAt(r.x, r.z)), onStart: () => mount(r), onLeave() { dismount(r); worn = null; onLeave(); } }); };
  const meet = dt => {
    let best = 1e9; closest = null; for (const r of rings) { const d = Math.hypot(r.x - pos.x, r.z - pos.z); if (!out(r)) { if (d < 20 && declined !== r && speed < 60) { declined = r; banner(r.name, 'Comes at night'); } } else if (d < best) { best = d; closest = r; } if (d > 26 && declined === r) declined = null; }
    for (const c of camps.list) { const d = Math.hypot(c.x - pos.x, c.z - pos.z); if (d > 26 && declined === c) declined = null; if (d < best && camps.home(c)) { best = d; closest = c; } }
    for (const f of events.foes) { const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d > 26 && declined === f) declined = null; if (d < best) { best = d; closest = f; } }
    for (const r of rings) r.beam.visible = !G.beaten.has(r.i) && out(r) && !(r === closest && best < 45);      // no beam in your eyes once you are there
    const R = G.rival; if (!R || !closest) return; if (best < 330 && G.online?.shows.at(closest.x, closest.z)) { R.show(false); camps.hide(); worn = null; return; }      // a friend is fighting them right now
    if (closest.camp) { if (best > 900) return R.show(false), camps.hide(); if (best > 320 || Math.abs(pos.y - closest.y) > 320) { camps.crewIn(); R.show(false); return camps.hide(); } worn = null; camps.show(closest, pos, base, dt); if (camps.ready() && best < 10 && Math.abs(pos.y - closest.y) < 5 && speed < 60 && declined !== closest && !G.online?.dueling && !busy()) (closest.event ? challenge : raid)(closest); return; } camps.hide(); const gone = Math.max(best, Math.abs(pos.y - closest.y)) > 320; R.show(!gone); if (gone) return;
    if (worn !== closest) { worn = closest; R.repaint(closest.palette); R.evolve(rivalLook(closest.name, closest.level)); A.foe.equip(closest.weapon, { quiet: true }); if (R.form) R.powerDown(); R.rest = 'Idle'; R.play('Idle'); R.speed = 1; }
    const o = R.object, t = best < 90 ? Math.atan2(pos.x - closest.x, pos.z - closest.z) : Math.PI; turn += Math.atan2(Math.sin(t - turn), Math.cos(t - turn)) * (1 - Math.exp(-dt * 4)); o.rotation.set(0, turn, 0); o.position.set(0, 0, 0); R.travel = false; R.update(dt); o.position.set(closest.x, closest.y, closest.z).sub(base); if (A.foe.chain) A.foe.chain.root.position.copy(o.position);
    if (best < 9 && Math.abs(pos.y - closest.y) < 5 && speed < 60 && declined !== closest && !G.online?.dueling && !busy()) challenge(closest);
  };
  // ---------- the shop opens at its counter, and again after stepping away from it
  let left = false; const counter = shop.counter, away = () => Math.hypot(counter.x - pos.x, counter.z - pos.z);
  const trade = () => { letGo(); vel.set(0, 0, 0); left = true; casting = speed = lean = roll = 0; acting = leaping = boosting = false; aura.visible = lines.visible = false; slide.set(0, 0, 0); base.set(counter.x, counter.y, counter.z); world.uniforms.shade.value.w = 0; G.rival?.show(false); sound.play('gong'); if (gps.goal === shop) gps.stop();
    market.open(() => { pos.set(shop.x, shop.y, shop.z + 5); seat.set(0, 0, 0); yaw = facing = 0; pitch = -0.08; flying = false; hook(); save(); }); };
  const browse = () => { const d = away(); if (d > 5) left = false; else if (d < 3.4 && !left && Math.abs(pos.y - shop.y) < 3 && speed < 60 && !busy()) trade(); };

  // ---------- names, discoveries and scrolls
  const card = $('wcard'); let cardT = 0, queue = []; const banner = (a, b) => { if (queue.length < 3) queue.push([a, b]); };
  let region = '', look2 = 0; const total = places.scrolls.length, W = $('where').children, count = () => { W[1].textContent = `Places ${found.size}/${P.length}, scrolls ${got.size}/${total}, rivals ${G.beaten.size}/${rings.length}`; }, nearCamp = () => { let c = null, low = 1e9; for (const q of camps.list) if (camps.home(q)) { const d = Math.hypot(q.x - pos.x, q.z - pos.z); if (d < low) { low = d; c = q; } } return [c, low]; };
  const notice = dt => {
    if (cardT > 0) { cardT -= dt; if (cardT <= 0.4) card.classList.remove('on'); } else if (queue.length) { const [a, b] = queue.shift(); card.firstElementChild.textContent = a; card.lastElementChild.textContent = b; card.classList.add('on'); cardT = 3; }
    if (dueling || market.on || play || G.story?.racing) return; places.scrolls.forEach((s, i) => { if (s.got) return; if (s.night) { s.o.visible = sky.dark; if (!sky.dark) return; } const q = s.o.position; if (Math.abs(q.x - pos.x) < 9 && Math.abs(q.z - pos.z) < 9 && Math.abs(q.y - pos.y - 1) < 9) { s.got = true; s.o.visible = false; got.add(i); count(); save(); sound.play('appear'); hoop(UP, 6); for (let k = 0; k < 14; k++) puff(q.x, q.y, q.z, 0.7, 16, '#ffd23f'); banner(got.size === total ? 'All scrolls found!' : 'Spirit scroll!', `${got.size} of ${total} found`); } });
    if ((look2 -= dt) > 0) return; look2 = 0.25; camps.step(); let here = null, best = 1e9; for (const p of P) { const d = Math.hypot(p.x - pos.x, p.z - pos.z); if (p.id === 'skyshrine' && pos.y < 420) continue; if (d < Math.max(p.r * 1.6, p.r ? 380 : 540) && d < best) { best = d; here = p; } }
    const room = hall.inside(pos, 3), store = shop.inside(pos, 3); $('drill').classList.toggle('on', room); const name = room ? hall.at(pos, 3).name : store ? shop.name : here ? here.name : BIOMES[world.biomeAt(pos.x, pos.z)]; if (name !== region) { region = name; W[0].textContent = name; }
    if (here && !found.has(here.id)) { found.add(here.id); count(); save(); banner(here.name, here.sub); }
    let r = null, rd = 1e9; for (const q of rings) if (!G.beaten.has(q.i) && out(q)) { const d = Math.hypot(q.x - pos.x, q.z - pos.z); if (d < rd) { rd = d; r = q; } } const [camp, cd] = nearCamp(); if (camp && cd < 200) { r = camp; rd = cd; } W[2].textContent = r === camp && camp ? `${camp.name}, ${Math.max(10, Math.round(rd / 10) * 10)} m` : r ? `Nearest rival: ${r.name}, ${Math.max(10, Math.round(rd / 10) * 10)} m` : G.beaten.size < rings.length ? '' : 'Every rival beaten';
    $('up').textContent = flying ? 'Up' : 'Jump'; if (titans.on) return; $('form').textContent = G.kin.label(hero.form);
  };

  // ---------- the giant beast of the race: while it is out it does the moving, the hitting and the camera
  const beast = makeBeastForm(G, {
    world, scene, camera, pos, vel, puff, pieces, craters, banner, usable: () => usable() && !dueling, casting: () => casting, dust: (x, z) => DUST[world.biomeAt(x, z)], titans: () => G.explore?.titans, knock: (t, n) => events.knock(t, n), scars: () => scars,
    star: (p, r) => events.target({ x: p.x, z: p.z, y: Math.max(0, world.heightAt(p.x, p.z)) }, r * 0.6),
    view: { get yaw() { return yaw; }, set yaw(v) { yaw = v; }, get pitch() { return pitch; }, set pitch(v) { pitch = v; }, get zoom() { return clamp(zoom, 0.6, 1.8); }, get idle() { return sinceLook; }, get facing() { return facing; } },
    // the thumbs, keys and controller as [sideways, ahead, up, down, boost, Up was just pressed]; the camera also turns with the walking direction
    input() { return thumbs; },
    begin() { A.solo.end(); letGo(); acting = leaping = boosting = false; casting = speed = lean = roll = 0; slide.set(0, 0, 0); aura.visible = lines.visible = false; G.rival?.show(false); camps.hide(); worn = null; for (const r of rings) r.beam.visible = false; },
    end(way) { letGo(); hero.show(true); hero.rest = 'Idle'; hero.speed = 1; hero.play('Idle'); acting = leaping = false; if (way === undefined) return; facing = way; flying = true; vel.set(0, 10, 0); dist = 30; look2 = 0; },
  });
  let thumbs = [0, 0, false, false, false, false]; const ridden = dt => {
    const free = usable(), on = (a, b) => free && !!(a || b), x = clamp(stick.x + joy.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), -1, 1), y = clamp(-stick.y - joy.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), -1, 1);
    if (free && (joy.lx || joy.ly)) { yaw -= joy.lx * Math.abs(joy.lx) * dt * 2.8; pitch = clamp(pitch - joy.ly * Math.abs(joy.ly) * dt * 1.8, -1.25, 0.95); sinceLook = 0; } sinceLook += dt; if (free && sinceLook > 0.9 && x) yaw -= x * Math.abs(x) * dt * 0.9;
    thumbs = [free ? x : 0, free ? y : 0, on(hold.up || joy.up, keys.Space), on(hold.down || joy.down, keys.KeyC || keys.ControlLeft), on(hold.boost || joy.boost, keys.ShiftLeft || keys.ShiftRight), free && tapUp]; tapUp = false;
    beast.step(dt); if (!beast.on) return; facing = beast.facing; flying = beast.air; speed = 0; base.copy(pos).sub(seat); hero.object.position.copy(seat); hero.object.rotation.set(0, facing, 0); hero.update(dt); fx.update(dt);
  };
  for (const n of ['strike', 'cast']) { const own = ACT[n]; ACT[n] = () => beast.on ? usable() && beast[n]() : own(); }
  { const { form, swap } = ACT; ACT.form = () => { if (!beast.on) form(); }; ACT.swap = () => { if (!beast.on) swap(); }; ACT.beast = () => beast.toggle(); }

  // ---------- what the souls in the blood do to the way one moves (stride.js)
  stride = makeStride(G, { world, scene, camera, pos, vel, puff, hoop, pieces, craters, sky, smash, banner, scars: () => scars, dust: (x, z) => DUST[world.biomeAt(x, z)], quiet: quietHere, usable: () => usable() && !dueling, free: () => !titans.on && !beast.on && casting <= 0 && !hero.transforming && !G.story?.on, shakeBy(v) { if (!calm) shake = Math.max(shake, v); }, get facing() { return facing; }, set facing(v) { facing = v; }, ambush: reach => crowd.ambush(reach),
    begin() { A.solo.end(); acting = leaping = boosting = false; emoting = ''; hero.speed = 1; }, flip() { flips = clock + 0.45; hero.speed = 1; },
    done(hop2) { flying = !hop2; lean = roll = 0; acting = false; hop = 0; hero.speed = 1; hero.rest = 'Idle'; if (hop2) { leaping = true; hero.play('Backflip'); } } });
  for (const n of ['strike', 'cast', 'form', 'swap', 'beast', 'lock']) { const own = ACT[n]; if (own) ACT[n] = () => { if (n === 'strike' && stride.on) return stride.finish(); stride.stop(); own(); }; }

  // ---------- small round map and the big one
  const mini = new Image(); mini.src = 'mini.jpg'; const mc = $('mini').firstElementChild, mx = mc.getContext('2d'); let mt = 0; const tag = r => G.beaten.has(r.i) ? '#ffd23f' : '#c04dff';
  // the dojo, the shop and the place the GPS leads to stay on the rim when they are further away than the small map shows
  const signs = Object.fromEntries(Object.entries({ ...SIGN, ...ICON, titan: TITAN_SIGN }).map(([k, d]) => [k, new Path2D(d)])), spot = (p, sign) => {
    const w = mc.width, k = w / 2600, c = Math.cos(yaw - Math.PI), s = Math.sin(yaw - Math.PI), dx = (p.x - pos.x) * k, dz = (p.z - pos.z) * k, l = Math.hypot(dx, dz), other = sign === 'player', q = Math.min(1, (w / 2 - 27) / (l || 1)), goal = gps.goal === p; if (other) sign = ''; mx.save(); mx.translate(w / 2 + (dx * c - dz * s) * q, w / 2 + (dx * s + dz * c) * q); mx.beginPath(); mx.arc(0, 0, sign ? 23 : 16, 0, 7); mx.fillStyle = other ? '#35e0e6' : goal ? '#ff3d9a' : sign in ICON || sign === 'titan' ? p.color : sign === 'hall' ? '#c8362f' : '#2b2735'; mx.lineWidth = 5; mx.strokeStyle = '#fff'; mx.stroke(); mx.fill(); if (sign) { mx.scale(1.35, 1.35); mx.translate(-12, -12); mx.fillStyle = '#fff'; mx.fill(signs[sign], 'nonzero'); } mx.restore();
  };
  // the sun or the moon travels along the lower rim of the small map as the time passes; it turns blue with a bolt in a storm
  const clockFace = w => {
    const n = sky.dark, u = sky.p < DUSK ? sky.p / DUSK : (sky.p - DUSK) / (1 - DUSK), a = Math.PI * (0.80 - 0.60 * u), x = w / 2 + Math.cos(a) * (w / 2 - 25), y = w / 2 + Math.sin(a) * (w / 2 - 25); mx.save(); mx.translate(x, y); mx.beginPath(); mx.arc(0, 0, 17, 0, 7); mx.fillStyle = sky.storm > 0.3 ? '#4d6a9c' : n ? '#22306e' : '#4fb4ee'; mx.strokeStyle = '#0d0b14'; mx.lineWidth = 5; mx.stroke(); mx.fill(); mx.beginPath();
    if (sky.storm > 0.3) { [[3, -13], [-7, 2], [-1, 2], [-4, 13], [7, -3], [1, -3]].forEach(([p, q], i) => mx[i ? 'lineTo' : 'moveTo'](p, q)); mx.fillStyle = '#ffe14a'; } else if (n) { mx.arc(0, 0, 10, 0.6, 4.6); mx.arc(4, -3, 8, 4.3, 0.9, true); mx.fillStyle = '#f2f5ff'; } else { mx.arc(0, 0, 9, 0, 7); mx.fillStyle = '#ffd23f'; } mx.fill(); mx.restore();
  };
  // the player's own mark: a green nothing else on either map uses, always on top (#me in index.html is the one on the big map)
  const ME = '#b8ff2e';
  const drawMini = dt => {
    if ((mt -= dt) > 0 || !mini.complete || !mini.naturalWidth) return; mt = 0.1; const w = mc.width, sc = w / 2600; mx.fillStyle = '#17638f'; mx.fillRect(0, 0, w, w); mx.save(); mx.translate(w / 2, w / 2); mx.rotate(yaw - Math.PI); mx.scale(sc, sc); mx.translate(-pos.x, -pos.z); mx.drawImage(mini, -S / 2, -S / 2, S, S); scars.paint(mx, 26); mx.lineWidth = 26; mx.strokeStyle = '#0d0b14';
    for (const p of P) { mx.beginPath(); mx.arc(p.x, p.z, 62, 0, 7); mx.fillStyle = found.has(p.id) ? '#ffd23f' : '#fff'; mx.fill(); mx.stroke(); } for (const r of rings) { mx.save(); mx.translate(r.x, r.z); mx.rotate(Math.PI - yaw + Math.PI / 4); mx.beginPath(); mx.rect(-56, -56, 112, 112); mx.fillStyle = tag(r); mx.fill(); mx.stroke(); mx.restore(); } for (const c of camps.list) if (camps.home(c)) { mx.save(); mx.translate(c.x, c.z); mx.rotate(Math.PI - yaw); mx.beginPath(); mx.moveTo(0, -84); mx.lineTo(78, 58); mx.lineTo(-78, 58); mx.closePath(); mx.fillStyle = '#ff4a3a'; mx.fill(); mx.stroke(); mx.restore(); } crowd.paint(mx); gps.paint(mx, sc); mx.restore(); spot(hall.all[0], 'hall'); spot(shop, 'shop'); if (events.now) spot(events.goal, events.now.type); if (gps.goal && !gps.goal.hall && !gps.goal.shop && !gps.goal.event) spot(gps.goal, '');
    for (const d of hall.all) if (d !== hall.all[0] && !d.lost && Math.hypot(d.x - pos.x, d.z - pos.z) < 1700) spot(d, 'hall');
    for (const t of titans.list) if (titans.home(t) && Math.hypot(t.x - pos.x, t.z - pos.z) < 1700) spot(t, 'titan');
    for (const o of G.online?.players() || []) spot(o.pos, 'player');
    clockFace(w); mx.save(); mx.translate(w / 2, w / 2); mx.rotate(yaw - facing); const beat = calm ? 0.35 : performance.now() / 1500 % 1; mx.beginPath(); mx.arc(0, 0, 24 + beat * 34, 0, 7); mx.globalAlpha = 1 - beat; mx.lineWidth = 6; mx.strokeStyle = ME; mx.stroke(); mx.globalAlpha = 1;
    mx.beginPath(); mx.moveTo(0, -29); mx.lineTo(21, 22); mx.lineTo(0, 11); mx.lineTo(-21, 22); mx.closePath(); mx.lineJoin = 'round'; for (const [wide, tone] of [[17, '#0d0b14'], [10, '#fff']]) { mx.lineWidth = wide; mx.strokeStyle = tone; mx.stroke(); } mx.fillStyle = ME; mx.fill(); mx.restore();
  };
  const events = makeEvents(G, { world, scene, pos, vel, rings, camps, hall, shop, sky, pieces, puff, hoop, banner, smash, dropSpark, gps: () => gps, yaw: () => yaw, shakeBy(v) { if (!calm) shake = Math.max(shake, v); }, scars: () => scars });
  // the sleeping titans, and the battle with one (titans.js)
  const titans = makeTitans(G, { world, scene, pos, vel, fx: events.fx, pay: events.fx.pay, smash, pieces, craters, scars: () => scars, puff, hoop, banner, sky, kept: G.titansKept, taken: [...rings, hall, shop, ...camps.list], dust: (x, z) => DUST[world.biomeAt(x, z)], speed: () => speed, boosting: () => boosting, shake: () => shake, shakeBy(v) { if (!calm) shake = Math.max(shake, v); }, acting: busy, halt() { letGo(); vel.set(0, 0, 0); speed = 0; }, rehook: () => { hook(); if (hero.current === 'KnockOut') { acting = false; hero.rest = 'Idle'; hero.play('Idle'); } }, stopGps: () => gps.stop(),
    play(n) { acting = true; leaping = false; casting = 0; hero.speed = 1; if (n === 'KnockOut') hero.rest = 'KnockOut'; hero.play(n); }, hookHit(f) { hook(); const usual = hero.onHit; hero.onHit = h => { usual(h); f(h); }; },
    view: { get yaw() { return yaw; }, set yaw(v) { yaw = v; }, get pitch() { return pitch; }, set pitch(v) { pitch = v; }, get facing() { return facing; }, set facing(v) { facing = v; }, get flying() { return flying; }, set flying(v) { flying = v; }, get idle() { return sinceLook; }, get zoom() { return zoom; } } });
  hall.more([...rings, shop, ...camps.list, ...titans.list]);
  // craters, trenches, felled woods and broken towers. Everything above was built on untouched land; only now what was saved is broken again
  const light = makeLight({ renderer, scene, world, stage, base, hide: [lines], small: touch }), vapor = makeVapor({ renderer, world, small: touch }), swell = makeSwell({ renderer, world }); let sunny = 1;
  scars = makeScars(G, { fallen: light.cap, world, scene, camera, pos, fx: events.fx, pieces, crack, puff, smash, dust: (x, z) => DUST[world.biomeAt(x, z)], shakeBy(v) { if (!calm) shake = Math.max(shake, v); }, changed: () => save(), busyAt: (x, z, r) => !!events.now && Math.hypot(events.now.x - x, events.now.z - z) < r * 1.6 + 45 || !!grounds?.near(x, z, r + 14),
    keepers: [...rings.map(r => [r.x, r.z, 16]), ...camps.list.map(c => [c.x, c.z, 34]), ...hall.all.map(d => [d.x, d.z, 60]), [shop.x, shop.z, 34], ...titans.list.map(t => [t.x, t.z, 62]), ...places.scrolls.map(s => [s.o.position.x, s.o.position.z, 8])] });
  // the sky, the rocks and the water answer to whoever powers up (omen.js)
  const omen = makeOmen(G, { world, scene, sky, pos, base, puff, hoop, dust: (x, z) => DUST[world.biomeAt(x, z)], shakeBy(v) { if (!calm) shake = Math.max(shake, v); } }); omen.eye = camera.position;
  // everybody else who lives here and wants a fight (fighters.js)
  const crowd = makeCrowd(G, { world, scene, sky, omen, pos, vel, base, camps, taken: [...rings, ...camps.list, ...hall.all, shop, ...titans.list, ...P.filter(p => p.id === 'arena')], puff, hoop, banner, smash, pieces, versus, roam, view: () => camera, usable: () => usable() && !titans.on && !beast.on, yaw: () => yaw, facing: () => facing, flying: () => flying, shakeBy(v) { if (!calm) shake = Math.max(shake, v); } });
  // everybody has a place now, all found on the smooth land: here come the hills, ridges and bumps (relief.js), and then the saved scars
  scars.roughen([...crowd.spots.map(s => [s.x, s.z, 27, 26]), ...P.filter(p => p.id === 'blossom').map(p => [p.x, p.z, 290, 60])]); scars.read(store.scars);
  // where players duel each other: a ring anywhere on open ground, or a dojo (grounds.js)
  grounds = makeGrounds(G, { world, scene, pos, rings, hall, taken: () => [...rings, ...camps.list, ...hall.all, shop, ...titans.list, ...(events.now ? [events.now] : [])], puff, smash });
  const marks = $('marks').getContext('2d'), healB = $('heal'), mapScars = () => { const w = marks.canvas.width; marks.setTransform(1, 0, 0, 1, 0, 0); marks.clearRect(0, 0, w, w); marks.setTransform(w / S, 0, 0, w / S, w / 2, w / 2); scars.paint(marks, 34); crowd.map(marks); healB.hidden = !scars.count || !!G.online?.joined; healB.textContent = 'Heal the land'; };
  healB.onclick = () => { if (healB.textContent !== 'Sure?') { healB.textContent = 'Sure?'; return; } scars.heal(); sound.play('appear'); G.motion.burst('#7dff8a'); mapScars(); };
  const sheet = $('sheet'), scr = $('scroll'); let scale = 0, chosen = null, aim = null; const pct = v => (v / S + 0.5) * 100 + '%';
  const pins = [...P, ...hall.all.filter(d => !d.lost), shop, ...rings, ...camps.list, ...titans.list, events.goal].map(p => { const b = document.createElement('button'), duelPin = p.level > 0; b.className = duelPin ? 'pin duel' : p.camp ? 'pin camp' : 'pin soft'; if (p.hall || p.shop) { b.classList.add('sign', p.shop ? 'shop' : 'hall'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGN[p.shop ? 'shop' : 'hall']}"/></svg>`; } if (p.titan) { b.className = 'pin sign titan'; b.style.setProperty('--c', p.color); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TITAN_SIGN}"/></svg>`; b.setAttribute('aria-label', p.name); } if (p.event) { b.className = 'pin sign event'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>'; } if (p.id === 'arena' && duelPin) b.classList.add('above'); if (duelPin || p.camp) b.setAttribute('aria-label', p.camp ? p.name : `Rival ${p.name}`); else if (!p.event && !p.titan) b.append(p.name); b.style.left = pct(p.x); b.style.top = pct(p.z); b.onclick = () => { chosen = p; pins.forEach(([q, c]) => c.classList.toggle('sel', q === p)); $('info').classList.add('on'); $('info').querySelector('b').textContent = p.name; $('info').querySelector('span').textContent = duelPin ? `${p.sub}${G.beaten.has(p.i) ? ', beaten' : ''}. ${G.memory.note(`r${p.i}`, p.difficulty)}` : p.camp ? camps.sub(p) : p.sub; labels(); }; sheet.append(b); return [p, b]; });
  const labels = () => { pins.forEach(([p, b]) => b.classList.toggle('goal', p === gps.goal)); $('guide').textContent = gps.goal && gps.goal === chosen ? 'Stop GPS' : 'GPS'; }, road = () => { const L = gps.line(pos, flying); $('road').firstElementChild.setAttribute('points', L.map(p => `${((p.x / S + 0.5) * 1000).toFixed(1)},${((p.z / S + 0.5) * 1000).toFixed(1)}`).join(' ')); $('road').lastElementChild.setAttribute('points', $('road').firstElementChild.getAttribute('points')); };
  const resize = (s, cx = 0.5, cy = 0.5) => { const fit = Math.min(scr.clientWidth, scr.clientHeight); scale = clamp(s, fit, 2600); sheet.classList.toggle('small', scale < 620); sheet.style.width = sheet.style.height = scale + 'px'; scr.scrollLeft = cx * scale - scr.clientWidth / 2; scr.scrollTop = cy * scale - scr.clientHeight / 2; aim = [cx, cy, scr.scrollLeft, scr.scrollTop]; };
  // a zoom keeps its aim (the player, when the map opens) even where the edge of the map holds the view back, until someone drags the map
  const mid = () => aim && Math.abs(scr.scrollLeft - aim[2]) < 2 && Math.abs(scr.scrollTop - aim[3]) < 2 ? aim : [(scr.scrollLeft + scr.clientWidth / 2) / scale, (scr.scrollTop + scr.clientHeight / 2) / scale];
  const atlas = () => { letGo(); { const [e, b] = pins.at(-1); b.hidden = !events.now; if (events.now) { b.style.left = pct(e.x); b.style.top = pct(e.z); b.style.setProperty('--c', e.color); b.setAttribute('aria-label', e.name); b.querySelector('path').setAttribute('d', ICON[events.now.type]); } } const im = sheet.querySelector('img'); if (!im.src) im.src = 'map.jpg'; mapScars(); $('atlas').classList.add('on'); pins.forEach(([p, b]) => { b.classList.toggle('got', p.titan ? !titans.home(p) : p.camp ? !camps.home(p) : p.level ? G.beaten.has(p.i) : found.has(p.id)); b.classList.remove('sel'); }); $('info').classList.remove('on'); chosen = null; road(); labels(); const m = $('me'); m.style.left = pct(clamp(pos.x, -S / 2, S / 2)); m.style.top = pct(clamp(pos.z, -S / 2, S / 2)); m.querySelector('svg').style.transform = `rotate(${Math.PI - facing}rad)`; resize(scale || Math.max(scr.clientWidth, scr.clientHeight, 1000), clamp(pos.x / S + 0.5, 0, 1), clamp(pos.z / S + 0.5, 0, 1)); };
  const shutMap = () => $('atlas').classList.remove('on'); $('mini').onclick = atlas; $('shut').onclick = shutMap; $('more').onclick = () => resize(scale * 1.4, ...mid()); $('less').onclick = () => resize(scale / 1.4, ...mid());
  // where to appear, and what to look at, for each place
  const VIEW = { emberleaf: [560, 165, 0.45], arena: [330, 110, 0.5], nova: [760, 230, 2.9], harbor: [620, 90, -1.75], blade: [760, 260, 0.6], skyshrine: [420, 720, 0.5], falls: [420, 120, 0.12], monastery: [300, 95, 0.12], volcano: [1150, 620, 2.9], crystal: [330, 90, 0.4], jade: [760, 230, 0.6], blossom: [250, 60, 1.0], crater: [480, 190, 0.4], rustfang: [340, 85, 0.35], oasis: [300, 80, 0.6], ribs: [380, 110, 0.7], sleeper: [330, 90, 0.18], watch: [230, 60, 0.5] };
  const settle = () => { beast.end(true); vel.set(0, 0, 0); flying = true; world.resetMood(); queue = []; cardT = 0; card.classList.remove('on'); look2 = 0; };
  const visit = p => {
    if (p.titan) { const w = p.yaw + 0.2; pos.set(p.x + Math.sin(w) * 185, 0, p.z + Math.cos(w) * 185); pos.y = Math.max(0, world.floorAt(pos.x, pos.z)) + 14; yaw = facing = w + Math.PI; pitch = 0.06; declined = null; settle(); return; }
    if (p.hall || p.shop) { pos.copy(p.start); left = false; yaw = facing = Math.PI; pitch = -0.1; flying = false; vel.set(0, 0, 0); settle(); return; }
    if (p.level || p.camp || p.event) { let a = 0, best = 1e9; for (let i = 0; i < 12; i++) { const w = i / 12 * 6.2832 + (p.camp ? Math.PI : 0), far = p.event ? 46 : 34, h = world.floorAt(p.x + Math.sin(w) * far, p.z + Math.cos(w) * far); if (Math.abs(h - p.y) < best) { best = Math.abs(h - p.y); a = w; } } { const far = p.event ? 46 : 34; pos.set(p.x + Math.sin(a) * far, 0, p.z + Math.cos(a) * far); } pos.y = Math.max(p.y, world.floorAt(pos.x, pos.z)) + 5; yaw = facing = a + Math.PI; pitch = -0.12; declined = null; settle(); return; }
    const [d, h, a] = VIEW[p.id]; pos.set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d); const low = Math.max(0, world.heightAt(p.x, p.z)); pos.y = p.id === 'skyshrine' ? h : Math.max(low + h, world.heightAt(pos.x, pos.z) + 30); if (p.id === 'volcano') pos.y = 900; yaw = facing = Math.atan2(p.x - pos.x, p.z - pos.z); pitch = { blade: 0.1, falls: 0.02, volcano: -0.24, jade: 0.02, skyshrine: -0.02 }[p.id] ?? -0.14; settle();
  };
  // beside another player, looking at them
  const join = p => { const a = Math.atan2(p.x - pos.x, p.z - pos.z) || 0; pos.set(p.x - Math.sin(a) * 9, p.y + 1.5, p.z - Math.cos(a) * 9); pos.y = Math.max(pos.y, world.floorAt(pos.x, pos.z, pos.y + 4) + 0.5); yaw = facing = a; pitch = -0.1; shutMap(); settle(); save(); };
  $('go').onclick = () => { if (!chosen) return; const p = chosen; sound.play('bigswing'); G.motion.wipe(() => { shutMap(); visit(p); save(); }); };
  gps = makeGuide({ world, scene, calm, onChange() { if ($('atlas').classList.contains('on')) { road(); labels(); } }, onArrive(p) { sound.play('appear'); hoop(UP, 6); banner(p.name, 'You are here'); save(); } });
  $('guide').onclick = () => { if (!chosen) return; if (gps.goal === chosen) return gps.stop(); gps.to(chosen); sound.play('dash'); shutMap(); save(); }; $('gpsoff').onclick = () => { gps.stop(); save(); };
  if (store.gps) { const p = pins.find(([p]) => keyOf(p) === store.gps)?.[0]; if (p) gps.to(p); }
  if (!goBack(store)) visit(P[0]);

  ACT.lock = () => { if (usable()) { stride.stop(); crowd.lock(); } };
  // ---------- every frame
  let saveT = 5;
  const size = () => { camera.aspect = view.w / view.h; camera.updateProjectionMatrix(); }; size(); count();
  return {
    land: world.group, crowd, grounds, omen,
    calm: () => !beast.on && usable() && !flying && !dueling && speed < 1 && casting <= 0,
    get seen() { return [found.size, P.length, got.size, places.scrolls.length]; }, beast, stride, world, light, vapor, swell, drift, crack, smash, blades, pieces, scars, places, rings, airOf, camps, titans, raid, sparks, sky, versus, hoop, cast, emote, get playing() { return play; }, join, banner, hall, shop, market, gps, trade, puff, scene, camera, pos, vel, stick, hold, pad: joy, atlas, visit, state, save, size, ACT, events, challenge, halt(p) { letGo(); vel.set(0, 0, 0); speed = 0; if (p) { facing = yaw = Math.atan2(p.x - pos.x, p.z - pos.z); pitch = -0.02; } }, setLook(a, b) { yaw = facing = a; pitch = b; }, tap() { tapUp = true; }, get flying() { return flying; }, set flying(v) { flying = v; }, get dueling() { return dueling; }, base,
    enter() { active = true; document.body.classList.add('world'); hero.show(true); hero.aura.dim = 0.7; if (hero.form) hero.powerDown(); acting = leaping = false; casting = 0; seat.set(0, 0, 0); hero.rest = 'Idle'; hero.play('Idle'); hook(); count(); A.refresh(); worn = null; left = away() < 5; world.resetMood(); },
    exit() { beast.end(true); sky.quiet(); omen.clear(); crowd.leave(); camps.hide(); market.close(); A.solo.end(); if (A.foe?.chain) A.foe.chain.root.position.set(0, 0, 0); G.online?.quit(); if (dueling) G.duel.leave(); events.leave(); titans.leave(); scars.finish(); save(); letGo(); shutMap(); active = false; fx.clear(); document.body.classList.remove('world'); hero.aura.dim = 1; if (hero.form) hero.powerDown(); },
    refresh() { count(); paintBeams(); },
    // add discoveries brought over from the old map page; nothing already found here is lost
    adopt(s) { if (!s || !Array.isArray(s.found) || !Array.isArray(s.scrolls)) throw new Error('Not map progress'); for (const f of s.found) if (P.some(p => p.id === f)) found.add(f); for (const i of s.scrolls) if (places.scrolls[i]) got.add(i); goBack(s); scars.read(s.scars); hideGot(); count(); save(); },
    step(dt) {
      clock += dt;
      if (dueling) { G.duel.update(dt, camera); if (dueling) { const K = carry(); camera.position.add(base); if (!K.deep) ground(); pos.copy(G.duel.fight.hero.pos).add(base); speed = 0; if (dueling.free) { const h = G.duel.fight.hero; vel.copy(h.v); if (h.sprint) vel.setLength(200); speed = calm ? 0 : vel.length(); left0 = h.dead || h.wild ? 0 : h.n.form?.level || 0; far = pos.y - Math.max(0, world.floorAt(pos.x, pos.z, pos.y)); world.uniforms.shade.value.set(pos.x, pos.z, 0.9 + far * 0.03, clamp(0.5 - far * 0.008, 0, 0.5)); } effects(dt); } }
      else if (play) { play.step(dt, camera); if (play) { camera.position.add(base); ground(); effects(dt); } }
      else if (market.on) { market.step(dt, camera); if (market.on) { camera.position.add(base); effects(dt); } }
      else if (beast.on) { ridden(dt); effects(dt); titans.step(dt, busyScreen()); titans.frame(dt, camera); gps.step(dt, { pos, yaw, flying, speed }); drawMini(dt); }
      else { if (busyScreen()) { vel.set(0, 0, 0); speed = 0; } else move(dt); body(dt); chase(dt); effects(dt); titans.step(dt, busyScreen()); titans.frame(dt, camera); if (!titans.on && !G.story?.racing) meet(dt); if (!document.querySelector('dialog[open]')) { if (!titans.on && !G.story?.racing) browse(); gps.step(dt, { pos, yaw, flying, speed }); drawMini(dt); } }
      stride.step(dt);
      crowd.step(dt, camera, play || market.on || G.story?.racing ? 'away' : dueling ? crowd.fight ? 'duel' : 'away' : beast.on || titans.on || busyScreen() ? 'busy' : 'free');
      G.online?.step(dt, base, camera, !!dueling || busyScreen());
      G.dojo.flash(dt, camera); notice(dt); collect(dt); events.step(dt, camera, !!dueling || busyScreen() || titans.on || !!G.story?.racing); scars.step(dt); grounds.step(dt); hall.update(dt); shop.update(dt, camera.position); sky.step(dt, camera, market.on || hall.inside(pos) || shop.inside(pos)); if (market.on) Object.assign(world.light, { sun: Math.max(0.85, world.light.sun), amb: Math.max(0.95, world.light.amb) }); omen.step(dt, !!dueling, !market.on && !play && !hall.inside(pos)); drift.step(dt, camera, !market.on && !stride.deep && !hall.inside(pos) && !shop.inside(pos)); world.update(dt, camera); stride.under(camera); places.update(dt, camera); stage.outdoors(world, dueling ? G.duel.fight.hero.pos : market.on || play ? hero.object.position : seat, sunny = damp(sunny, light.shadeAt(pos.x, pos.y, pos.z), 9, dt));
      if (!beast.on) beast.idle(dt);
      if ((saveT -= dt) < 0 && !dueling) { saveT = 5; save(); }
    },
    // where the sun stands and which clouds are in front of it, for the rays and the lens flare (lens.js)
    get sun() { const n = world.uniforms.night.value, o = world.light.omen; return { dir: world.sunDir, color: world.uniforms.sunCol.value, k: (1 - 0.62 * n) * (1 - 0.8 * world.light.storm) * (1 - 0.85 * o) * clamp(world.sunDir.y * 12, 0, 1), clouds: vapor.sheet.visible ? vapor.rt.texture : null, sky: 20000 }; },
    // the land first, then the fighters over it with the same depth, seen from the same spot measured from the stage's origin
    draw() {
      light.quality = Math.min(gfx.level, G.lens.quality + (G.lens.quality > 1)); light.indoors = market.on || !!hall.inside(pos) || !!shop.inside(pos); swell.before(); light.before(camera); const fine = light.quality ? gfx.level : 0; vapor.quality = fine; vapor.before(camera); world.meadow.on = fine > 0; renderer.render(scene, camera); near.projectionMatrix.copy(camera.projectionMatrix); near.projectionMatrixInverse.copy(camera.projectionMatrixInverse); near.position.copy(camera.position).sub(base); near.quaternion.copy(camera.quaternion);
      renderer.autoClear = false; light.onStage(); renderer.render(stage.scene, near); light.off(); G.online?.draw(renderer, camera); renderer.autoClear = true;
    },
  };
}
