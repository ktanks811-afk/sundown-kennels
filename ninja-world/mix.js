// Two giant attacks smashed into one: which ones the player made, what they are called, and the page for it (Origins, Powers, Fuse attacks).
//   G.mixes.make('j88', 'j33', 'Moon Reaper')   costs coins, the first one is free; both attacks are kept
//   G.mixes.nameOf('m13233')                    the name the player gave it, or '' for anything else
//   G.mixes.fresh(id) / saw(id)                 has its cut scene (mix-scene.js) been seen in a real fight?
//   G.blender.part(changed)                     the page;  G.blender.pick(id) opens it on one of them next
// The ids and numbers are in art-names.js, how it looks is mixCast in arts.js. Saved in ninja-game-v1 as mixes. Online the ones on the power buttons travel with their names.
import { ARTLIST, AFTER, artOf, mixId, mixName } from './art-names.js';
import { mixNameOk, tidyMix, cleanMixes } from './own-name.js';
import { TECHS, SLOTS } from './techs.js';
import { hue } from './ninja-techfx.js';
const MOST = 60, el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids.filter(k => k || k === 0)); return e; };
const named = (a, b, turn = 0) => { for (let i = 0; i < 5; i++) { const s = tidyMix(mixName(a, b, turn + i)).trim(); if (mixNameOk(s)) return s; } return 'Twin Ruin'; };
// the three power buttons of a fight, to put a power on one of them
export const slotRow = (G, id, done) => el('div', { className: 'cxslots' }, ...Array.from({ length: SLOTS }, (_, i) => { const on = G.techs.list[i], b = el('button', { className: 'skill' }); if (on) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${TECHS[on].icon}"/></svg>`; b.setAttribute('aria-label', `Button ${i + 1}${on ? `, ${G.mixes.nameOf(on) || TECHS[on].name}` : ''}`); b.setAttribute('aria-pressed', on === id); b.onclick = () => { if (!G.techs.equip(id, i)) return; G.sound.play('appear'); done(i); }; return b; }));

export function makeMixes(G, kept) {
  const own = new Map(), read = s => { for (const q of Array.isArray(s) ? s : []) { const [id, name, seen] = Array.isArray(q) ? q : [], a = artOf(id); if (!a?.mix) continue; const was = own.get(id); own.set(id, { name: was?.name || (mixNameOk(name) ? name : named(...a.mix)), seen: !!(was?.seen || seen) }); if (own.size > MOST) own.delete(own.keys().next().value); } }; read(kept);
  const api = {
    get own() { return [...own.keys()].reverse(); }, has: id => own.has(id), nameOf: id => own.get(id)?.name || '',
    cost: id => { const a = artOf(id); return !a?.mix ? 0 : own.size ? 600 + 60 * (a.mix[0].at + a.mix[1].at) : 0; },
    make(a, b, name) { const id = mixId(a, b); if (!id || own.has(id) || own.size >= MOST || !G.techs.open(a) || !G.techs.open(b) || !mixNameOk(name)) return ''; const n = api.cost(id); if (n && !G.armory.pay(n)) return ''; own.set(id, { name, seen: false }); G.save(); return id; },
    rename(id, name) { if (!own.has(id) || !mixNameOk(name)) return false; own.get(id).name = name; G.save(); return true; },
    fresh: id => own.has(id) && !own.get(id).seen, saw(id) { if (!own.has(id)) return; own.get(id).seen = true; G.save(); },
    // what the others online get to know
    get line() { return cleanMixes(G.techs.list.filter(id => own.has(id)).map(id => `${id.slice(1)}|${own.get(id).name}`)); },
    keep: () => ({ mixes: [...own].map(([id, q]) => [id, q.name, q.seen ? 1 : 0]) }), join(s) { read(s?.mixes); },
  };
  return api;
}

const STYLE = `.blend .smout{height:auto;aspect-ratio:2.1;max-height:118px;width:100%;background:#1c1240}.blend .smout i{position:absolute;inset:0;width:100%;background-size:calc(var(--c)*100%) calc(var(--r)*100%);background-position:calc(var(--x)*100%) calc(var(--y)*100%)}.blend .smout i+i{clip-path:polygon(64% 0,100% 0,100% 100%,36% 100%)}.blend .smout::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,#0000 47%,#fff 48.5% 51.5%,#0000 53%);mix-blend-mode:screen}.blend .smout.dark i{filter:saturate(.35) brightness(.55)}
.blname{display:flex;gap:6px;margin-top:7px}.blname input{flex:1;min-width:0;height:46px;padding:0 10px;border:3px solid #0d0b14;border-radius:3px;background:#0d0b14;color:#fff;font:400 24px/1 Bangers,Impact,sans-serif;letter-spacing:.03em;-webkit-user-select:text;user-select:text}.blname input.bad{border-color:#ff4a6a;color:#ffb3c0}.blname input:focus{outline:0;border-color:#ffd23f}.blname button{flex:0 0 50px;min-height:46px;padding:0;border-radius:3px;background:#2b2735;font-size:22px}.blname svg{width:24px;height:24px;fill:#fff;vertical-align:middle}.blend #blgo{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:7px}.blend #blgo .cost{margin:0;width:auto}.blend #bltry{background:#2b2735;color:#fff}.blend .smslots .cx{color:#fff}.blname input.long{font-size:18px}`;
export function makeBlender(G) {
  document.head.append(el('style', { textContent: STYLE })); const { sound, motion } = G, M = G.mixes, picks = ['', '']; let slot = 0, seen = '', top = 0, typed = '', turn = 0;
  const face = a => { const i = el('i'); i.style.cssText = `background-image:url(codex/powers.webp);background-repeat:no-repeat;--c:15;--r:10;--x:${Math.floor(a.n / 10) / 14};--y:${(a.n % 10) / 9}`; return i; };
  const tile = (a, on) => { const b = el('button', { className: 'cx' }, face(a), el('b', { textContent: a.name })); b.style.setProperty('--a', hue(a.el)[0]); b.setAttribute('aria-label', a.name); b.setAttribute('aria-pressed', !!on); return b; };
  const part = changed => {
    const grid = el('div', { className: 'cxgrid' }), info = el('div', { className: 'cxinfo' }), root = el('div', { className: 'cxin smith blend' }, grid, info), said = (k, t) => { const e = el('p'); e.append(el('b', { textContent: `${k} ` }), t); return e; }, now = () => seen || mixId(...picks);
    const half = i => { const a = artOf(picks[i]), b = a ? tile(a) : el('button', { className: 'cx' }, el('span', { textContent: i ? 'Second attack' : 'First attack' })); b.dataset.slot = i; b.setAttribute('aria-pressed', slot === i); b.setAttribute('aria-label', `${i ? 'Second' : 'First'} attack${a ? `, ${a.name}` : ''}`); b.onclick = () => { slot = i; sound.play('dodge'); paint(); }; return b; };
    const detail = () => {
      const id = now(), f = artOf(id), has = M.has(id), kids = []; info.style.setProperty('--a', f ? hue(f.mix[1].el)[0] : '#ffd23f'); if (!seen) kids.push(el('div', { className: 'smslots' }, half(0), el('b', { textContent: '+' }), half(1)));
      if (f) {
        const [a, b] = f.mix, mine = has ? M.nameOf(id) : typed || named(a, b, turn), input = el('input', { id: 'blname', value: mine, maxLength: 20, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', ariaLabel: 'Name of the attack' }), dice = el('button', { ariaLabel: 'Another name' }), go = el('button', { className: 'go', id: 'blgo' }), poor = () => { const n = M.cost(id); return n > 0 && G.armory.coins < n; };
        const size = () => input.classList.toggle('long', input.value.length > 8); size(); const read = () => tidyMix(input.value).trim(), check = () => { const good = mixNameOk(read()); input.classList.toggle('bad', !good); if (!has) go.disabled = !good || poor(); return good; };
        input.oninput = () => { const s = tidyMix(input.value); if (s !== input.value) input.value = s; if (!has) typed = s; size(); check(); }; input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); }; input.onkeyup = e => e.stopPropagation();
        input.onblur = () => { scrollTo(0, 0); if (has && check() && read() !== M.nameOf(id)) { M.rename(id, read()); sound.play('draw'); changed?.(); const t = grid.querySelector(`[data-mix="${id}"] b`); if (t) t.textContent = read(); } input.value = has ? M.nameOf(id) : read() || named(a, b, turn); if (!has) typed = mixNameOk(typed.trim()) ? typed.trim() : ''; check(); };
        dice.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 3h18v18H3Zm5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm8 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-4-4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg>'; dice.onclick = () => { turn++; typed = ''; const s = named(a, b, turn); if (has) M.rename(id, s); sound.play('draw'); paint(); changed?.(); motion.slam(info.querySelector('#blname')); };
        kids.push(el('div', { className: `smout${has ? '' : ' dark'}` }, face(a), face(b)), el('div', { className: 'blname' }, input, dice));
        if (has) { if (G.techs.open(id)) { const t = el('button', { className: 'go', id: 'bltry', textContent: 'Try it' }); t.onclick = () => { seen = id; G.tryMix(id, () => {}); }; kids.push(el('p', { textContent: 'Put it on a power button:' }), slotRow(G, id, i => { paint(); changed?.(); motion.pop(info.querySelector('.cxslots').children[i]); }), t); } else kids.push(el('p', { className: 'need', textContent: `You need ${[...new Set([a, b].filter(x => !G.techs.open(x.id)).map(x => G.techs.blood(x.el) ? `level ${x.at}` : `${x.el} in your blood`))].join(' and ')} to use it.` })); }
        else { const n = M.cost(id); go.append('Fuse ', n ? el('span', { className: 'cost' }, el('em', {}, el('i', { className: 'coin' }), String(n))) : 'for free'); go.onclick = () => { const made = M.make(a.id, b.id, read()); if (!made) return void sound.play('empty'); typed = ''; turn = 0; seen = made; sound.play('fuse'); sound.play('burst', { level: 200 }); sound.play('win'); motion.burst(hue(a.el)[0], 1); motion.burst(hue(b.el)[0], 1); G.hero.play('Flourish'); paint(); changed?.(); motion.slam(info.querySelector('.smout')); }; kids.push(go); check(); }
        kids.push(said('First:', a.text), said('Then, out of it:', b.text), said(`${a.el}.`, AFTER[a.el]), a.el === b.el ? '' : said(`${b.el}.`, AFTER[b.el]), said('Damage', `${f.dmg}, energy ${f.cost}, again after ${f.cool} s`));
      } else kids.push(el('p', { textContent: ARTLIST.filter(a => G.techs.open(a.id)).length < 2 ? 'You need two giant attacks first. They open with your level, and with the elements in your blood.' : 'Pick two giant attacks. The first one strikes, and the second one breaks out of it. You keep both, and you name the new one.' }));
      info.replaceChildren(...kids.filter(Boolean)); };
    const paint = () => {
      top = grid.scrollTop || top; const L = [];
      if (M.own.length) L.push(el('h3', { textContent: 'Your fused attacks' }), ...M.own.map(id => { const [a, b] = artOf(id).mix, t = tile(a, seen === id); t.firstChild.after(face(b), el('u', { className: 'cut' })); t.querySelector('b').textContent = M.nameOf(id); t.setAttribute('aria-label', M.nameOf(id)); t.dataset.mix = id; t.classList.toggle('mine', G.techs.list.includes(id)); t.classList.toggle('shut', !G.techs.open(id)); t.onclick = () => { seen = id; sound.play('dodge'); paint(); }; return t; }), el('h3', { textContent: 'Your giant attacks' }));
      L.push(...ARTLIST.filter(a => G.techs.open(a.id)).map(a => { const n = picks.indexOf(a.id), t = tile(a, !seen && n >= 0); t.dataset.art = a.id; if (!seen && n >= 0) t.append(el('em', { textContent: n + 1 })); t.onclick = () => { seen = typed = ''; turn = 0; if (picks[1 - slot] === a.id) picks[1 - slot] = ''; picks[slot] = a.id; slot = 1 - slot; sound.play('draw'); paint(); }; return t; }));
      grid.replaceChildren(...L); grid.scrollTop = top; detail();
    };
    for (const i of [0, 1]) if (picks[i] && !G.techs.open(picks[i])) picks[i] = ''; if (seen && !M.has(seen)) seen = ''; paint(); queueMicrotask(() => { grid.scrollTop = top; grid.onscroll = () => { top = grid.scrollTop; }; }); return root;
  };
  return { part, pick(id) { if (!M.has(id)) return false; seen = id; top = 0; return true; } };
}
