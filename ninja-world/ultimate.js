// The ultimate maker on the home screen: pick a pose, an element, a shape and a finish, give it a name, and try it. Every pick is shown by the ninja.
//   G.ultimate.recipe      what the player made, or one that fits their element until they make their own; see ult.js
//   G.ultimate.open()      the screen; ult-fight.js plays the real thing. Saved in ninja-game-v1 as ult
import { MARK, hue, burst, V } from './ninja-techfx.js';
import { ELEMENTS, POSE_NAMES, SHAPE_NAMES, FINISH_NAMES, LONGEST, cleanUlt, cleanName, suggest, rivalUlt } from './ult.js';
import { SHAPES, FINISHES, gather, rune } from './ult-fx.js';
import { teachUlt, CHARGE, LEAVE } from './ult-moves.js';
import { holdAt, handsAt } from './ult-fight.js';
import { open, shut } from './duel.js';
const ICON = {
  signs: 'M12 2l3 6v5l4-3 2 2-6 8v2H9v-2l-6-8 2-2 4 3V8z', sky: 'M12 1a4 4 0 110 8 4 4 0 010-8zM4 4l4 7h8l4-7 2 1-4 9v8h-4v-6h-4v6H6v-8L2 5z', hip: 'M14 2a3 3 0 110 6 3 3 0 010-6zM10 9h7l1 6-3 1 2 7h-3l-3-7-4 7H4l5-9-2-1zM5 10a3 3 0 110 6 3 3 0 010-6z', float: 'M12 1a3 3 0 110 6 3 3 0 010-6zM2 7l7 2h6l7-2v3l-6 3-2 6h-4l-2-6-6-3zM6 21h12v2H6z', ground: 'M15 3a3 3 0 110 6 3 3 0 010-6zM13 9l4 4-2 6h4v2h-7l1-6-4-1-2 6H4l4-9zM2 21h20v2H2z', finger: 'M10 1h3v10l5 2v6l-3 4H9l-4-7 2-2 3 2z', roar: 'M12 6a5 5 0 110 10 5 5 0 010-10zM11 0h2v4h-2zM1 10h4v2H1zM19 10h4v2h-4zM4 2l3 3-2 1-3-3zM20 2l2 1-3 3-2-1zM6 23l3-6h6l3 6z', whirl: 'M12 3a9 9 0 019 9h-3a6 6 0 10-6 6v3a9 9 0 010-18zM12 8a4 4 0 11-4 4h3a1 1 0 102-1zM15 17l7 1-4 5z',
  beam: 'M5 7a5 5 0 014 2h14v6H9a5 5 0 11-4-8zM11 4h9v2h-9zM11 18h9v2h-9z', orb: 'M12 2a10 10 0 110 20 10 10 0 010-20zm-3 4a5 5 0 00-3 5l2 .4A4 4 0 0110 8z', rain: 'M3 1h2l1 9-2 4-2-4zM11 1h2l1 14-2 6-2-6zM19 1h2l1 9-2 4-2-4zM7 9h1l1 8-1.5 4L6 17zM16 9h1l1 8-1.500 4L15 17z', beast: 'M2 3l6 3 4-3 4 3 6-3-2 9-5 4-1 6h-4l-1-6-5-4zm5 6l1 2 3 1zm10 0l-4 3 3-1z', blade: 'M20 1l3 3L10 17l2 2-2 2-3-3-4 5-2-2 5-4-3-3 2-2 2 2z', storm: 'M2 2h20v3H2zM4 7h16v3H4zM7 12h11v3H7zM9 17h6v2H9zM11 21h3v2h-3z', fist: 'M4 6h4v5H4zM9 4h4v7H9zM14 5h4v6h-4zM19 7h3v5h-3zM3 12h19v5l-4 6H8l-5-5z', quake: 'M12 1l4 14 3-7 3 13H2L5 9l3 6zM1 22h22v2H1z',
  boom: 'M12 0l2 7 6-4-3 6 7 3-7 2 3 7-6-4-2 7-2-7-6 4 3-7-7-2 7-3-3-6 6 4z', hole: 'M12 7a5 5 0 110 10 5 5 0 010-10zM1 14c2-5 6-6 6-6s-2 3-1 5c4 4 12 2 16-3 1 4-6 9-13 9-4 0-8-2-8-5z', shatter: 'M2 2l8 3-3 6zM12 1l10 1-7 8zM23 5v9l-6-3zM6 13l5-2 1 6-7 6zM14 13l8 4-3 6-6-1zM1 8l3 5-3 5z', cuts: 'M1 5L22 1 2 7zM1 13L23 7 2 15zM1 21l21-7L3 23zM5 1l4 22L7 1zM16 1l4 22-6-22z', pillar: 'M8 0h8v17H8zM4 4h2v13H4zM18 4h2v13h-2zM1 19h22v4H1z', seal: 'M12 1a11 11 0 110 22 11 11 0 010-22zm0 2a9 9 0 100 18 9 9 0 000-18zm0 1l7 12H5zm0 4l-3.500 6h7zM5 9h14l-7 12z',
};
const PARTS = [['pose', 'Pose', POSE_NAMES], ['el', 'Element', null], ['shape', 'Shape', SHAPE_NAMES], ['finish', 'Finish', FINISH_NAMES]];

