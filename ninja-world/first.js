// The first start: name your ninja, dress them, choose their race (lineage.js), then open one free scroll that rolls a power.
//   first.start()    for a new player. Someone with a ninja but no power gets a button on the home screen that opens the scroll straight away
import { FORMS } from './ninja-fighter.js';
const $ = id => document.getElementById(id);

// Later elements really are stronger, so they are rarer. The numbers are chances out of 100, shared by the elements in the row.
export const ODDS = [
  { rarity: 'Common', chance: 55, color: '#2f7a4a', elements: ['Ember', 'Storm', 'Tide', 'Frost', 'Gale'] },
  { rarity: 'Rare', chance: 30, color: '#1f62b8', elements: ['Stone', 'Venom', 'Blossom', 'Lunar', 'Solar'] },
  { rarity: 'Epic', chance: 12, color: '#7a2cc4', elements: ['Void', 'Crystal', 'Crimson', 'Spirit'] },
  { rarity: 'Legendary', chance: 3, color: '#b3261e', elements: ['Dragon'] },
];
// A race leans the scroll: the elements in its blood are four times as likely as the others of the same rarity, and dragon blood finds the Dragon more often.
const rowsFor = likes => ODDS.map(o => ({ ...o, chance: likes.includes('Dragon') ? o.chance + ({ Common: -6, Legendary: 6 }[o.rarity] || 0) : o.chance })), weight = (e, likes) => likes.includes(e) ? 4 : 1;
export const chanceOf = (likes = []) => Object.fromEntries(rowsFor(likes).flatMap(o => { const all = o.elements.reduce((n, e) => n + weight(e, likes), 0); return o.elements.map(e => [e, o.chance * weight(e, likes) / all]); }));
export const rollPower = (random = Math.random, likes = []) => { let n = random() * 100; const L = Object.entries(chanceOf(likes)); return (L.find(([, c]) => (n -= c) < 0) || L[0])[0]; };
const rarityOf = el => ODDS.find(o => o.elements.includes(el)), firstForm = el => FORMS.find(f => f.element === el);
export const MARK = { Ember: '炎', Storm: '雷', Tide: '潮', Frost: '氷', Gale: '風', Stone: '岩', Venom: '毒', Blossom: '花', Lunar: '月', Solar: '陽', Void: '虚', Crystal: '晶', Crimson: '紅', Spirit: '霊', Dragon: '龍' };
const NAMES = ['Kazuro', 'Rengo', 'Shiro', 'Mizuki', 'Tarou', 'Akane', 'Hibari', 'Jinta', 'Yoru', 'Suzume', 'Daichi', 'Kohaku', 'Ryoma', 'Tsubaki', 'Arashi', 'Homura'];

