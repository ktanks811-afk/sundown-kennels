// The control layout: the player drags the touch buttons of fights and of the open world to where they want them, makes them bigger or fainter, or swaps the two hands.
//   G.layout.show()        opens the screen over the dojo (Origins, Settings, "Controls"), with the real buttons on it; every change is kept at once
//   G.layout.stick         where the world's stick rests, or null for its usual place: { x, y, size } in the screen's own measure
//   G.layout.keep()        for the save: { layout: { f: { attack: [x, y, size, strength] }, w: {} } }. Only what was moved is in it
// x and y are the middle of a button, counted from the left and top edge, or as a negative number from the right and bottom edge, whichever is nearer. So a layout fits other screens too.
// A button that is not in the save stands where index.html and the other files put it. A new button needs a line in ITEMS, or it cannot be moved.
import { TECHS } from './techs.js';
import { MARK } from './ninja-techfx.js';
const $ = id => document.getElementById(id), KNOWN = o => o && typeof o === 'object' && !Array.isArray(o), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const act = k => `#acts [data-k="${k}"]`;
const ITEMS = {
  f: { stick: '#stick', up: '#air [data-k=up]', fly: '#air [data-k=fly]', down: '#air [data-k=down]', guard: '#acts [data-h=guard]', charge: '#acts [data-h=charge]', ...Object.fromEntries(['attack', 'heavy', 'shot', 'dodge', 'vanish', 'special', 'power', 'ult', 't:0', 't:1', 't:2', 't:swap', 'demon', 'bone'].map(k => [k, act(k)])), auto: '#auto', tag: '#tagb', duo: '#duob', swapt: '#swapt', bite: '#bite', turned: '#turned', swap: '#swap' },
  w: { stick: '#wpad', boost: '#boost', up: '#up', down: '#down', strike: '#strike', cast: '#cast', form: '#form', beast: '#beast', soul: '#soulgo', radio: '#dial', map: '#mini', lock: '#lockon', swap: '#swap' },
};
// what else is on the screen: it stays, and no button may lie on it. In a free fight the red lock button stands where Leave is in the others
const FIXED = { f: ['#quit'], w: ['#wtop', '#wboard', '#callout'] }, SHOWN = { f: ['#quit', '#hud'], w: ['#wtop', '#where', '#wboard', '#callout'] };
const MODE = { f: 'body.fighting', w: 'body.world:not(.fighting)' }, SIZE = [0.7, 1.7], FADE = [0.25, 1], TOUCHING = 2;
const flex = { '#turned': 'grid', '#dial': 'flex', '#wboard': 'flex', '#wtop': 'flex', '#hud': 'grid', '#pad': 'flex' };
const show = (m, list) => list.map(q => `body.laying.lay${m} #game ${q}{display:${flex[q] || 'block'}!important}`).join('');
const CSS = `#acts{margin-left:auto}
body.laying :is(#home0,#dock,#side,#card,#first){display:none!important}body.laying :is(#pad,#whud,#hud,#moves,#keys,#air,#team) button{animation-delay:0s!important}
body.layw #whud>*,body.layw #keys>*{display:none}${show('f', ['#pad', '#team', ...Object.values(ITEMS.f), ...SHOWN.f])}${show('w', ['#whud', '#moves', '#keys', ...Object.values(ITEMS.w), ...SHOWN.w])}
body.laying #moves{display:grid!important}body.laying #mini{background:url(mini.jpg) center/cover}body.layf #team{visibility:visible!important}
/* its place in the world, which index.html ties to being there */
body.layw #swap{top:112px;left:22px}body.laying #dial #radionext{display:block!important}
#game.gauging,#game.gauging *{animation:none!important;transition:none!important}
#lay{display:none;position:fixed;inset:0;left:calc(-1*var(--l));right:calc(-1*var(--r));z-index:3;touch-action:none;background:repeating-linear-gradient(100deg,#0000 0 46px,#0d0b1430 46px 48px)}body.laying #lay{display:block}
#layring{position:absolute;pointer-events:none;border:4px solid #ffd23f;border-radius:14px;box-shadow:0 0 0 3px #0d0b14,inset 0 0 0 2px #0d0b14;translate:-50% -50%}#layring.round{border-radius:50%}#layring.bad{border-color:#ff3355;background:#ff335560}#layring[hidden]{display:none}
#laybar{position:absolute;left:calc(var(--l) + 8px);top:8px;display:flex;align-items:center;gap:7px;height:56px;padding:0 9px 0 0;background:linear-gradient(90deg,var(--glow) 0 6px,#0d0b14f5 6px);border-radius:3px;transition:opacity .12s;touch-action:none;animation:drop .3s cubic-bezier(.2,1.3,.4,1) backwards}#lay.busy #laybar{opacity:0;pointer-events:none}
#laybar button{min-height:46px;padding:0 11px;border-radius:3px;transform:skewX(-9deg);background:#2b2735}#laybar button[aria-pressed=true]{background:#fff;color:#0d0b14}#laybar .go{background:#ffd23f;color:#0d0b14}#laybar button:disabled{opacity:.35}
#laygrip{width:34px;height:56px;margin-left:6px;display:grid;place-items:center;touch-action:none;cursor:grab}#laygrip svg{width:16px;height:26px;fill:#cfc4f5;pointer-events:none}
.laydial{display:grid;gap:1px;width:92px;height:50px;align-content:center;font-size:15px;line-height:1;touch-action:none;cursor:pointer}.laydial>*{pointer-events:none}.laydial i{position:relative;display:block;height:20px}.laydial i::before{content:"";position:absolute;left:0;right:0;top:7px;height:7px;transform:skewX(-20deg);background:linear-gradient(90deg,var(--glow) calc(var(--k)*100%),#07060b 0)}.laydial u{position:absolute;top:0;left:calc(var(--k)*(100% - 20px));width:20px;height:20px;border-radius:50%;background:#fff;border:3px solid #0d0b14}.laydial[aria-disabled=true]{opacity:.35}
body.lefty #callout{left:calc(50% + 65px)}
@container(max-width:760px){#laybar{gap:4px;padding-right:5px}#laybar button{padding:0 7px;font-size:16px}.laydial{width:62px}#laygrip{width:24px;margin-left:5px}}
@media(prefers-reduced-motion:reduce){#laybar{animation:none}}`;

