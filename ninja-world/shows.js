// Watching a friend's fight in the open world as it happens. Both sides of it are in this file.
//   const shows = makeShows(G, { others, send, nameOf, look, bodyOf, paletteOf, stepsOf })      made by online.js
//   shows.report(dt)            on the phone of whoever is fighting: tells the server who fights, how they move, and every great moment
//   shows.hear(message)         what the server passes on from somebody else: k is 'on' (who), 'f' (one picture), 'e' (a great moment) or 'off'
//   shows.step(dt, cam)         plays the closest fight; shows.draw(renderer, camera) draws it over the land, after the player's own ninja
//   shows.at(x, z)              the fight on that ring, if any; shows.of(id) whether that player is on show, so their usual body stays away
// A watched fight is a Fight (ninja-fight.js) in which everybody is a puppet: the moves are played here again, so blows, beams, weapons and forms
// throw their own light, while health and places are only ever what the fighter's own phone says. It has a scene of its own that stands on the ring.
import { readBrands } from './brands.js';
import { readFuses } from './fuse.js';
import { wearCrown } from './kings.js';
import * as THREE from 'three';
import { hangLamps } from './lamps.js';
import { loadNinja, setClothFloor, RIVAL } from './ninja-fighter.js';
import { Fight, Fighter } from './ninja-fight.js';
import { CombatFX } from './ninja-specials.js';
import { Arms } from './ninja-arms.js';
import { Tricks } from './ninja-tricks.js';
import { WEAPONS, TOOLS } from './ninja-weapons.js';
import { packFusion, readFusion } from './fusion.js';
import { packKin, readKin } from './race-fight.js';
import { bodyLook } from './lineage.js';
import { statsFor } from './ninja-forms.js';
import { startLock, lockTick, settle, techReset, teachTechs } from './ninja-techs.js';
import { watchUlt } from './ult-fight.js';
import { loadBeast, beastReady } from './beasts.js';
import { makeWild } from './beast-duel.js';
import { teachCombo } from './combo.js';
import { teach } from './poses.js';
import { teachCounters } from './memory.js';
import { stoneRing } from './events.js';
import { tinted, STYLES } from './cast.js';
import { scarred } from './horror-body.js';
import { fiend, KINDS } from './fiends.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, HEX = /^#[0-9a-f]{6}$/i, hex = (v, d = '#ffffff') => HEX.test(v) ? v : d, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const SEEN = 700;                  // how far away a fight is still shown; the server passes it on a little further
const RATE = 1 / 15, STATE = 12, MOST = 4;
// one fighter in a picture: the twelve numbers of Fighter.state(), then height, who they face, what they are, and how far they lean
export const EMPTY = 'Demon';      // a place in the demon waves that nobody has taken yet
const ON = 1, OUT = 2, BEAST = 4;

class Show extends Fight {
  constructor(o) { super(o); this.net = { show: true, weapon: id => WEAPONS.some(w => w.id === id) ? id : 'fists', tool: id => TOOLS.find(t => t.id === id) || null, send() {} }; this.cast = []; this.state = 'fight'; this.difficulty = 1; this.might = 1; this.seen = new Set(); this.slow = 1; }
  get all() { return this.cast?.length ? this.cast : [this.hero, this.rival]; }
  // only the light and the sound of it matter here
  emit() {} slowmo() {} knockout() {} stare() { return false; }
}

