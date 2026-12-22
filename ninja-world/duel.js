// A duel as the player sees it: menu, bars, thumb stick, buttons and camera. The rules are in ninja-fight.js.
//   duel.offer({ title, text, name, palette, level, difficulty, worth, onStart, onEnd, onLeave })   opens the menu; leave out difficulty to let the player choose. worth: training points for a win, by difficulty; purse: coins, the same way; weapon, tool: what the rival carries, by id
//   duel.versus(foe)          starts at once against another player (online.js): foe.net carries the blows, onAgain asks for a rematch, note and gone change the last screen
//   duel.update(dt, camera)     runs the fight and points the camera, in stage coordinates
import * as THREE from 'three';
import { FORMS, RIVAL } from './ninja-fighter.js';
import { SIGNATURES } from './ninja-specials.js';
import { Fight, COST } from './ninja-fight.js';
import { flat } from './skills.js';
import { makeWreck } from './wreck.js';
import { bodyLook, rivalKin } from './lineage.js';
import { RACES, raceOf, formName } from './races.js';
import { formOf } from './ninja-forms.js';
import { nextForm } from './race-fight.js';
import { WEAPONS, TOOLS } from './ninja-weapons.js';
const $ = id => document.getElementById(id);
export const open = d => { d.show(); $('shade').hidden = false; }, shut = d => { d.close(); $('shade').hidden = !document.querySelector('dialog[open]'); };

