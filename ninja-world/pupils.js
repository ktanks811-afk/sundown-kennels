// The fighters a player trains: humans who walk into a claimed dojo, get stronger, eat the souls they are told to eat, and in the end belong to the gang. turf.js is the dojo itself: the claim, the sign and the bodies.
//   G.pupils = makePupils(G, saved)
//   .list                      [{ id, xp, bond, souls: [{ race, el }], job, style, weapon, hall, at, won, lost }]; who somebody is (name, element, clothes) follows from the id, see cast.js
//   .actor(p)                  what duel.js needs to fight with them instead of the player (foe.me);  .wear(ninja, p) and .shed(ninja) dress somebody as them and back
//   .card(p)                   the same for the line, in the shape every player has there (cleanMe in api/online.js)
//   .mates()                   partners for tag.js;  .fought(fight, won) after such a fight
//   .pay(p, points, bond)      training and trust; returns what to say about it
//   .open(id)                  the screen
// Saved as pupils in ninja-game-v1.
import { FORMS } from './ninja-fighter.js';
import { statsFor } from './ninja-forms.js';
import { person, STYLES } from './cast.js';
import { cost, levelFor, TOP } from './train.js';
import { flat } from './skills.js';
import { rivalTechs } from './ninja-techs.js';
import { rivalUlt } from './ult.js';
import { bodyLook } from './lineage.js';
import { packKin } from './race-fight.js';
import { RACES, raceOf } from './races.js';
import { strainOf, strainName, plainSoul } from './strain.js';
import { WEAPONS } from './ninja-weapons.js';
import { open, shut } from './duel.js';
import { makeTurf } from './turf.js';
export const HOUSE = 3, FEED = 12, SOULS = [1, 4, 8, 12, 16];      // how many live in one dojo, pieces for one soul, and the level each further soul takes
const NEED = [1, 3, 6, 9, 12, 15], STYLE = { wild: 'Wild', steady: 'Steady', sly: 'Sly' }, JOBS = { train: 'Train', coins: 'Earn coins' }, IDLE = { most: 240, points: 5, coins: 1 };      // while they are alone: at most so many minutes count
const OWN = { cloth: ['#000', '#000', '#000'], hair: ['#000', '#000'], glow: '#35e0e6', eye: '#ffffff' };
const CSS = `#pupils{width:min(800px,calc(100% - 20px));height:min(480px,calc(100cqh - 16px));margin:auto;border-radius:14px;padding:10px 16px;gap:8px;overflow:hidden}#pupils h2{font-size:30px;flex:1}#pupils>.row{display:flex;gap:8px;align-items:center}#pupils button{border-radius:3px;transform:skewX(-7deg);min-height:44px}#pupils .go{background:#ffd23f;color:#0d0b14}
#pubody{flex:1;min-height:0;display:grid;grid-template-columns:190px 1fr;gap:14px}#pubody.new{grid-template-columns:1fr}#pulist,#puinfo{overflow-y:auto;overscroll-behavior:contain;display:grid;align-content:start;gap:7px;padding:2px 6px 8px}#pulist button{text-align:left;padding:4px 12px 4px 18px;line-height:1.1;background:linear-gradient(90deg,var(--el) 0 8px,#1e1b27 8px)}#pulist button[aria-pressed=true]{background:linear-gradient(90deg,var(--el) 0 8px,#fff 8px);color:#0d0b14}#pulist b{display:block;font:400 22px/1.05 Bangers,Impact,sans-serif;letter-spacing:.03em}#pulist span{font-size:15px}
#puinfo .name{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#puinfo .name b{font:400 34px/1 Bangers,Impact,sans-serif;letter-spacing:.03em}#puinfo .name span{font-size:18px}#puinfo .bar2{display:grid;grid-template-columns:76px 1fr;align-items:center;gap:8px;font-size:16px}#puinfo .bar2 i{height:12px;border:2px solid #8f889f;background:#07060b;transform:skewX(-20deg);overflow:hidden}#puinfo .bar2 u{display:block;height:100%;background:var(--el,#ffd23f)}
#puinfo .acts{display:flex;gap:7px}#puinfo .acts>button{flex:1;padding:0 6px}#puinfo .acts>span{flex:0 0 76px;align-self:center;font-size:16px}#puinfo [aria-pressed=true]{background:#fff;color:#0d0b14}#pusouls{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}#pusouls button{padding:3px 0;min-height:50px;display:grid;justify-items:center;align-content:center;border:3px solid #0d0b14;background:linear-gradient(0deg,color-mix(in srgb,var(--a) 75%,#0d0b14) var(--k),#1b1823 0);color:#fff}#pusouls button[aria-pressed=true]{border-color:#fff;background:linear-gradient(0deg,color-mix(in srgb,var(--a) 75%,#0d0b14) var(--k),#1b1823 0);color:#fff}#pusouls b{font:900 21px/1 "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif}#pusouls span{font-size:13px;font-weight:700}
#puinfo .pueat:disabled{opacity:.6}#puinfo q{font-size:22px;quotes:none}#pudojo{position:fixed;left:calc(50% - 65px);bottom:22px;translate:-50% 0;border-radius:3px;transform:skewX(-9deg);font:400 clamp(21px,3cqw,26px)/1 Bangers,Impact,sans-serif;letter-spacing:.03em;min-height:56px;padding:0 22px;white-space:nowrap;background:#ffd23f;color:#0d0b14;border:3px solid #0d0b14;animation:popin .3s cubic-bezier(.2,1.6,.4,1) backwards}#pudojo[hidden],body:is(.titan,.shopping,.taling) #pudojo{display:none}#pudojo.shut{background:#2b2735;color:#fff}#meet:not([hidden])~#pudojo{bottom:84px}
.pickers{display:flex;gap:7px;overflow-x:auto;padding:2px 6px}.pickers[hidden]{display:none!important}.pickers button{flex:none;min-height:44px;border-radius:3px;transform:skewX(-7deg);background:linear-gradient(90deg,var(--el,#ffd23f) 0 8px,#1e1b27 8px);padding:0 12px 0 18px}.pickers button[aria-pressed=true]{background:linear-gradient(90deg,var(--el,#ffd23f) 0 8px,#fff 8px);color:#0d0b14}`;