export function makeShows(G, { others, send, look, bodyOf, paletteOf, stepsOf, tieOf, mine }) {
  const { hero, touch, view } = G, fight = () => G.duel?.fight, MAX = touch ? 1 : 2, X = () => G.explore;

  // ---------- the one who fights
  const mates = new Set(), crew = [];      // in the demon waves: friends in the same ring, and the bodies for them and their demons
  let told = '', since = 0, check = 0, starts = '', on = false, last = null; const events = [];
  const colours = p => p ? [...p.cloth, ...p.hair, p.glow].map(c => '#' + new THREE.Color(c).getHexString()) : 0;
  const who = f => { const n = f.n, own = n === hero && !G.duel.foe?.sent, W = n.worn, foe = f.side ? G.duel.foe : G.duel.foe?.me; return [own ? '' : String(f.name || foe?.name || 'Rival').slice(0, 24), f.level || 1, Math.round(f.full || 1000), f.side, packKin(f.kin), own ? '' : W.look, own ? 0 : W.src, own ? 0 : colours(W.paint), f.weapon?.id || 'fists', n.arms?.step || 0, n.arms?.shape || 1, f.tool?.id || '', packFusion(f.fuse)]; };
  const cast = F => {
    const r = X().dueling, C = X().crowd.fight, up = C?.free || r.free ? 0 : C ? [r2(C.s.lo), r2(C.s.hi)] : r.up ? r.up.map(r2) : r.event ? [r2(r.y - 8), r2(r.y)] : 0;
    return { r: [r2(r.x), r2(r.y), r2(r.z)], up, out: C ? C.L.map(f => f.id).filter(Number.isFinite) : [], f: F.all.slice(0, MOST).map(who) };
  };
  const picture = F => {
    const L = F.all.slice(0, MOST), K = F.sky, U = F.ultra, scene = U ? 2 : F.feast ? 1 : F.duo ? 3 : 0, slow = F.xray?.on ? 0.15 : F.slow || 1;
    return [[r2(K.at.x), r2(K.at.y), r2(K.at.z), K.on ? 1 : 0, scene, U ? r2(U.time) : 0, Math.max(0, L.indexOf(F.hero)), Math.max(0, L.indexOf(F.rival))], ...L.map(f => { const n = f.n, s = f.state().slice(0, STATE); s[2] = r2(s[2]); s[3] = r2(s[3]); s[7] = r3(Math.max(0.001, (scene || f.wild ? n.speed : f.pace) * slow)); if (F.lock) s[7] = f.tapped; return [...s, r2(f.pos.y), Math.max(0, L.indexOf(f.foe)), (n.model.visible ? ON : 0) | (f.gone || f.dead ? OUT : 0) | (f.wild ? BEAST : 0), r2(n.object.rotation.x)]; })];
  };
  const tap = (type, f, d) => {
    if (!on) return; const L = fight().all, i = L.indexOf(f);
    if (type === 'ult') events.push(['ult', i, d.pose, d.shape, d.el, d.finish]); else if (type === 'act') events.push(['act', i, d]); else if (type === 'lock') events.push(d ? ['lock', 1] : ['lock']); else if (type === 'locked') events.push(['locked', i]); else if (type === 'takeoff') events.push(['up', i]);
  };
  const tonesOf = F => (F.winner?.foe?.colors || ['#8ff0ff', '#ffffff']).slice(0, 2).map(c => '#' + new THREE.Color(c).getHexString());
  const report = dt => {
    // two players against each other: only one of them tells the others
    const F = fight(), D = G.duel, rival = D?.on && D.foe?.net?.id, live = !!F && !G.story?.on && D.on && !!X().dueling && F.state !== 'idle' && !(rival && mine() > rival) && others.size > (rival ? 1 : 0);
    if (!live) { if (on) { on = false; told = ''; events.length = 0; send({ t: 'v', k: 'off' }); } return; }
    F.tap = tap; since += dt; check += dt; const now = F.all.map(f => f.n.starts).join(); if (!on || check > 0.6 || F.recast) { F.recast = false; check = 0; on = true; const c = cast(F), j = JSON.stringify(c); if (j !== told) { told = j; send({ t: 'v', k: 'on', c }); } }
    if (F.feast && last !== F.feast) events.push(['feast', F.all.indexOf(F.winner), ...tonesOf(F)]); last = F.feast; for (const e of events.splice(0)) send({ t: 'v', k: 'e', e });
    if (since < RATE && now === starts) return; since = 0; starts = now; send({ t: 'v', k: 'f', s: picture(F) });
  };

  // ---------- what arrives. Everything is checked again: it comes from somebody else's phone
  const list = new Map();
  const readCast = c => {
    if (!c || !Array.isArray(c.r) || c.r.length !== 3 || !c.r.every(Number.isFinite) || !Array.isArray(c.f) || c.f.length < 2) return null; const r = V(...c.r); if (Math.abs(r.x) > 8000 || Math.abs(r.z) > 8000 || r.y < -50 || r.y > 3000) return null;
    return { ring: r, up: Array.isArray(c.up) && c.up.every(Number.isFinite) ? c.up : null, out: new Set((c.out || []).filter(Number.isFinite)), f: c.f.slice(0, MOST).map(q => ({ name: String(q[0] || ''), level: clamp(Math.round(+q[1]) || 1, 1, 300), full: clamp(+q[2] || 1000, 50, 30000), side: q[3] ? 1 : 0, kin: readKin(q[4]), look: readKin(q[5]), src: Array.isArray(q[6]) ? q[6] : null, own: q[7] === 0 && q[6] === 0, paint: Array.isArray(q[7]) ? { cloth: [0, 1, 2].map(i => hex(q[7][i])), hair: [hex(q[7][3]), hex(q[7][4])], glow: hex(q[7][5]) } : null, weapon: WEAPONS.some(w => w.id === q[8]) ? q[8] : 'fists', step: clamp(Math.round(+q[9]) || 0, 0, 3), life: clamp(Math.round(+q[10]) || 1, 1, 5), tool: TOOLS.find(t => t.id === q[11]) || null, fuse: readFusion(q[12]) })) };
  };
  const hear = m => {
    if (m.k === 'off') { const s = list.get(m.id); if (s) { list.delete(m.id); lower(s); s.stage?.leave(); } return; }
    if (m.k === 'on') { const c = readCast(m.c); if (!c) return; let s = list.get(m.id); if (!s) list.set(m.id, s = { id: m.id, heard: 0, pic: null, events: [] }); else if (s.c.ring.distanceTo(c.ring) > 1) lower(s); s.c = c; s.v = (s.v || 0) + 1; return; }
    const s = list.get(m.id); if (!s) return;
    if (m.k === 'f' && Array.isArray(m.s) && Array.isArray(m.s[0]) && m.s[0].length >= 8 && m.s[0].every(Number.isFinite) && m.s.slice(1).every(q => Array.isArray(q) && q.length === STATE + 4 && q.slice(STATE).every(Number.isFinite))) { s.pic = m.s; s.fresh = true; s.heard = performance.now(); s.stage?.picture(m.s); }
    if (m.k === 'e' && Array.isArray(m.e) && s.stage?.ready) s.stage.moment(m.e);
  };

  // ---------- the ring of stone that rises for a fight in the open
  const slabs = [], lift = s => { if (s.slab || !s.c.up) return; const { x, y, z } = s.c.ring, w = X().world, m = slabs.find(m => !m.visible) || (() => { const m = stoneRing(); X().scene.add(m); slabs.push(m); return m; })(); m.visible = true; m.position.copy(s.c.ring); const clear = { x, z, r: 14 }; s.slab = { m, solid: w.solid(x, z, 12.3, s.c.up[0] - 8, y), clear }; w.clearings.push(clear); w.regrow(clear); X().crowd.audience?.(s.id, s.c.ring); };
  const lower = s => { const b = s.slab; X().crowd.audience?.(s.id, null); if (!b) return; const w = X().world; s.slab = null; b.m.visible = false; w.unsolid(b.solid); w.clearings.splice(w.clearings.indexOf(b.clear), 1); w.regrow(b.clear); };

  // ---------- a stage: scene, light and four bodies. Made once and used for one fight after the other
  const stages = []; const eye = new THREE.PerspectiveCamera();
  // here: it stands in the ring this player fights in, so it shares that scene and its light
  const makeTheatre = (here = false) => {
    const scene = here ? G.stage.scene : new THREE.Scene(); let hemi, sun, catcher; if (!here) { scene.fog = new THREE.Fog('#ffffff', 1e6, 2e6); const S0 = G.stage; hemi = new THREE.HemisphereLight(); sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.camera.updateProjectionMatrix(); scene.add(hemi, sun, sun.target); hangLamps(scene);
    catcher = new THREE.Mesh(new THREE.CircleGeometry(9.6, 40).rotateX(-Math.PI / 2), S0.catcher.material); catcher.position.y = 0.03; catcher.receiveShadow = true; scene.add(catcher); }
    const fx = Object.assign(new CombatFX(scene), { away: true }), base = V(), bodies = []; let far = 1e9, show = null, wild = null, F = null, worn = 0, making = false, dressing = 0, first = true, ult = null, inScene = 0, skyOn = false, flow = null; const loud = () => clamp(1.15 - far / 190, 0, 1) ** 1.5, sound = G.sound.afar(loud), a = V(), b = V();
    const build = async () => {
      if (making || bodies.length) return; making = true; try {
        const L = []; for (let i = 0; i < 2; i++) { const n = i ? await loadNinja(null, { ...RIVAL, from: G.rival, moves: hero }) : await loadNinja(null, { from: hero, moves: hero }); setUp(n); L.push(n); await G.breathe(); }
        F = new Show({ hero: L[0], rival: L[1], fx, sound }); wild = F.wild = makeWild({ sound, motion: { burst() {} }, calm: G.calm, stage: { scene } }, F, () => {}); bodies.push(...L);
      } catch (e) { console.error(e); } making = false;
    };
    const setUp = n => { n.show(false); n.travel = false; const A = new Arms(n, scene); A.tricks = new Tricks(n, scene, fx); teach(n); teachCounters(n); scene.add(n.object); };
    // tag teams and groups need more bodies than one duel
    const more = async k => { if (making) return; making = true; try { while (bodies.length < k) { const n = await loadNinja(null, { ...RIVAL, from: G.rival, moves: hero }); setUp(n); teachTechs(n); teachCombo(n); bodies.push(n); await G.breathe(); } } catch (e) { console.error(e); } making = false; };
    const dress = async s => {
      const c = s.c, v = s.v, o = others.get(s.id); if (!o || dressing) return; if (bodies.length < c.f.length) return void more(c.f.length); dressing = 1;
      try {
        const old = F.cast, L = []; for (const [i, q] of c.f.entries()) {
          const n = bodies[i], f = i === 0 ? F.player : i === 1 ? F.first : old[i] || new Fighter(F, n, q.side), key = JSON.stringify([KINDS[q.name] ? q.name : '', q.own ? [o.key, o.me.kin, o.me.level, o.me.scars] : [q.src, q.paint, q.look], q.own]);
          if (n.dressKey !== key) { let L2 = null; const own = q.own ? o : q.src?.[0] === '@' ? others.get(q.src[1]) || (q.src[1] === mine() ? { me: { outfit: G.maker.outfit, level: G.level, scars: G.horror?.line } } : null) : null; if (own) L2 = await look(own.me.outfit); else if (q.src && STYLES[q.src[0]]) { const [st, c0, c1, c2, h0, h1, skin] = q.src; L2 = tinted(n, X().crowd.looks, { style: st, cloth: [hex(c0), hex(c1), hex(c2)], hair: [hex(h0), hex(h1)], skin: hex(skin) }); } if (show !== s) return; n.dress(L2); n.repaint(q.own ? paletteOf(o.me.outfit, o.me.level) : q.paint || { ...RIVAL.palette }); n.evolve(q.own ? bodyOf(o.me) || null : q.look && bodyLook({ ...q.look, bare: q.look.stage > 4 })); scarred(n, own?.me.scars); fiend(n, q.side ? q.name : '', scene); n.dressKey = key; }
          wearCrown(n, q.own ? o.me.crown : -1); n.arms.steps = q.own ? stepsOf(o.me) : () => q.step; n.arms.brandOf = q.own ? readBrands(o.me.brand) : null; n.arms.fuseOf = q.own ? readFuses(o.me.fuse) : null; n.arms.bond = q.own ? () => tieOf(o.me) : null; n.arms.stages = () => q.life; n.arms.equip(q.weapon, { quiet: true });
          const fresh = first || !old.includes(f); f.side = q.side; f.full = q.full; if (fresh) { f.kin = null; f.reset(i ? 1.7 : -1.7, q.level); f.goal = null; } Object.assign(f, { level: q.level, name: q.name || o.me.name, kin: q.kin, tool: q.tool, fuse: q.fuse, techs: f.techs || [], own: statsFor('Ember', 1), ranks: null }); n.arms.tricks.act = { f, foe: f.foe, g: F }; L.push(f);
        }
        F.cast = L; for (let i = L.length; i < bodies.length; i++) bodies[i].show(false); for (const f of L) f.foe ||= L.find(o => o.side !== f.side) || L[1]; L[0].foe ||= L[1]; worn = v; first = false; if (s.pic) picture(s.pic);
      } catch (e) { console.error(e); } dressing = 0;
    };
    const picture = P => { if (!F || !worn || !show || P.length - 1 !== F.cast.length) return; const [ax, ay, az, sky, scene2, t, h, r] = P[0], L = F.cast; F.hero = L[h] || L[0]; F.rival = L[r] || L[1];
      if (!!sky !== skyOn) { skyOn = !!sky; F.sky.on = skyOn; fx.floor = skyOn ? -1e6 : undefined; fx.lift = skyOn ? p => F.sky.raise(p) : null; }
      a.set(ax, ay, az).clampLength(0, 4000).sub(F.sky.at); if (a.lengthSq() > 1e-8) { F.sky.at.add(a); b.copy(a).negate(); for (const f of L) { f.pos.add(b); f.lift = f.pos.y; f.n.shift(b); } for (const o of fx.root.children) o.position.add(b); wild.shift(a.clone().negate()); }
      L.forEach((f, i) => { const s = P[i + 1], [y, foe, flags, lean] = s.slice(STATE), n = f.n, was = f.gone; f.foe = L[foe] && L[foe] !== f ? L[foe] : L.find(o => o !== f); n.arms.tricks.act.foe = f.foe; f.tall = clamp(y, -900, 900); f.lean = clamp(lean, -20, 20); f.vis = !!(flags & ON); f.gone = !!(flags & OUT) && s[0] > 0; f.isBeast = !!(flags & BEAST);
        const q = s.slice(0, STATE); if (F.lock) { q[12] = clamp(q[7], 0, 400); q[7] = 1; } if (!Number.isFinite(q[0])) return; if (scene2) { q[9] &= ~2; } f.hear(q); if (first2(f)) f.pos.copy(f.goal); if (was && !f.gone) f.pos.copy(f.goal); });
      if (scene2 === 2) ult?.at(t); else if (ult) { ult.end(); ult = null; } inScene = scene2; if (!scene2) flow = null; };
    const first2 = f => { if (f.placed === show) return false; f.placed = show; return true; };
    const moment = e => { if (!F || !worn) return; const f = F.cast[e[1]], [k] = e;
      if (k === 'ult' && f) { ult?.end(); ult = watchUlt(F, f, { pose: e[2], shape: e[3], el: e[4], finish: e[5], name: 'x' }); } else if (k === 'act' && f?.wild && /^(attack|heavy|special|shot|dodge|vanish)$/.test(e[2])) { if (e[2] === 'special') f.wild.left = Math.max(f.wild.left, 0.3); f.wild.act(e[2]); }
      else if (k === 'lock') startLock(F, e[1] ? 'blade' : ''); else if (k === 'locked') settle(F, f || null); else if (k === 'up' && f) { fx.dust(f.pos.clone().setY(0.05), 2.4); fx.ring(f.pos.clone().setY(0.06), f.colors[0], { size: 3.4, life: 0.5, width: 0.07 }); sound.play('burst', { level: 60 }); }
      else if (k === 'feast' && f) flow = { w: f, l: f.foe, c: [hex(e[2]), hex(e[3])], t: 0, n: 0 }; };
    // the soul streams from the one who fell into the one who stands
    const stream = dt => { flow.t += dt; if (flow.t > 7 || (flow.n -= dt) > 0) return; flow.n = 0.12; const u = (flow.t * 0.8) % 1, p = flow.l.pos.clone().setY(flow.l.pos.y + 0.5), q = flow.w.chest(V()); p.lerp(q, u).y += Math.sin(u * 3.14) * 0.9; fx.spray(p, flow.c, { n: 8, speed: 1.3, life: 0.7, gravity: -0.5 }); if (u > 0.9) { fx.flash(q, flow.c[0], 0.6); } };
    const beasts = (f, dt) => {
      const w = f.wild; if (f.isBeast && !w) { const race = f.form?.race; if (!race) return false; if (!beastReady(race)) { loadBeast(race).catch(() => {}); return false; } new wild.Wild(f); f.tamed = false; return true; }
      if (w && !f.isBeast) { w.end(); return false; } if (!w) return false; w.left = Math.max(0.05, f.energy); a.copy(f.goal).sub(f.pos).setY(0); const d = a.length(); w.step(dt, d > 0.25 && !w.hopT ? a.multiplyScalar(1 / Math.max(d, 1)) : null); if (f.wild) { f.pos.x += (f.goal.x - f.pos.x) * (1 - Math.exp(-dt * 6)); f.pos.z += (f.goal.z - f.pos.z) * (1 - Math.exp(-dt * 6)); } return true;
    };
    const tags = [];
    return {
      scene, fx, bodies, get ready() { return !!worn; }, get show() { return show; }, get fight() { return F; }, picture, moment, get far() { return far; },
      async stock(k) { await build(); if (bodies.length < k) await more(k); },
      take(s) { show = s; s.stage = this; worn = 0; first = true; skyOn = false; if (F) { F.sky.on = false; F.sky.at.set(0, 0, 0); fx.floor = undefined; fx.lift = null; F.cast = []; } build(); },
      leave() { sound.hush(); ult?.end(); ult = flow = null; wild?.clear(); if (F) { F.lock = F.realm = null; for (const f of F.all) techReset(f); F.sky.on = false; } fx.clear(); for (const n of bodies) { n.arms.tricks.clear(); if (n.form) n.powerDown(); if (n.fiend) { fiend(n, ''); n.dressKey = null; } n.show(false); } for (const t of tags) t.hidden = true; if (show) show.stage = null; show = null; worn = 0; },
      step(dt, cam, d) {
        far = d; const s = show; if (!F) return void build(); if (worn !== s.v) dress(s); if (!worn) return; base.copy(s.c.ring).add(F.sky.at); F.time += dt;
        if (!here) { const w = X().world, S1 = G.stage; hemi.color.copy(S1.hemi.color); hemi.groundColor.copy(S1.hemi.groundColor); hemi.intensity = S1.hemi.intensity; sun.color.copy(S1.sun.color); sun.intensity = S1.sun.intensity; const mid = F.hero.pos; sun.position.copy(mid).addScaledVector(w.sunDir, 7); sun.target.position.copy(mid); catcher.visible = !skyOn; sun.shadow.autoUpdate = far < 90; sun.castShadow = far < 90; }
        if (skyOn) setClothFloor(-1e6); try {
          lockTick(F, dt); for (const f of F.cast) { const n = f.n, k = 1 - Math.exp(-dt * 16), y0 = f.lift || 0; f.lift = y0 + ((f.tall || 0) - y0) * k; if (!f.goal) continue; if (beasts(f, dt)) continue; f.follow(dt); f.pos.y = f.lift; n.object.rotation.order = 'YXZ'; n.object.rotation.x += wrap((f.lean || 0) - n.object.rotation.x) * k; n.show(f.vis && !f.away && f.name !== EMPTY); n.fiend?.step(dt); if (n.arms.chain) n.arms.chain.root.position.copy(n.object.position); }
          if (flow) stream(dt); wild.fx.step(dt); fx.update(dt);
        } finally { setClothFloor(G.duel.fight.sky.on ? -1e6 : 0.02); }
        label(cam);
      },
      draw(renderer, camera) { if (!worn || !show || here) return; eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse); eye.position.copy(camera.position).sub(base); eye.quaternion.copy(camera.quaternion); eye.fov = camera.fov; eye.aspect = camera.aspect; renderer.render(scene, eye); },
      hush() { for (const t of tags) t.hidden = true; },
    };
    // name and health over everybody's head
    function label(cam) {
      const v = a, hide = !!document.querySelector('dialog[open]'); F.cast.forEach((f, i) => {
        let t = tags[i]; if (!t) { t = tags[i] = Object.assign(document.createElement('div'), { className: 'nametag soft foughttag' }); t.append(document.createElement('b'), document.createElement('i')); t.lastChild.append(document.createElement('u')); document.getElementById('tags').append(t); }
        v.copy(f.pos).add(base); v.y += (f.wild ? f.wild.H : 2.1) + 0.5 + Math.min(6, far * 0.012); v.project(cam); const on = !hide && f.vis !== undefined && !f.gone && (f.vis || f.hp > 0) && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; t.hidden = !on; if (!on) return;
        if (t.firstChild.textContent !== f.name) t.firstChild.textContent = f.name; t.classList.toggle('foe', !!f.side); t.lastChild.firstChild.style.transform = `scaleX(${clamp(f.hp / (f.full || 1000), 0, 1).toFixed(3)})`; t.style.transform = `translate(${((v.x + 1) / 2 * view.w - view.left).toFixed(1)}px,${((1 - v.y) / 2 * view.h).toFixed(1)}px) translate(-50%,-100%)`;
      }); for (let i = F.cast.length; i < tags.length; i++) tags[i].hidden = true;
    }
  };
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.foughttag[hidden]{display:none}.foughttag i{display:block;width:84px;height:9px;margin:3px auto 0;background:#0d0b14;border:2px solid #0d0b14;transform:skewX(-14deg);overflow:hidden}.foughttag u{display:block;height:100%;transform-origin:0 0;background:linear-gradient(90deg,#35e0e6,#d8ffff);transition:transform .15s}.foughttag.foe u{background:linear-gradient(90deg,#ff3355,#ffb3c0)}' }));

  let near = [];
  return {
    list, stages, hear, report, mates, crew,
    // the demon waves: how many friends are in the ring, and how many bodies each of them needs with their demons
    async team(ids, k) { mates.clear(); for (const id of ids) mates.add(id); while (crew.length < mates.size) crew.push(makeTheatre(true)); for (let i = 0; i < mates.size; i++) await crew[i].stock(k); },
    disband() { mates.clear(); for (const t of crew) if (t.show) t.leave(); },
    clear() { for (const s of list.values()) { lower(s); s.stage?.leave(); } list.clear(); on = false; told = ''; },
    at: (x, z) => [...list.values()].find(s => Math.hypot(s.c.ring.x - x, s.c.ring.z - z) < 16) || null, of: id => { if (mates.has(id)) return true; const s = list.get(id); return !!s?.stage?.ready; }, taken: id => { for (const s of list.values()) if (s.c.out.has(id)) return true; return false; },
    step(dt, cam) {
      const p = X().pos, now = performance.now(); near = []; for (const s of list.values()) { if (!others.has(s.id)) { hear({ k: 'off', id: s.id }); continue; } if (s.heard && now - s.heard > 9000 && !mates.has(s.id)) { s.pic = null; s.heard = 0; } s.far = Math.hypot(s.c.ring.x - p.x, s.c.ring.y - p.y, s.c.ring.z - p.z); if (mates.has(s.id)) { lower(s); s.stage ||= null; if (s.stage && !crew.includes(s.stage)) s.stage.leave(); if (!s.stage) crew.find(t => !t.show)?.take(s); s.stage?.step(dt, cam, 0); continue; } if (s.far < SEEN + 200) lift(s); else lower(s); if (!mates.size && s.far < SEEN && s.pic && !s.c.f.some(q => q.src?.[0] === '@' && q.src[1] === mine())) near.push(s); } near.sort((a, b) => a.far - b.far); near.length = Math.min(near.length, G.duel?.on ? 1 : MAX);
      for (const t of stages) if (t.show && !near.includes(t.show)) t.leave(); for (const s of near) { if (!s.stage) { let t = stages.find(t => !t.show); if (!t && stages.length < MAX) stages.push(t = makeTheatre()); if (!t) continue; t.take(s); } s.stage.step(dt, cam, s.far); }
    },
    draw(renderer, camera) { for (const s of near) s.stage?.draw(renderer, camera); }, hush() { for (const t of [...stages, ...crew]) t.hush(); },
  };
}