// only what makes sense comes out of a save
const read = L => {
  if (!KNOWN(L)) return null; const out = { f: {}, w: {} };
  for (const m of ['f', 'w']) for (const k in ITEMS[m]) { const v = L[m]?.[k]; if (Array.isArray(v) && v.length === 4 && v.every(Number.isFinite) && Math.abs(v[0]) < 4000 && Math.abs(v[1]) < 4000) out[m][k] = [Math.round(v[0]), Math.round(v[1]), clamp(v[2], ...SIZE), clamp(v[3], ...FADE)]; }
  return out;
};

export function makeLayout(G, kept) {
  const { view, sound, motion, game } = G, el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; }, body = document.body.classList;
  let own = read(kept), on = false, mode = 'f', spots = {}, picked = '', past = []; document.head.append(el('style', { textContent: CSS })); const sheet = el('style'); document.head.append(sheet);
  const wide = () => view.w - view.left - view.right, away = (v, all) => v < 0 || Object.is(v, -0) ? all + v : v, near = (v, all) => Math.round(v > all / 2 ? Math.min(-1, v - all) : v);

  // ---------- the player's places, as styles
  const edge = v => v < 0 ? `calc(100% - ${-v}px)` : `${v}px`, spot = v => `clamp(24px,${edge(v)},calc(100% - 24px))`;
  const paint = () => {
    let css = ''; for (const m of ['f', 'w']) for (const k in own?.[m] || {}) for (const at of on ? [`body.lay${m}`] : [MODE[m]]) {
      const [x, y, s, o] = own[m][k], q = ITEMS[m][k];
      css += `${at} #game#game ${q}{position:fixed;left:${spot(x)};top:${spot(y)};right:auto;bottom:auto;margin:0;translate:-50% -50%;--ks:${s};scale:${s}}${at} #game#game ${q}:active{scale:${(s * 0.93).toFixed(3)}}`;
      // whatever else fades a button, such as too little energy, still does
      if (o < 1) css += `:where(${at} ${q}){opacity:${o}}:where(${at}) #acts button.no:where(${q}){opacity:${(o * 0.45).toFixed(2)}}`;
    }
    // a button that has left its row leaves its place in it empty, so the others stay where they are
    if (css) css = `@container(orientation:landscape){${css}#keys{transform:none!important}#moves{grid-template-rows:repeat(3,minmax(62px,auto))}${[1, 2, 3].map(n => `#moves button:nth-child(${n}){grid-row:${n}}`).join('')}${own.w.map ? '#mapword{display:none}' : ''}${own.w.radio ? '#dial:not(.on) #radionext{display:block;visibility:hidden}' : ''}}`;
    sheet.textContent = css; const s = own?.w.stick; body.toggle('lefty', !!s && s[0] < 0);
  };

  // ---------- where everything is now, in the measure of the space between the camera cutouts
  const place = e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, p = { clientX: x, clientY: y }, k = +getComputedStyle(e).scale || 1; return { x: view.x(p) - view.left, y: view.y(p), w: e.offsetWidth, h: e.offsetHeight, s: k, round: getComputedStyle(e).borderTopLeftRadius === '50%' }; };
  const gauge = () => { game.classList.add('gauging'); spots = {}; for (const k in ITEMS[mode]) { const e = document.querySelector(ITEMS[mode][k]); if (e) spots[k] = { ...place(e), o: own?.[mode][k]?.[3] ?? 1 }; } blocks = FIXED[mode].map(q => document.querySelector(q)).filter(e => e?.offsetWidth).map(place); game.classList.remove('gauging'); };
  let blocks = [];

  // how deep two of them lie in each other
  const depth = (a, b) => {
    const aw = a.w * a.s / 2, ah = a.h * a.s / 2, bw = b.w * b.s / 2, bh = b.h * b.s / 2, dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    if (a.round && b.round) return aw + bw - Math.hypot(dx, dy); if (!a.round && !b.round) return Math.min(aw + bw - dx, ah + bh - dy);
    const [c, r, w, h] = a.round ? [aw, 0, bw, bh] : [bw, 0, aw, ah], ox = dx - w, oy = dy - h; return ox <= 0 && oy <= 0 ? c + Math.min(-ox, -oy) : c - Math.hypot(Math.max(ox, 0), Math.max(oy, 0)) + r;
  };
  const inside = p => { const w = p.w * p.s / 2, h = p.h * p.s / 2; p.x = clamp(p.x, w + 2, wide() - w - 2); p.y = clamp(p.y, h + 2, view.h - h - 2); return p; };
  const free = (k, p) => !blocks.some(b => depth(p, b) > TOUCHING) && !Object.entries(spots).some(([n, b]) => n !== k && depth(p, b) > TOUCHING);
  // two buttons on top of each other would lose presses, so a button that is let go on another slides to the nearest free place
  const settle = (k, p) => { if (free(k, inside(p))) return p; for (let r = 4; r < 260; r += 4) for (let i = 0, n = Math.ceil(r / 2) + 8; i < n; i++) { const a = i / n * Math.PI * 2, q = inside({ ...p, x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r }); if (free(k, q)) return q; } return null; };

  // ---------- the screen
  const word = (t, p) => el('button', { textContent: t, ...p }), ring = el('div', { id: 'layring', hidden: true }), grip = el('div', { id: 'laygrip', innerHTML: '<svg viewBox="0 0 16 26" aria-hidden="true"><circle cx="3" cy="3" r="3"/><circle cx="13" cy="3" r="3"/><circle cx="3" cy="13" r="3"/><circle cx="13" cy="13" r="3"/><circle cx="3" cy="23" r="3"/><circle cx="13" cy="23" r="3"/></svg>' });
  const tabs = [['f', 'Fight'], ['w', 'World']].map(([m, t]) => { const b = word(t); b.dataset.lay = m; b.onclick = () => turn(m); return b; }), flip = word('Swap sides', { id: 'layflip' }), undo = word('Undo', { id: 'layundo' }), reset = word('Reset', { id: 'layreset' }), done = word('Done', { id: 'laydone', className: 'go' });
  const dial = (name, [a, b], get, set) => {
    const d = el('div', { className: 'laydial', tabIndex: 0 }, el('span', { textContent: name }), el('i', {}, el('u'))); d.setAttribute('role', 'slider'); d.setAttribute('aria-label', name); let id = null, before = null;
    d.show = () => { const p = spots[picked], v = p ? get(p) : 1; d.style.setProperty('--k', (v - a) / (b - a)); d.setAttribute('aria-disabled', !p); d.setAttribute('aria-valuenow', Math.round(v * 100)); d.setAttribute('aria-valuemin', a * 100); d.setAttribute('aria-valuemax', b * 100); };
    const to = v => { if (set(clamp(Math.round(v * 20) / 20, a, b))) store(); frame(); }, at = e => { const r = d.getBoundingClientRect(), k = view.turned ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, w = d.offsetWidth; to(a + (b - a) * (k * w - 10) / (w - 20)); };
    d.onpointerdown = e => { if (!spots[picked] || id !== null) return; e.preventDefault(); id = e.pointerId; before = copy(); try { d.setPointerCapture(id); } catch {} at(e); }; d.onpointermove = e => { if (e.pointerId === id) at(e); }; d.onpointerup = d.onpointercancel = d.onlostpointercapture = e => { if (e.pointerId !== id) return; id = null; remember(before); };
    d.onkeydown = e => { const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!n || !spots[picked]) return; e.preventDefault(); const was = copy(); to(get(spots[picked]) + n * 0.05); remember(was); }; return d;
  };
  const size = dial('Size', SIZE, p => p.s, s => { const p = spots[picked], q = settle(picked, { ...p, s }); if (!q) return false; Object.assign(p, q); return true; }), fade = dial('Strength', FADE, p => p.o, o => { spots[picked].o = o; return true; });
  const bar = el('div', { id: 'laybar' }, grip, ...tabs, size, fade, flip, undo, reset, done), root = el('div', { id: 'lay' }, ring, bar); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Control layout'); game.insertBefore(root, $('flash'));

  const copy = () => JSON.stringify(own), remember = was => { if (was !== copy()) { past.push(was); if (past.length > 60) past.shift(); G.save(); } frame(); };
  // the place of the picked button goes into the save
  const store = (k = picked) => { const p = spots[k]; own ||= { f: {}, w: {} }; own[mode][k] = [near(p.x, wide()), near(p.y, view.h), +p.s.toFixed(2), +p.o.toFixed(2)]; paint(); };
  const frame = (bad = false) => {
    const p = spots[picked]; ring.hidden = !p; if (p) { ring.style.cssText = `left:${p.x + view.left}px;top:${p.y}px;width:${p.w * p.s + 14}px;height:${p.h * p.s + 14}px`; ring.className = `${p.round ? 'round' : ''}${bad ? ' bad' : ''}`; }
    size.show(); fade.show(); for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.lay === mode); undo.disabled = !past.length; reset.disabled = !own || !Object.keys(own[mode]).length;
  };
  // the powers and the second weapon have no picture before the first fight
  const faces = () => { [0, 1, 2].forEach(i => { const p = document.querySelector(`${act(`t:${i}`)} path`); if (!p.getAttribute('d')) p.setAttribute('d', TECHS[G.techs.list[i] || Object.keys(TECHS)[i]].icon); }); G.armory.refresh(); const u = document.querySelector(`${act('ult')} b`); if (!u.textContent) u.textContent = MARK[G.ultimate.recipe.el]; const s = document.querySelector(`${act('t:swap')} canvas`); if (!body.contains('fighting')) G.armory.paint(s, (G.armory.second || G.armory.weapon).id); if (!$('callout').textContent) $('callout').textContent = 'Fight'; };
  const turn = m => { if (m === mode) return; mode = m; picked = ''; sound.play('dodge'); dress(); };
  const dress = () => { body.toggle('layf', on && mode === 'f'); body.toggle('layw', on && mode === 'w'); paint(); if (on) { gauge(); frame(); } };
  const go = (was, then) => { then(); past.push(was); paint(); gauge(); if (!spots[picked]) picked = ''; frame(); G.save(); };
  undo.onclick = () => { if (!past.length) return; own = JSON.parse(past.pop()) || { f: {}, w: {} }; sound.play('dodge'); paint(); gauge(); frame(); G.save(); };
  reset.onclick = () => { sound.play('down'); go(copy(), () => { own[mode] = {}; }); };
  // left hand and right hand change places in fights and in the world. The small map stays
  flip.onclick = () => { sound.play('dash'); go(copy(), () => { const now = mode; body.toggle('lefty'); for (const m of ['w', 'f']) { mode = m; body.toggle('layf', m === 'f'); body.toggle('layw', m === 'w'); gauge(); for (const k in spots) if (k !== 'map') spots[k].x = wide() - spots[k].x; for (const k in spots) if (k !== 'map') { if (blocks.concat(spots.map || []).some(b => depth(spots[k], b) > TOUCHING)) Object.assign(spots[k], settle(k, spots[k])); store(k); } } mode = now; body.toggle('layf', now === 'f'); body.toggle('layw', now === 'w'); }); };
  done.onclick = () => api.close();

  // ---------- dragging
  let drag = null; const at = e => ({ x: view.x(e) - view.left, y: view.y(e) }), under = p => { let best = '', low = 14; for (const [k, b] of Object.entries(spots)) { const d = -depth({ ...p, w: 0, h: 0, s: 1, round: true }, b); if (d < low) { low = d; best = k; } } return best; };
  root.addEventListener('pointerdown', e => {
    if (drag || e.target.closest('#laybar') && !e.target.closest('#laygrip')) return; e.preventDefault(); const p = at(e);
    if (e.target === grip) drag = { id: e.pointerId, bar: true, dx: p.x + view.left - bar.offsetLeft, dy: p.y - bar.offsetTop };
    else { picked = under(p); frame(); if (!picked) return; const s = spots[picked]; sound.play('dodge'); drag = { id: e.pointerId, dx: p.x - s.x, dy: p.y - s.y, x: p.x, y: p.y, from: { ...s }, was: copy(), moved: false }; }
    try { root.setPointerCapture(e.pointerId); } catch {}
  });
  root.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return; const p = at(e);
    if (drag.bar) { bar.style.left = `${clamp(p.x + view.left - drag.dx, view.left, view.w - view.right - bar.offsetWidth)}px`; bar.style.top = `${clamp(p.y - drag.dy, 0, view.h - bar.offsetHeight)}px`; return; }
    if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 5) return; drag.moved = true; root.classList.add('busy'); const s = spots[picked]; s.x = p.x - drag.dx; s.y = p.y - drag.dy; inside(s); store(); frame(!free(picked, s));
  });
  const drop = e => {
    if (e.pointerId !== drag?.id) return; const d = drag; drag = null; root.classList.remove('busy'); if (d.bar || !d.moved) return;
    const s = spots[picked], q = settle(picked, { ...s }); Object.assign(s, q || d.from); store(); if (d.was !== copy()) sound.play('guard'); remember(d.was);
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, drop);
  addEventListener('resize', () => { if (on) { drag = null; root.classList.remove('busy'); if (!api.fits) return api.close(); setTimeout(() => { if (on) { bar.style.cssText = ''; gauge(); frame(); } }, 60); } });

  const api = {
    get on() { return on; },
    // on a screen that is higher than wide the buttons stand in rows of their own
    get fits() { return view.w > view.h; },
    get stick() { const s = own?.w.stick; return s && api.fits ? { x: view.left + clamp(away(s[0], wide()), 24, wide() - 24), y: clamp(away(s[1], view.h), 24, view.h - 24), size: s[2] } : null; },
    show() { if (on || !api.fits) return; on = true; mode = 'f'; picked = ''; past = []; bar.style.cssText = ''; faces(); body.add('laying'); dress(); sound.play('bigswing'); },
    close() { if (!on) return; on = false; drag = null; root.classList.remove('busy'); body.remove('laying'); dress(); G.save(); sound.play('dodge'); },
    keep: () => own ? { layout: own } : {},
    // from another phone, unless there is one here already
    join(s) { if (!own && (own = read(s?.layout))) paint(); },
  };
  paint(); return api;
}
