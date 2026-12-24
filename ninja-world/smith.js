// The page where two weapons become one, inside Origins (Weapons, Fuse weapons). The rules are in fuse.js.
//   G.smith.part(changed)        the page; changed() is called after something was fused or taken in hand
import { BASES } from './brands.js';
import { GIFTS } from './bond.js';
import { WEAPONS } from './ninja-weapons.js';
import { codeOf, costOf, halfOf, readCode, titleOf } from './fuse.js';
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids.filter(k => k || k === 0)); return e; };
const STYLE = `.smith .cx canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.smith .cx :is(i,canvas)+:is(i,canvas){clip-path:polygon(100% 0,100% 100%,0 100%)}.smith .cx :is(i,canvas):has(+:is(i,canvas)){clip-path:polygon(0 0,100% 0,0 100%)}.smith .cx .cut{position:absolute;inset:0;background:linear-gradient(to top left,#0000 48.5%,#fff 49% 51%,#0000 51.5%)}.smith .cx em{position:absolute;left:0;top:0;padding:0 7px;font:400 18px/1.25 Bangers,Impact,sans-serif;background:#ffd23f;color:#0d0b14}.smith h3{grid-column:1/-1;margin:0;font:400 20px/1.2 Bangers,Impact,sans-serif;letter-spacing:.03em;align-self:end}.cxin.smith .cxgrid{grid-auto-rows:auto}#smgo{display:flex;align-items:center;justify-content:center;gap:10px}#smgo .cost{margin:0;width:auto}.smith .cx>b{z-index:1}
.smslots{display:grid;grid-template-columns:1fr 26px 1fr;align-items:center;gap:4px}.smslots>b{font:400 30px/1 Bangers,Impact,sans-serif;text-align:center}.smslots .cx{width:100%;height:80px;background:#1e1b27!important}.smslots .cx[aria-pressed=true]{border-color:#ffd23f;box-shadow:0 0 14px #ffd23f80}.smslots .cx>span{position:absolute;inset:0;display:grid;place-content:center;font-size:15px;line-height:1.1;padding:4px}
.smout{position:relative;height:104px;margin-top:7px;border:3px solid #0d0b14;border-radius:8px;background:radial-gradient(circle at 50% 45%,color-mix(in srgb,var(--a) 60%,#1e1b27),#1c1240);overflow:hidden}.smout canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.smout.dark canvas{filter:brightness(0) drop-shadow(0 0 5px var(--a))}.smith .cxinfo h2{margin-top:6px!important}@media(max-height:430px){.smslots .cx{height:66px}.smout{height:84px}}`;
export function makeSmith(G) {
  document.head.append(el('style', { textContent: STYLE })); const { sound, motion } = G, plain = {}, pick = [0, 0]; let slot = 0, seen = 0, top = 0;
  const face = s => { const h = halfOf(s); if (h.brand) { const i = el('i'), n = h.brand; i.style.cssText = `background-image:url(codex/arms.webp);--c:11;--r:10;--x:${BASES.indexOf(n.base) / 10};--y:${n.kind / 9}`; return i; } const c = el('canvas', { width: 148, height: 156 }), src = plain[h.base] ||= G.armory.portrait({ base: h.base }); c.getContext('2d').drawImage(src, 0, 0, 148, 156); return c; };
  const called = s => { const h = halfOf(s); return h.brand?.name || WEAPONS.find(w => w.id === h.base).name; }, coin = n => el('span', { className: 'cost' }, el('em', {}, el('i', { className: 'coin' }), String(n)));
  const part = changed => {
    const grid = el('div', { className: 'cxgrid' }), info = el('div', { className: 'cxinfo' }), root = el('div', { className: 'cxin smith' }, grid, info), F = G.fuses; info.setAttribute('aria-live', 'polite');
    const said = (k, t) => { const e = el('p'); e.append(el('b', { textContent: `${k} ` }), t); return e; }, tile = (s, label, on) => { const b = el('button', { className: 'cx' }, face(s), el('b', { textContent: label })); b.style.setProperty('--a', halfOf(s).color); b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', !!on); return b; };
    const half = i => { const h = pick[i] && halfOf(pick[i]), b = pick[i] ? tile(pick[i], called(pick[i])) : el('button', { className: 'cx' }, el('span', { textContent: i ? 'Second weapon' : 'First weapon' })); b.dataset.slot = i; b.setAttribute('aria-pressed', !seen && slot === i); b.setAttribute('aria-label', `${i ? 'Second' : 'First'} weapon${h ? `, ${called(pick[i])}` : ''}`); b.onclick = () => { seen = 0; slot = i; sound.play('dodge'); paint(); }; return b; };
    const code = () => { if (seen) return seen; const a = halfOf(pick[0]), b = halfOf(pick[1]); return a && b ? codeOf(a.base, a.k, pick[1]) : 0; };
    const detail = () => {
      const c = code(), f = readCode(c), has = c && F.has(c), kids = []; info.style.setProperty('--a', f ? f.b.color : '#ffd23f'); if (!seen) kids.push(el('div', { className: 'smslots' }, half(0), el('b', { textContent: '+' }), half(1)));
      if (f) {
        const out = el('div', { className: `smout${has ? '' : ' dark'}` }), pic = F.picture(c), v = el('canvas', { width: pic.width, height: pic.height }); v.getContext('2d').drawImage(pic, 0, 0); out.append(v); const go = el('button', { className: 'go', id: 'smgo' }); kids.push(out, el('h2', { textContent: titleOf(c) }));
        if (has) { const now = F.carried(c); go.textContent = now ? 'In your hand' : 'Take it'; go.disabled = now; go.onclick = () => { F.use(c); sound.play('draw'); G.hero.play('Flourish'); paint(); changed?.(); }; }
        else { const n = costOf(c); go.append('Fuse ', coin(n)); go.disabled = G.armory.coins < n; go.onclick = () => { if (!F.make(c)) return void sound.play('empty'); seen = c; sound.play('clang'); sound.play('burst', { level: 160 }); sound.play('win'); motion.burst(f.b.color, 1); G.hero.play('Flourish'); paint(); changed?.(); motion.slam(info.querySelector('.smout')); }; }
        kids.push(go, said('Moves:', WEAPONS.find(w => w.id === f.a.base).name), said(`${GIFTS[f.a.base].name}.`, GIFTS[f.a.base].text), said(`${GIFTS[f.b.base].name}.`, GIFTS[f.b.base].text), ...[f.a, f.b].filter(h => h.brand).map(h => said(`${h.brand.called}.`, h.brand.text)));
      } else kids.push(el('p', { textContent: F.parts.length < 2 ? 'Get a second weapon first: in the shop, or from a strong fighter.' : 'Pick two different weapons. The first gives the moves, the second adds its blade and its gift. You keep both.' }));
      info.replaceChildren(...kids);
    };
    const paint = () => {
      top = grid.scrollTop || top; const a = halfOf(pick[0]), b = halfOf(pick[1]), L = [];
      if (F.own.length) L.push(el('h3', { textContent: 'Your fusions' }), ...[...F.own].reverse().map(c => { const f = readCode(c), t = tile(codePart(f.a), titleOf(c), seen === c), i2 = face(codePart(f.b)); t.firstChild.after(i2, el('u', { className: 'cut' })); t.dataset.code = c; t.classList.toggle('mine', F.carried(c)); t.onclick = () => { seen = c; sound.play('dodge'); paint(); }; return t; }), el('h3', { textContent: 'Your weapons' }));
      L.push(...F.parts.map(s => { const n = pick.indexOf(s), t = tile(s, called(s), !seen && n >= 0); t.dataset.part = s; if (!seen && n >= 0) t.append(el('em', { textContent: n + 1 })); t.onclick = () => { seen = 0; const h = halfOf(s), other = halfOf(pick[1 - slot]); if (other && other.base === h.base) pick[1 - slot] = 0; pick[slot] = s; slot = pick[1 - slot] ? slot : 1 - slot; sound.play('draw'); paint(); }; return t; }));
      grid.replaceChildren(...L); grid.scrollTop = top; detail();
    };
    if (!pick[0] && !seen) { const id = G.armory.weapon.id; if (F.on(id)) seen = F.on(id); else if (BASES.includes(id)) { pick[0] = F.parts.find(s => { const h = halfOf(s); return h.base === id && h.k === G.brands.on(id); }) || 0; slot = pick[0] ? 1 : 0; } }
    for (const i of [0, 1]) if (pick[i] && !F.parts.includes(pick[i])) pick[i] = 0; paint(); queueMicrotask(() => { grid.scrollTop = top; grid.onscroll = () => { top = grid.scrollTop; }; }); return root;
  };
  const codePart = h => 1 + BASES.indexOf(h.base) * 11 + h.k;
  return { part };
}