export function makeUltimate(G, kept) {
  const $ = id => document.getElementById(id), { hero, sound, motion, fx } = G, make = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
  let own = null, named = false, roll = 0, tab = 'pose', on = false, act = 0; const read = s => { const r = cleanUlt(s); if (r) { own = r; named = !!s.named; } }; read(kept);
  const recipe = () => own || rivalUlt('first', G.power);

  // ---------- the ninja shows what was picked, in front of itself and small
  const dir = V(), side = V(), spot = V(), SIZE = 0.24;
  const show = part => {
    if (!on) return; const r = recipe(), me = ++act, C = hue(r.el), n = hero, o = n.object, still = () => on && me === act; fx.clear(); dir.set(0, 0, 1).applyQuaternion(o.quaternion); side.set(-dir.z, 0, dir.x); spot.copy(o.position).addScaledVector(dir, 1.05).addScaledVector(side, 0.55).setY(0); G.stage.tone.set(C[0]);
    const base = { el: r.el, colors: C, dir: spot.clone().sub(o.position).setY(0).normalize(), side: side.clone(), size: SIZE, hands: out => holdAt(n, r.pose, out) }, [charge, release] = teachUlt(n, r.pose, r.shape), at = () => ({ ...base, from: handsAt(n, V()), to: spot.clone().setY(1.2 * SIZE), floor: spot.clone(), beat: () => {} });
    const rest = t => fx.later(t, () => { if (still()) n.play('Idle'); }), finish = () => { if (!still()) return; const F = FINISHES[r.finish]; F.make(fx, at()); fx.later(F.blow, () => { if (!still()) return; sound.special(r.el, 'land'); G.dojo.jolt(0.8); motion.burst(C[1], 0.5); }); };
    n.rest = 'Idle'; n.speed = 1;
    if (part === 'pose' || part === 'el') { n.play(charge); sound.play('gather', { level: 60 }); gather(fx, { ...base, size: 0.8 }, CHARGE, () => !still()); if (part === 'el') { rune(fx, r.el, o.position.clone().addScaledVector(dir, -1).setY(1.45), o.position.clone().addScaledVector(dir, 5).setY(1.45), 1.5, CHARGE, C); burst(fx, r.el, o.position.clone().addScaledVector(dir, 0.5).setY(1.3), 1); sound.special(r.el, 'cast'); } rest(CHARGE); }
    if (part === 'shape') { const S = SHAPES[r.shape]; n.play(release); sound.play('dash'); fx.later(Math.max(0, LEAVE - S.prep), () => { if (!still()) return; S.make(fx, at()); sound.special(r.el, 'cast'); }); fx.later(Math.max(LEAVE, S.prep) + S.travel, () => { if (still()) { G.dojo.jolt(0.6); sound.play('heavy'); } }); rest(1.4); }
    if (part === 'finish') { n.play(release); fx.later(LEAVE, finish); rest(1.6); }
  };

  // ---------- the screen
  const input = $('ultname'), grid = $('ultgrid'), tabs = $('ulttabs');
  const icon = k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); s.append(p); return s; };
  const edit = change => { own = { ...recipe(), ...change }; if (!named) own.name = suggest(own, roll); G.save(); };
  tabs.append(...PARTS.map(([k, label]) => { const b = make('button', { textContent: label }); b.dataset.tab = k; b.onclick = () => { tab = k; sound.play('dodge'); paint(true); }; return b; }));
  const paint = fresh => {
    const r = recipe(), C = hue(r.el), box = $('ultimate'); box.style.setProperty('--a', C[0]); box.style.setProperty('--b', C[1]); if (document.activeElement !== input) input.value = r.name; input.classList.toggle('long', r.name.length > 15); for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    if (fresh) { const names = PARTS.find(p => p[0] === tab)[2]; grid.dataset.tab = tab; grid.replaceChildren(...(names ? Object.keys(names) : ELEMENTS).map(k => { const b = make('button'); b.dataset.pick = k; if (names) b.append(icon(k), make('span', { textContent: names[k] })); else { const [x, y] = hue(k); b.style.setProperty('--x', x); b.style.setProperty('--y', y); b.setAttribute('aria-label', k); b.append(make('b', { textContent: MARK[k], ariaHidden: 'true' })); } b.onclick = () => { if (recipe()[tab] !== k) edit({ [tab]: k }); paint(); motion.pop(b, 1.15); show(tab); }; return b; })); }
    for (const b of grid.children) b.setAttribute('aria-pressed', b.dataset.pick === recipe()[tab]);
  };
  input.maxLength = LONGEST; input.oninput = () => { const s = cleanName(input.value); if (s !== input.value) input.value = s; named = !!s.trim(); edit(named ? { name: s.trim() } : {}); }; input.onblur = () => { input.value = recipe().name; }; input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); }; input.onkeyup = e => e.stopPropagation();
  $('ultdice').onclick = () => { input.blur(); named = false; const was = recipe().name; for (let i = 0; i < 9 && recipe().name === was; i++) { roll++; edit({}); } sound.play('draw'); paint(); motion.slam(input); };
  const enter = () => { if (on || !G.grind.open('ult')) return; if (hero.form) hero.powerDown(); on = true; document.body.classList.add('posing'); G.framing = 0.22; G.dojo.home(); hero.arms?.show(false); paint(true); open($('ultimate')); input.blur(); show('el'); };
  const leave = () => { if (!on) return; on = false; act++; fx.clear(); document.body.classList.remove('posing'); G.framing = 0; hero.arms?.show(true); hero.rest = 'Idle'; hero.play('Idle'); G.dojo.home(); };
  $('hult').onclick = enter; $('ultout').onclick = () => { shut($('ultimate')); leave(); }; $('ultimate').addEventListener('close', leave);
  $('ulttry').onclick = () => { if (!own) edit({}); shut($('ultimate')); leave(); G.tryUlt(enter); };
  return { get recipe() { return recipe(); }, get on() { return on; }, open: enter, keep: () => own ? { ult: { ...own, named } } : {}, join(s) { read(s?.ult); if (on) paint(true); } };
}
