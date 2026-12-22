// A duel as the player sees it: menu, bars, thumb stick, buttons and camera. The rules are in ninja-fight.js.
//   duel.offer({ title, text, name, palette, level, difficulty, worth, onStart, onEnd, onLeave })   opens the menu; leave out difficulty to let the player choose. worth: training points for a win, by difficulty
//   duel.update(dt, camera)     runs the fight and points the camera, in stage coordinates
import * as THREE from 'three';
import { FORMS, RIVAL } from './ninja-fighter.js';
import { SIGNATURES } from './ninja-specials.js';
import { Fight, COST } from './ninja-fight.js';
const $ = id => document.getElementById(id);
export const open = d => { d.show(); $('shade').hidden = false; }, shut = d => { d.close(); $('shade').hidden = !document.querySelector('dialog[open]'); };

export function makeDuel(G) {
  const { hero, rival, fx, sound, stage, view, touch, calm } = G; let on = false, foe = null, again = false, paused = false, bannerT = 0, shake = 0, clock = 0;
  const pad = { x: 0, y: 0, guard: false, charge: false }, keys = new Set(), held = new Set(), stick = new THREE.Vector2(), input = { move: new THREE.Vector3(), guard: false, charge: false }, H = ['h0', 'h1'].map(id => ({ name: $(id).querySelector('b'), lag: $(id).querySelector('.lag'), hp: $(id).querySelector('.hp .now'), en: $(id).querySelector('.en .now') }));
  const say = (t, s = 1.2) => { const b = $('banner').firstElementChild; b.textContent = t; b.classList.add('on'); bannerT = s; };
  const drop = () => { keys.clear(); held.clear(); Object.assign(pad, { x: 0, y: 0, guard: false, charge: false }); stick.set(0, 0); $('stick').firstElementChild.style.transform = ''; document.querySelectorAll('#acts .held').forEach(b => b.classList.remove('held')); };
  const formText = () => { const f = FORMS[G.level - 1]; $('mform').textContent = `Level ${f.rank}. ${f.name}`; };
  const menu = (title, text) => {
    drop(); $('mt').textContent = title; $('mp').textContent = text; $('mp').hidden = !text; formText(); $('mline').hidden = paused; $('begin').textContent = paused ? 'Keep fighting' : again ? 'Fight again' : 'Start'; $('leave').textContent = on ? 'Leave the fight' : 'Not now';
    $('diff').hidden = paused || foe.difficulty !== undefined; $('diff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === G.difficulty)); if (!$('menu').open) open($('menu'));
  };
  const onEvent = (type, who, d) => {
    const mine = who === fight.hero;
    if (type === 'ready') say('Ready', 1.3); if (type === 'fight') say('Fight!', 0.8); if (type === 'ko') say('K.O.', 2.2);
    if (type === 'special') say(SIGNATURES[d], 1.1); if (type === 'dodged' && mine) say('Dodged', 0.5); if (type === 'repel' && mine) say('Repelled!', 0.7);
    if (type === 'stage' && d.stage === 'burst') { say(d.form.name, 1.3); stage.tone.set(d.form.glow[0]); }
    if (type === 'result') { again = true; const D = foe.difficulty ?? G.difficulty, all = foe.worth[D], points = mine ? all : all * 0.25 * (1 - Math.max(0, fight.rival.hp) / 1000), extra = foe.onEnd?.(mine), up = G.training.add(points); if (up) { sound.play('appear'); formText(); } menu(mine ? 'You win!' : 'You lose', [extra, up ? `Level ${up} unlocked: ${FORMS[G.level - 1].name}!` : `+${Math.round(points)} training.`].filter(Boolean).join(' ')); }
  };
  const fight = new Fight({ hero, rival, fx, sound, onEvent, onShake: k => { shake = calm ? 0 : Math.max(shake, k); } });
  const camAt = new THREE.Vector3(), look = new THREE.Vector3(), f1 = new THREE.Vector3(), f2 = new THREE.Vector3(), f3 = new THREE.Vector3(), line = new THREE.Vector3(0, 0, 1), put = (el, k) => { el.style.transform = `scaleX(${Math.max(0, k).toFixed(3)})`; };
  const enter = () => {
    sound.unlock(); if (!on) foe.onStart?.(); on = true; rival.repaint(foe.palette || { ...RIVAL.palette }); rival.show(true); hero.aura.dim = 0.45; document.body.classList.add('fighting');
    const near = Math.round(G.training.might() * 300) - 8 + Math.floor(Math.random() * 20);      // a practice rival is about as strong as the player
    fight.start({ level: G.level, stats: G.training.stats(), difficulty: foe.difficulty ?? G.difficulty, rivalLevel: foe.level || Math.min(300, Math.max(1, near)) }); line.set(0, 0, 1); camAt.set(-1.6, 1.9, -6.5); look.set(0, 1, 0); stage.shadowSize(true);
  };
  const leave = () => {
    paused = false; if (!on) return; on = false; fight.stop(); drop(); hero.aura.dim = 1; document.body.classList.remove('fighting'); $('banner').firstElementChild.classList.remove('on'); $('combo').classList.remove('on'); stage.shadowSize(false); foe.onLeave?.();
  };
  $('diff').onclick = e => { if (e.target.dataset.d) { G.difficulty = +e.target.dataset.d; G.save(); $('diff').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === G.difficulty)); } };
  $('begin').onclick = () => { shut($('menu')); G.fullscreen(); if (paused) paused = false; else enter(); };
  $('leave').onclick = () => { shut($('menu')); if (on) leave(); else foe.onDecline?.(); };
  $('mpick').onclick = () => G.pickForm(formText);
  $('quit').onclick = () => { if ($('menu').open) shut($('menu')); leave(); };
  // thumb stick: touch anywhere on it and drag
  { const S = $('stick'), K = S.firstElementChild; let id = null; const at = e => { const r = S.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - r.left - R, dy = e.clientY - r.top - R; stick.set((view.turned ? dy : dx) / (R * 0.75), (view.turned ? dx : -dy) / (R * 0.75)); if (stick.length() > 1) stick.normalize(); K.style.transform = `translate(${stick.x * R * 0.6}px,${-stick.y * R * 0.6}px)`; };
    S.onpointerdown = e => { id = e.pointerId; try { S.setPointerCapture(id); } catch {} at(e); e.preventDefault(); }; S.onpointermove = e => { if (e.pointerId === id) at(e); }; S.onpointerup = S.onpointercancel = S.onlostpointercapture = e => { if (e.pointerId === id) { id = null; stick.set(0, 0); K.style.transform = ''; } }; }
  for (const b of $('acts').children) { const { k, h } = b.dataset; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} if (h) { held.add(h); b.classList.add('held'); } else fight.press(k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (h) { held.delete(h); b.classList.remove('held'); } }; b.onclick = e => { if (e.detail === 0 && k) fight.press(k); }; }
  const KEY = { KeyJ: 'attack', KeyK: 'heavy', KeyL: 'shot', KeyU: 'special', KeyI: 'vanish', KeyP: 'power', Space: 'dodge' };
  addEventListener('keydown', e => { if (!on || $('menu').open || e.metaKey || e.ctrlKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); if (KEY[e.code] && !e.repeat) fight.press(KEY[e.code]); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', drop);
  return {
    fight, input, held, stick, pad, drop, leave,
    pause() { if (!on || $('menu').open) return; paused = true; sound.charge(false); menu('Paused', ''); }, back() { $(paused ? 'begin' : 'leave').click(); }, get on() { return on; }, get foe() { return foe; },
    offer(o) { foe = o; again = paused = false; menu(o.title, o.text); },
    update(dt, camera) {
      if (paused) return;
      clock += dt; const K = (...c) => c.some(k => keys.has(k)) ? 1 : 0; let x = stick.x + pad.x + K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), y = stick.y + pad.y + K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown'); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      f1.copy(look).sub(camAt).setY(0).normalize(); f2.set(-f1.z, 0, f1.x); input.move.copy(f1).multiplyScalar(y).addScaledVector(f2, x); input.guard = held.has('guard') || pad.guard || !!K('ShiftLeft', 'ShiftRight'); input.charge = held.has('charge') || pad.charge || !!K('KeyC');
      fight.update(dt, input);
      const A = hero.object.position, B = rival.object.position, tall = view.w < view.h; f3.copy(B).sub(A).setY(0); const gap = f3.length(); if (gap > 0.6 && !fight.hero.away && !fight.rival.away) { const now = Math.atan2(line.x, line.z); let turn = Math.atan2(f3.x, f3.z) - now; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const w = now + turn * (1 - Math.exp(-dt * (Math.abs(turn) > 1 ? 7 : 3.6))); line.set(Math.sin(w), 0, Math.cos(w)); } f2.set(-line.z, 0, line.x);
      // behind the hero and off to one side, pulling back as the fighters separate
      const back = (tall ? 3.7 : 3.0) + Math.min(2.2, gap * 0.22), near = Math.max(0, 1 - Math.max(0, gap - 1) / 2.5), off = (tall ? 1.35 : 1.9) + near * (tall ? 1.35 : 1.5); f1.copy(A).addScaledVector(line, -back * (1 - 0.18 * near)).addScaledVector(f2, off).setY(1.75 + gap * 0.05); camAt.lerp(f1, 1 - Math.exp(-dt * 4.5)); f1.copy(A).lerp(B, 0.5).setY(1.0); if (gap > 4) f1.copy(A).addScaledVector(line, 2 + (gap - 4) * 0.4).setY(1.0); look.lerp(f1, 1 - Math.exp(-dt * 7)); camera.position.copy(camAt); camera.lookAt(look);
      shake *= Math.exp(-dt * 7); camera.position.x += shake * 0.030 * Math.sin(clock * 61); camera.position.y += shake * 0.030 * Math.sin(clock * 73 + 1);
      const fov = tall ? 54 : 40; if (camera.fov !== fov || camera.zoom !== 1) { camera.fov = fov; camera.zoom = 1; camera.updateProjectionMatrix(); }
      [fight.hero, fight.rival].forEach((f, i) => { const h = H[i], n = i ? foe.name || 'Rival' : G.maker.name, t = f.form ? `${n}, ${f.form.name}` : n; if (h.name.textContent !== t) h.name.textContent = t; put(h.hp, f.hp / 1000); put(h.lag, f.shown / 1000); put(h.en, f.energy); h.hp.parentNode.classList.toggle('low', f.hp < 300); h.en.parentNode.classList.toggle('ready', f.energy >= COST.special / 100); });
      const me = fight.hero, pw = me.form ? 'Power down' : 'Power up', pb = $('acts').querySelector('[data-k=power]'); if (pb.textContent !== pw) pb.textContent = pw; for (const b of $('acts').children) { const c = COST[b.dataset.k]; b.classList.toggle('no', !!c && me.energy < c / 100 && !(b.dataset.k === 'power' && me.form)); }
      if (me.combo > 1) { $('combo').textContent = `${me.combo} hits`; $('combo').classList.add('on'); } else $('combo').classList.remove('on'); if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').firstElementChild.classList.remove('on');
    },
  };
}