export function makeDuel(G) {
  const { hero, rival, fx, sound, stage, view, touch, calm, motion } = G; const A0 = G.armory; let punch = 0, eyes = -99, hits = 0, orbit = null, wide = 0; let on = false, foe = null, again = false, paused = false, bannerT = 0, shake = 0, clock = 0, word = '', alone = false, grown = [], judging = false, staged = false;
  const pad = { x: 0, y: 0, guard: false, charge: false }, keys = new Set(), held = new Set(), stick = new THREE.Vector2(), input = { move: new THREE.Vector3(), guard: false, charge: false }, H = ['h0', 'h1'].map(id => ({ name: $(id).querySelector('b'), lag: $(id).querySelector('.lag'), hp: $(id).querySelector('.hp .now'), en: $(id).querySelector('.en .now') }));
  const say = (t, s = 1.2) => { const b = $('banner').firstElementChild; b.textContent = t; b.classList.add('on'); motion.slam(b); bannerT = s; };
  const drop = () => { keys.clear(); held.clear(); Object.assign(pad, { x: 0, y: 0, guard: false, charge: false }); stick.set(0, 0); $('stick').firstElementChild.style.transform = ''; document.querySelectorAll('#acts .held').forEach(b => b.classList.remove('held')); };
  const formText = () => { const f = FORMS[G.level - 1]; $('mform').textContent = `Level ${f.rank}. ${f.name}`; };
  const menu = (title, text) => {
    drop(); $('mt').textContent = title; if (alone || word) text = [text, word].filter(Boolean).join(' '); $('mp').textContent = text; $('mp').hidden = !text; $('begin').hidden = alone; $('begin').disabled = false; formText(); $('mline').hidden = paused || alone; $('begin').textContent = paused ? 'Keep fighting' : again ? 'Fight again' : 'Start'; $('leave').textContent = on ? 'Leave the fight' : 'Not now';
    $('fate').hidden = !judging; $('mgo').hidden = judging; $('diff').hidden = paused || foe.difficulty !== undefined; $('diff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === G.difficulty)); if (!$('menu').open) open($('menu'));
  };
  const onEvent = (type, who, d) => {
    const mine = who === fight.hero;
    if (type === 'ready') say('Ready', 1.3); if (type === 'fight') { say('Fight!', 0.8); motion.burst(); } if (type === 'ko') { say('K.O.', 2.2); motion.burst(); punch = 1.6; }
    if (type === 'damage' && d > 4) { motion.jolt(H[who.side].hp.parentNode, Math.min(1.6, 0.4 + d / 60)); punch = Math.max(punch, Math.min(1, d / 70)); }
    if (type === 'special') { say(SIGNATURES[d], 1.1); motion.burst(); } if (type === 'art') { say(d.art, 0.8); motion.burst(who.n.arms.color); } if (type === 'crash') { say('Smash!', 0.6); punch = 0.9; } if (type === 'clash') { say('Clash!', 0.6); punch = 0.8; } if (type === 'dodged' && mine) say('Dodged', 0.5); if (type === 'repel' && mine) say('Repelled!', 0.7);
    if (type === 'awaken') { say(raceOf(formOf(d).race).mark, 1.1); motion.burst(formOf(d).glow[0], 1); if (!calm) fight.stare(who); }
    if (type === 'trick' && mine) { say(d.name, 0.7); motion.burst(who.form.glow[0], 0.45); }
    if (type === 'risen') { say('Not yet', 1); motion.burst('#4dffc8', 1); punch = 1.2; }
    if (type === 'stage' && d.stage === 'burst') { say(d.form.name, d.form.race ? 1.8 : 1.3); motion.burst(d.form.race ? d.form.glow[0] : '#fff', d.form.race ? 1 : 0.75); if (d.form.race) punch = 1.4; stage.tone.set(d.form.glow[0]); }
    if (type === 'skill') { if (G.skills.use(d.k, d.n)) { if (!foe.net) fight.hero.ranks = G.skills.ranks(); grown = grown.filter(k => k !== d.k).concat(d.k); $('grow').replaceChildren(Object.assign(document.createElement('b'), { textContent: G.skills.name(d.k) }), Object.assign(document.createElement('span'), { textContent: G.skills.change(d.k) })); $('grow').classList.add('on'); motion.slam($('grow').firstChild); motion.burst(); sound.play('appear'); $('grow').dataset.t = clock + 2.4; } }
    // a rival who has read the player's move, see memory.js
    if (type === 'read') { say({ attack: 'Caught!', heavy: 'Behind you!', shot: 'Returned!', special: 'Too slow!', guard: 'Guard break!', vanish: 'Found you!', charge: 'No rest!', dodge: 'Got you!' }[d.k], 0.9); motion.burst(who.colors[0]); punch = Math.max(punch, 1.1); if (d.first || clock - eyes > 11) { eyes = clock; G.cutin.show(who.n, who.colors[0]); } }
    if (type === 'learn') { eyes = clock; G.cutin.show(who.n, who.colors[0]); G.cutin.words('I see how you fight now.', 1.5); } if (type === 'outwit') { say('Outsmarted!', 0.9); motion.burst(who.colors[0]); }
    if (type === 'down') { say(d === 1 ? 'One left' : `${d} left`, 0.9); motion.burst(); }
    if (type === 'pose') document.body.classList.add('won');
    if (type === 'result') { G.memory.end(mine); again = true; paused = false; const D = foe.difficulty ?? G.difficulty, all = foe.worth[D], points = mine ? all : all * 0.25 * (fight.gang ? fight.gang.beaten / fight.gang.total : 1 - Math.max(0, fight.rival.hp) / 1000), extra = foe.onEnd?.(mine), loot = mine && foe.loot ? A0.gather(foe.loot, false) : '', up = G.training.add(points), kin = G.kin.news().map(n => n.join(', ') + '.'), coins = Math.round((foe.purse?.[D] || 0) * (mine ? G.charms?.has('cat') ? 1.2 : 1 : 0.1)); if (coins) A0.earn(coins); if (up) { sound.play('appear'); motion.burst(); formText(); } if (mine && foe.once) alone = true; judging = mine && !!foe.fate && !foe.net && !foe.revenge; foe.fate = false; menu(mine ? 'You win!' : 'You lose', [extra, up ? `Level ${up} unlocked: ${FORMS[G.level - 1].name}!` : points >= 0.5 && `+${Math.round(points)} training.`, ...kin, coins && `+${coins} coins.`, loot, grown.length && `Ranked up: ${grown.map(G.skills.name).join(', ')}.`].filter(Boolean).join(' ')); }
  };
  const wreck = makeWreck({ scene: stage.scene, fx, sound });
  const fight = new Fight({ hero, rival, fx, sound, wreck, onEvent, onShake: k => { shake = calm ? 0 : Math.max(shake, k); } }); if (calm) fight.slowmo = () => {};
  const still = { busy: false, ready() {} }, camAt = new THREE.Vector3(), look = new THREE.Vector3(), f1 = new THREE.Vector3(), f2 = new THREE.Vector3(), f3 = new THREE.Vector3(), f4 = new THREE.Vector3(), f5 = new THREE.Vector3(), line = new THREE.Vector3(0, 0, 1), put = (el, k) => { el.style.transform = `scaleX(${Math.max(0, k).toFixed(3)})`; };
  const enter = () => {
    sound.unlock(); document.body.classList.remove('won'); if (!on) foe.onStart?.(); on = true; punch = hits = 0; orbit = null; rival.repaint(foe.palette || { ...RIVAL.palette }); rival.show(true); hero.aura.dim = 0.45; document.body.classList.add('fighting');
    A0.solo.end(); A0.holdOwn(); wide = 0; const armed = A0.weapon.id !== 'fists', any = L => L[Math.floor(Math.random() * L.length)]; if (A0.foe.chain) A0.foe.chain.root.position.set(0, 0, 0);
    // a practice rival brings a weapon when the player does
    A0.foe.steps = foe.net?.steps || null; A0.foe.equip(foe.purse && foe.weapon || (armed ? any(WEAPONS.slice(1)).id : 'fists'), { quiet: true }); if (A0.foe.chain) A0.foe.chain.root.position.set(0, 0, 0); fight.hero.tool = A0.tool; fight.rival.tool = foe.weapon ? TOOLS.find(t => t.id === foe.tool) || null : armed ? any([null, TOOLS[0], TOOLS[1]]) : null; A0.refresh();
    const near = Math.round(G.training.might() * 300) - 8 + Math.floor(Math.random() * 20);      // a practice rival is about as strong as the player
    wreck.set(foe.look || 'canyon'); grown = []; judging = false; const mineK = G.kin.fight(), theirs = foe.net ? foe.net.kin : !mineK ? null : foe.camp ? rivalKin(foe.camp.boss, foe.level) : foe.level ? rivalKin(foe.name, foe.level) : { race: any(RACES).id, rank: Math.min(30, Math.max(1, mineK.rank + Math.floor(Math.random() * 5) - 2)), path: 0, tier: 0, born: 0 };
    if (foe.net) rival.evolve(foe.net.body); else if (!foe.level) rival.evolve(bodyLook({ race: theirs?.race, stage: G.kin.stage })); const skill = foe.level ? 1 + Math.floor((FORMS[foe.level - 1].rank - 1) / 7) : G.skills.average;      // a practice rival is as practised as the player
    fight.start({ net: foe.net || null, ranks: G.skills.ranks(), rivalRanks: flat(skill), level: G.level, gang: foe.gang || null, kins: [G.kin.fight(), theirs], poses: [G.poses.id, foe.net?.pose || foe.pose || G.poses.random()], stats: G.training.stats(), difficulty: foe.difficulty ?? G.difficulty, rivalLevel: foe.level || Math.min(300, Math.max(1, near)) }); { const id = foe.mind || (!foe.net && !foe.gang && !foe.level ? 'dojo' : null), line = id && G.memory.say(id, fight.difficulty); G.memory.begin(fight, id, foe.grudge || 0); G.cutin.clear(); if (line) G.cutin.words(line, 2.1); if (!foe.net && G.charms?.has('gourd')) fight.hero.energy = 0.75; } A0.arms.tricks.ready(); A0.foe.tricks.ready(); line.set(0, 0, 1); camAt.set(-1.6, 1.9, -6.5); look.set(0, 1, 0); stage.shadowSize(true);
  };
  const leave = () => {
    paused = false; if (!on) return; on = false; G.cutin.clear(); fight.stop(); wreck.clear(); for (const a of [A0.arms, A0.foe]) a.tricks.act = null; drop(); hero.aura.dim = 1; document.body.classList.remove('fighting', 'hurt', 'won'); $('grow').classList.remove('on'); $('banner').firstElementChild.classList.remove('on'); $('combo').classList.remove('on'); stage.shadowSize(false); foe.onLeave?.();
  };
  $('diff').onclick = e => { if (e.target.dataset.d) { G.difficulty = +e.target.dataset.d; G.save(); $('diff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === G.difficulty)); } };
  $('begin').onclick = () => { if (foe.net && !paused) { $('begin').disabled = true; $('mp').hidden = false; $('mp').textContent = `Waiting for ${foe.name}`; return foe.onAgain(); } shut($('menu')); G.fullscreen(); if (paused) paused = false; else enter(); };
  // the rival is beaten: what happens to them decides the path
  const judge = way => { if (!judging) return; judging = false; const c = way === 1 ? ['#ffd45a', '#fffbe6'] : ['#e0123a', '#7a2ad0'], from = fight.rival.pos.clone().setY(0.5), to = hero.object.position.clone().setY(1.1); sound.play(way === 1 ? 'appear' : 'roar', { level: 90, depth: 0.8 }); motion.burst(c[0], 1); shake = calm ? 0 : 1;
    if (way === 1) { fx.ring(from.clone().setY(0.05), c[0], { size: 2.6, life: 0.8 }); fx.spray(from.clone().setY(0.6), c, { n: 34, speed: 2.4, gravity: -2.5, life: 1.3 }); } else for (let i = 0; i < 9; i++) fx.later(i * 0.05, () => { const a = from.clone().lerp(to, i / 8).setY(0.6 + Math.sin(i / 8 * 3.14) * 0.9); fx.spray(a, c, { n: 7, speed: 1.6, life: 0.7 }); fx.flash(a, c[1], 0.35); });
    const t = G.kin.fate(way); menu($('mt').textContent, t); }; $('mercy').onclick = () => judge(1); $('seize').onclick = () => judge(2);
  $('leave').onclick = () => { shut($('menu')); if (on) leave(); else foe.onDecline?.(); };
  $('mpick').onclick = () => G.pickForm(formText);
  $('quit').onclick = () => { if ($('menu').open) shut($('menu')); leave(); };
  // thumb stick: touch anywhere on it and drag
  { const S = $('stick'), K = S.firstElementChild; let id = null; const at = e => { const r = S.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - r.left - R, dy = e.clientY - r.top - R; stick.set((view.turned ? dy : dx) / (R * 0.75), (view.turned ? dx : -dy) / (R * 0.75)); if (stick.length() > 1) stick.normalize(); K.style.transform = `translate(${stick.x * R * 0.6}px,${-stick.y * R * 0.6}px)`; };
    S.onpointerdown = e => { id = e.pointerId; try { S.setPointerCapture(id); } catch {} at(e); e.preventDefault(); }; S.onpointermove = e => { if (e.pointerId === id) at(e); }; S.onpointerup = S.onpointercancel = S.onlostpointercapture = e => { if (e.pointerId === id) { id = null; stick.set(0, 0); K.style.transform = ''; } }; }
  for (const b of $('acts').children) { const { k, h } = b.dataset; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} if (h) { held.add(h); b.classList.add('held'); } else fight.press(k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (h) { held.delete(h); b.classList.remove('held'); } }; b.onclick = e => { if (e.detail === 0 && k) fight.press(k); }; }
  const swap = () => { if (!on) return G.explore?.ACT.swap(); if (!fight.hero.free || $('menu').open || A0.weapons.length < 2) return; const w = A0.nextWeapon(); A0.drawn(); fx.flash(hero.bone('RightHand', new THREE.Vector3()), A0.arms.color, 0.5); say(A0.arms.name, 0.8); }, swapTool = () => { if (!on || $('menu').open) return; const t = A0.nextTool(); fight.hero.tool = A0.tool; sound.play('throw'); say(t.name, 0.7); }; $('swap').onclick = swap; $('swapt').onclick = swapTool;
  const KEY = { KeyJ: 'attack', KeyK: 'heavy', KeyL: 'shot', KeyU: 'special', KeyI: 'vanish', KeyP: 'power', Space: 'dodge' };
  addEventListener('keydown', e => { if (!on || $('menu').open || e.metaKey || e.ctrlKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (!e.repeat && e.code === 'KeyQ') swap(); if (!e.repeat && e.code === 'KeyE') swapTool(); if (KEY[e.code] && !e.repeat) fight.press(KEY[e.code]); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', drop);
  return {
    fight, wreck, input, held, stick, pad, drop, leave, swap, swapTool,
    pause() { if (!on || $('menu').open) return; paused = true; drop(); sound.charge(false); menu(foe.net ? 'Leave the duel?' : 'Paused', ''); }, back() { $(paused ? 'begin' : 'leave').click(); }, get on() { return on; }, get foe() { return foe; },
    offer(o) { foe = o; again = paused = alone = false; word = ''; menu(o.title, o.text); },
    versus(o) { if ($('menu').open) shut($('menu')); foe = o; again = paused = alone = false; word = ''; enter(); },
    note(t) { word = t; if (again && $('menu').open && !$('begin').disabled) menu($('mt').textContent, ''); },
    gone(t) { word = t; alone = true; if (again && $('menu').open) menu($('mt').textContent, ''); },
    update(dt, camera) {
      if (paused && !foe.net) return;
      clock += dt; const K = (...c) => c.some(k => keys.has(k)) ? 1 : 0; let x = stick.x + pad.x + K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), y = stick.y + pad.y + K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown'); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      f1.copy(look).sub(camAt).setY(0).normalize(); f2.set(-f1.z, 0, f1.x); input.move.copy(f1).multiplyScalar(y).addScaledVector(f2, x); input.guard = held.has('guard') || pad.guard || !!K('ShiftLeft', 'ShiftRight'); input.charge = held.has('charge') || pad.charge || !!K('KeyC');
      fight.eye = camera; fight.update(dt, input); wreck.step(dt, camAt, hero.object.position);
      const T1 = A0.arms.tricks, them = fight.rival.n, T2 = them.arms?.tricks || still, many = fight.gang ? 0.9 : 0, A = f4.copy(T1.busy ? T1.anchor : hero.object.position), B = f5.copy(T2.busy ? T2.anchor : them.object.position), tall = view.w < view.h; f3.copy(B).sub(A).setY(0); const gap = f3.length(); if (gap > 0.6 && !fight.hero.away && !fight.rival.away) { const now = Math.atan2(line.x, line.z); let turn = Math.atan2(f3.x, f3.z) - now; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const w = now + turn * (1 - Math.exp(-dt * (Math.abs(turn) > 1 ? 7 : 3.6))); line.set(Math.sin(w), 0, Math.cos(w)); } f2.set(-line.z, 0, line.x);
      // behind the hero and off to one side, pulling back as the fighters separate
      wide += ((T1.busy || T2.busy ? 1 : 0) - wide) * (1 - Math.exp(-dt * 6));
      const back = (tall ? 3.7 : 3.0) + 1.5 * wide + many + A0.weapon.reach * 0.6 + Math.min(2.2, gap * 0.22), near = Math.max(0, 1 - Math.max(0, gap - 1) / 2.5), off = (tall ? 1.35 : 1.9) + near * (tall ? 1.35 : 1.5); f1.copy(A).addScaledVector(line, -back * (1 - 0.18 * near)).addScaledVector(f2, off).setY(1.75 + many * 0.5 + gap * 0.05); const done = !calm && fight.state === 'over' && fight.posed; if (!done) camAt.lerp(f1, 1 - Math.exp(-dt * 4.5)); f1.copy(A).lerp(B, 0.5).setY(1.0 + 0.4 * wide); if (gap > 4) f1.copy(A).addScaledVector(line, 2 + (gap - 4) * 0.4).setY(1.0); if (!done) look.lerp(f1, 1 - Math.exp(-dt * 7));
      if (!calm) {
        // the round opens on the rival's face, then swings back behind the hero; when it is over the camera circles the winner
        if (fight.state === 'ready' && fight.clock > 0.62) { const u = (1.5 - fight.clock) / 0.88; camAt.copy(B).addScaledVector(line, -1.95 - A0.foe.info.reach * 0.7 + u * 0.35).addScaledVector(f2.set(-line.z, 0, line.x), 0.9 - u * 0.5).setY(1.25 + u * 0.25); look.copy(B).setY(1.42); }
        if (done) { const W = fight.winner.pos; const face = fight.winner.n.object.rotation.y; orbit ??= Math.atan2(Math.sin(Math.atan2(camAt.x - W.x, camAt.z - W.z) - face), Math.cos(Math.atan2(camAt.x - W.x, camAt.z - W.z) - face)); orbit += (0.35 - orbit) * (1 - Math.exp(-dt * 2.4)); const turn = orbit + face + 0.25 * Math.sin(clock * 0.5); camAt.lerp(f1.set(W.x + Math.sin(turn) * 3.4, 0.95, W.z + Math.cos(turn) * 3.4), 1 - Math.exp(-dt * 3)); look.lerp(f1.copy(W).setY(1.15), 1 - Math.exp(-dt * 5)); }
      }
      // a first awakening: low in front while power gathers, close on the face as it breaks, then far back for the burst
      const S = fight.scene; if (S) {
        const n = S.who.n, o = n.object, u = n.current, shot = u.startsWith('Gather') ? 0 : u.startsWith('Strain') ? 1 : 2, big = formOf(S.who.into).gear?.giant ? 1.5 : 0, [turn, far, high, up] = [[0.95, 3.3, 0.5, 1.15], [-0.75, 1.75, 1.35, 1.5], [1.0, 4.9 + big, 0.7, 1.65 + big * 0.4]][shot]; if (S.shot !== shot) { S.shot = shot; S.s = 0; punch = shot === 2 ? 1.6 : 0.8; } S.s += dt;
        n.bone('Head', f2); if (shot !== 1) f2.set(o.position.x, up, o.position.z); const w = o.rotation.y + turn + S.s * 0.14, r = far - (shot === 2 ? -0.25 : 0.28) * S.s; f1.set(o.position.x + Math.sin(w) * r, shot === 1 ? f2.y - 0.1 : high, o.position.z + Math.cos(w) * r); if (S.s <= dt * 1.5) look.copy(f2); else look.lerp(f2, 1 - Math.exp(-dt * 9)); camAt.copy(f1); staged = true;
      } else if (staged) { staged = false; f1.copy(hero.object.position).addScaledVector(line, -3.4); f1.x += -line.z * 2.2; f1.z += line.x * 2.2; camAt.copy(f1).setY(1.8); look.copy(hero.object.position).lerp(them.object.position, 0.5).setY(1); }
      if (clock > +$('grow').dataset.t) $('grow').classList.remove('on');
      camera.position.copy(camAt); camera.lookAt(look);
      shake *= Math.exp(-dt * 7); camera.position.x += shake * 0.030 * Math.sin(clock * 61); camera.position.y += shake * 0.030 * Math.sin(clock * 73 + 1);
      if (!calm) camera.rotateZ(shake * 0.012 * Math.sin(clock * 47)); punch *= Math.exp(-dt * 8); const fov = (tall ? 54 : 40) * (1 - (calm ? 0 : 0.09 * punch)); if (camera.fov !== fov || camera.zoom !== 1) { camera.fov = fov; camera.zoom = 1; camera.updateProjectionMatrix(); }
      [fight.hero, fight.rival].forEach((f, i) => { const h = H[i], full = f.full || 1000, n = i ? fight.gang ? `${f.name}, ${fight.gang.left} left` : foe.name || 'Rival' : G.maker.name, t = f.form ? `${n}, ${f.form.name}` : n; if (h.name.textContent !== t) h.name.textContent = t; put(h.hp, f.hp / full); put(h.lag, f.shown / full); put(h.en, f.energy); h.hp.parentNode.classList.toggle('low', f.hp < full * 0.3); h.en.parentNode.classList.toggle('ready', f.energy >= f.cost('special')); });
      const me = fight.hero, pw = !me.form ? 'Power up' : nextForm(me) && me.energy >= me.cost('power') ? 'Awaken' : 'Power down', pb = $('acts').querySelector('[data-k=power]'); if (pb.textContent !== pw) pb.textContent = pw; for (const b of $('acts').children) { const c = COST[b.dataset.k] && me.cost(b.dataset.k); b.classList.toggle('no', !!c && me.energy < c && !(b.dataset.k === 'power' && me.form)); }
      document.body.classList.toggle('hurt', me.hp > 0 && me.hp < 300); if (me.combo > hits && me.combo > 1) motion.pop($('combo'), 1.4 + Math.min(1, me.combo * 0.08)); hits = me.combo; if (me.combo > 1) { $('combo').textContent = `${me.combo} hits`; $('combo').classList.add('on'); } else $('combo').classList.remove('on'); if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').firstElementChild.classList.remove('on');
    },
  };
}
