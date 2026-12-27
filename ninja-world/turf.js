// A dojo that belongs to somebody: the claim, the gang's sign over the door, the humans who walk in and ask to be trained, and the pupils at their dummies. What they are is in pupils.js.
//   const turf = makeTurf(G, X, P)     X: explore, P: pupils
//   turf.here                          number of the dojo the player is in, or -1
//   turf.accept(p), turf.refuse()      the answer to whoever stands there waiting
//   turf.changed(p, race)              they have just eaten a soul: it is shown
//   turf.line                          the claimed dojos for the line, '025'
// Online everybody sees the signs of the others; a dojo the player has claimed always wears the own one.
import * as THREE from 'three';
import { cutout } from './cutout.js';
import { loadNinja, FORMS } from './ninja-fighter.js';
import { Arms } from './ninja-arms.js';
import { teach } from './poses.js';
import { HOUSE, pointsFor } from './pupils.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, HITS = ['Jab', 'Cross', 'Hook', 'Roundhouse', 'Kick', 'Uppercut'], HEX = /^#[0-9a-f]{6}$/i;
// where the pupils of one dojo train: two at the outer dummies, one on the mat
const POST = [[-7.5, -3.6, Math.PI, 0], [7.5, -3.6, Math.PI, 2], [11, 5, -Math.PI / 2, -1]], EDGE = [[-15, -4], [15, -4], [15, 6], [-15, 6]];