const CSS = `#first{position:fixed;inset:0;z-index:1;pointer-events:none;display:none}body.first #first{display:block}body.first:not(.making) #home0,body.first #home0,body.first #dock,body.first #side,body.first #card{display:none}body.making #first{display:none}
#first>div{display:none}#first[data-step=name] .name,#first[data-step=scroll] .scroll,#first[data-step=done] .scroll{display:block}#first button,#first input{pointer-events:auto}#first p{margin:0}
#first .name{position:absolute;left:20px;top:12px;width:min(430px,54%);max-height:calc(100% - 20px)}#first .name h1{font-size:clamp(34px,6.4cqw,58px)}#first .name label{display:block;margin:10px 0 6px;font-size:20px}
#first .line{display:flex;gap:8px;flex-wrap:wrap}#first .line+.line{margin-top:10px}#first input{flex:1 1 150px;font:inherit;font-size:22px;height:50px;border-radius:6px;border:2px solid #1a1238;background:#fff;color:#1a1238;padding:0 12px;-webkit-user-select:text;user-select:text}#first .go{min-height:50px;font-size:21px}
#first .say{min-height:1.3em;margin-top:8px}
#roll{position:absolute;left:4%;top:50%;width:236px;height:290px;transform:translateY(-50%)}#roll .paper{position:absolute;left:14px;right:14px;top:50%;height:44px;transform:translateY(-50%);overflow:hidden;background:#f3e3bd;border:solid #1a1238;border-width:0 3px;box-shadow:inset 0 0 0 7px #f3e3bd,inset 0 0 0 9px #b98a4a;transition:height .5s cubic-bezier(.2,.8,.3,1)}#roll i{position:absolute;left:0;right:0;top:calc(50% - 34px);height:26px;border-radius:13px;background:linear-gradient(#a8462f,#d2643f 35%,#7c2c22);border:3px solid #1a1238;transition:top .5s cubic-bezier(.2,.8,.3,1);z-index:1}#roll i+i{top:calc(50% + 8px)}#roll i::before,#roll i::after{content:"";position:absolute;top:-1px;width:12px;height:22px;background:#ffd23f;border:3px solid #1a1238;border-radius:5px}#roll i::before{left:-10px}#roll i::after{right:-10px}
#roll.open .paper{height:246px}#roll.open i{top:0}#roll.open i+i{top:calc(100% - 26px)}#roll .strip{position:absolute;left:0;right:0;top:0;opacity:0;transition:opacity .2s}#roll.open .strip{opacity:1}
#roll .cell{height:246px;display:grid;align-content:center;justify-items:center;gap:4px;color:#1a1238;text-align:center}#roll .cell b{font:900 118px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif}#roll .cell span{font:400 34px/1 Bangers,Impact,sans-serif}
#first .side{position:absolute;right:16px;top:50%;transform:translateY(-50%);width:min(286px,36%);background:#1a1238eb;border-radius:12px;padding:16px;display:grid;gap:8px}#first .side h2{-webkit-text-stroke:0;font-size:34px}#first .side p{font-size:18px}#first .side button{width:100%}#first dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0;font-size:17px}#first dt{color:#ffd23f}#first dd{margin:0;text-align:right}
#first .tag{justify-self:start;border-radius:5px;padding:2px 10px;font-size:17px}#first .side.wait{visibility:hidden}#first button.alt{background:#33246b}
@container(max-height:350px){#roll{transform:translateY(-50%) scale(.92);transform-origin:0 50%}#first .side{padding:10px 14px;gap:6px}}
@container (orientation:portrait){#first .name{width:calc(100% - 40px)}#roll{left:50%;top:180px;transform:translate(-50%,-50%)}#first .side{right:16px;left:16px;width:auto;top:auto;bottom:20px;transform:none}}`;