const people = new Map(), whole = (v, hi = 1e9) => Math.min(hi, Math.max(0, Math.round(+v) || 0));
const named = w => w.name === 'None' ? { ...w, name: 'Noruma' } : w;
export const whoIs = p => { let w = people.get(p.id); if (!w) people.set(p.id, w = named(person(p.id, { mine: 1 }))); return w; };

export function makePupils(G, kept) {
  const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids.filter(k => k !== '' && k != null)); return e; }; document.head.append(el('style', { textContent: CSS }));
  const list = [], halls = new Set(), gone = new Set(), looks = new Map(); let turf = null, guest = null, picked = 0, soul = '', sure = false;

  // ---------- the save
  const clean = q => { const id = Math.round(+q?.id); if (!(id > 0 && id < 1e9)) return null; const souls = (Array.isArray(q.souls) ? q.souls : []).map(plainSoul).filter(Boolean).slice(0, SOULS.length); return { id, xp: whole(q.xp), bond: whole(q.bond, 100), souls, job: JOBS[q.job] ? q.job : 'train', style: STYLE[q.style] ? q.style : 'steady', weapon: WEAPONS.some(w => w.id === q.weapon && w.id !== 'living') ? q.weapon : whoIs({ id }).weapon, hall: whole(q.hall, 5), at: Math.min(Date.now(), whole(q.at, 9e15)) || Date.now(), won: whole(q.won), lost: whole(q.lost) }; };
  // two saves become one: nobody is lost, and of the same fighter the better trained one stays
  const read = s => { if (!s || typeof s !== 'object') return; for (const i of Array.isArray(s.halls) ? s.halls : []) if (Number.isInteger(i) && i >= 0 && i < NEED.length) halls.add(i); for (const id of Array.isArray(s.gone) ? s.gone : []) if (Number.isInteger(id)) gone.add(id); for (const q of Array.isArray(s.list) ? s.list : []) { const c = clean(q); if (!c) continue; const had = list.find(p => p.id === c.id); if (had) { if (c.xp > had.xp || c.souls.length > had.souls.length) Object.assign(had, { xp: Math.max(c.xp, had.xp), bond: Math.max(c.bond, had.bond), souls: c.souls.length > had.souls.length ? c.souls : had.souls }); } else if (list.length < HOUSE * NEED.length) list.push(c); } for (const id of gone) { const i = list.findIndex(p => p.id === id); if (i >= 0) list.splice(i, 1); } };
  read(kept);

  // ---------- who they are
  const rankOf = p => levelFor(p.xp).n, levelOf = p => whoIs(p).el * 20 + rankOf(p), stageOf = p => Math.min(4, Math.floor(rankOf(p) / 5)), joined = p => p.bond >= 100;
  // a human until the first soul; that one gives the race, and every further one is mixed into it
  const kinOf = p => p.souls.length ? { race: p.souls[0].race, rank: Math.min(30, Math.max(1, Math.round(rankOf(p) * 1.25))), path: 0, tier: 0, born: 0, soul: strainOf(p.souls.slice(1)) } : null;
  const bloodOf = souls => !souls.length ? 'Human' : souls.length === 1 ? `Half ${raceOf(souls[0].race).name}` : strainName(souls[0].race, strainOf(souls.slice(1)));
  const outfitOf = p => { const w = whoIs(p); return { ...STYLES[w.style], name: w.name, colors: w.cloth, hairRoot: w.hair[0], hairTip: w.hair[1], skin: w.skin }; };
  const lookOf = p => { if (!looks.has(p.id)) { const W = G.maker?.wardrobe(), w = whoIs(p); if (!W) return null; const L = W.build(outfitOf(p)); L.src = [w.style, ...w.cloth, ...w.hair, w.skin]; looks.set(p.id, L); } return looks.get(p.id); };
  const wear = (n, p) => { if (n.form || n.transforming) n.powerDown(); n.dress(lookOf(p)); n.repaint(whoIs(p).palette); n.evolve(p.souls.length ? bodyLook({ ...kinOf(p), stage: Math.max(1, stageOf(p)) }) : null); };
  const shed = n => { if (n.form || n.transforming) n.powerDown(); if (n !== G.hero) { n.dress(null); return n.evolve(null); } n.repaint(OWN); n.dress(G.maker.outfit ? G.maker.wardrobe().build(G.maker.outfit) : null); G.kin.wear(); G.armory.holdOwn(); };
  const stats = p => statsFor(whoIs(p).element, G.training.might(rankOf(p), whoIs(p).element)), ranks = p => flat(1 + Math.floor((rankOf(p) - 1) / 6));
  const actor = p => { const w = whoIs(p), level = levelOf(p); return { name: w.name, level, stats: stats(p), kin: kinOf(p), ranks: ranks(p), techs: rivalTechs(level), ult: rivalUlt(w.name, w.element), tint: FORMS[w.el * 20].glow, weapon: p.weapon, style: p.style }; };
  const card = p => ({ name: whoIs(p).name, level: levelOf(p), weapon: p.weapon, tool: null, ranks: [], skill: 1 + Math.floor((rankOf(p) - 1) / 6), pose: null, kin: packKin(kinOf(p), Math.max(1, stageOf(p))), outfit: outfitOf(p) });

  // ---------- getting better
  const pay = (p, points, bond = 0) => { const was = rankOf(p), old = joined(p), name = whoIs(p).name; p.xp += Math.round(points); p.bond = Math.min(100, p.bond + bond); const now = rankOf(p); G.save(); return [`${name} +${Math.round(points)} training.`, now > was && `${name} is level ${now} now: ${FORMS[levelOf(p) - 1].name}!`, !old && joined(p) && `${name} joined your gang!`].filter(Boolean).join(' '); };
  // what they did while nobody looked
  const settle = () => { let coins = 0; const said = []; for (const p of list) { const min = Math.floor(Math.min(IDLE.most, (Date.now() - p.at) / 60000)); if (min < 1) continue; p.at = Date.now(); if (p.job === 'coins') coins += min * IDLE.coins; else { const t = pay(p, min * IDLE.points, min / 30), n = t.indexOf('.') + 2; if (t.length > n) said.push(t.slice(n)); } } if (coins) { G.armory.earn(coins); said.unshift(`Your fighters earned ${coins} coins`); } return said; };

  // ---------- fights
  const start = (i, foe, onLeave) => { const X = G.explore, Y = X.grounds; G.sound.play('gong'); G.motion.wipe(() => { if (G.duel.on || !document.body.classList.contains('world')) return; X.versus(Y.open([1, i, 0]), { difficulty: 1, solo: true, ...foe, onLeave() { Y.close(); onLeave(); } }); }); };
  // the master against the pupil
  const spar = p => { const w = whoIs(p), R = G.rival, foe = { spar: true, name: w.name, palette: w.palette, level: levelOf(p), stats: stats(p), kin: kinOf(p), weapon: p.weapon, worth: [40, 40, 40], line: joined(p) ? 'Ready, boss.' : w.line, onEnd: () => pay(p, 170, 14) }; start(p.hall, foe, () => shed(R)); dressed(() => wear(R, p)); };
  // on their own against somebody about as strong, while the player watches or takes over
  const send = p => {
    const w = whoIs(p), R = G.rival, o = named(person(1 + Math.floor(Math.random() * 9e8), { mine: rankOf(p) })), rank = Math.max(1, Math.min(TOP, rankOf(p) + Math.floor(Math.random() * 3) - 1)), foe = { id: o.id || o.seed, xp: 0, souls: [], weapon: o.weapon };
    start(p.hall, { sent: true, me: actor(p), name: o.name, palette: o.palette, level: o.el * 20 + rank, stats: statsFor(o.element, G.training.might(rank, o.element)), kin: { race: o.race, line: o.breed, rank: Math.max(1, Math.round(rank * 1.25)), path: 0, tier: 0, born: 0 }, weapon: o.weapon, line: o.line, worth: [40, 40, 40], purse: [15, 15, 15], headline: `${w.name} lost`,
      onEnd(won) { won ? p.won++ : p.lost++; return pay(p, won ? 220 : 90, won ? 18 : 9); } }, () => { shed(G.hero); shed(R); });
    dressed(() => { wear(G.hero, p); wear(R, foe); R.evolve(bodyLook({ race: o.race, line: o.breed, stage: Math.min(4, 1 + Math.floor(rank / 5)) })); });
  };
  // the clothes change behind the wipe, just before the fight begins
  let change = null; const dressed = f => { change = f; };

  // ---------- souls
  const why = (p, id) => p.souls.length >= SOULS.length ? 'Full' : rankOf(p) < SOULS[p.souls.length] ? `Level ${SOULS[p.souls.length]}` : G.grind.soul(id) < FEED && !G.grind.all ? `${G.grind.soul(id)} of ${FEED} pieces` : '';
  const taste = (p, id) => ({ race: id, el: (p.id + 7 * p.souls.length + 3 * RACES.findIndex(r => r.id === id)) % 15 });
  const feed = (p, id) => { if (why(p, id)) return false; if (G.grind.soul(id) >= FEED) G.grind.give({ race: id, n: -FEED }); p.souls.push(taste(p, id)); pay(p, 60, 12); soul = ''; shut($d); turf?.changed(p, raceOf(id)); return true; };

  // ---------- the screen
  const $d = el('dialog', { id: 'pupils' }), head = el('h2', { id: 'puhead' }), close = el('button', { textContent: 'Close', onclick: () => shut($d) }), body = el('div', { id: 'pubody' }); $d.setAttribute('aria-labelledby', 'puhead'); $d.append(el('div', { className: 'row' }, head, close), body); document.getElementById('net').after($d);
  const btn = (text, onclick, more = {}) => el('button', { type: 'button', textContent: text, onclick, ...more }), tap = f => () => { G.sound.play('dodge'); f(); paint(); };
  const bar = (t, k) => { const u = el('u'); u.style.width = `${Math.round(k * 100)}%`; return el('div', { className: 'bar2' }, el('span', { textContent: t }), el('i', {}, u)); }, choice = (label, all, now, set) => el('div', { className: 'acts' }, el('span', { textContent: label }), ...Object.entries(all).map(([k, t]) => { const b = btn(t, tap(() => { set(k); G.save(); })); b.setAttribute('aria-pressed', k === now); return b; }));
  const title = p => { const w = whoIs(p); return el('div', { className: 'name' }, joined(p) ? turf?.badge() : '', el('b', { textContent: w.name }), el('span', { textContent: `${bloodOf(p.souls)}, ${w.element} level ${rankOf(p)}` })); };
  const paint = () => {
    if (!$d.open) return; body.classList.toggle('new', !!guest); if (guest) { const p = guest; head.textContent = 'Wants to be trained'; const info = el('div', { id: 'puinfo' }, title(p), el('q', { textContent: whoIs(p).line }), el('div', { className: 'acts' }, btn('Take them in', () => { shut($d); turf.accept(p); }, { className: 'go' }), btn('Send away', () => { shut($d); turf.refuse(); }))); body.replaceChildren(info); return; }
    head.textContent = 'My fighters'; const p = list.find(p => p.id === picked) || list[0]; if (!p) return shut($d); picked = p.id; const w = whoIs(p), { left, need } = levelFor(p.xp), tops = [body.children[0]?.scrollTop || 0, body.children[1]?.scrollTop || 0], tag = G.tag?.state, along = !!tag?.on && tag.id === `p${p.id}`;
    const rows = el('div', { id: 'pulist' }, ...list.map(q => { const v = whoIs(q), b = btn('', tap(() => { picked = q.id; soul = ''; sure = false; })); b.append(el('b', { textContent: v.name }), el('span', { textContent: `${v.element} ${rankOf(q)}${q.job === 'coins' ? ', out' : ''}` })); b.style.setProperty('--el', FORMS[v.el * 20].glow[0]); b.setAttribute('aria-pressed', q === p); return b; }));
    const blood = el('div', { id: 'pusouls' }, ...RACES.map(r => { const n = Math.min(FEED, G.grind.soul(r.id)), b = btn('', tap(() => { soul = soul === r.id ? '' : r.id; })); b.append(el('b', { textContent: r.mark }), el('span', { textContent: `${n}/${FEED}` })); b.dataset.race = r.id; b.style.setProperty('--a', r.glow[0]); b.style.setProperty('--k', `${n / FEED * 100}%`); b.setAttribute('aria-label', `${r.name} soul, ${n} of ${FEED}`); b.setAttribute('aria-pressed', soul === r.id); return b; }));
    const no = soul && why(p, soul), next = soul && bloodOf([...p.souls, taste(p, soul)]), eat = soul ? btn(no ? `${raceOf(soul).name} soul: ${no}` : `Eat it and become ${next}`, () => feed(p, soul), { className: 'go pueat', disabled: !!no }) : '';
    const info = el('div', { id: 'puinfo' }, title(p), bar('Training', need ? left / need : 1), joined(p) ? '' : bar('Trust', p.bond / 100),
      el('div', { className: 'acts' }, btn('Spar', () => { shut($d); home(p); spar(p); }, { className: 'go' }), btn('Send to fight', () => { shut($d); home(p); send(p); }, { className: 'go' }), (b => { b.setAttribute('aria-pressed', along); return b; })(btn('My partner', tap(() => { if (!tag) return; tag.on = !along; if (!along) tag.id = `p${p.id}`; G.save(); })))),
      choice('Alone', JOBS, p.job, k => { settle(); p.job = k; p.at = Date.now(); }), choice('Fights', STYLE, p.style, k => { p.style = k; }), blood, eat, el('div', { className: 'acts' }, btn('Next weapon', tap(() => { const L = WEAPONS.filter(x => x.id !== 'living'); p.weapon = L[(L.findIndex(x => x.id === p.weapon) + 1) % L.length].id; G.save(); turf?.fresh(p); })), btn(sure ? 'Sure?' : 'Send away', tap(() => { if (!sure) { sure = true; return; } sure = false; gone.add(p.id); list.splice(list.indexOf(p), 1); if (tag?.id === `p${p.id}`) { tag.id = 'mako'; tag.on = false; } G.save(); if (!list.length) shut($d); }))));
    info.style.setProperty('--el', FORMS[w.el * 20].glow[0]); info.querySelector('.name').append(el('span', { textContent: `${WEAPONS.find(x => x.id === p.weapon)?.name || 'Fists'}. ${p.won} won, ${p.lost} lost` })); body.replaceChildren(rows, info); rows.scrollTop = tops[0]; info.scrollTop = tops[1];
  };
  // a fight is always in the dojo the player stands in
  const home = p => { const i = turf.here; if (i >= 0) p.hall = p.hall === i || list.filter(q => q.hall === i).length >= HOUSE ? p.hall : i; };

  const api = {
    list, halls, whoIs, rankOf, joined, bloodOf, lookOf, wear, shed, actor, card, pay, settle, spar, send, feed, stageOf, NEED,
    get best() { return [...list].sort((a, b) => b.xp - a.xp)[0] || null; }, get: id => list.find(p => p.id === id) || null, change() { const f = change; change = null; f?.(); },
    mates: () => list.map(p => { const w = whoIs(p); return { id: `p${p.id}`, name: w.name, el: w.el, weapon: p.weapon, palette: w.palette, pupil: p, rank: rankOf(p), kin: kinOf(p), stats: stats(p) }; }),
    // a tag team fight with one of them at the player's side
    fought(fight, won) { const m = fight.team && G.tag?.state, p = m && list.find(p => `p${p.id}` === m.id); if (!p) return ''; won ? p.won++ : p.lost++; return pay(p, won ? 260 : 110, won ? 22 : 11); },
    open(id) { guest = id && typeof id === 'object' ? id : null; if (!guest && list.some(p => p.id === id)) picked = id; soul = ''; sure = false; if (!guest && !list.length) return; if (!$d.open) open($d); paint(); },
    // who goes to fight, as a row of buttons: used by online.js. set(null) is the player
    pickers(box, me, now, set) { box.hidden = !list.length; box.replaceChildren(...[...(me ? [null] : []), ...list].map(p => { const w = p && whoIs(p), b = btn(p ? `${w.name} ${rankOf(p)}` : 'Me', () => { G.sound.play('dodge'); set(p); for (const o of box.children) o.setAttribute('aria-pressed', o === b); }); if (p) b.style.setProperty('--el', FORMS[w.el * 20].glow[0]); b.setAttribute('aria-pressed', p === now); return b; })); },
    land(X) { turf = api.turf = makeTurf(G, X, api); }, step(dt) { turf?.step(dt); },
    keep: () => ({ pupils: { halls: [...halls], gone: [...gone].slice(-60), list: list.map(p => ({ ...p })) } }), join(s) { read(s?.pupils); },
  };
  return api;
}
// training points that stand for a level
export const pointsFor = n => { let s = 0; for (let i = 1; i < n; i++) s += cost(i); return s; };