export function makeTurf(G, X, P) {
  const halls = X.hall.all, { world, base, pos } = X, signs = new Map(), pool = [], btn = Object.assign(document.createElement('button'), { id: 'pudojo', hidden: true }); document.getElementById('whud').append(btn);
  let here = -1, near = -1, look = 0, making = false, guest = null, wait = 8, act = null, watch = null, told = -1;

  // ---------- whose it is
  const crew = () => { const c = G.online?.social?.data?.crew; if (c && HEX.test(c.c1) && HEX.test(c.c2)) return { name: c.name, tag: c.tag, c1: c.c1, c2: c.c2 }; const n = G.maker?.name || 'Ninja'; return { name: n, tag: n.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'NIN', c1: '#7a2ad0', c2: '#ffd23f' }; };
  const ownerOf = i => { if (P.halls.has(i)) return crew(); for (const o of G.online?.joined ? [...G.online.others.values()].sort((a, b) => a.id - b.id) : []) if (o.me.turf?.includes(i)) { const c = o.me.crew; return c && HEX.test(c.c1) && HEX.test(c.c2) ? { name: String(c.name || o.me.name), tag: String(c.tag), c1: c.c1, c2: c.c2 } : { name: o.me.name, tag: o.me.name.slice(0, 4).toUpperCase(), c1: '#3f7bff', c2: '#ffffff' }; } return null; };
  const cloth = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const word = (x, t, cx, cy, size, wide) => { x.font = `400 ${size}px Bangers,Impact,sans-serif`; const k = Math.min(1, wide / x.measureText(t).width); x.save(); x.translate(cx, cy); x.scale(k, 1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size * 0.2; x.strokeStyle = '#0d0b14'; x.strokeText(t, 0, 0); x.fillStyle = '#fff'; x.fillText(t, 0, 0); x.restore(); };
  const sign = (i, c) => {
    const key = c ? JSON.stringify(c) : '', had = signs.get(i); if ((had?.key || '') === key) return; if (had) { had.g.removeFromParent(); had.g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); signs.delete(i); } if (!c) return;
    const g = new THREE.Group(), d = halls[i], two = (x, w, h) => { x.fillStyle = c.c1; x.fillRect(0, 0, w, h); x.fillStyle = c.c2; x.beginPath(); x.moveTo(w * 0.62, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(w * 0.38, h); x.fill(); }, plane = (w, h, map, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cutout(new THREE.MeshBasicMaterial({ map, alphaTest: 0.4 }))), back = new THREE.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; back.position.z = -0.03; m.add(back); m.position.set(x, y, z); g.add(m); return m; };      // readable from inside as well
    plane(8.8, 2.2, cloth(704, 176, (x, w, h) => { two(x, w, h); word(x, c.name, w / 2, h / 2 + 6, 124, w - 60); }), 0, 10.1, 14.4);
    const flag = cloth(256, 384, (x, w, h) => { x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h - 60); x.lineTo(w / 2, h); x.lineTo(0, h - 60); x.clip(); two(x, w, h); word(x, c.tag, w / 2, h * 0.42, 130, w - 40); }); const waves = [-12, 12].map(x => plane(3.6, 5.4, flag, x, 5.3, 13.7));
    g.position.set(d.x, d.y, d.z); world.group.add(g); signs.set(i, { key, g, waves });
  };

  // ---------- the bodies. Clothes and blood change only when they have to
  const keyOf = p => `${p.id}|${p.souls.length}|${P.stageOf(p)}|${p.weapon}`, bodyFor = p => {
    let b = pool.find(b => b.p === p); if (b) return b; b = pool.find(b => !b.p); if (!b) { if (making || pool.length > HOUSE) return null; making = true; loadNinja(null, { from: G.hero, moves: G.hero }).then(n => { n.show(false); n.travel = false; G.stage.scene.add(n.object); new Arms(n, G.stage.scene); teach(n); pool.push({ n, p: null, key: '', at: V(), yaw: 0, t: 0 }); }).catch(console.error).finally(() => { making = false; }); return null; }
    if (!P.lookOf(p)) return null; b.p = p; b.key = ''; b.t = 0.5 + R(); return b;
  };
  const free = b => { b.p = null; b.key = ''; b.n.onHit = b.n.onStage = null; if (b.n.form || b.n.transforming) b.n.powerDown(); b.n.show(false); };
  const show = (b, dt, moving = false) => {
    const { n, p, at } = b, k = keyOf(p); if (b.key !== k) { b.key = k; P.wear(n, p); n.arms.equip(p.weapon, { quiet: true }); n.aura.dim = 0.5; n.rest = 'Idle'; n.play('Idle'); n.show(true); }
    if (moving !== b.moving) { b.moving = moving; n.rest = moving ? 'Run' : 'Idle'; n.play(n.rest); } const o = n.object; let turn = b.yaw - o.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); o.rotation.set(0, o.rotation.y + turn * (1 - Math.exp(-dt * 9)), 0); n.travel = false; n.speed = 1; n.update(dt); o.position.copy(at).sub(base); if (n.arms.chain) n.arms.chain.root.position.copy(o.position);
  };
  const face = (b, q) => { b.yaw = Math.atan2(q.x - b.at.x, q.z - b.at.z); };

  // ---------- somebody comes up the steps
  const come = d => { const p = { id: 1 + Math.floor(R() * 9e8), xp: 0, bond: 0, souls: [], job: 'train', style: 'steady', weapon: 'fists', hall: halls.indexOf(d), at: Date.now(), won: 0, lost: 0 }; p.weapon = P.whoIs(p).weapon; p.xp = pointsFor(1 + Math.floor(R() * Math.max(1, G.training.level / 3))); guest = { p, d, at: V(d.x + (R() - 0.5) * 3, d.y - 4, d.z + 28), to: V(d.x - 3 + R() * 6, d.y, d.z + 7), walk: true }; guest.at.y = world.floorAt(guest.at.x, guest.at.z, d.y + 1); };
  const drill = (b, i, dt) => { const [x, z, yaw, k] = POST[i], d = halls[near], n = b.n; b.at.set(d.x + x, d.y, d.z + z); const q = Math.hypot(pos.x - b.at.x, pos.z - b.at.z); if (act?.p === b.p) { face(b, pos); return show(b, dt); } if (q < 3.4) face(b, pos); else { b.yaw = yaw; if ((b.t -= dt) < 0 && n.current === 'Idle') { b.t = 0.15 + (R() < 0.25 ? 1.4 : 0) * R(); n.play(HITS[Math.floor(R() * HITS.length)]); } } n.onHit = k < 0 ? null : h => { const t = d.dummies[k]; if (q >= 3.4) d.knock(t, b.at, /Kick|house|Upper/.test(h.move) ? 6 : 3.5); if (q < 14 && q >= 3.4) G.sound.strike(null, 'hit'); }; show(b, dt); };

  // ---------- the button at the bottom: claim, talk, or see everybody
  const usable = () => near >= 0 && !G.duel?.on && !X.market.on && !X.playing && !X.titans.on && !X.beast.on && !G.story?.on && !G.online?.dueling && !document.querySelector('dialog[open]');
  const cue = () => {
    if (here < 0 || !usable()) return null; if (!P.halls.has(here)) { const need = P.NEED[Math.min(P.halls.size, P.NEED.length - 1)], ok = G.training.level >= need; return { text: ok ? 'Claim this dojo' : `Claim at level ${need}`, shut: !ok, go: () => ok ? claim(here) : G.sound.play('guard') }; }
    let best = null, far = 3.6; for (const b of pool) if (b.p && b.key) { const q = Math.hypot(b.at.x - pos.x, b.at.z - pos.z); if (q < far && !(guest?.p === b.p && guest.walk)) { far = q; best = b.p; } }
    if (guest && !guest.walk && (best === guest.p || !best && Math.hypot(guest.at.x - pos.x, guest.at.z - pos.z) < 9)) return { text: `Talk to ${P.whoIs(guest.p).name}`, go: () => { X.halt(guest.at); P.open(guest.p); } };
    return P.list.length ? { text: best ? P.whoIs(best).name : 'My fighters', go: () => { if (best) X.halt(pool.find(b => b.p === best).at); P.open(best?.id); } } : null;
  };
  btn.onclick = () => cue()?.go();
  const claim = i => { P.halls.add(i); G.save(); const c = crew(), d = halls[i], q = V(d.x, d.y + 0.1, d.z); sign(i, c); G.sound.play('gong'); G.sound.play('roar', { level: 160, depth: 0.4 }); G.motion.burst(c.c1, 1); X.hoop?.(V(0, 1, 0), 9); G.fx.ring(q.clone().sub(base), c.c1, { size: 9, life: 0.9 }); G.fx.ring(q.clone().sub(base), c.c2, { size: 13, life: 1.2 }); X.banner(halls[i].name, `Belongs to ${c.name} now`); wait = 4; };

  return {
    get here() { return here; }, get guest() { return guest; }, pool, ownerOf, get line() { return [...P.halls].sort().join(''); }, call() { wait = 0; }, claim,
    badge: () => G.online?.social?.badge(crew()) || '', fresh(p) { const b = pool.find(b => b.p === p); if (b) b.key = ''; },
    accept(p) { if (guest?.p !== p) return; guest = null; p.hall = here; P.list.push(p); G.save(); G.sound.play('win'); X.banner(P.whoIs(p).name, 'is your pupil now'); wait = 40 + R() * 40; }, refuse() { const b = pool.find(b => b.p === guest?.p); if (b) { G.fx.vanish(b.at.clone().sub(base), '#ffffff'); free(b); } guest = null; wait = 25 + R() * 25; },
    changed(p, race) { act = { p, race, t: 0, step: 0 }; const b = pool.find(b => b.p === p); if (b) { const d = halls[near], a = Math.atan2(d.x - b.at.x, d.z + 2 - b.at.z); pos.set(b.at.x + Math.sin(a) * 3.4, b.at.y, b.at.z + Math.cos(a) * 3.4); X.halt(b.at); X.setLook(a + Math.PI + 0.5, -0.06); } },
    step(dt) {
      if (watch !== P.list.length) { watch = P.list.length; } if ((look -= dt) < 0) { look = 0.4; near = here = -1; let far = 110; halls.forEach((d, i) => { if (d.lost) return; const q = Math.hypot(d.x - pos.x, d.z - pos.z); if (q < far) { far = q; near = i; } if (d.inside(pos, 2)) here = i; }); if (!document.body.classList.contains('world')) near = here = -1; for (let i = 0; i < halls.length; i++) if (!halls[i].lost) sign(i, ownerOf(i)); if (here < 0) told = -1; else if (P.halls.has(here) && told !== here && !G.duel?.on) { told = here; for (const t of P.settle().slice(0, 2)) X.banner(t, ''); } }
      const time = performance.now() / 1000; for (const s of signs.values()) s.waves.forEach((m, i) => { m.rotation.x = 0.06 * Math.sin(time * 1.7 + i); m.rotation.y = 0.05 * Math.sin(time * 1.1 + i * 2); });
      const d = near >= 0 && P.halls.has(near) ? halls[near] : null, duel = !!G.duel?.on, inside = duel && d && X.dueling && Math.hypot(X.dueling.x - d.x, X.dueling.z - d.z) < 2, out = !d || duel && !inside || X.playing || G.story?.on;
      const want = out ? [] : P.list.filter(p => p.hall === near && p.job === 'train').slice(0, HOUSE); if (guest && (out || duel && !inside || guest.d !== d)) guest = null; for (const b of pool) if (b.p && !want.includes(b.p) && b.p !== guest?.p) free(b);
      if (!out) want.forEach((p, i) => { const b = bodyFor(p); if (!b) return; if (inside) { if (G.duel.foe?.spar && G.duel.foe.name === P.whoIs(p).name || G.duel.foe?.me?.name === P.whoIs(p).name) return b.n.show(false); b.n.show(true); b.hid = false; b.at.set(d.x + EDGE[i][0], d.y, d.z + EDGE[i][1]); face(b, d); b.n.onHit = null; return show(b, dt); } if (b.key) b.n.show(true); drill(b, i, dt); });
      // a new one every now and then, as long as there is room
      if (!out && !duel && here === near && !guest && !act && P.list.filter(p => p.hall === near).length < HOUSE && (wait -= dt) < 0) come(d);
      if (guest && !out) { const b = bodyFor(guest.p); if (b) { if (inside) { b.n.show(false); } else { if (guest.walk) { const q = guest.to, l = Math.hypot(q.x - guest.at.x, q.z - guest.at.z); if (l < 0.15) { guest.walk = false; show(b, 0.001); b.n.rest = 'Idle'; b.moving = false; b.n.play(b.n.moves.Win_bow ? 'Win_bow' : 'Idle'); G.sound.play('appear'); X.banner(P.whoIs(guest.p).name, 'wants to be trained'); } else { const s = Math.min(l, dt * 5.6); guest.at.x += (q.x - guest.at.x) / l * s; guest.at.z += (q.z - guest.at.z) / l * s; guest.at.y = world.floorAt(guest.at.x, guest.at.z, guest.at.y + 2.5); b.yaw = Math.atan2(q.x - guest.at.x, q.z - guest.at.z); } } b.at.copy(guest.at); if (b.key) b.n.show(true); if (!guest.walk) face(b, pos); show(b, dt, guest.walk); } } }
      // a soul goes in: they strain, burst, and stand there in the new blood and their form
      if (act) { const b = pool.find(b => b.p === act.p), g = act.race.glow; act.t += dt; if (!b || out) act = null; else { const at = b.at.clone().sub(base).setY(b.at.y - base.y + 1); if (act.step === 0) { act.step = 1; b.key = keyOf(b.p); b.n.rest = 'PowerUp'; b.n.play('PowerUp'); G.sound.play('gather', { level: 200 }); } else if (act.step === 1) { if (R() < dt * 26) G.fx.spray(at, g, { n: 7, speed: 3.4, life: 0.5, gravity: 0 }); if (act.t > 1.3) { act.step = 2; P.wear(b.n, b.p); b.n.arms.equip(b.p.weapon, { quiet: true }); b.n.rest = 'Idle'; b.n.transform(FORMS[P.actor(b.p).level - 1].level); G.fx.boom(at, g, 1.4); G.fx.ring(at.clone().setY(at.y - 0.95), g[0], { size: 5, life: 0.7 }); G.motion.burst(g[0], 1); G.sound.play('burst', { level: 240 }); G.sound.play('roar', { level: 220, depth: 0.7 }); X.banner(P.whoIs(b.p).name, `is ${P.bloodOf(b.p.souls)} now`); } } else if (act.t > 6) { b.n.powerDown(); act = null; } } }
      const c = cue(); btn.hidden = !c; if (c) { if (btn.textContent !== c.text) btn.textContent = c.text; btn.classList.toggle('shut', !!c.shut); }
    },
  };
}