export function makeFirst(G) {
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  document.head.append(el('style', { textContent: CSS }));
  const root = el('div', { id: 'first' }), step = s => { root.dataset.step = s; G.framing = s === 'name' ? -0.2 : 0; G.dojo.home(); };
  const finish = () => { document.body.classList.remove('first'); G.framing = 0; G.dojo.home(); refresh(); };

  // ---------- 1. the name
  const name = el('input', { id: 'firstname', type: 'text', maxLength: 16, autocomplete: 'off', placeholder: 'Name' }), say = el('p', { className: 'say soft' }); name.setAttribute('autocapitalize', 'words'); name.setAttribute('spellcheck', 'false'); say.setAttribute('role', 'status');
  const next = el('button', { className: 'go', textContent: 'Next' }), have = el('button', { textContent: 'I have a save', onclick: () => $('import').click() }), login = el('button', { id: 'firstlogin', textContent: 'Log in' }), app = el('button', { textContent: 'Get the app first', onclick: () => $('install').click() });
  const label = el('label', { className: 'soft', textContent: "What is your ninja's name?" }); label.htmlFor = name.id;
  const heading = el('h1', { className: 'big', textContent: 'Welcome, ninja' });
  root.append(el('div', { className: 'name' }, heading, label, el('div', { className: 'line' }, name, el('button', { textContent: 'Random name', onclick: () => { const others = NAMES.filter(n => n !== name.value); name.value = others[Math.floor(Math.random() * others.length)]; } })), el('div', { className: 'line' }, next, login, have, app), say));
  // an iPhone scrolls the page to show the box above the keyboard and can leave it there
  name.onblur = () => scrollTo(0, 0); name.onkeydown = e => { if (e.key === 'Enter') { name.blur(); next.click(); } };
  next.onclick = async () => {
    const chosen = name.value.trim(); if (!chosen) { say.textContent = 'Type a name, or tap Random name.'; return; }
    G.sound.unlock(); G.fullscreen(); next.disabled = true; say.textContent = 'Getting the clothes ready';
    try { await G.maker.show({ name: chosen, done: 'Next', onDone: () => G.kin.race ? scroll() : G.kin.first(scroll) }); say.textContent = ''; } catch (e) { console.error(e); say.textContent = 'The clothes did not load. Check your connection, then tap Next again.'; }
    next.disabled = false;
  };

  // ---------- 2. the clothes: the creator itself, which hands over to the scroll

  // ---------- 3. the scroll
  const strip = el('div', { className: 'strip' }), roll = el('div', { id: 'roll' }, el('i'), el('i'), el('div', { className: 'paper' }, strip)), side = el('div', { className: 'side' }); root.append(el('div', { className: 'scroll' }, roll, side)); G.game.append(root);
  const cell = e => el('div', { className: 'cell' }, el('b', { textContent: MARK[e], ariaHidden: 'true' }), el('span', { textContent: e }));
  const scroll = () => {
    roll.className = ''; side.className = 'side'; strip.replaceChildren(); strip.style.cssText = ''; step('scroll');
    side.replaceChildren(el('h2', { textContent: 'Your free scroll' }), el('p', { textContent: `It holds one power for ${G.maker.name}. Roll to find out which.` }), el('dl', {}, ...rowsFor(G.kin.likes()).flatMap(o => [el('dt', { textContent: o.rarity }), el('dd', { textContent: `${o.chance} in 100` })])), ...(G.kin.race ? [el('p', { id: 'leans', textContent: G.kin.likes().map(e => `${e} ${Math.round(chanceOf(G.kin.likes())[e])}`).join(', ') })] : []), el('button', { id: 'rollit', className: 'go', textContent: 'Roll', onclick: spin }));
  };
  const spin = () => {
    if (G.power) return; const power = rollPower(Math.random, G.kin.likes()), all = Object.keys(MARK), run = G.calm ? 1 : 24;
    // saved before the reel turns, so closing the game does not lose the power or give a second roll
    G.power = power; G.xp = 0; G.fresh = false; G.level = firstForm(power).level; G.save(); G.sound.unlock(); G.sound.play('gather');
    const cells = Array.from({ length: run }, (_, i) => all[(i * 4 + Math.floor(Math.random() * 3)) % 15]); strip.replaceChildren(...cells.map(cell), cell(power)); side.className = 'side wait'; roll.className = 'open';
    const H = 246, time = G.calm ? 400 : 3600, begin = performance.now() + 500; let at = 0, over = false;
    const land = () => { if (over) return; over = true; strip.style.transform = `translateY(${-run * H}px)`; reveal(); };
    const turn = now => { if (over) return; const u = Math.min(1, Math.max(0, (now - begin) / time)), y = run * (1 - (1 - u) ** 3.2); strip.style.transform = `translateY(${-y * H}px)`; if (Math.round(y) !== at) { at = Math.round(y); G.sound.play('guard'); } u < 1 ? requestAnimationFrame(turn) : land(); };
    requestAnimationFrame(turn); setTimeout(land, time + 1500);
  };
  const enter = el('button', { className: 'go', onclick: () => { finish(); $('enter').click(); } }), world = () => { enter.textContent = $('enter').textContent; }; new MutationObserver(world).observe($('enter'), { attributes: true, childList: true, characterData: true, subtree: true });
  const reveal = () => {
    const form = firstForm(G.power), o = rarityOf(G.power), tag = el('p', { className: 'tag', textContent: o.rarity }); tag.style.background = o.color; world(); step('done');
    G.sound.play(o.chance < 20 ? 'win' : 'gong'); G.motion.burst(); G.dojo.go(form.level);
    side.replaceChildren(tag, el('h2', { textContent: `${G.power} power` }), el('button', { className: 'alt', textContent: 'Try the special', onclick: e => { const b = e.target, ready = () => { if (!document.body.classList.contains('first')) return; if (G.hero.transforming) return setTimeout(ready, 100); b.disabled = false; G.dojo.special(); }; b.disabled = true; ready(); } }), enter, el('button', { className: 'alt', textContent: 'Train at the dojo', onclick: () => { finish(); $('drills').click(); } })); side.className = 'side';
  };

  // ---------- the home screen: a player from before the scroll existed still gets theirs
  const gift = $('gift'), refresh = () => { gift.hidden = !!G.power; G.training.paint(); G.dojo.show(G.level); };
  const start = () => {
    name.value = G.maker.outfit?.name || ''; say.textContent = ''; app.hidden = !G.fresh || $('install').hidden;
    document.body.classList.add('first'); step('name'); G.maker.load().catch(() => {});
  };
  new MutationObserver(() => { app.hidden = !G.fresh || $('install').hidden; }).observe($('install'), { attributes: true });
  // They already have a ninja, so one tap opens the scroll: no name, no clothes, no second button.
  gift.onclick = () => { document.body.classList.add('first'); scroll(); side.className = 'side wait'; setTimeout(spin, 350); }; refresh();
  return { start, refresh, get on() { return document.body.classList.contains('first'); }, finish };
}
